import { describe, it, expect, vi } from 'vitest';
import * as security from '../../packages/contracts/src/model-security.mjs';
import { AnalysisBudget } from '../../services/host/src/analysis/budget.js';
import {
  ModelCredentialError,
  CredentialBroker,
} from '../../services/host/src/models/credential-broker.js';
import { captureModelFailureDiagnostic } from '../../tools/b09-analysis-check.mjs';
import { receipt } from './fixtures.js';
const S = security as any;
const config = {
  provider: 'd3-fixture',
  model: 'fixture',
  api: 'openai-completions',
  baseUrl: 'https://d3.invalid',
  contextWindow: 1000000,
  pricing: { input: 0.3, output: 1.2, cacheRead: 0.006, cacheWrite: 0.3 },
};
const usage = (input = 100, output = 20) => ({
  input,
  output,
  cacheRead: 0,
  cacheWrite: 0,
  totalTokens: input + output,
});
function ledger(limits: any = {}, cfg: any = config) {
  expect(typeof S.ModelBudgetLedger).toBe('function');
  return new S.ModelBudgetLedger(cfg, {
    maxRequests: 4,
    maxOutputTokens: 2048,
    maxTotalTokens: 65536,
    maxToolCalls: 16,
    ...limits,
  });
}
const sample = () => ({
  schemaVersion: 1,
  kind: 'pov-model-budget-diagnostic-v1',
  boundary: 'cumulative_reservation',
  requestIndex: 4,
  observed: 70000,
  limit: 65536,
  reportedTokens: 360,
  reservedTokens: 70000,
});
describe('D3 configurable task budgets with connection defaults retained', () => {
  it('publishes frozen policy and preserves small connection-test defaults', () => {
    expect(S.MODEL_BUDGET_POLICY).toMatchObject({
      version: 'pov-model-budget-2',
      requestBytes: 262144,
    });
    expect(Object.isFrozen(S.MODEL_BUDGET_POLICY)).toBe(true);
    expect(security.validateModelLimits({})).toMatchObject({
      timeoutMs: 45000,
      maxRequests: 3,
      maxOutputTokens: 256,
      maxTotalTokens: 65536,
      maxToolCalls: 16,
    });
    expect(new AnalysisBudget().policy).toEqual({
      maxAttempts: 2,
      maxRequests: 8,
      maxOutputTokens: 4096,
      maxTotalTokens: 262144,
      maxToolCalls: 32,
      timeoutMs: 45000,
    });
  });
  it.each([
    { maxRequests: 32 },
    { maxOutputTokens: 8192 },
    { maxTotalTokens: 2097152 },
    { maxToolCalls: 64 },
    { timeoutMs: 300000 },
  ])('accepts approved maximum %j in both layers', (p) => {
    expect(security.validateModelLimits(p)).toMatchObject(p);
    expect(new AnalysisBudget(p as any).policy).toMatchObject(p);
  });
  it.each([
    { maxRequests: 33 },
    { maxOutputTokens: 8193 },
    { maxTotalTokens: 2097153 },
    { maxToolCalls: 65 },
    { timeoutMs: 300001 },
    { maxToolCalls: 0 },
    { maxToolCalls: 1.5 },
    { maxToolCalls: '32' },
    { maxAttempts: 4 },
    { unexpected: true },
  ])('rejects invalid task policy %j', (p) => {
    expect(() => new AnalysisBudget(p as any)).toThrow(
      'ANALYSIS_BUDGET_INVALID',
    );
  });
  it('freezes policy and clones an input without observing getters or proxies', () => {
    const input = { maxToolCalls: 32 };
    const b = new AnalysisBudget(input as any);
    input.maxToolCalls = 1;
    expect(Object.isFrozen(b.policy)).toBe(true);
    expect((b.policy as any).maxToolCalls).toBe(32);
    const getter = vi.fn(() => 32);
    expect(
      () =>
        new AnalysisBudget(
          Object.defineProperty({}, 'maxToolCalls', {
            get: getter,
            enumerable: true,
          }) as any,
        ),
    ).toThrow('ANALYSIS_BUDGET_INVALID');
    expect(getter).not.toHaveBeenCalled();
    const trap = vi.fn(() => {
      throw Error('do not inspect');
    });
    expect(
      () => new AnalysisBudget(new Proxy({}, { getPrototypeOf: trap }) as any),
    ).toThrow('ANALYSIS_BUDGET_INVALID');
    expect(trap).not.toHaveBeenCalled();
  });
  it('allocates the remaining task request/tool/time allowance without hidden4/45 caps', () => {
    let now = 100;
    const b = new AnalysisBudget(
      { maxRequests: 32, maxToolCalls: 64, timeoutMs: 300000 } as any,
      undefined,
      () => now,
    );
    expect(b.begin()).toMatchObject({
      maxRequests: 32,
      maxToolCalls: 64,
      timeoutMs: 300000,
    });
    b.finish(receipt({ modelRequests: 8, toolCalls: 20 }));
    now += 100000;
    expect(b.begin()).toMatchObject({
      maxRequests: 24,
      maxToolCalls: 44,
      timeoutMs: 200000,
    });
  });
  it('closes repairs when the shared tool allowance is exhausted', () => {
    const b = new AnalysisBudget({ maxToolCalls: 2 } as any);
    b.begin();
    b.finish(receipt({ toolCalls: 2 }));
    expect(b.canRepair()).toBe(false);
  });
  it('refuses a receipt beyond the granted tool allowance without refunding it', () => {
    const b = new AnalysisBudget({ maxToolCalls: 2 } as any);
    b.begin();
    expect(() => b.finish(receipt({ toolCalls: 3 }))).toThrow(
      'ANALYSIS_USAGE_INVALID',
    );
    expect(b.canRepair()).toBe(false);
    expect(b.usageKnown).toBe(false);
  });
  it('does not report coherent usage or allow repairs after inconsistent components', () => {
    const b = new AnalysisBudget();
    b.begin();
    b.finish(receipt({ usage: { ...usage(), totalTokens: 1 } }));
    expect(b.usageKnown).toBe(false);
    expect(b.canRepair()).toBe(false);
  });
  it('keeps cancellation and equality at an explicitly extended deadline', () => {
    let now = 1;
    const c = new AbortController();
    const b = new AnalysisBudget({ timeoutMs: 300000 }, c.signal, () => now);
    now = 300001;
    expect(() => b.begin()).toThrow('ANALYSIS_TIMEOUT');
    c.abort();
    expect(() => b.begin()).toThrow('ANALYSIS_CANCELLED');
  });
});
describe('D3 completed usage versus pending conservative reservation', () => {
  it('settles each response without deducting repeated history from actual usage', () => {
    const b = ledger();
    for (let i = 1; i <= 4; i++) {
      expect(b.reserve(16000)).toBe(i);
      expect(b.settle(i, usage())).toBe(true);
    }
    expect(b.snapshot()).toMatchObject({
      requests: 4,
      reportedTokens: 480,
      reservedTokens: 480,
      usageKnown: true,
    });
  });
  it('retains unknown reservations and refuses the fourth request under the original budget', () => {
    const b = ledger();
    for (let i = 1; i <= 3; i++) {
      b.reserve(16000);
      expect(b.settle(i, null)).toBe(false);
    }
    expect(b.snapshot()).toMatchObject({
      reportedTokens: null,
      reservedTokens: 54144,
      usageKnown: false,
    });
    expect(() => b.reserve(16000)).toThrow('MODEL_BUDGET_LIMIT');
  });
  it.each([
    undefined,
    { ...usage(), totalTokens: 1 },
    { ...usage(), input: -1 },
    { ...usage(), output: NaN },
    { ...usage(), extra: 'content' },
  ])('never refunds an invalid/unknown usage %j', (u) => {
    const b = ledger();
    b.reserve(16000);
    expect(b.settle(1, u)).toBe(false);
    expect(b.snapshot().reservedTokens).toBe(18048);
  });
  it('does not execute usage getters or proxy traps', () => {
    const getter = vi.fn(() => 100),
      trap = vi.fn(() => {
        throw Error('trap');
      });
    for (const u of [
      Object.defineProperty(usage(), 'input', { get: getter }),
      new Proxy(usage(), { getPrototypeOf: trap }),
    ]) {
      const b = ledger();
      b.reserve(1000);
      expect(b.settle(1, u)).toBe(false);
      expect(b.snapshot().reservedTokens).toBe(3048);
    }
    expect(getter).not.toHaveBeenCalled();
    expect(trap).not.toHaveBeenCalled();
  });
  it('does not refund a different request, double settlement or concurrent reservation', () => {
    for (const operation of ['wrong', 'double', 'parallel']) {
      const b = ledger();
      b.reserve(1000);
      if (operation === 'double') b.settle(1, usage());
      expect(() =>
        operation === 'wrong'
          ? b.settle(2, usage())
          : operation === 'double'
            ? b.settle(1, usage())
            : b.reserve(1),
      ).toThrow('MODEL_INVALID_RESPONSE');
    }
  });
  it.each([262143, 262144])(
    'accepts bounded request bytes %i independently of tokens',
    (bytes) => {
      const b = ledger({ maxTotalTokens: 2097152 });
      expect(b.reserve(bytes)).toBe(1);
    },
  );
  it('reports a request byte boundary, not a consumed-token measurement', () => {
    const b = ledger({ maxTotalTokens: 2097152 });
    try {
      b.reserve(262145);
      expect.fail('must reject');
    } catch (e: any) {
      expect(e.code).toBe('MODEL_BUDGET_LIMIT');
      expect(e.budgetDiagnostic).toMatchObject({
        boundary: 'request_body_bytes',
        observed: 262145,
        limit: 262144,
      });
    }
  });
  it('preserves the real context window independently of total task allowance', () => {
    const b = ledger(
      { maxTotalTokens: 2097152 },
      { ...config, contextWindow: 32768 },
    );
    expect(() => b.reserve(30721)).toThrow('MODEL_CONTEXT_LIMIT');
  });
  it('checks known usage overrun before any following dispatch', () => {
    const b = ledger({ maxTotalTokens: 3000 });
    b.reserve(500);
    expect(() => b.settle(1, usage(3000, 1))).toThrow('MODEL_BUDGET_LIMIT');
    expect(() => b.reserve(1)).toThrow('MODEL_BUDGET_LIMIT');
  });
  it('combines completed configured cost with the next reservation, not stale maxima', () => {
    const b = ledger({ maxCostUsd: 0.025 });
    for (let i = 1; i <= 4; i++) {
      b.reserve(16000);
      b.settle(i, usage());
    }
    expect(b.snapshot().estimatedCostUsd).toBeCloseTo(0.000216, 12);
  });
  it('refuses a cost reservation and preserves unknown prices', () => {
    expect(() => ledger({ maxCostUsd: 0.000001 }).reserve(1000)).toThrow(
      'MODEL_BUDGET_LIMIT',
    );
    const { pricing, ...noPrice } = config;
    const b = ledger({}, noPrice);
    b.reserve(100);
    b.settle(1, usage());
    expect(b.snapshot().estimatedCostUsd).toBeNull();
    expect(() => ledger({ maxCostUsd: 1 }, noPrice)).toThrow(
      'MODEL_PRICE_UNKNOWN',
    );
  });
  it('charges domain and submission calls against one finite counter', () => {
    const b = ledger({ maxToolCalls: 2 });
    b.consumeTool();
    b.consumeTool();
    expect(() => b.consumeTool()).toThrow('MODEL_TOOL_FAILED');
    expect(b.snapshot().toolCalls).toBe(2);
  });
});
describe('D3 safe budget failure side channel', () => {
  it('retains frozen numeric fields separately from the unchanged output diagnostic', () => {
    const raw = sample();
    const e: any = new security.ModelBoundaryError('MODEL_BUDGET_LIMIT', raw);
    expect(e.budgetDiagnostic).toEqual(raw);
    expect(e.diagnostic).toBeUndefined();
    raw.observed = 1;
    expect(e.budgetDiagnostic.observed).toBe(70000);
    expect(Object.isFrozen(e.budgetDiagnostic)).toBe(true);
  });
  it.each([
    { raw: 'paper' },
    { observed: Infinity },
    { limit: -1 },
    { requestIndex: 34 },
    { kind: 'raw' },
    { boundary: 'unknown' },
    { reportedTokens: 'secret' },
    { schemaVersion: 2 },
  ])('rejects malformed diagnostic %j', (p) => {
    expect(typeof S.normalizeModelBudgetDiagnostic).toBe('function');
    expect(S.normalizeModelBudgetDiagnostic({ ...sample(), ...p })).toBeNull();
  });
  it('rejects proxy/getter/prototype without probing values', () => {
    expect(typeof S.normalizeModelBudgetDiagnostic).toBe('function');
    const spy = vi.fn(() => {
      throw Error('trap');
    });
    for (const x of [
      new Proxy(sample(), { getPrototypeOf: spy }),
      Object.defineProperty(sample(), 'observed', { get: spy }),
      Object.create(sample()),
    ])
      expect(S.normalizeModelBudgetDiagnostic(x)).toBeNull();
    expect(spy).not.toHaveBeenCalled();
  });
  it('never attaches a token diagnostic to cancellation or an incompatible boundary code', () => {
    expect(
      (new security.ModelBoundaryError('MODEL_CANCELLED', sample()) as any)
        .budgetDiagnostic,
    ).toBeUndefined();
    expect(
      (new security.ModelBoundaryError('MODEL_CONTEXT_LIMIT', sample()) as any)
        .budgetDiagnostic,
    ).toBeUndefined();
  });
  it('survives credential-boundary normalization and the collector without a receipt', () => {
    const e: any = new (ModelCredentialError as any)(
      'MODEL_BUDGET_LIMIT',
      undefined,
      true,
      sample(),
    );
    expect(e.budgetDiagnostic).toEqual(sample());
    expect(e.workerExited).toBe(true);
    expect((captureModelFailureDiagnostic(e) as any).budgetDiagnostic).toEqual(
      sample(),
    );
  });
  it('supports32 request phase indices without dropping the64-event bound', () => {
    expect(
      security.normalizeModelPhaseDiagnostic({
        schemaVersion: 1,
        origin: 'worker',
        sequence: 1,
        elapsedMs: 0,
        phase: 'fetch-start',
        requestIndex: 32,
      }),
    ).not.toBeNull();
    expect(
      security.normalizeModelPhaseDiagnostic({
        schemaVersion: 1,
        origin: 'worker',
        sequence: 65,
        elapsedMs: 0,
        phase: 'fetch-start',
        requestIndex: 32,
      }),
    ).toBeNull();
  });
});

