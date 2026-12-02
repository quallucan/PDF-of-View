// Copyright (c) 2026 quallucan
import { describe, expect, it } from 'vitest';
import { validateModelConfig } from '@pdf-of-view/contracts/model-security';
import { AnalysisBudget } from '../../services/host/src/analysis/budget.js';
import {
  createFixtureOperation,
  fixtureDispatchDecision,
} from '../../services/host/src/analysis/fixture-operation.js';
import { AnalysisOrchestrator } from '../../services/host/src/analysis/orchestrator.js';
import {
  attemptReceiptFingerprint,
  projectAttemptAccounting,
  validateAttemptAccounting,
} from '../../services/host/src/analysis/attempt-ledger.js';
import {
  candidate,
  modelConfig,
  receipt,
  sha,
  source,
} from './accounted-model-fixtures.js';
import {
  diagnoseAnalysisCandidateNumbers,
  diagnoseAnalysisCandidateRules,
} from '../../services/host/src/analysis/validator.js';
import {
  analysisClassificationRules,
  normalizeAnalysisLabel,
} from '../../services/host/src/analysis/classification.js';
import {
  createAnalysisAttemptCollector,
  finalizeAnalysisEvaluation,
} from '../../tools/b09-analysis-check.mjs';

describe('W2 operation clock at the actual dispatch boundary', () => {
  it('expires at the earlier cutoff despite a backward wall-clock adjustment', () => {
    let wall = 100_000;
    let monotonic = 0;
    const op = createFixtureOperation(
      () => wall,
      () => monotonic,
    );
    const earlier = op.startedAtMs + 45_000;
    monotonic += 44_999;
    wall = earlier - 1;
    expect(fixtureDispatchDecision(op, earlier)).toEqual({
      atMs: earlier - 1,
      cause: null,
    });
    monotonic += 1;
    expect(fixtureDispatchDecision(op, earlier)).toEqual({
      atMs: earlier,
      cause: 'ANALYSIS_TIMEOUT',
    });
  });

  it('retains forward wall adjustments and follows batch, cancellation, then case priority', () => {
    let wall = 100_000;
    let monotonic = 0;
    const op = createFixtureOperation(
      () => wall,
      () => monotonic,
    );
    const stop = new AbortController();
    wall += 44_999;
    expect(op.now()).toBe(144_999);
    monotonic += 1;
    wall -= 2000;
    stop.abort();
    expect(fixtureDispatchDecision(op, 145_000, stop.signal)).toEqual({
      atMs: 145_000,
      cause: 'ANALYSIS_CANCELLED',
    });
    wall = op.deadlineAtMs;
    expect(fixtureDispatchDecision(op, op.deadlineAtMs, stop.signal)).toEqual({
      atMs: op.deadlineAtMs,
      cause: 'B09_ANALYSIS_AUTH_EXPIRED',
    });
  });
});

describe('F03-B actual Host accounting trust boundary (business RED)', () => {
  it('rejects a receipt above the original per-response output grant before any repair', () => {
    const b = new AnalysisBudget({
      maxRequests: 4,
      maxOutputTokens: 1,
      maxTotalTokens: 1000,
    });
    b.begin();
    expect(() => b.finish(receipt())).toThrowError('ANALYSIS_USAGE_INVALID');
    expect(b.usageKnown).toBe(false);
    expect(b.canRepair()).toBe(false);
  });
  it('does not pay for a semantic repair after a first receipt for another configuration', async () => {
    let calls = 0;
    const bad = candidate();
    bad.sections[0]!.claims[0]!.state = 'not_reported';
    const outcome = await new AnalysisOrchestrator({
      analyzeCandidate: async () => {
        calls++;
        return {
          candidate: calls === 1 ? bad : candidate(),
          receipt: receipt({
            configSha256:
              calls === 1
                ? sha('wrong-config')
                : sha(JSON.stringify(validateModelConfig(modelConfig))),
          }),
        };
      },
    }).run({
      source: source(),
      config: modelConfig,
      credentialMode: 'memory',
      budget: { maxRequests: 4, maxAttempts: 2, maxTotalTokens: 1000 },
    });
    expect(calls).toBe(1);
    expect(outcome.status).toBe('partial');
    expect(outcome.result.usage.usageKnown).toBe(false);
  });
});

