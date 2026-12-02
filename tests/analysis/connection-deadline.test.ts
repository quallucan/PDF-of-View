import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import {
  MethodRegistry,
  validateEnvelope,
} from '../../services/host/src/ipc/methods.js';
import { serve } from '../../services/host/src/ipc/server.js';
import { runModelSession } from '../../services/agent-worker/src/pi-adapter.js';
import {
  ModelBoundaryError,
  normalizeProviderError,
} from '@pdf-of-view/contracts/model-security';
import { analysisLibrary } from './storage-fixture.js';
import { receipt } from './fixtures.js';

// Actual public JSONL/Job/ModelService/broker/memory-store chain. Only the child
// transport is controlled. SDK cases execute the locked adapter with fake fetch.
// Date.now is advanced; native timers are NOT advanced or replaced. No real Key,
// provider, OS process, network, sleep, loader hook or enlarged test timeout.
const controls = vi.hoisted(() => ({
  spawn: vi.fn(),
  modes: [] as string[],
  beforeGet: undefined as undefined | (() => void),
  credentialValues: 0,
}));
vi.mock('node:child_process', async (load) => ({
  ...(await load<typeof import('node:child_process')>()),
  spawn: controls.spawn,
}));
vi.mock(
  '../../services/host/src/platform/credential-store.js',
  async (load) => {
    const original =
      await load<
        typeof import('../../services/host/src/platform/credential-store.js')
      >();
    return {
      ...original,
      createCredentialStore: async (options: any) => {
        controls.modes.push(options.mode);
        if (options.mode !== 'memory')
          throw Error('TEST_FORBIDS_SYSTEM_CREDENTIALS');
        const store = await original.createCredentialStore(options),
          get = store.get;
        store.get = async (account, context) => {
          controls.beforeGet?.();
          // The real memory store checks the broker-provided active context before
          // accessing its Map; no test-created deadline/check is substituted here.
          const value = await get(account, context);
          controls.credentialValues++;
          return value;
        };
        return store;
      },
    };
  },
);
beforeEach(() => {
  controls.spawn.mockReset();
  controls.modes.length = 0;
  controls.beforeGet = undefined;
  controls.credentialValues = 0;
});
const maxima = {
  timeoutMs: 300000,
  maxRequests: 32,
  maxOutputTokens: 8192,
  maxTotalTokens: 2097152,
  maxToolCalls: 64,
};
const fakeKey = 'owned-r6-memory-value-not-a-provider-key';
const newline = String.fromCharCode(10);
type Api = 'openai-completions' | 'anthropic-messages';
type Point =
  | 'entry'
  | 'credential'
  | 'before-boot'
  | 'boot-sink'
  | 'payload-first'
  | 'payload-next'
  | 'none';
type Mode =
  | 'normal'
  | 'cancel'
  | 'close'
  | 'child-error'
  | 'equal-cancel'
  | 'disabled'
  | 'throw'
  | 'reject';
