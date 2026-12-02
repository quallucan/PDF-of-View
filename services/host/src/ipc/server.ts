import { TextDecoder } from 'node:util';
import {
  MethodRegistry,
  commandError,
  errorEnvelope,
  safeErrorCode,
  type Command,
  type Envelope,
} from './methods.js';
export const MAX_LINE_BYTES = 64 * 1024;
export type ServerOptions = {
  registry?: MethodRegistry;
  requestTimeoutMs?: number;
  outputTimeoutMs?: number;
  maxInFlight?: number;
  maxOutputBytes?: number;
  stderr?: NodeJS.WritableStream;
  onClosed?: () => void | Promise<void>;
  onFatal?: () => void;
};
export class IpcServer {
  readonly registry: MethodRegistry;
  readonly #decoder = new TextDecoder('utf-8', { fatal: true });
  readonly #requests = new Map<string, AbortController>();
  #parts: Buffer[] = [];
  #size = 0;
  #discarding = false;
  #ended = false;
  #stopped = false;
  #closed = false;
  #failureNotified = false;
  #reason: 'eof' | 'shutdown' | 'disconnect' = 'eof';
  #queue: Buffer[] = [];
  #queued = 0;
  #writing = false;
  #writeTimer: ReturnType<typeof setTimeout> | null = null;
  #resourcePromise: Promise<void> | null = null;
  #resourcesClosed = false;
  constructor(
    readonly input: NodeJS.ReadableStream,
    readonly output: NodeJS.WritableStream,
    readonly options: ServerOptions = {},
  ) {
    this.registry = options.registry ?? new MethodRegistry();
    for (const [value, max] of [
      [options.requestTimeoutMs ?? 30000, 120000],
      [options.outputTimeoutMs ?? 5000, 120000],
      [options.maxInFlight ?? 32, 128],
      [options.maxOutputBytes ?? 1024 * 1024, 16 * 1024 * 1024],
    ])
      if (
        typeof value !== 'number' ||
        typeof max !== 'number' ||
        !Number.isSafeInteger(value) ||
        value < 1 ||
        value > max
      )
        throw Error('INVALID_SERVER_OPTIONS');
    if (this.registry.jobs)
      this.registry.jobs.onEvent = (event) => this.send(event);
    input.on('data', this.#data);
    input.on('end', () => {
      this.#ended = true;
      this.#finish();
    });
    input.on('error', () => this.#disconnect('HOST_INPUT_ERROR'));
    output.on('error', () => this.#disconnect('HOST_OUTPUT_ERROR'));
    output.on('close', () => {
      if (!this.#closed) this.#disconnect('HOST_OUTPUT_CLOSED');
    });
  }
  #fatal() {
    if (this.#failureNotified) return;
    this.#failureNotified = true;
    this.options.onFatal?.();
  }
  #log(code: string) {
    (this.options.stderr ?? process.stderr).write(code + '\n');
  }
  #closeResources(reason: 'eof' | 'shutdown' | 'disconnect') {
    const pending = this.registry.close(reason);
    if (this.#resourcePromise) {
      pending.catch(() => {});
      return;
    }
    this.#resourcePromise = pending
      .then(() => {
        this.#resourcesClosed = true;
        this.#finish();
      })
      .catch(() => {
        this.#log('HOST_CLOSE_ERROR');
        this.#fatal();
        this.#resourcesClosed = true;
        this.#finish();
      });
  }
  #disconnect(code: string) {
    if (this.#closed || this.#reason === 'disconnect') return;
    this.#stopped = true;
    this.#ended = true;
    this.#reason = 'disconnect';
    this.#fatal();
    this.#log(code);
    this.input.pause();
    for (const c of this.#requests.values()) c.abort();
    this.#queue = [];
    this.#queued = 0;
    if (this.#writeTimer) clearTimeout(this.#writeTimer);
    this.#writeTimer = null;
    this.#writing = false;
    // A paused pipe can keep its write callback/handle alive after input EOF.
    // Destroy only this connection's output; late callbacks must be inert.
    if ('destroy' in this.output && typeof this.output.destroy === 'function')
      this.output.destroy();
    this.#closeResources('disconnect');
    this.#finish();
  }
  send = (value: Envelope) => {
    if (this.#closed || this.#reason === 'disconnect') return;
    let text: string;
    try {
      text = JSON.stringify(value) + '\n';
    } catch {
      this.#disconnect('HOST_SERIALIZATION_ERROR');
      return;
    }
    let bytes = Buffer.from(text);
    if (bytes.length > MAX_LINE_BYTES) {
      if (value.type === 'event') {
        this.#disconnect('HOST_EVENT_TOO_LARGE');
        return;
      }
      bytes = Buffer.from(
        JSON.stringify(
          errorEnvelope(
            'RESULT_TOO_LARGE',
            typeof value.requestId === 'string' ? value.requestId : null,
          ),
        ) + '\n',
      );
    }
    if (
      this.#queued + bytes.length >
      (this.options.maxOutputBytes ?? 1024 * 1024)
    ) {
      this.#disconnect('HOST_OUTPUT_LIMIT');
      return;
    }
    this.#queue.push(bytes);
    this.#queued += bytes.length;
    this.#pump();
  };
  #pump() {
    if (this.#writing || this.#closed || this.#reason === 'disconnect') return;
    const bytes = this.#queue.shift();
    if (!bytes) {
      this.#finish();
      return;
    }
    this.#queued -= bytes.length;
    this.#writing = true;
    const timer = setTimeout(() => {
      if (this.#closed || this.#reason === 'disconnect' || !this.#writing)
        return;
      this.#disconnect('HOST_OUTPUT_TIMEOUT');
    }, this.options.outputTimeoutMs ?? 5000);
    this.#writeTimer = timer;
    try {
      this.output.write(bytes, (error) => {
        clearTimeout(timer);
        if (this.#writeTimer === timer) this.#writeTimer = null;
        if (this.#closed || this.#reason === 'disconnect') return;
        this.#writing = false;
        if (error) this.#disconnect('HOST_OUTPUT_ERROR');
        else {
          this.#pump();
          this.#finish();
        }
      });
    } catch {
      clearTimeout(timer);
      if (this.#writeTimer === timer) this.#writeTimer = null;
      this.#writing = false;
      this.#disconnect('HOST_OUTPUT_ERROR');
    }
  }
  #line(bytes: Buffer) {
    if (this.#stopped) return;
    let value: unknown;
    try {
      const text = this.#decoder.decode(bytes);
      if (!text.trim()) return;
      value = JSON.parse(text);
    } catch {
      this.send(errorEnvelope('INVALID_JSON'));
      return;
    }
    const invalid = commandError(value);
    if (invalid) {
      this.send(invalid);
      return;
    }
    const command = value as Command;
    if (this.#requests.has(command.requestId)) {
      this.send(errorEnvelope('REQUEST_ID_IN_USE', command.requestId));
      return;
    }
    if (this.#requests.size >= (this.options.maxInFlight ?? 32)) {
      this.send(errorEnvelope('TOO_MANY_REQUESTS', command.requestId));
      return;
    }
    const controller = new AbortController();
    this.#requests.set(command.requestId, controller);
    let finished = false;
    const timer = setTimeout(() => {
      if (finished) return;
      finished = true;
      controller.abort();
      this.send(errorEnvelope('REQUEST_TIMEOUT', command.requestId));
    }, this.options.requestTimeoutMs ?? 30000);
    Promise.resolve()
      .then(() =>
        this.registry.dispatch(command, { signal: controller.signal }),
      )
      .then((reply) => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        this.send(reply);
        if (command.method === 'shutdown') {
          this.#stopped = true;
          this.#ended = true;
          this.#reason = 'shutdown';
          this.input.pause();
        }
      })
      .catch((error) => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        this.send(errorEnvelope(safeErrorCode(error), command.requestId));
      })
      .finally(() => {
        clearTimeout(timer);
        if (this.#requests.get(command.requestId) === controller)
          this.#requests.delete(command.requestId);
        this.#finish();
      });
  }
  #data = (value: Buffer | string) => {
    if (this.#stopped) return;
    const chunk = Buffer.isBuffer(value) ? value : Buffer.from(value);
    let start = 0;
    while (start < chunk.length && !this.#stopped) {
      const newline = chunk.indexOf(10, start),
        end = newline < 0 ? chunk.length : newline;
      if (!this.#discarding) {
        const part = chunk.subarray(start, end);
        if (this.#size + part.length > MAX_LINE_BYTES) {
          this.#parts = [];
          this.#size = 0;
          this.#discarding = true;
          this.send(errorEnvelope('LINE_TOO_LARGE'));
        } else {
          this.#parts.push(part);
          this.#size += part.length;
        }
      }
      if (newline < 0) break;
      if (!this.#discarding) this.#line(Buffer.concat(this.#parts, this.#size));
      this.#parts = [];
      this.#size = 0;
      this.#discarding = false;
      start = newline + 1;
    }
  };
  #finish() {
    if (!this.#ended || this.#closed) return;
    if (this.#size && !this.#discarding && !this.#stopped) {
      const bytes = Buffer.concat(this.#parts, this.#size);
      this.#parts = [];
      this.#size = 0;
      this.#line(bytes);
    }
    if (this.#requests.size) return;
    if (!this.#resourcePromise) this.#closeResources(this.#reason);
    if (!this.#resourcesClosed) return;
    if (this.#reason !== 'disconnect' && (this.#queue.length || this.#writing))
      return;
    this.#closed = true;
    this.input.removeListener('data', this.#data);
    Promise.resolve()
      .then(() => this.options.onClosed?.())
      .catch(() => {
        this.#log('HOST_CLOSE_ERROR');
        this.#fatal();
      })
      .finally(() => {
        if (this.#reason !== 'disconnect') this.output.end();
      });
  }
}
export function serve(
  input: NodeJS.ReadableStream = process.stdin,
  output: NodeJS.WritableStream = process.stdout,
  options: ServerOptions = {},
): IpcServer {
  return new IpcServer(input, output, options);
}
