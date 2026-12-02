import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Ajv } from 'ajv';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import {
  commandError,
  validateEnvelope,
  MethodRegistry,
} from '../../services/host/src/ipc/methods.js';
import { serve } from '../../services/host/src/ipc/server.js';
import { snapshotAnalysisSource } from '../../services/host/src/analysis/service.js';
import { MODEL_BUDGET_POLICY } from '@pdf-of-view/contracts/model-security';
import { analysisLibrary } from './storage-fixture.js';
import { candidate, modelConfig, receipt } from './accounted-model-fixtures.js';

// Fake transport/credentials only: real JSONL -> commandError -> registry -> JobRunner
// -> AnalysisService -> ModelService -> controlled child. No native/system/network calls.
const controlled = vi.hoisted(() => ({
  spawn: vi.fn(),
  storeModes: [] as string[],
}));
vi.mock('node:child_process', async (load) => ({
  ...(await load<typeof import('node:child_process')>()),
  spawn: controlled.spawn,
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
        controlled.storeModes.push(options.mode);
        if (options.mode !== 'memory')
          throw Error('TEST_FORBIDS_SYSTEM_CREDENTIAL_OPERATION');
        return original.createCredentialStore(options);
      },
    };
  },
);
beforeEach(() => {
  controlled.spawn.mockReset();
  controlled.storeModes.length = 0;
});
const require = createRequire(import.meta.url);
const schema = JSON.parse(
  readFileSync(
    require.resolve('@pdf-of-view/contracts/schema/commands'),
    'utf8',
  ),
);
const schemaCheck = new Ajv({
  strict: true,
  allErrors: true,
  ownProperties: true,
}).compile(schema);
const id = '11111111-1111-4111-8111-111111111111';
const maxima = {
  timeoutMs: 300000,
  maxRequests: 32,
  maxOutputTokens: 8192,
  maxTotalTokens: 2097152,
  maxToolCalls: 64,
};
const connectionDefaults = {
  timeoutMs: 45000,
  maxRequests: 3,
  maxOutputTokens: 256,
  maxTotalTokens: 65536,
  maxToolCalls: 16,
};
type Method = 'analysis.start' | 'connection.test';
function command(
  method: Method,
  budget?: unknown,
  extra: Record<string, unknown> = {},
) {
  return {
    protocolVersion: '1',
    type: 'command',
    method,
    requestId: 'r5-budget',
    payload: {
      config: modelConfig,
      credentialMode: 'memory',
      idempotencyKey: 'r5-budget-owned',
      ...(method === 'analysis.start' ? { documentVersionId: id } : {}),
      ...(budget === undefined
        ? {}
        : { [method === 'analysis.start' ? 'budget' : 'limits']: budget }),
      ...extra,
    },
  };
}
function check(value: unknown, valid: boolean) {
  // These are the real public artifacts and server pre-dispatch validator, not the internal validator.
  const actual = {
    host: commandError(value),
    command: schemaCheck(value),
    envelope: validateEnvelope(value),
  };
  expect(actual).toEqual({
    host: valid
      ? null
      : expect.objectContaining({
          error: expect.objectContaining({ code: 'INVALID_PAYLOAD' }),
        }),
    command: valid,
    envelope: valid,
  });
}
for (const method of ['analysis.start', 'connection.test'] as const) {
  const defaults =
    method === 'analysis.start'
      ? MODEL_BUDGET_POLICY.analysisDefaults
      : connectionDefaults;
  const limits: Record<string, number> = {
    ...maxima,
    ...(method === 'analysis.start' ? { maxAttempts: 3 } : {}),
  };
  describe(`R5 public IPC1 ${method} budget contract`, () => {
    it('keeps omitted and empty optional budgets valid without mutation', () => {
      for (const budget of [undefined, {}]) {
        const c = command(method, budget),
          before = JSON.stringify(c);
        check(c, true);
        expect(JSON.stringify(c)).toBe(before);
      }
    });
    it('accepts explicitly supplied approved defaults', () =>
      check(command(method, defaults), true));
    it('accepts the combined approved maxima, including the optional cost cap', () =>
      check(command(method, { ...limits, maxCostUsd: 100 }), true));
    it.each(Object.entries(limits))(
      'accepts %s minimum, explicit default and maximum',
      (field, max) => {
        for (const value of [1, (defaults as any)[field], max])
          check(command(method, { [field]: value }), true);
      },
    );
    it.each(Object.entries(limits))(
      'rejects %s overflow, zero, negative, fraction and wrong JSON types',
      (field, max) => {
        for (const value of [max + 1, 0, -1, 1.5, '1', null, true, {}, []])
          check(command(method, { [field]: value }), false);
      },
    );
    it('preserves finite numeric cost0..100 and strict unknown-field rejection', () => {
      for (const value of [0, 0.25, 100])
        check(command(method, { maxCostUsd: value }), true);
      for (const value of [-0.01, 100.01, '1', null, true, {}])
        check(command(method, { maxCostUsd: value }), false);
      check(command(method, { permission: true }), false);
      check(command(method, {}, { apiKey: 'not-a-real-key' }), false);
      for (const value of [null, [], 'budget', 1, false])
        check(command(method, value), false);
    });
    it('keeps public maxima aligned with the shared approved policy without changing IPC1', () => {
      expect(MODEL_BUDGET_POLICY.maxima).toEqual(maxima);
      const entry = schema.oneOf.find(
        (x: any) => x.properties.method.const === method,
      );
      const spec =
        entry.properties.payload.properties[
          method === 'analysis.start' ? 'budget' : 'limits'
        ];
      expect(spec.additionalProperties).toBe(false);
      expect(Object.keys(spec.properties).sort()).toEqual(
        [...Object.keys(limits), 'maxCostUsd'].sort(),
      );
      for (const [key, max] of Object.entries(limits))
        expect(spec.properties[key]).toEqual({
          type: 'integer',
          minimum: 1,
          maximum: max,
        });
      const c = command(method);
      (c as any).protocolVersion = '2';
      expect(commandError(c)).toMatchObject({
        error: { code: 'UNSUPPORTED_PROTOCOL_VERSION' },
      });
      expect(schemaCheck(c)).toBe(false);
      expect(validateEnvelope(c)).toBe(false);
    });
  });
}