function channel(registry: MethodRegistry) {
  const input = new PassThrough(),
    output = new PassThrough(),
    frames: any[] = [];
  const waiters = new Set<(f: any) => void>();
  let pending = '',
    counter = 0;
  output.on('data', (bytes) => {
    pending += bytes.toString('utf8');
    let end: number;
    while ((end = pending.indexOf(newline)) >= 0) {
      const frame = JSON.parse(pending.slice(0, end));
      pending = pending.slice(end + 1);
      frames.push(frame);
      for (const notify of [...waiters]) notify(frame);
    }
  });
  let closed!: () => void;
  const done = new Promise<void>((resolve) => {
    closed = resolve;
  });
  serve(input, output, {
    registry,
    stderr: new PassThrough(),
    onClosed: () => closed(),
  });
  const wait = (predicate: (f: any) => boolean) => {
    const old = frames.find(predicate);
    if (old) return Promise.resolve(old);
    return new Promise<any>((resolve, reject) => {
      const timer = setTimeout(() => {
        waiters.delete(notify);
        reject(Error('TEST_IPC_WAIT_TIMEOUT'));
      }, 10000);
      const notify = (frame: any) => {
        if (!predicate(frame)) return;
        clearTimeout(timer);
        waiters.delete(notify);
        resolve(frame);
      };
      waiters.add(notify);
    });
  };
  return {
    frames,
    wait,
    async send(method: string, payload: any) {
      const requestId = 'r6-owned-' + ++counter;
      input.write(
        JSON.stringify({
          protocolVersion: '1',
          type: 'command',
          requestId,
          method,
          payload,
        }) + newline,
      );
      return wait(
        (f) =>
          f.requestId === requestId &&
          ['accepted', 'result', 'error'].includes(f.type),
      );
    },
    async close() {
      input.end();
      await done;
    },
  };
}
function response(api: Api, tool: boolean, paperId: string) {
  const data = (value: unknown) =>
    'data: ' + JSON.stringify(value) + newline + newline;
  let text: string;
  if (api === 'openai-completions') {
    const chunk = (delta: unknown, finish_reason: string | null = null) =>
      data({
        id: 'owned-r6',
        object: 'chat.completion.chunk',
        model: 'fixture-model',
        choices: [{ index: 0, delta, finish_reason }],
      });
    text =
      chunk({
        role: 'assistant',
        ...(tool
          ? {
              tool_calls: [
                {
                  index: 0,
                  id: 'r6-tool',
                  type: 'function',
                  function: {
                    name: 'get_paper_metadata',
                    arguments: JSON.stringify({ paperId }),
                  },
                },
              ],
            }
          : { content: 'Connected' }),
      }) +
      chunk({}, tool ? 'tool_calls' : 'stop') +
      data({
        id: 'owned-r6',
        object: 'chat.completion.chunk',
        model: 'fixture-model',
        choices: [],
        usage: { prompt_tokens: 10, completion_tokens: 2, total_tokens: 12 },
      }) +
      'data: [DONE]' +
      newline +
      newline;
  } else {
    const event = (type: string, rest: object) =>
      'event: ' + type + newline + data({ type, ...rest });
    text =
      event('message_start', {
        message: {
          id: 'owned-r6',
          type: 'message',
          role: 'assistant',
          model: 'fixture-model',
          content: [],
          stop_reason: null,
          usage: { input_tokens: 10, output_tokens: 0 },
        },
      }) +
      event('content_block_start', {
        index: 0,
        content_block: tool
          ? {
              type: 'tool_use',
              id: 'r6-tool',
              name: 'get_paper_metadata',
              input: {},
            }
          : { type: 'text', text: '' },
      }) +
      event('content_block_delta', {
        index: 0,
        delta: tool
          ? {
              type: 'input_json_delta',
              partial_json: JSON.stringify({ paperId }),
            }
          : { type: 'text_delta', text: 'Connected' },
      }) +
      event('content_block_stop', { index: 0 }) +
      event('message_delta', {
        delta: {
          stop_reason: tool ? 'tool_use' : 'end_turn',
          stop_sequence: null,
        },
        usage: { output_tokens: 2 },
      }) +
      event('message_stop', {});
  }
  return new Response(text, {
    headers: { 'content-type': 'text/event-stream' },
  });
}
async function exercise(
  options: {
    hostCap?: number;
    point?: Point;
    delta?: number;
    mode?: Mode;
    api?: Api;
    sdk?: boolean;
  } = {},
) {
  const f = await analysisLibrary(),
    registry = new MethodRegistry(f.db, { jobTimeoutMs: options.hostCap }),
    ipc = channel(registry);
  const config = {
    provider: 'owned-r6-deadline',
    model: 'fixture-model',
    api: options.api ?? 'openai-completions',
    baseUrl: 'https://deadline.invalid/v1',
    contextWindow: 32768,
  };
  const point = options.point ?? 'none',
    mode = options.mode ?? 'normal',
    base = Date.now();
  let now = base,
    deadline = 0,
    jobId = '',
    visited = 0,
    closes = 0,
    modelReceipts = 0,
    modelError: string | null = null,
    workerError: string | null = null,
    pendingClose: Promise<void> | undefined;
  let parentSignal: AbortSignal | undefined, optionDeadline: number | undefined;
  const observed: any[] = [],
    hostPhases: any[] = [],
    workerPhases: any[] = [],
    fetchDates: number[] = [],
    bridgeTasks: Promise<void>[] = [];
  let toolCalls = 0;
  const clock = vi.spyOn(Date, 'now').mockImplementation(() => now),
    cancelled = vi.spyOn(registry.jobs!, 'cancel');
  const change = () => {
    visited++;
    if (mode === 'equal-cancel') now = deadline;
    else if (mode === 'normal') now = deadline + (options.delta ?? -1);
    if (mode === 'cancel' || mode === 'equal-cancel')
      registry.jobs!.cancel(jobId);
    if (mode === 'close') pendingClose = registry.models!.close();
  };
  const originalConnection = registry.models!.connectionTest.bind(
    registry.models!,
  );
  vi.spyOn(registry.models!, 'connectionTest').mockImplementation(
    async (input, opts = {}) => {
      // Read this newly-created owned Job, not a forged expected deadline or any
      // historical library. It has already entered its persisted verifying lease.
      const raw = f.read();
      try {
        const rows = raw.prepare('SELECT body FROM jobs').all();
        expect(rows).toHaveLength(1);
        const job = JSON.parse(rows[0]!.body as string);
        jobId = job.id;
        deadline = Date.parse(job.checkpoint.deadlineAt);
      } finally {
        raw.close();
      }
      parentSignal = opts.signal;
      optionDeadline = opts.deadlineAtMs;
      if (point === 'entry') change();
      try {
        const value = await originalConnection(input, {
          ...opts,
          ...(mode === 'disabled'
            ? {}
            : {
                onDiagnostic: (event: any) => {
                  hostPhases.push(event);
                  if (event.origin !== 'host' || event.phase !== 'worker-boot')
                    return;
                  if (point === 'boot-sink') change();
                  if (mode === 'throw') throw Error('owned observer failure');
                  if (mode === 'reject')
                    return Promise.reject(Error('owned observer rejection'));
                },
              }),
        });
        modelReceipts++;
        return value;
      } catch (error) {
        modelError = (error as any).code;
        throw error;
      }
    },
  );
  controls.beforeGet = () => {
    if (point === 'credential') change();
  };
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const request = new Request(input, init);
      expect(new URL(request.url).hostname).toBe('deadline.invalid');
      const body = (await request.clone().json()) as any;
      expect(JSON.stringify(body)).not.toContain(fakeKey);
      expect(body.max_tokens ?? body.max_completion_tokens).toBe(8192);
      fetchDates.push(Date.now());
      return response(
        config.api,
        point === 'payload-next' && fetchDates.length === 1,
        f.paperId,
      );
    }),
  );
  controls.spawn.mockImplementation(
    (_exe: unknown, _args: unknown, spawnOptions: any) => {
      const child: any = new EventEmitter();
      child.pid = 9877;
      child.connected = true;
      child.stdout = new PassThrough();
      child.stderr = new PassThrough();
      const abort = new AbortController(),
        pending = new Map<
          string,
          { resolve: (v: unknown) => void; reject: (e: unknown) => void }
        >();
      let closing = false,
        running = false,
        sequence = 0;
      const close = (code = 0) => {
        if (closing) return;
        closing = true;
        queueMicrotask(() => {
          child.connected = false;
          closes++;
          child.emit('close', code, null);
        });
      };
      const stop = () => {
        abort.abort();
        for (const p of pending.values())
          p.reject(new ModelBoundaryError('MODEL_CANCELLED'));
        pending.clear();
        if (!running) close(1);
      };
      child.kill = () => {
        stop();
        return true;
      };
      child.send = (value: any, callback: any) => {
        callback?.(null);
        if (value.kind === 'abort') stop();
        else if (value.kind === 'tool-result') {
          const p = pending.get(value.id);
          pending.delete(value.id);
          if (value.error) p?.reject(new ModelBoundaryError(value.error));
          else p?.resolve(value.value);
        } else if (value.kind === 'run') {
          observed.push({
            limits: value.limits,
            deadlineAtMs: value.deadlineAtMs,
          });
          if (!options.sdk)
            queueMicrotask(() => {
              child.emit('message', {
                kind: 'result',
                result: receipt({
                  provider: config.provider,
                  model: config.model,
                  api: config.api,
                  modelRequests: 1,
                  toolCalls: 0,
                }),
              });
              close();
            });
          else {
            running = true;
            const task = runModelSession(
              {
                config: value.config,
                apiKey: value.apiKey,
                limits: value.limits,
                scope: value.scope,
              },
              {
                cwd: spawnOptions.cwd,
                signal: abort.signal,
                deadlineAtMs: value.deadlineAtMs,
                gateway: (call, signal) =>
                  new Promise((resolve, reject) => {
                    if (signal?.aborted)
                      return reject(new ModelBoundaryError('MODEL_CANCELLED'));
                    const id = 'tool-' + ++sequence;
                    pending.set(id, { resolve, reject });
                    toolCalls++;
                    child.emit('message', { kind: 'tool', id, call });
                  }),
                onDiagnostic: (event: any) => {
                  workerPhases.push(event);
                  if (
                    event.phase === 'payload-ready' &&
                    event.requestIndex === (point === 'payload-next' ? 2 : 1) &&
                    ['payload-first', 'payload-next'].includes(point)
                  )
                    change();
                  child.emit('message', { kind: 'phase', event });
                },
                onEvent: (event) =>
                  child.emit('message', { kind: 'event', event }),
              },
            )
              .then(
                (result) => {
                  child.emit('message', { kind: 'result', result });
                },
                (error) => {
                  workerError = error.code;
                  child.emit('message', {
                    kind: 'failure',
                    error: normalizeProviderError(error),
                  });
                },
              )
              .finally(() => {
                running = false;
                abort.abort();
                close(workerError ? 1 : 0);
              });
            bridgeTasks.push(task);
          }
        }
        return true;
      };
      queueMicrotask(() => {
        if (mode === 'child-error') {
          child.emit('error', Error('owned first child failure'));
          close(1);
        }
        if (point === 'before-boot') change();
        child.emit('message', { kind: 'boot' });
      });
      return child;
    },
  );
  try {
    await registry.models!.setCredential(config.provider, fakeKey, 'memory');
    const reply = await ipc.send('connection.test', {
      config,
      credentialMode: 'memory',
      limits: { ...maxima },
      idempotencyKey: 'owned-r6-connection',
      ...(point === 'payload-next'
        ? {
            scope: {
              paperId: f.paperId,
              documentVersionId: f.documentVersionId,
            },
          }
        : {}),
    });
    expect(reply.type).toBe('accepted');
    const terminal = await ipc.wait(
      (x) =>
        x.jobId === reply.jobId &&
        x.type === 'event' &&
        ['completed', 'failed', 'cancelled'].includes(x.state),
    );
    await Promise.all(bridgeTasks);
    if (pendingClose) await pendingClose;
    const job = f.db.getJob(reply.jobId)!;
    expect(job.id).toBe(jobId);
    expect(Date.parse((job.checkpoint as any).deadlineAt)).toBe(
      base + (options.hostCap ?? 45000),
    );
    expect(deadline).toBe(base + (options.hostCap ?? 45000));
    expect(ipc.frames.every(validateEnvelope)).toBe(true);
    expect(JSON.stringify(ipc.frames)).not.toContain(fakeKey);
    expect(JSON.stringify([...hostPhases, ...workerPhases])).not.toContain(
      fakeKey,
    );
    expect(controls.modes).toEqual(['memory']);
    expect(closes).toBe(controls.spawn.mock.calls.length);
    for (const row of observed) expect(row.limits).toEqual(maxima);
    const raw = f.read();
    try {
      expect(raw.prepare('SELECT count(*) n FROM analysis_runs').get()!.n).toBe(
        0,
      );
      expect(raw.prepare('SELECT count(*) n FROM cards').get()!.n).toBe(0);
    } finally {
      raw.close();
    }
    return {
      terminal,
      job,
      deadline,
      optionDeadline,
      observed,
      visited,
      hostPhases,
      workerPhases,
      fetchDates,
      toolCalls,
      modelReceipts,
      modelError,
      workerError,
      credentialValues: controls.credentialValues,
      spawns: controls.spawn.mock.calls.length,
      cancellationCalls: cancelled.mock.calls.length,
      parentAborted: parentSignal?.aborted,
    };
  } finally {
    controls.beforeGet = undefined;
    clock.mockRestore();
    await ipc.close();
    await Promise.allSettled(bridgeTasks);
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    f.close();
  }
}
const caps = [undefined, 12000] as const,
  offsets = [-1, 0, 1] as const;
