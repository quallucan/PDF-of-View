import { spawn } from 'node:child_process';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { TextDecoder } from 'node:util';
const project = resolve(dirname(fileURLToPath(import.meta.url)), '..'),
  MAX = 64 * 1024,
  NL = String.fromCharCode(10),
  terminal = new Set([
    'completed',
    'partial',
    'failed',
    'cancelled',
    'interrupted',
    'waiting_user',
  ]);
function usage() {
  process.stderr.write('CLI_INVALID_ARGUMENT' + NL);
  process.exitCode = 2;
}
async function readStdinJson(timeout) {
  return await new Promise((resolveInput, reject) => {
    const parts = [];
    let bytes = 0;
    const timer = setTimeout(() => {
      cleanup();
      reject(Error('CLI_STDIN_TIMEOUT'));
    }, timeout);
    const cleanup = () => {
      clearTimeout(timer);
      process.stdin.removeListener('data', data);
      process.stdin.removeListener('end', end);
      process.stdin.removeListener('error', error);
    };
    const error = () => {
      cleanup();
      reject(Error('CLI_STDIN_INVALID'));
    };
    const data = (chunk) => {
      bytes += chunk.length;
      if (bytes > MAX - 512) {
        cleanup();
        process.stdin.pause();
        reject(Error('CLI_STDIN_LIMIT'));
      } else parts.push(chunk);
    };
    const end = () => {
      cleanup();
      try {
        resolveInput(
          JSON.parse(
            new TextDecoder('utf-8', { fatal: true }).decode(
              Buffer.concat(parts),
            ),
          ),
        );
      } catch {
        reject(Error('CLI_STDIN_INVALID'));
      }
    };
    process.stdin.on('data', data);
    process.stdin.once('end', end);
    process.stdin.once('error', error);
    process.stdin.resume();
  });
}
async function main() {
  const args = process.argv.slice(2);
  let library,
    timeout = 60000,
    inputStdin = false,
    batchStdin = false;
  while (args[0]?.startsWith('--')) {
    const name = args.shift();
    if (name === '--input-stdin' && !inputStdin && !batchStdin) {
      inputStdin = true;
      continue;
    }
    if (name === '--batch-stdin' && !batchStdin && !inputStdin) {
      batchStdin = true;
      continue;
    }
    const value = args.shift();
    if (name === '--library-root' && !library) library = value;
    else if (name === '--timeout-ms') timeout = Number(value);
    else return usage();
  }
  if (
    !library ||
    !Number.isSafeInteger(timeout) ||
    timeout < 1 ||
    timeout > 120000 ||
    args.length !== (batchStdin ? 0 : inputStdin ? 1 : 2)
  )
    return usage();
  if (!inputStdin && !batchStdin && args[0] === 'credentials.set') {
    process.stderr.write('CLI_SECRET_REQUIRES_STDIN' + NL);
    process.exitCode = 2;
    return;
  }
  let commands;
  try {
    commands = batchStdin
      ? await readStdinJson(timeout)
      : [
          {
            method: args[0],
            payload: inputStdin
              ? await readStdinJson(timeout)
              : JSON.parse(args[1]),
          },
        ];
  } catch {
    return usage();
  }
  if (
    !Array.isArray(commands) ||
    commands.length < 1 ||
    commands.length > 16 ||
    commands.some(
      (x) =>
        !x ||
        typeof x !== 'object' ||
        Object.keys(x).some((k) => !['method', 'payload'].includes(k)) ||
        typeof x.method !== 'string' ||
        !/^[A-Za-z][A-Za-z0-9.]{0,63}$/.test(x.method) ||
        !x.payload ||
        typeof x.payload !== 'object' ||
        Array.isArray(x.payload) ||
        Buffer.byteLength(JSON.stringify(x.payload)) > MAX - 512,
    )
  )
    return usage();
  let method,
    payload,
    capabilities = [];
  const child = spawn(
      process.execPath,
      [join(project, 'services/host/dist/main.js'), '--library-root', library],
      { cwd: project, shell: false, stdio: ['pipe', 'pipe', 'pipe'] },
    ),
    pending = new Map(),
    decoder = new TextDecoder('utf-8', { fatal: true });
  let desired = null,
    closing = false,
    ended = false,
    jobId = null,
    lastSequence = 0,
    querying = false,
    queryAgain = false,
    parts = [],
    size = 0,
    stderrSize = 0,
    hardTimer;
  const log = (code) => {
      try {
        process.stderr.write(code + NL);
      } catch {}
    },
    emit = (value) => {
      if (!process.stdout.destroyed)
        process.stdout.write(JSON.stringify(value) + NL);
    };
  const send = (name, data, kind) => {
    if (child.stdin.destroyed) return;
    const requestId = 'cli-' + randomUUID(),
      frame =
        JSON.stringify({
          protocolVersion: '1',
          type: 'command',
          requestId,
          method: name,
          payload: data,
        }) + NL;
    if (Buffer.byteLength(frame) > MAX) throw Error('CLI_FRAME_LIMIT');
    pending.set(requestId, kind);
    child.stdin.write(frame);
  };
  const armKill = () => {
    hardTimer ??= setTimeout(() => child.kill('SIGKILL'), 5000);
  };
  const finish = (code) => {
    if (closing) return;
    if (code === 0 && commands.length) {
      nextCommand();
      return;
    }
    closing = true;
    desired = code;
    clearTimeout(timer);
    send('shutdown', {}, 'shutdown');
    armKill();
  };
  const fail = (code) => {
    if (closing && desired === 2) return;
    closing = true;
    desired = 2;
    clearTimeout(timer);
    log(code);
    try {
      if (jobId) send('job.cancel', { jobId }, 'cleanup');
      send('shutdown', {}, 'shutdown');
    } catch {}
    armKill();
  };
  const query = () => {
    if (!jobId || closing) return;
    if (querying) {
      queryAgain = true;
      return;
    }
    querying = true;
    send('job.get', { jobId }, 'query');
  };
  const nextCommand = () => {
    const item = commands.shift();
    if (!item) {
      finish(0);
      return;
    }
    method = item.method;
    payload = item.payload;
    jobId = null;
    lastSequence = 0;
    querying = false;
    queryAgain = false;
    if (!capabilities.includes(method)) {
      emit({
        protocolVersion: '1',
        requestId: null,
        type: 'error',
        error: {
          code: 'METHOD_NOT_AVAILABLE',
          message: 'Method is not available',
        },
      });
      finish(1);
      return;
    }
    send(method, payload, 'command');
    payload = null;
  };
  const onMessage = (value) => {
    if (
      !value ||
      typeof value !== 'object' ||
      value.protocolVersion !== '1' ||
      !['result', 'error', 'accepted', 'event'].includes(value.type)
    )
      throw Error('CLI_PROTOCOL_ERROR');
    if (value.type === 'event') {
      if (value.jobId !== jobId || closing) return;
      if (
        !Number.isSafeInteger(value.sequence) ||
        value.sequence <= lastSequence
      )
        throw Error('CLI_EVENT_SEQUENCE');
      lastSequence = value.sequence;
      emit(value);
      if (terminal.has(value.state)) query();
      return;
    }
    const kind = pending.get(value.requestId);
    if (!kind) throw Error('CLI_REQUEST_MISMATCH');
    pending.delete(value.requestId);
    if (kind === 'shutdown') {
      child.stdin.end();
      return;
    }
    if (closing) return;
    if (kind === 'hello') {
      if (
        value.type !== 'result' ||
        value.method !== 'hello' ||
        value.payload?.appName !== 'PDF of View' ||
        value.payload?.hostVersion !== '0.1.0' ||
        !Array.isArray(value.payload?.capabilities)
      )
        throw Error('CLI_HANDSHAKE_FAILED');
      capabilities = value.payload.capabilities;
      nextCommand();
      return;
    }
    if (value.type === 'error') {
      emit(value);
      finish(1);
      return;
    }
    if (kind === 'command' && value.type === 'accepted') {
      if (typeof value.jobId !== 'string') throw Error('CLI_PROTOCOL_ERROR');
      jobId = value.jobId;
      emit(value);
      query();
      return;
    }
    if (kind === 'query') {
      querying = false;
      if (
        value.type !== 'result' ||
        value.method !== 'job.get' ||
        value.payload?.jobId !== jobId
      )
        throw Error('CLI_PROTOCOL_ERROR');
      if (terminal.has(value.payload.state)) {
        emit(value);
        finish(
          ['completed', 'partial', 'waiting_user'].includes(value.payload.state)
            ? 0
            : 1,
        );
      } else if (queryAgain) {
        queryAgain = false;
        query();
      }
      return;
    }
    emit(value);
    if (
      kind === 'command' &&
      method === 'job.cancel' &&
      value.payload?.state === 'cancelling'
    ) {
      jobId = value.payload.jobId;
      query();
      return;
    }
    finish(0);
  };
  const timer = setTimeout(() => fail('CLI_TIMEOUT'), timeout);
  child.stdout.on('data', (chunk) => {
    try {
      let start = 0;
      while (start < chunk.length) {
        const at = chunk.indexOf(10, start),
          end = at < 0 ? chunk.length : at,
          part = chunk.subarray(start, end);
        if (size + part.length > MAX) throw Error('CLI_FRAME_LIMIT');
        parts.push(part);
        size += part.length;
        if (at < 0) break;
        const text = decoder.decode(Buffer.concat(parts, size));
        parts = [];
        size = 0;
        if (text.trim()) onMessage(JSON.parse(text));
        start = at + 1;
      }
    } catch {
      fail('CLI_PROTOCOL_ERROR');
    }
  });
  child.stderr.on('data', (chunk) => {
    stderrSize += chunk.length;
    if (stderrSize <= 16 * 1024) process.stderr.write(chunk);
    else fail('CLI_STDERR_LIMIT');
  });
  child.stdin.on('error', () => {
    if (!closing) fail('CLI_INPUT_ERROR');
  });
  child.on('error', () => {
    desired = 2;
    closing = true;
    clearTimeout(timer);
    log('CLI_START_FAILED');
  });
  child.on('close', (code) => {
    ended = true;
    clearTimeout(timer);
    clearTimeout(hardTimer);
    if (size && !closing) log('CLI_TRUNCATED_FRAME');
    process.exitCode =
      desired === null ? 2 : desired === 0 && code !== 0 ? 1 : desired;
  });
  process.once('SIGINT', () => fail('CLI_CANCELLED'));
  process.once('SIGTERM', () => fail('CLI_CANCELLED'));
  process.stdout.on('error', () => fail('CLI_OUTPUT_ERROR'));
  send('hello', {}, 'hello');
}
main().catch(() => {
  process.stderr.write('CLI_FAILED' + NL);
  process.exitCode = 2;
});