function boundBudget(config: any = {}) {
  const b = new AnalysisBudget(
    {
      maxRequests: 4,
      maxAttempts: 2,
      maxToolCalls: 4,
      maxTotalTokens: 1000,
      maxCostUsd: 0.01,
      ...config,
    },
    undefined,
    () => 1000,
  );
  b.bindAccounting({
    parentRunId: 'run',
    paperId: 'paper',
    documentVersionId: 'doc',
    parseArtifactId: 'parse',
    pdfSha256: sha('pdf'),
    provider: modelConfig.provider,
    model: modelConfig.model,
    api: modelConfig.api,
    receiptConfigSha256: sha(JSON.stringify(validateModelConfig(modelConfig))),
  });
  return b;
}

describe('F03-B production wrapper and Host Ledger (unit I/O only)', () => {
  it.each(['observer', 'receipt-write'] as const)(
    'preserves completed paid usage after a required %s failure without retrying',
    async (kind) => {
      let calls = 0;
      const wrapped = createAnalysisAttemptCollector(
        {
          analyzeCandidate: async () => {
            calls++;
            return { candidate: candidate(), receipt: receipt() };
          },
        },
        {
          prefix: 'cases/finance',
          active() {},
          save(p: string) {
            if (kind === 'receipt-write' && p.endsWith('/model-receipt.json'))
              throw Object.assign(new Error('private IO detail'), {
                code: 'EACCES',
              });
          },
          inspect: diagnoseAnalysisCandidateRules,
          numeric: diagnoseAnalysisCandidateNumbers,
          normalize: normalizeAnalysisLabel,
          rules: analysisClassificationRules,
          ...(kind === 'observer'
            ? {
                observer() {
                  throw Object.assign(new Error('private observer detail'), {
                    code: 'EACCES',
                  });
                },
              }
            : {}),
        },
      );
      const out = await new AnalysisOrchestrator(wrapped.wrapped).run({
        source: source(),
        config: modelConfig,
        credentialMode: 'memory',
        budget: { maxAttempts: 2, maxRequests: 4, maxTotalTokens: 1000 },
      });
      expect(calls).toBe(1);
      expect(out.status).toBe('partial');
      expect(out.result.failureCodes).toContain('EACCES');
      expect(out.result.usage).toMatchObject({
        requests: 2,
        tokens: 100,
        costUsd: 0.0001,
        usageKnown: true,
      });
      expect(out.result.modelRef.responseModel).toBe(receipt().responseModel);
      expect(
        validateAttemptAccounting(out.attemptAccounting).records[0],
      ).toMatchObject({
        settlement: 'known',
        firstFailure: 'EACCES',
        candidateReturnedToOrchestrator: false,
      });
      expect(out.attemptAccounting.totals.complete?.requests).toBe(2);
      const known = out.attemptAccounting.records[0].knownUsage;
      expect(out.result.attempts[0].requests).toBe(known.requests);
      expect(out.result.attempts).toEqual([
        {
          index: 1,
          accepted: false,
          codes: ['EACCES'],
          requests: known.requests,
          tokens: known.tokens,
          costUsd: known.costUsd,
        },
      ]);
    },
  );
  it('retains known first-attempt detail without presenting a later unknown reservation as consumption', async () => {
    const s = source(),
      bad = candidate(s);
    bad.sections[0]!.claims[0]!.state = 'not_reported';
    let calls = 0;
    const out = await new AnalysisOrchestrator({
      analyzeCandidate: async () => {
        if (++calls === 2)
          throw Object.assign(new Error('controlled network failure'), {
            code: 'MODEL_NETWORK_ERROR',
          });
        return { candidate: bad, receipt: receipt() };
      },
    }).run({
      source: s,
      config: modelConfig,
      credentialMode: 'memory',
      budget: {
        maxAttempts: 2,
        maxRequests: 4,
        maxTotalTokens: 1000,
        maxCostUsd: 0.01,
      },
    });
    expect(calls).toBe(2);
    expect(out.status).toBe('partial');
    expect(out.result.failureCodes).toContain('MODEL_NETWORK_ERROR');
    const book = validateAttemptAccounting(out.attemptAccounting);
    expect(book.totals.complete).toBeNull();
    expect(book.records[0]!.settlement).toBe('known');
    expect(book.records[1]!).toMatchObject({
      settlement: 'unknown',
      knownUsage: null,
    });
    expect(book.totals.knownSubtotal).toMatchObject({
      requests: 2,
      tokens: 100,
      costUsd: 0.0001,
    });
    expect(book.totals.reservations).toMatchObject({
      requests: 2,
      tokens: 900,
      costUsd: 0.0099,
    });
    expect(out.result.attempts).toHaveLength(2);
    expect(out.result.attempts[0]).toMatchObject({
      index: 1,
      accepted: false,
      requests: book.records[0]!.knownUsage!.requests,
      tokens: 100,
      costUsd: 0.0001,
    });
    expect(out.result.attempts[1]).toEqual({
      index: 2,
      accepted: false,
      codes: ['MODEL_NETWORK_ERROR'],
      requests: book.records[1]!.reservation.requests,
      tokens: null,
      costUsd: null,
    });
    expect(out.result.usage).toMatchObject({
      requests: 4,
      usageKnown: false,
      tokens: null,
      costUsd: null,
    });
  });
  it.each(['usage', 'cost'] as const)(
    'keeps a delivered but unknown %s receipt in the unknown legacy adapter branch',
    async (kind) => {
      let calls = 0;
      const out = await new AnalysisOrchestrator({
        analyzeCandidate: async (_input, options) => {
          calls++;
          const r = receipt(
            kind === 'usage' ? { usage: null } : { estimatedCostUsd: null },
          );
          options?.onReceipt?.(r);
          return { candidate: candidate(), receipt: r };
        },
      }).run({
        source: source(),
        config: modelConfig,
        credentialMode: 'memory',
        budget: {
          maxAttempts: 2,
          maxRequests: 4,
          maxTotalTokens: 1000,
          maxCostUsd: 0.01,
        },
      });
      expect(calls).toBe(1);
      expect(out.status).toBe('partial');
      expect(out.result.attempts).toEqual([
        {
          index: 1,
          accepted: false,
          codes: ['ANALYSIS_USAGE_INVALID'],
          requests: 4,
          tokens: null,
          costUsd: null,
        },
      ]);
      const book = validateAttemptAccounting(out.attemptAccounting);
      expect(book.records[0]).toMatchObject({
        execution: 'completed',
        settlement: 'unknown',
        knownUsage: null,
      });
      expect(book.totals.complete).toBeNull();
      expect(book.totals.reservations.requests).toBe(4);
      expect(out.result.usage.usageKnown).toBe(false);
    },
  );
});