function channel(registry: MethodRegistry) {
  const input = new PassThrough(),
    output = new PassThrough(),
    frames: any[] = [];
  const waiters = new Set<(frame: any) => void>();
  let pending = '',
    sequence = 0;
  output.on('data', (bytes) => {
    pending += bytes.toString('utf8');
    let end: number;
    while ((end = pending.indexOf('\n')) >= 0) {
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
  const wait = (predicate: (v: any) => boolean) => {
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
    async send(value: any) {
      const requestId = 'owned-r5-' + ++sequence;
      input.write(JSON.stringify({ ...value, requestId }) + '\n');
      return wait(
        (v) =>
          v.requestId === requestId &&
          ['accepted', 'result', 'error'].includes(v.type),
      );
    },
    async close() {
      input.end();
      await done;
    },
  };
}
async function exercise(
  budget: Record<string, number> | undefined,
  options: { method?: Method; hostCap?: number; boundary?: string } = {},
) {
  const f = await analysisLibrary(),
    registry = new MethodRegistry(f.db, { jobTimeoutMs: options.hostCap });
  const ipc = channel(registry),
    source = snapshotAnalysisSource(f.db, f.documentVersionId);
  const base = Date.now();
  let now = base;
  const clock = vi.spyOn(Date, 'now').mockImplementation(() => now);
  const analyze = vi.spyOn(registry.analysis!, 'run');
  const observed: { limits: any; deadlineAtMs?: number; scope?: any }[] = [];
  let submissionReplies = 0,
    closes = 0;
  controlled.spawn.mockImplementation(() => {
    const child: any = new EventEmitter();
    child.pid = 9876;
    child.connected = true;
    child.stdout = new PassThrough();
    child.stderr = new PassThrough();
    let closing = false,
      run: any;
    const close = (code = 0) => {
      if (closing) return;
      closing = true;
      queueMicrotask(() => {
        child.connected = false;
        closes++;
        child.emit('close', code, null);
      });
    };
    const finish = () => {
      if (options.boundary === 'receipt-deadline') now = run.deadlineAtMs;
      if (options.boundary === 'connection-job-deadline')
        now = base + (options.hostCap ?? 45000);
      child.emit('message', {
        kind: 'result',
        result: receipt({ modelRequests: 1, toolCalls: run.analysis ? 1 : 0 }),
      });
      close();
    };
    child.kill = () => {
      close(1);
      return true;
    };
    child.send = (value: any, callback: any) => {
      callback?.(null);
      if (value.kind === 'abort') close(1);
      else if (value.kind === 'run') {
        run = value;
        observed.push({
          limits: value.limits,
          deadlineAtMs: value.deadlineAtMs,
          scope: value.scope,
        });
        queueMicrotask(() => {
          if (!run.analysis) {
            finish();
            return;
          }
          if (options.boundary === 'submit-deadline') now = run.deadlineAtMs;
          child.emit('message', {
            kind: 'tool',
            id: 'tool-1',
            call: {
              scope: run.scope,
              name: 'submit_analysis',
              args: { candidate: candidate(source) },
            },
          });
        });
      } else if (value.kind === 'tool-result') {
        submissionReplies++;
        queueMicrotask(finish);
      }
      return true;
    };
    queueMicrotask(() => child.emit('message', { kind: 'boot' }));
    return child;
  });
  try {
    await registry.models!.setCredential(
      modelConfig.provider,
      'owned-memory-r5-not-a-real-key',
      'memory',
    );
    const method = options.method ?? 'analysis.start';
    const reply = await ipc.send(
      command(method, budget, {
        ...(method === 'analysis.start'
          ? { documentVersionId: f.documentVersionId, force: true }
          : {}),
      }),
    );
    expect(reply.type).toBe('accepted');
    const terminal = await ipc.wait(
      (v) =>
        v.jobId === reply.jobId &&
        v.type === 'event' &&
        ['completed', 'partial', 'failed', 'cancelled'].includes(v.state),
    );
    const job = f.db.getJob(reply.jobId)!;
    const cp: any = job.checkpoint;
    const raw = f.read();
    let runs: number, cards: number;
    try {
      runs = Number(
        raw.prepare('SELECT count(*) n FROM analysis_runs').get()!.n,
      );
      cards = Number(raw.prepare('SELECT count(*) n FROM cards').get()!.n);
    } finally {
      raw.close();
    }
    const first = analyze.mock.calls[0];
    expect(ipc.frames.every(validateEnvelope)).toBe(true);
    expect(controlled.storeModes).toEqual(['memory']);
    expect(closes).toBe(1);
    return {
      terminal,
      job,
      cp,
      base,
      observed,
      submissionReplies,
      runs,
      cards,
      inputFrozen: first
        ? Object.isFrozen(first[0]) && Object.isFrozen(first[0].budget)
        : null,
      normalizedBudget: first?.[0].budget,
      executionJobId: first?.[1]?.execution?.jobId,
      executionDeadline: first?.[1]?.execution?.deadlineAtMs,
    };
  } finally {
    clock.mockRestore();
    await ipc.close();
    vi.restoreAllMocks();
    f.close();
  }
}
describe('R5 actual public JSONL budget reaches owned Job/Host/controlled worker and commit', () => {
  it.each([
    [
      'omitted defaults',
      undefined,
      { ...MODEL_BUDGET_POLICY.analysisDefaults },
    ],
    [
      'explicit defaults',
      { ...MODEL_BUDGET_POLICY.analysisDefaults },
      { ...MODEL_BUDGET_POLICY.analysisDefaults },
    ],
    [
      'explicit maxima',
      { ...maxima, maxAttempts: 3, maxCostUsd: 100 },
      { ...maxima, maxAttempts: 3, maxCostUsd: 100 },
    ],
  ] as const)(
    '%s persists one complete analysis with the same frozen policy and deadline',
    async (_label, input, expected) => {
      const value = await exercise(input);
      expect(value.terminal.state).toBe('completed');
      expect(value.runs).toBe(1);
      expect(value.cards).toBe(7);
      expect(value.inputFrozen).toBe(true);
      expect(value.normalizedBudget).toEqual(expected);
      expect(value.executionJobId).toBe(value.job.id);
      expect(value.cp.method).toBe('analysis.start');
      expect(Date.parse(value.cp.deadlineAt)).toBe(
        value.base + expected.timeoutMs,
      );
      expect(value.executionDeadline).toBe(Date.parse(value.cp.deadlineAt));
      expect(value.observed).toHaveLength(1);
      const { maxAttempts: _attempts, ...grant } = expected;
      expect(value.observed[0]!.limits).toEqual(grant);
      expect(value.observed[0]!.deadlineAtMs).toBe(value.executionDeadline);
      expect(value.submissionReplies).toBe(1);
    },
  );
  it('keeps an explicitly shorter host cap in the same job and worker', async () => {
    const v = await exercise({ ...maxima }, { hostCap: 12000 });
    expect(v.terminal.state).toBe('completed');
    expect(v.observed[0]!.limits.timeoutMs).toBe(300000);
    expect(Date.parse(v.cp.deadlineAt)).toBe(v.base + 12000);
    expect(v.observed[0]!.deadlineAtMs).toBe(v.base + 12000);
    expect(v.runs).toBe(1);
  });
  it.each([
    ['submit-deadline', undefined],
    ['receipt-deadline', undefined],
    ['submit-deadline', 12000],
    ['receipt-deadline', 12000],
  ] as const)(
    'refuses late %s with host cap=%s and publishes no run or cards',
    async (boundary, hostCap) => {
      const v = await exercise({ ...maxima }, { boundary, hostCap });
      expect(v.terminal.state).toBe('failed');
      expect(v.runs).toBe(0);
      expect(v.cards).toBe(0);
      expect(Date.parse(v.cp.deadlineAt)).toBe(v.base + (hostCap ?? 300000));
      expect(v.observed[0]!.limits.timeoutMs).toBe(300000);
      expect(v.observed[0]!.deadlineAtMs).toBe(v.base + (hostCap ?? 300000));
      expect(v.submissionReplies).toBe(boundary === 'submit-deadline' ? 0 : 1);
    },
  );
  it.each([undefined, 12000])(
    'rejects connection completion at its original Job deadline; host cap=%s',
    async (hostCap) => {
      const v = await exercise(
        { ...maxima },
        {
          method: 'connection.test',
          hostCap,
          boundary: 'connection-job-deadline',
        },
      );
      expect(v.observed[0]!.limits.timeoutMs).toBe(300000);
      expect(Date.parse(v.cp.deadlineAt)).toBe(v.base + (hostCap ?? 45000));
      expect(v.terminal.state).toBe('failed');
      expect(v.runs).toBe(0);
      expect(v.cards).toBe(0);
    },
  );
  it.each([undefined, 12000])(
    'does not extend connection Job deadlines when model limits allow300000; host cap=%s',
    async (hostCap) => {
      const v = await exercise(
        { ...maxima },
        { method: 'connection.test', hostCap },
      );
      expect(v.terminal.state).toBe('completed');
      expect(v.observed[0]!.limits).toEqual(maxima);
      expect(Date.parse(v.cp.deadlineAt)).toBe(v.base + (hostCap ?? 45000));
      expect(v.runs).toBe(0);
    },
  );
  it.each(['analysis.start', 'connection.test'] as const)(
    'rejects invalid %s budgets before dispatch, credential access or worker creation',
    async (method) => {
      const f = await analysisLibrary(),
        registry = new MethodRegistry(f.db),
        ipc = channel(registry);
      const dispatch = vi.spyOn(registry, 'dispatch');
      try {
        for (const bad of [
          { maxToolCalls: 65 },
          { maxRequests: 33 },
          { maxOutputTokens: 8193 },
          { maxTotalTokens: 2097153 },
          { timeoutMs: 300001 },
          { maxCostUsd: 101 },
          { permission: true },
        ]) {
          const reply = await ipc.send(
            command(method, bad, {
              credentialMode: 'system',
              ...(method === 'analysis.start'
                ? { documentVersionId: f.documentVersionId }
                : {}),
            }),
          );
          expect(reply).toMatchObject({
            type: 'error',
            error: { code: 'INVALID_PAYLOAD' },
          });
        }
        expect(dispatch).not.toHaveBeenCalled();
        expect(controlled.spawn).not.toHaveBeenCalled();
        expect(controlled.storeModes).toEqual([]);
        const raw = f.read();
        try {
          expect(raw.prepare('SELECT count(*) n FROM jobs').get()!.n).toBe(0);
        } finally {
          raw.close();
        }
      } finally {
        await ipc.close();
        vi.restoreAllMocks();
        f.close();
      }
    },
  );
});
