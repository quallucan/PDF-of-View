import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ModelService } from '../../services/host/src/models/model-service.js';
import { runModelSession } from '../../services/agent-worker/src/pi-adapter.js';
const mocks = vi.hoisted(() => ({ spawn: vi.fn() }));
vi.mock('node:child_process', async (importOriginal) => ({
  ...(await importOriginal<typeof import('node:child_process')>()),
  spawn: mocks.spawn,
}));
const config = {
  provider: 'r5-dispatch-fixture',
  model: 'fixture-model',
  api: 'openai-completions' as const,
  baseUrl: 'https://dispatch.invalid/v1',
  contextWindow: 32768,
};
const fakeKey = 'owned-r5-memory-fixture-not-real';
const cleanup: (() => unknown | Promise<unknown>)[] = [];
let child: any, sent: Record<string, any>[], beforeBootError: boolean;
beforeEach(() => {
  sent = [];
  beforeBootError = false;
  mocks.spawn.mockReset();
  mocks.spawn.mockImplementation(() => {
    child = new EventEmitter();
    child.pid = 4567;
    child.connected = true;
    child.stdout = new PassThrough();
    child.stderr = new PassThrough();
    let closing = false;
    const close = (code = 0, signal: string | null = null) => {
      if (closing) return;
      closing = true;
      queueMicrotask(() => {
        child.connected = false;
        child.emit('close', code, signal);
      });
    };
    child.kill = vi.fn((signal: string) => {
      close(1, signal);
      return true;
    });
    child.send = (
      value: Record<string, any>,
      callback: (error: null) => void,
    ) => {
      sent.push(value);
      callback?.(null);
      if (value.kind === 'abort') close();
      else if (value.kind === 'run')
        queueMicrotask(() => {
          if (closing) return;
          child.emit('message', {
            kind: 'result',
            result: {
              status: 'completed',
              settled: true,
              sdkVersion: '1.4.0',
              provider: config.provider,
              model: config.model,
              api: config.api,
              modelRequests: 1,
              toolCalls: 0,
            },
          });
          close();
        });
      return true;
    };
    queueMicrotask(() => {
      if (beforeBootError) {
        child.emit('error', Error('controlled child error'));
        close(1);
      }
      child.emit('message', { kind: 'boot' });
    });
    return child;
  });
});
afterEach(async () => {
  while (cleanup.length) await cleanup.pop()!();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
const runCount = () => sent.filter((x) => x.kind === 'run').length;
const phasesOnly = (events: any[]) => events.map((e) => e.phase);
describe('B09 R5 host boot diagnostic reentrancy, controlled child and memory fake credential only', () => {
  it.each([
    'cancel',
    'close',
    'equal',
    'past',
    'child-error',
    'equal-and-cancel',
  ])(
    'does not send a key-bearing run after boot sink %s and preserves terminal priority',
    async (mode) => {
      const base = Date.now(),
        deadline = base + 15000;
      let now = base;
      vi.spyOn(Date, 'now').mockImplementation(() => now);
      const controller = new AbortController(),
        models = new ModelService(),
        phases: any[] = [];
      cleanup.push(() => models.close());
      await models.setCredential(config.provider, fakeKey, 'memory');
      let closed: Promise<void> | undefined;
      const error = await models
        .connectionTest(
          { config, credentialMode: 'memory', limits: { timeoutMs: 15000 } },
          {
            signal: controller.signal,
            deadlineAtMs: deadline,
            onDiagnostic: (event) => {
              phases.push(event);
              if (event.origin !== 'host' || event.phase !== 'worker-boot')
                return;
              if (mode === 'equal' || mode === 'equal-and-cancel')
                now = deadline;
              if (mode === 'past') now = deadline + 1;
              if (mode === 'cancel' || mode === 'equal-and-cancel')
                controller.abort();
              if (mode === 'close') closed = models.close();
              if (mode === 'child-error') {
                child.emit('error', Error('controlled first child failure'));
                queueMicrotask(() => child.emit('close', 1, null));
              }
            },
          },
        )
        .then(
          () => ({ code: 'UNEXPECTED_RECEIPT' }),
          (e) => e,
        );
      if (closed) await closed;
      expect(mocks.spawn).toHaveBeenCalledTimes(1);
      expect(runCount()).toBe(0);
      expect(phasesOnly(phases)).not.toContain('run-sent');
      expect(error.code).toBe(
        ['equal', 'past', 'equal-and-cancel'].includes(mode)
          ? 'MODEL_DEADLINE_EXCEEDED'
          : mode === 'child-error'
            ? 'MODEL_WORKER_FAILED'
            : 'MODEL_CANCELLED',
      );
      expect(phasesOnly(phases)).toContain('worker-close');
      expect(JSON.stringify(phases)).not.toContain(fakeKey);
    },
  );
  it.each(['disabled', 'enabled', 'throw', 'reject'])(
    'keeps one successful dispatch with %s observation',
    async (mode) => {
      const models = new ModelService(),
        rows: any[] = [];
      cleanup.push(() => models.close());
      await models.setCredential(config.provider, fakeKey, 'memory');
      const r = await models.connectionTest(
        { config, credentialMode: 'memory', limits: { timeoutMs: 15000 } },
        mode === 'disabled'
          ? {}
          : {
              onDiagnostic: (e) => {
                rows.push(e);
                if (e.phase === 'worker-boot' && mode === 'throw')
                  throw Error('private sink failure');
                if (e.phase === 'worker-boot' && mode === 'reject')
                  return Promise.reject(Error('private rejected sink'));
              },
            },
      );
      expect(r.settled).toBe(true);
      expect(r.workerExited).toBe(true);
      expect(runCount()).toBe(1);
      expect(mocks.spawn.mock.calls[0]![2].shell).toBe(false);
      expect(mocks.spawn.mock.calls[0]![2].env.PATH).toBe('');
      if (mode !== 'disabled') expect(phasesOnly(rows)).toContain('run-sent');
    },
  );
  it.each(['cancelled', 'expired'])(
    'does not spawn when already %s',
    async (mode) => {
      const models = new ModelService(),
        controller = new AbortController();
      cleanup.push(() => models.close());
      await models.setCredential(config.provider, fakeKey, 'memory');
      if (mode === 'cancelled') controller.abort();
      await expect(
        models.connectionTest(
          { config, credentialMode: 'memory' },
          {
            signal: controller.signal,
            ...(mode === 'expired' ? { deadlineAtMs: Date.now() - 1 } : {}),
            onDiagnostic: () => {},
          },
        ),
      ).rejects.toMatchObject({
        code:
          mode === 'cancelled' ? 'MODEL_CANCELLED' : 'MODEL_DEADLINE_EXCEEDED',
      });
      expect(mocks.spawn).not.toHaveBeenCalled();
    },
  );
  it('preserves an earlier child failure without invoking a later boot sink', async () => {
    beforeBootError = true;
    const models = new ModelService(),
      rows: any[] = [];
    cleanup.push(() => models.close());
    await models.setCredential(config.provider, fakeKey, 'memory');
    await expect(
      models.connectionTest(
        { config, credentialMode: 'memory' },
        { onDiagnostic: (e) => rows.push(e) },
      ),
    ).rejects.toMatchObject({ code: 'MODEL_WORKER_FAILED' });
    expect(runCount()).toBe(0);
    expect(phasesOnly(rows)).not.toContain('worker-boot');
  });
});
function response() {
  const nl = String.fromCharCode(10),
    chunk = (choices: unknown) =>
      'data: ' +
      JSON.stringify({
        id: 'r5-id',
        object: 'chat.completion.chunk',
        model: config.model,
        choices,
      }) +
      nl +
      nl;
  return new Response(
    chunk([
      {
        index: 0,
        delta: { role: 'assistant', content: 'connected' },
        finish_reason: null,
      },
    ]) +
      chunk([{ index: 0, delta: {}, finish_reason: 'stop' }]) +
      'data: [DONE]' +
      nl +
      nl,
    { headers: { 'content-type': 'text/event-stream' } },
  );
}
async function worker(options: Record<string, unknown> = {}) {
  const cwd = mkdtempSync(join(tmpdir(), 'pov-r5-dispatch '));
  cleanup.push(() => rmSync(cwd, { recursive: true, force: true }));
  return runModelSession(
    {
      config,
      apiKey: fakeKey,
      limits: { timeoutMs: 15000, maxOutputTokens: 256 },
    },
    { cwd, ...options },
  );
}
describe('B09 R5 actual lockedSDK dispatch boundary, counted fake fetch with controlled clock and no network', () => {
  it.each(['cancel', 'equal', 'past'])(
    'never calls fetch after a fetch-start sink has already made it %s',
    async (mode) => {
      const base = Date.now(),
        deadline = base + 15000;
      let now = base,
        forbidden = 0,
        calls = 0,
        seen = -1;
      vi.spyOn(Date, 'now').mockImplementation(() => now);
      const controller = new AbortController(),
        rows: any[] = [];
      vi.stubGlobal('fetch', async () => {
        calls++;
        if (controller.signal.aborted || Date.now() >= deadline) forbidden++;
        return response();
      });
      const e = await worker({
        signal: controller.signal,
        deadlineAtMs: deadline,
        onDiagnostic: (v: any) => {
          rows.push(v);
          if (v.phase === 'fetch-start') {
            seen = calls;
            if (mode === 'cancel') controller.abort();
            else now = deadline + (mode === 'past' ? 1 : 0);
          }
        },
      }).then(
        () => ({ code: 'UNEXPECTED_RECEIPT' }),
        (e) => e,
      );
      expect(forbidden).toBe(0);
      expect(seen).toBe(1);
      expect(calls).toBe(1);
      expect(e.code).toBe(
        mode === 'cancel' ? 'MODEL_CANCELLED' : 'MODEL_DEADLINE_EXCEEDED',
      );
      expect(phasesOnly(rows)).not.toContain('settled');
    },
  );
  it.each(['enabled', 'throw', 'reject'])(
    'emits fetch-start only after a compliant invocation has started with %s sink',
    async (mode) => {
      let calls = 0,
        observed = -1;
      vi.stubGlobal('fetch', async () => {
        calls++;
        return response();
      });
      const r = await worker({
        onDiagnostic: (v: any) => {
          if (v.phase !== 'fetch-start') return;
          observed = calls;
          if (mode === 'throw') throw Error('private sink error');
          if (mode === 'reject')
            return Promise.reject(Error('private sink error'));
        },
      });
      expect(r.settled).toBe(true);
      expect(calls).toBe(1);
      expect(observed).toBe(1);
    },
  );
  it.each(['cancel', 'equal', 'past'])(
    'makes zero fetch calls if a payload-ready sink makes the pre-dispatch lease %s',
    async (mode) => {
      const base = Date.now(),
        deadline = base + 15000;
      let now = base;
      vi.spyOn(Date, 'now').mockImplementation(() => now);
      const controller = new AbortController(),
        fetch = vi.fn(async () => response()),
        rows: any[] = [];
      vi.stubGlobal('fetch', fetch);
      const e = await worker({
        signal: controller.signal,
        deadlineAtMs: deadline,
        onDiagnostic: (v: any) => {
          rows.push(v);
          if (v.phase === 'payload-ready') {
            if (mode === 'cancel') controller.abort();
            else now = deadline + (mode === 'past' ? 1 : 0);
          }
        },
      }).then(
        () => ({ code: 'UNEXPECTED_RECEIPT' }),
        (e) => e,
      );
      expect(fetch).not.toHaveBeenCalled();
      expect(e.code).toBe(
        mode === 'cancel' ? 'MODEL_CANCELLED' : 'MODEL_DEADLINE_EXCEEDED',
      );
      expect(phasesOnly(rows)).not.toContain('fetch-start');
      expect(phasesOnly(rows)).not.toContain('settled');
    },
  );
  it.each(['cancelled', 'expired'])(
    'does not dispatch a fetch when already %s',
    async (mode) => {
      const controller = new AbortController(),
        fetch = vi.fn(async () => response());
      vi.stubGlobal('fetch', fetch);
      if (mode === 'cancelled') controller.abort();
      await expect(
        worker({
          signal: controller.signal,
          ...(mode === 'expired' ? { deadlineAtMs: Date.now() - 1 } : {}),
          onDiagnostic: () => {},
        }),
      ).rejects.toMatchObject({
        code:
          mode === 'cancelled' ? 'MODEL_CANCELLED' : 'MODEL_DEADLINE_EXCEEDED',
      });
      expect(fetch).not.toHaveBeenCalled();
    },
  );
  it('preserves ordinary successful dispatch without diagnostics', async () => {
    const f = vi.fn(async () => response());
    vi.stubGlobal('fetch', f);
    expect((await worker()).settled).toBe(true);
    expect(f).toHaveBeenCalledTimes(1);
  });
  it('preserves the native synchronous fetch error classification without success', async () => {
    const f = vi.fn(() => {
      throw Error('private network error');
    });
    vi.stubGlobal('fetch', f);
    await expect(worker({ onDiagnostic: () => {} })).rejects.toMatchObject({
      code: 'MODEL_NETWORK_ERROR',
    });
    expect(f).toHaveBeenCalledTimes(1);
  });
});