describe('F03-B required accounting sealing remains fail-closed', () => {
  it.each([null, 'MODEL_NETWORK_ERROR'] as const)(
    'preserves first failure %s when the accounting index cannot be sealed',
    async (first) => {
      const report = {
        status: first ? 'failed' : 'passed',
        files: {},
        mock: true,
      };
      const saved = new Map<string, any>();
      const result = await finalizeAnalysisEvaluation({
        controller: new AbortController(),
        timer: undefined,
        models: undefined,
        library: undefined,
        report,
        output: 'owned-unused-path',
        failure: first,
        filesBelow: () => [],
        shaFile: async () => sha('unit'),
        refreshAccounting: () => projectAttemptAccounting([]),
        save(name: string, value: unknown) {
          if (name === 'attempt-accounting-index.json')
            throw Object.assign(new Error('private write detail'), {
              code: 'EACCES',
            });
          saved.set(name, structuredClone(value));
        },
      });
      expect(result).toBe(first ?? 'EACCES');
      expect(report.status).toBe('failed');
      expect(saved.get('accounting-seal-failure.json').firstFailure).toBe(
        first ?? 'EACCES',
      );
      expect(saved.get('report.json').status).toBe('failed');
    },
  );
});

describe('F03-B single Host finance book and read-only projections', () => {
  it('projects indexed legacy detail read-only and rejects absent or running records', () => {
    const b = boundBudget();
    expect(() => b.legacyAttemptUsage(1)).toThrow('ANALYSIS_BUDGET_STATE');
    expect(() => b.legacyAttemptUsage(0)).toThrow('ANALYSIS_BUDGET_STATE');
    b.begin();
    expect(() => b.legacyAttemptUsage(1)).toThrow('ANALYSIS_BUDGET_STATE');
    b.finish(receipt());
    const value = b.legacyAttemptUsage(1);
    value.requests = 0;
    value.tokens = 0;
    value.costUsd = 0;
    b.begin();
    b.fail('MODEL_NETWORK_ERROR');
    expect(b.legacyAttemptUsage(1)).toEqual({
      requests: 2,
      tokens: 100,
      costUsd: 0.0001,
    });
    expect(b.legacyAttemptUsage(2)).toEqual({
      requests: 2,
      tokens: null,
      costUsd: null,
    });
    expect(b.accountingSnapshot().totals.complete).toBeNull();
    expect(b.accountingSnapshot().totals.knownSubtotal).toMatchObject({
      requests: 2,
      tokens: 100,
      costUsd: 0.0001,
    });
    expect(() => b.legacyAttemptUsage(3)).toThrow('ANALYSIS_BUDGET_STATE');
  });
  it('uses one book for two grants, budget counters and collector projection', () => {
    const b = boundBudget();
    b.begin();
    b.receivedCandidate();
    b.finish(receipt());
    b.recordValidation(false, ['ANALYSIS_CONDITION_MISMATCH']);
    const next = b.begin();
    expect(next).toMatchObject({
      maxRequests: 2,
      maxToolCalls: 3,
      maxTotalTokens: 900,
      maxOutputTokens: 900,
    });
    b.receivedCandidate();
    b.finish(receipt());
    b.recordValidation(true, []);
    const s = b.accountingSnapshot();
    expect(validateAttemptAccounting(s)).toEqual(s);
    expect(
      s.records.map((a) => [a.attemptIndex, a.settlement, a.legacyValidation]),
    ).toEqual([
      [1, 'known', 'rejected'],
      [2, 'known', 'accepted'],
    ]);
    expect(s.totals.complete).toEqual({
      requests: 4,
      toolCalls: 2,
      tokens: 200,
      costUsd: 0.0002,
    });
    expect(projectAttemptAccounting([s]).complete).toEqual(s.totals.complete);
    expect(b.snapshot()).toEqual({
      attempts: 2,
      requests: 4,
      tokens: 200,
      costUsd: 0.0002,
      usageKnown: true,
    });
  });
  it('keeps a known subset distinct from complete totals and conservative reservations', () => {
    const b = boundBudget();
    b.begin();
    b.finish(receipt());
    b.recordValidation(false, ['ANALYSIS_CONDITION_MISMATCH']);
    b.begin();
    b.receivedCandidate();
    b.fail('MODEL_REQUEST_LIMIT', true);
    const s = validateAttemptAccounting(b.accountingSnapshot());
    expect(s.totals.known).toBe(false);
    expect(s.totals.complete).toBeNull();
    expect(s.totals.knownSubtotal).toEqual({
      requests: 2,
      toolCalls: 1,
      tokens: 100,
      costUsd: 0.0001,
    });
    expect(s.totals.reservations).toEqual({
      requests: 2,
      toolCalls: 3,
      tokens: 900,
      costUsd: 0.0099,
    });
    expect(s.records[1]).toMatchObject({
      execution: 'failed',
      settlement: 'unknown',
      candidateReturnedToOrchestrator: true,
      firstFailure: 'MODEL_REQUEST_LIMIT',
      cleanup: 'exited',
      receiptFingerprint: null,
      knownUsage: null,
    });
    expect(projectAttemptAccounting([s])).toMatchObject({
      known: false,
      complete: null,
      knownSubtotal: s.totals.knownSubtotal,
    });
    expect(b.snapshot()).toMatchObject({
      requests: 4,
      tokens: 1000,
      usageKnown: false,
      costUsd: null,
    });
    expect(b.canRepair()).toBe(false);
  });
  it('never presents an unknown first attempt as zero complete consumption', () => {
    const b = boundBudget();
    b.begin();
    b.fail('MODEL_NETWORK_ERROR');
    const s = validateAttemptAccounting(b.accountingSnapshot());
    expect(s.totals.complete).toBeNull();
    expect(s.totals.knownSubtotal.tokens).toBe(0);
    expect(s.totals.reservations.tokens).toBe(1000);
    expect(b.canRepair()).toBe(false);
  });
  it.each(['usage', 'cost'] as const)(
    'does not settle or refund a receipt with unknown %s',
    (kind) => {
      const b = boundBudget();
      b.begin();
      b.finish(
        receipt(
          kind === 'usage' ? { usage: null } : { estimatedCostUsd: null },
        ),
      );
      const s = validateAttemptAccounting(b.accountingSnapshot());
      expect(s.records[0]).toMatchObject({
        execution: 'completed',
        settlement: 'unknown',
        cleanup: 'exited',
        knownUsage: null,
      });
      expect(s.totals.complete).toBeNull();
      expect(s.totals.reservations.requests).toBe(4);
      expect(b.canRepair()).toBe(false);
    },
  );
  it('retains a complete receipt when required evidence writing fails later', () => {
    const b = boundBudget();
    b.begin();
    b.finish(receipt());
    b.fail('EACCES');
    b.noteFailure('EACCES');
    const s = validateAttemptAccounting(b.accountingSnapshot());
    expect(s.totals.complete?.requests).toBe(2);
    expect(s.records[0]).toMatchObject({
      firstFailure: 'EACCES',
      settlement: 'known',
      receiptFingerprint: attemptReceiptFingerprint(receipt()),
    });
  });
  it('does not replace the first semantic failure with a later cleanup/write failure', () => {
    const b = boundBudget();
    b.begin();
    b.finish(receipt());
    b.recordValidation(false, ['ANALYSIS_CONDITION_MISMATCH']);
    b.noteFailure('EACCES');
    expect(b.accountingSnapshot().records[0]?.firstFailure).toBe(
      'ANALYSIS_CONDITION_MISMATCH',
    );
  });
  it('keeps dispatch witnesses separate from invoices, reservations and receipt requests', () => {
    const b = boundBudget();
    b.begin();
    const phase = {
      schemaVersion: 1,
      origin: 'worker',
      sequence: 1,
      elapsedMs: 0,
      phase: 'fetch-start',
      requestIndex: 1,
    };
    b.observePhase(phase);
    b.observePhase(phase);
    const pending = validateAttemptAccounting(b.accountingSnapshot());
    expect(pending.totals.dispatchWitnesses).toBe(1);
    expect(pending.totals.complete).toBeNull();
    expect(pending.totals.knownSubtotal.requests).toBe(0);
    expect(pending.totals.reservations.requests).toBe(4);
    b.finish(receipt());
    expect(b.accountingSnapshot().totals).toMatchObject({
      dispatchWitnesses: 1,
      complete: { requests: 2 },
    });
  });
  it('does not expose mutable financial state or mutable policy through a projection', () => {
    const b = boundBudget();
    b.begin();
    b.finish(receipt());
    const s = b.accountingSnapshot();
    s.records[0]!.knownUsage!.tokens = 0;
    s.policy.maxRequests = 32;
    expect(Object.isFrozen(b.policy)).toBe(true);
    expect(b.tokens).toBe(100);
    expect(b.begin().maxRequests).toBe(2);
  });
  it('rejects duplicate settlement without changing the earlier complete receipt', () => {
    const b = boundBudget();
    b.begin();
    b.finish(receipt());
    const before = b.accountingSnapshot();
    expect(() => b.finish(receipt())).toThrow('ANALYSIS_BUDGET_STATE');
    expect(b.accountingSnapshot()).toEqual(before);
  });
  it.each(['model', 'provider', 'api', 'configSha256'] as const)(
    'refuses cross-configuration receipt %s',
    (field) => {
      const b = boundBudget();
      b.begin();
      expect(() =>
        b.finish(
          receipt({
            [field]: field === 'api' ? 'anthropic-messages' : sha('other'),
          }),
        ),
      ).toThrow('ANALYSIS_USAGE_INVALID');
      expect(b.canRepair()).toBe(false);
      expect(b.accountingSnapshot().totals.complete).toBeNull();
    },
  );
  it.each(['extra-field', 'accessor', 'proxy'] as const)(
    'refuses receipt %s without invoking user code or hashing its payload',
    (kind) => {
      const b = boundBudget();
      b.begin();
      let invoked = 0;
      let r: any = receipt();
      if (kind === 'extra-field')
        Object.defineProperty(r, 'unrecognized', {
          enumerable: true,
          get() {
            invoked++;
            return 'PRIVATE-CANARY';
          },
        });
      if (kind === 'accessor')
        Object.defineProperty(r, 'usage', {
          enumerable: true,
          get() {
            invoked++;
            return null;
          },
        });
      if (kind === 'proxy')
        r = new Proxy(r, {
          ownKeys() {
            invoked++;
            throw new Error('PRIVATE-CANARY');
          },
        });
      expect(() => b.finish(r)).toThrow('ANALYSIS_USAGE_INVALID');
      expect(invoked).toBe(0);
      expect(b.accountingSnapshot().records[0]?.receiptFingerprint).toBeNull();
      expect(JSON.stringify(b.accountingSnapshot())).not.toContain(
        'PRIVATE-CANARY',
      );
    },
  );
  it('caps receipt bytes without truncation or declaring unknown work free', () => {
    const b = boundBudget();
    b.begin();
    expect(() => b.finish(receipt({ responseId: 'x'.repeat(24576) }))).toThrow(
      'ANALYSIS_USAGE_INVALID',
    );
    expect(b.accountingSnapshot().totals.complete).toBeNull();
    expect(b.canRepair()).toBe(false);
  });
  it.each([
    'subtotal',
    'complete',
    'duplicate',
    'missing',
    'scope',
    'grant',
    'reservation',
  ] as const)('rejects tampered read-only %s projection', (kind) => {
    const b = boundBudget();
    b.begin();
    b.finish(receipt());
    b.begin();
    b.finish(receipt());
    const s = b.accountingSnapshot();
    if (kind === 'subtotal') s.totals.knownSubtotal.tokens = 0;
    if (kind === 'complete') s.totals.complete!.tokens = 0;
    if (kind === 'duplicate') s.records[1]!.attemptId = s.records[0]!.attemptId;
    if (kind === 'missing') s.records.pop();
    if (kind === 'scope') s.binding!.parentRunId = 'wrong-run';
    if (kind === 'grant') s.records[1]!.grant.maxOutputTokens = 4096;
    if (kind === 'reservation') s.records[0]!.reservation.requests = 4;
    expect(() => projectAttemptAccounting([s])).toThrow(
      'ANALYSIS_USAGE_INVALID',
    );
  });
});