describe('D3 broker observation is normalized before secret redaction', () => {
  it('never evaluates an accessor inside an untrusted budget diagnostic', async () => {
    let hits = 0;
    const diagnostic: any = {
      schemaVersion: 1,
      kind: 'pov-model-budget-diagnostic-v1',
      boundary: 'cumulative_reservation',
      requestIndex: 4,
      observed: 70000,
      limit: 65536,
      reportedTokens: 360,
      reservedTokens: 51537,
    };
    Object.defineProperty(diagnostic, 'observed', {
      enumerable: true,
      get() {
        hits++;
        throw Error('must-not-execute');
      },
    });
    const broker = new CredentialBroker({
      get: async () => 'owned-fake-key-not-real',
      mode: 'memory',
      persistent: false,
      close: () => {},
    } as any);
    try {
      const e: any = await broker
        .withSecret('fixture', async () => {
          throw Object.assign(new Error('safe'), {
            code: 'MODEL_BUDGET_LIMIT',
            budgetDiagnostic: diagnostic,
          });
        })
        .catch((e) => e);
      expect(hits).toBe(0);
      expect(e.code).toBe('MODEL_BUDGET_LIMIT');
      expect(e.budgetDiagnostic).toBeUndefined();
    } finally {
      broker.close();
    }
  });
});