describe('R6 public connection Job absolute deadline with native timers deliberately not advanced', () => {
  for (const hostCap of caps)
    for (const point of [
      'entry',
      'credential',
      'before-boot',
      'boot-sink',
    ] as const) {
      it.each(offsets)(
        `${point} with hostCap=${hostCap} refuses the expired dispatch at delta=%s`,
        async (delta) => {
          const v = await exercise({ hostCap, point, delta });
          expect(
            v.visited,
            JSON.stringify({
              modelError: v.modelError,
              workerError: v.workerError,
              phases: v.workerPhases.map((x) => x.phase),
            }),
          ).toBe(1);
          expect(v.cancellationCalls).toBe(0);
          expect(v.parentAborted).toBe(false);
          expect(v.observed).toHaveLength(delta < 0 ? 1 : 0);
          expect(v.credentialValues).toBe(
            delta >= 0 && ['entry', 'credential'].includes(point) ? 0 : 1,
          );
          expect(v.spawns).toBe(
            delta >= 0 && ['entry', 'credential'].includes(point) ? 0 : 1,
          );
          expect(v.modelReceipts).toBe(delta < 0 ? 1 : 0);
          expect(v.terminal.state).toBe(delta < 0 ? 'completed' : 'failed');
          if (delta >= 0) {
            expect(v.hostPhases.map((x) => x.phase)).not.toContain('run-sent');
            expect(v.modelError).toBe('MODEL_DEADLINE_EXCEEDED');
          }
          expect(v.optionDeadline).toBe(v.deadline);
          if (delta < 0) expect(v.observed[0].deadlineAtMs).toBe(v.deadline);
        },
      );
    }
  for (const hostCap of caps)
    it.each(['cancel', 'close', 'child-error', 'equal-cancel'] as const)(
      `keeps cancellation/first-error at boot mode=%s cap=${hostCap}`,
      async (mode) => {
        const v = await exercise({ hostCap, point: 'boot-sink', mode });
        expect(v.observed).toHaveLength(0);
        expect(v.modelReceipts).toBe(0);
        expect(v.hostPhases.map((x) => x.phase)).not.toContain('run-sent');
        expect(v.terminal.state).toBe(
          ['cancel', 'equal-cancel'].includes(mode) ? 'cancelled' : 'failed',
        );
        expect(v.modelError).toBe(
          mode === 'equal-cancel'
            ? 'MODEL_DEADLINE_EXCEEDED'
            : mode === 'child-error'
              ? 'MODEL_WORKER_FAILED'
              : 'MODEL_CANCELLED',
        );
        expect(v.cancellationCalls).toBe(
          ['cancel', 'equal-cancel'].includes(mode) ? 1 : 0,
        );
      },
    );
  for (const hostCap of caps)
    it.each(['disabled', 'normal', 'throw', 'reject'] as const)(
      `retains fast successful connection observation=%s cap=${hostCap}`,
      async (mode) => {
        const v = await exercise({ hostCap, mode });
        expect(v.terminal.state).toBe('completed');
        expect(v.observed).toHaveLength(1);
        expect(v.modelReceipts).toBe(1);
        expect(v.cancellationCalls).toBe(0);
      },
    );
});
describe('R6 public connection deadline reaches actual locked SDK fake-fetch dispatch, not just final Job rejection', () => {
  for (const api of ['openai-completions', 'anthropic-messages'] as const)
    for (const hostCap of caps)
      for (const point of ['payload-first', 'payload-next'] as const) {
        it.each(offsets)(
          `${api} cap=${hostCap} at ${point} delta=%s stops new fetch after the persisted Job deadline`,
          async (delta) => {
            const v = await exercise({ api, hostCap, point, delta, sdk: true });
            expect(
              v.visited,
              JSON.stringify({
                modelError: v.modelError,
                workerError: v.workerError,
                phases: v.workerPhases.map((x) => x.phase),
              }),
            ).toBe(1);
            expect(v.cancellationCalls).toBe(0);
            expect(v.parentAborted).toBe(false);
            const earlier = point === 'payload-next' ? 1 : 0;
            expect(v.fetchDates).toHaveLength(earlier + (delta < 0 ? 1 : 0));
            expect(v.fetchDates.every((x) => x < v.deadline)).toBe(true);
            expect(v.toolCalls).toBe(earlier);
            expect(v.modelReceipts).toBe(delta < 0 ? 1 : 0);
            expect(v.terminal.state).toBe(delta < 0 ? 'completed' : 'failed');
            if (delta >= 0) {
              expect(v.workerError).toBe('MODEL_DEADLINE_EXCEEDED');
              expect(v.workerPhases.map((x) => x.phase)).not.toContain(
                'settled',
              );
            }
            expect(v.optionDeadline).toBe(v.deadline);
            expect(v.observed[0].deadlineAtMs).toBe(v.deadline);
          },
        );
      }
  for (const api of ['openai-completions', 'anthropic-messages'] as const)
    for (const hostCap of caps)
      it.each(['cancel', 'equal-cancel'] as const)(
        `${api} keeps worker cancellation priority mode=%s cap=${hostCap}`,
        async (mode) => {
          const v = await exercise({
            api,
            hostCap,
            point: 'payload-first',
            mode,
            sdk: true,
          });
          expect(
            v.visited,
            JSON.stringify({
              modelError: v.modelError,
              workerError: v.workerError,
              phases: v.workerPhases.map((x) => x.phase),
            }),
          ).toBe(1);
          expect(v.fetchDates).toHaveLength(0);
          expect(v.modelReceipts).toBe(0);
          expect(v.terminal.state).toBe('cancelled');
          expect(v.cancellationCalls).toBe(1);
          expect(v.workerError).toBe(
            mode === 'equal-cancel'
              ? 'MODEL_DEADLINE_EXCEEDED'
              : 'MODEL_CANCELLED',
          );
        },
      );
});
