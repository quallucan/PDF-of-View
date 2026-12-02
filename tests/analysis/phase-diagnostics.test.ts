import { describe, it, expect, afterEach } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { collectorWrapper } from './collector-wrapper.js';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:http';
import { listenForFetch } from '../agent/fetch-server.js';
import * as security from '@pdf-of-view/contracts/model-security';
import { runModelSession } from '../../services/agent-worker/src/pi-adapter.js';
import { ModelService } from '../../services/host/src/models/model-service.js';
import { captureModelFailureDiagnostic } from '../../tools/b09-analysis-check.mjs';
const api = security as unknown as Record<string, any>;
const normalize = (v: unknown) =>
  api.normalizeModelPhaseDiagnostic?.(v) ?? null;
const event = (patch: Record<string, unknown> = {}) => ({
  schemaVersion: 1,
  origin: 'worker',
  sequence: 1,
  elapsedMs: 0,
  phase: 'fetch-start',
  requestIndex: 1,
  ...patch,
});
const cleanups: (() => unknown | Promise<unknown>)[] = [];
afterEach(async () => {
  while (cleanups.length) await cleanups.pop()!();
});
describe('B09 fixed non-content phase diagnostic contract', () => {
  it('clones/freezes a valid stage without accepting arbitrary strings', () => {
    const raw = event(),
      d = normalize(raw);
    expect(d).toEqual(raw);
    expect(d).not.toBe(raw);
    expect(Object.isFrozen(d)).toBe(true);
    raw.phase = 'private body';
    expect(d.phase).toBe('fetch-start');
  });
  it('preserves actual close metadata only on host worker-close', () => {
    const d = event({
      origin: 'host',
      phase: 'worker-close',
      requestIndex: 0,
      exitCode: 1,
      exitSignal: null,
    });
    expect(normalize(d)).toEqual(d);
    expect(normalize({ ...d, exitSignal: 'SIGKILL' })?.exitSignal).toBe(
      'SIGKILL',
    );
  });
  it.each([
    { body: 'private text' },
    { apiKey: 'private key' },
    { schemaVersion: 2 },
    { origin: 'provider-url' },
    { phase: 'user tool body' },
    { origin: 'host' },
    { sequence: 0 },
    { sequence: 65 },
    { elapsedMs: NaN },
    { elapsedMs: -1 },
    { elapsedMs: 0.2 },
    { elapsedMs: 86400001 },
    { requestIndex: 34 },
    { requestIndex: -1 },
    { exitCode: 0, exitSignal: null },
  ])('rejects unsafe shape %j', (patch) => {
    expect(normalize(event(patch))).toBeNull();
  });
  it('does not invoke getters, proxy traps or inherited properties', () => {
    let calls = 0;
    const d = Object.defineProperty(event(), 'phase', {
      get() {
        calls++;
        throw Error('PRIVATE');
      },
    });
    expect(() => normalize(d)).not.toThrow();
    expect(normalize(d)).toBeNull();
    expect(calls).toBe(0);
    expect(normalize(Object.create(event()))).toBeNull();
    const proxy = new Proxy(
      {},
      {
        getPrototypeOf() {
          throw Error('PRIVATE');
        },
      },
    );
    expect(() => normalize(proxy)).not.toThrow();
    expect(normalize(proxy)).toBeNull();
  });
  it('rejects non-string enums before any coercion hooks can run', () => {
    let calls = 0;
    const origin = {
      [Symbol.toPrimitive]() {
        calls++;
        throw Error('PRIVATE');
      },
    };
    expect(normalize(event({ origin }))).toBeNull();
    expect(calls).toBe(0);
  });
  it('requires the final64th slot to explicitly mark truncation', () => {
    expect(normalize(event({ sequence: 64 }))).toBeNull();
    expect(
      normalize(
        event({ sequence: 64, phase: 'trace-truncated', requestIndex: 0 }),
      ),
    ).not.toBeNull();
  });
  it('emits at most64 ordered monotonic events with explicit truncation, never raw input', () => {
    const rows: any[] = [],
      emit = api.createModelPhaseEmitter?.('worker', (v: any) => rows.push(v));
    for (let i = 0; i < 1000; i++) emit?.('fetch-start', 1);
    expect(rows).toHaveLength(64);
    expect(rows[63].phase).toBe('trace-truncated');
    expect(rows.map((x) => x.sequence)).toEqual(
      Array.from({ length: 64 }, (_, i) => i + 1),
    );
    expect(
      rows.every(
        (x) =>
          Number.isSafeInteger(x.elapsedMs) && x.elapsedMs >= 0 && normalize(x),
      ),
    ).toBe(true);
  });
  it('isolates throwing and rejecting sinks without unhandled rejection', async () => {
    for (const sink of [
      () => {
        throw Error('PRIVATE');
      },
      async () => {
        throw Error('PRIVATE');
      },
    ]) {
      const emit = api.createModelPhaseEmitter?.('worker', sink);
      expect(typeof emit).toBe('function');
      expect(() => emit?.('runtime-start')).not.toThrow();
    }
    await new Promise((resolve) => setImmediate(resolve));
  });
});
const modelConfig = {
  provider: 'phase-fixture',
  model: 'fixture-model',
  api: 'openai-completions' as const,
  baseUrl: 'https://phase.invalid/v1',
  contextWindow: 32768,
};
function sse() {
  const nl = String.fromCharCode(10);
  return new Response(
    'data: ' +
      JSON.stringify({
        id: 'phase-id',
        object: 'chat.completion.chunk',
        model: 'fixture-model',
        created: 1,
        choices: [
          {
            index: 0,
            delta: { role: 'assistant', content: 'connected' },
            finish_reason: null,
          },
        ],
      }) +
      nl +
      nl +
      'data: ' +
      JSON.stringify({
        id: 'phase-id',
        object: 'chat.completion.chunk',
        model: 'fixture-model',
        choices: [{ index: 0, delta: {}, finish_reason: 'stop' }],
      }) +
      nl +
      nl +
      'data: [DONE]' +
      nl +
      nl,
    { headers: { 'content-type': 'text/event-stream' } },
  );
}
async function runWorker(
  options: Record<string, unknown> = {},
  timeoutMs = 15000,
) {
  const cwd = mkdtempSync(join(tmpdir(), 'pov-phase-test '));
  cleanups.push(() => rmSync(cwd, { recursive: true, force: true }));
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async (resource) => {
    if (timeoutMs !== 1) return sse();
    const request =
      resource instanceof Request ? resource : new Request(resource);
    return await new Promise<Response>((_resolve, reject) => {
      if (request.signal.aborted)
        reject(new DOMException('offline cancelled', 'AbortError'));
      else
        request.signal.addEventListener(
          'abort',
          () => reject(new DOMException('offline cancelled', 'AbortError')),
          { once: true },
        );
    });
  };
  try {
    return await runModelSession(
      {
        config: modelConfig,
        apiKey: 'owned-phase-fake-key-not-real',
        limits: { timeoutMs, maxOutputTokens: 256 },
      },
      { cwd, ...options } as any,
    );
  } finally {
    globalThis.fetch = previousFetch;
  }
}
describe('actual lockedSDK worker phase milestones without content', () => {
  it('records SDK/session/payload/fetch/headers/first-byte/settled in order', async () => {
    const fetch = globalThis.fetch,
      rows: any[] = [];
    globalThis.fetch = async () => sse();
    cleanups.push(() => {
      globalThis.fetch = fetch;
    });
    const receipt = await runWorker({ onDiagnostic: (v: any) => rows.push(v) });
    expect(receipt.settled).toBe(true);
    const phases = rows.map((x) => x.phase);
    for (const phase of [
      'run-start',
      'runtime-start',
      'session-ready',
      'payload-ready',
      'fetch-start',
      'response-headers',
      'response-first-byte',
      'settled',
    ])
      expect(phases).toContain(phase);
    expect(phases.indexOf('session-ready')).toBeLessThan(
      phases.indexOf('fetch-start'),
    );
    expect(phases.indexOf('response-headers')).toBeLessThan(
      phases.indexOf('response-first-byte'),
    );
    expect(rows.every((x) => normalize(x))).toBe(true);
    expect(JSON.stringify(rows)).not.toMatch(
      /connected|phase\.invalid|owned-phase-fake-key/,
    );
  });
  it('distinguishes relative timeout without inventing output token exhaustion', async () => {
    const rows: any[] = [];
    await expect(
      runWorker({ onDiagnostic: (v: any) => rows.push(v) }, 1),
    ).rejects.toMatchObject({ code: 'MODEL_TIMEOUT' });
    expect(rows.map((x) => x.phase)).toContain('relative-deadline');
    expect(rows.every((x) => normalize(x))).toBe(true);
  });
  it.each(['absolute', 'cancelled'])(
    'keeps %s deadline classification and original safe error',
    async (mode) => {
      const controller = new AbortController(),
        rows: any[] = [];
      if (mode === 'cancelled') controller.abort();
      await expect(
        runWorker({
          signal: controller.signal,
          ...(mode === 'absolute' ? { deadlineAtMs: Date.now() - 1 } : {}),
          onDiagnostic: (v: any) => rows.push(v),
        }),
      ).rejects.toMatchObject({
        code:
          mode === 'absolute' ? 'MODEL_DEADLINE_EXCEEDED' : 'MODEL_CANCELLED',
      });
      expect(rows.map((x) => x.phase)).toContain(
        mode === 'absolute' ? 'absolute-deadline' : 'cancelled',
      );
    },
  );
});
describe('actual host/private worker phase channel, memory fake credential and loopback only', () => {
  it.each([false, true])(
    'preserves success and closes actual worker with throwing sink=%s',
    async (throwing) => {
      const server = createServer(async (req, res) => {
        for await (const _ of req) {
          /* consume only fake request */
        }
        const r = sse();
        res.writeHead(200, { 'content-type': 'text/event-stream' });
        res.end(await r.text());
      });
      const address = await listenForFetch(server);
      cleanups.push(() => {
        server.closeAllConnections();
        return new Promise<void>((resolve) => server.close(() => resolve()));
      });
      const models = new ModelService(),
        rows: any[] = [];
      cleanups.push(() => models.close());
      await models.setCredential(
        'phase-fixture',
        'owned-phase-fake-key-not-real',
        'memory',
      );
      const receipt = await models.connectionTest(
        {
          config: {
            ...modelConfig,
            baseUrl: 'http://127.0.0.1:' + address.port + '/v1',
            allowInsecureLocal: true,
          },
          credentialMode: 'memory',
          limits: { timeoutMs: 15000 },
        },
        {
          onDiagnostic: (v: any) => {
            rows.push(v);
            if (throwing) throw Error('PRIVATE');
          },
        } as any,
      );
      expect(receipt.settled).toBe(true);
      expect(receipt.workerExited).toBe(true);
      expect(
        rows.some(
          (x) =>
            x.origin === 'host' &&
            x.phase === 'worker-close' &&
            x.exitCode === 0,
        ),
      ).toBe(true);
      expect(
        rows.some(
          (x) => x.origin === 'worker' && x.phase === 'response-first-byte',
        ),
      ).toBe(true);
      expect(rows.every((x) => normalize(x))).toBe(true);
      expect(JSON.stringify(rows)).not.toContain('owned-phase-fake-key');
    },
  );
});
describe('bounded independent phase recorder', () => {
  it('includes only normalized per-origin monotonic phases and rejects disorder or content', () => {
    const rows = [
      event(),
      event({ sequence: 2, elapsedMs: 1, phase: 'response-headers' }),
      event({ sequence: 1, elapsedMs: 0, phase: 'response-first-byte' }),
      event({ body: 'PRIVATE' }),
    ];
    const r = (captureModelFailureDiagnostic as any)(
      new security.ModelBoundaryError('MODEL_TIMEOUT'),
      [],
      rows,
    );
    expect(r.phases).toHaveLength(2);
    expect(r.phasesRejected).toBe(2);
    expect(JSON.stringify(r)).not.toContain('PRIVATE');
    expect(r.notSuccessfulAnalysisOrFinancialReceipt).toBe(true);
  });
  it('does not invoke array element or length getters while recording phases', () => {
    let calls = 0;
    const values = [event()];
    Object.defineProperty(values, '0', {
      get() {
        calls++;
        throw Error('PRIVATE');
      },
    });
    expect(() =>
      (captureModelFailureDiagnostic as any)(
        new security.ModelBoundaryError('MODEL_TIMEOUT'),
        [],
        values,
      ),
    ).not.toThrow();
    const proxy = new Proxy([event()], {
      get(target, property, receiver) {
        if (property === 'length') {
          calls++;
          throw Error('PRIVATE');
        }
        return Reflect.get(target, property, receiver);
      },
    });
    expect(() =>
      (captureModelFailureDiagnostic as any)(
        new security.ModelBoundaryError('MODEL_TIMEOUT'),
        [],
        proxy,
      ),
    ).not.toThrow();
    expect(calls).toBe(0);
  });
  it('makes truncation explicit, retaining finite metadata only', () => {
    const rows = Array.from({ length: 200 }, (_, i) =>
      event({
        origin: i < 64 ? 'host' : 'worker',
        phase: i < 64 ? 'worker-boot' : 'fetch-start',
        sequence: (i % 64) + 1,
      }),
    );
    const r = (captureModelFailureDiagnostic as any)(
      new security.ModelBoundaryError('MODEL_TIMEOUT'),
      [],
      rows,
    );
    expect(r.phases).toBeDefined();
    expect(r.phases.length).toBeLessThanOrEqual(128);
    expect(r.phasesTruncated).toBe(true);
  });
  it('preserves the old two-argument failure record and always seals phases in current collector finally', async () => {
    const old = captureModelFailureDiagnostic(
      new security.ModelBoundaryError('MODEL_TIMEOUT'),
      [],
    );
    expect(Object.hasOwn(old, 'phases')).toBe(false);
    const failure = new security.ModelBoundaryError('MODEL_TIMEOUT');
    const w = collectorWrapper({
      analyzeCandidate: async (_input: unknown, options: any) => {
        options.onDiagnostic(event());
        throw failure;
      },
    });
    await expect(w.wrapped.analyzeCandidate({}, {})).rejects.toBe(failure);
    expect(
      w.saved.get('cases/owned/attempts/1/phase-diagnostics.json'),
    ).toMatchObject({
      kind: 'pov-model-phase-trace-v1',
      separateMonotonicOrigins: true,
      phases: [event()],
      phasesRejected: 0,
      phasesTruncated: false,
    });
    expect(w.receipts).toEqual([]);
  });
});
