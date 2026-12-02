// Copyright (c) 2026 quallucan
import { describe, expect, it } from 'vitest';
import { validateModelConfig } from '@pdf-of-view/contracts/model-security';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  analysisContractDigest,
  readAnalysisAttemptLedger,
  validateAnalysisAttemptLedger,
} from '@pdf-of-view/contracts/analysis-attempt-ledger';
import { AnalysisBudget } from '../../services/host/src/analysis/budget.js';
import { modelConfig, sha, receipt } from './accounted-model-fixtures.js';

const H = 'a'.repeat(64),
  Q = 'b'.repeat(64);
function setup(
  policy = { maxAttempts: 2, maxRequests: 4 },
  now: () => number = () => 1000,
) {
  const budget = new AnalysisBudget(policy, undefined, now);
  const config = validateModelConfig(modelConfig);
  const binding = {
    parentRunId: 'domain-run',
    paperId: 'paper',
    documentVersionId: 'doc',
    parseArtifactId: 'parse',
    pdfSha256: H,
    provider: config.provider,
    model: config.model,
    api: config.api,
    receiptConfigSha256: sha(JSON.stringify(config)),
  };
  const domain: any = {
    config,
    identity: {
      documentBinding: {
        paperId: binding.paperId,
        documentVersionId: binding.documentVersionId,
        parseArtifactId: binding.parseArtifactId,
        pdfSha256: H,
      },
      sourceSha256: H,
      harnessSha256: H,
      candidateSchemaSha256: H,
      rulesSha256: H,
      configSha256: analysisContractDigest(config),
      datasetSha256: null,
      budgetSha256: analysisContractDigest(budget.policy),
    },
  };
  const bind = (value: unknown = domain) =>
    (budget.bindAccounting as (...args: any[]) => void)(binding, 45000, value);
  return { budget, config, binding, domain, bind };
}

describe('Host domain producer pre-grant identity gate on the actual budget binding', () => {
  for (const field of [
    'paperId',
    'documentVersionId',
    'parseArtifactId',
    'pdfSha256',
  ])
    it(`refuses domain ${field} drift before binding or creating a grant`, () => {
      const s = setup();
      s.domain.identity.documentBinding[field] =
        field === 'pdfSha256' ? Q : 'other';
      expect(() => s.bind()).toThrowError('ANALYSIS_USAGE_INVALID');
      expect(s.budget.attempts).toBe(0);
      expect(s.budget.accountingSnapshot().binding).toBeNull();
    });
  for (const field of ['configSha256', 'budgetSha256'])
    it(`refuses a declared ${field} that differs from the actual Host configuration`, () => {
      const s = setup();
      s.domain.identity[field] = Q;
      expect(() => s.bind()).toThrowError('ANALYSIS_USAGE_INVALID');
      expect(s.budget.accountingSnapshot().binding).toBeNull();
    });
  it('refuses a different provider model even with a self-consistent canonical config digest', () => {
    const s = setup();
    s.domain.config.model = 'different-model';
    s.domain.identity.configSha256 = analysisContractDigest(s.domain.config);
    expect(() => s.bind()).toThrowError('ANALYSIS_USAGE_INVALID');
    expect(s.budget.accountingSnapshot().binding).toBeNull();
  });
  it('refuses a malformed source digest rather than generating a plausible domain identity', () => {
    const s = setup();
    s.domain.identity.sourceSha256 = 'not-a-digest';
    expect(() => s.bind()).toThrowError('ANALYSIS_USAGE_INVALID');
  });
  it('refuses unknown option fields instead of persisting caller paths', () => {
    const s = setup();
    s.domain.path = 'not-a-permission';
    expect(() => s.bind()).toThrowError('ANALYSIS_USAGE_INVALID');
  });
  it('does not downgrade a present null domain option to the finance bridge', () => {
    const s = setup();
    expect(() => s.bind(null)).toThrowError('ANALYSIS_USAGE_INVALID');
  });
  it('refuses an accessor without invoking it', () => {
    const s = setup();
    let calls = 0;
    const value = {
      config: s.config,
      get identity() {
        calls++;
        return s.domain.identity;
      },
    };
    expect(() => s.bind(value)).toThrowError('ANALYSIS_USAGE_INVALID');
    expect(calls).toBe(0);
  });
  it('refuses a proxy before invoking any of its traps', () => {
    const s = setup();
    let calls = 0;
    const value = new Proxy(s.domain, {
      ownKeys() {
        calls++;
        return [];
      },
    });
    expect(() => s.bind(value)).toThrowError('ANALYSIS_USAGE_INVALID');
    expect(calls).toBe(0);
  });
  it('retains the existing budget grant and finance binding for a coherent opt-in identity', () => {
    const s = setup();
    s.bind();
    expect(s.budget.accountingSnapshot().binding).toEqual(s.binding);
    expect(s.budget.begin().maxRequests).toBe(4);
    expect(s.budget.attempts).toBe(1);
  });
});

function started() {
  const s = setup();
  s.bind();
  s.budget.begin();
  return s;
}
const phase = (n: number) => ({
  schemaVersion: 1,
  origin: 'worker',
  sequence: n,
  elapsedMs: 0,
  phase: 'fetch-start',
  requestIndex: n,
});
describe('C5 actual Host budget produces a domain read contract from one finance authority', () => {
  it.each([
    [1, [1, 1], 1],
    [1, [1, 2, 2], 2],
    [1, [1, 1, 2, 3], 3],
    [2, [1, 1], 1],
    [2, [1, 2, 2], 2],
    [2, [1, 1, 2, 3], 3],
  ] as const)(
    'R29-02: grant %i counts distinct indices %j before committing known usage',
    (index, indices, witnessed) => {
      const { budget } = started();
      if (index === 2) {
        budget.finish(receipt());
        budget.begin();
      }
      for (const n of indices) budget.observePhase(phase(n));
      const pending = budget.accountingSnapshot();
      if (witnessed > 2) {
        expect(() => budget.finish(receipt())).toThrow(
          'ANALYSIS_USAGE_INVALID',
        );
        const ledger = budget.domainSnapshot();
        expect(ledger.totals).toEqual(pending.totals);
        expect(ledger.attempts.at(-1)).toMatchObject({
          dispatchWitness: { status: 'started', observedRequests: witnessed },
          firstFailure: 'ANALYSIS_USAGE_INVALID',
          settlement: 'unknown',
          knownUsage: null,
          receiptDigest: null,
          reservation: pending.records.at(-1)!.reservation,
        });
        expect(
          readAnalysisAttemptLedger(JSON.stringify(ledger)).ledger,
        ).toEqual(ledger);
      } else {
        budget.finish(receipt());
        const ledger = budget.domainSnapshot();
        expect(ledger.attempts.at(-1)).toMatchObject({
          dispatchWitness: { status: 'started', observedRequests: witnessed },
          settlement: 'known',
          knownUsage: { requests: 2 },
        });
        expect(ledger.totals.complete?.requests).toBe(index * 2);
      }
    },
  );
  it('R29-02: a diagnostic beyond the global fetch ceiling is not a compliant dispatch witness or a settleable receipt', () => {
    const { budget } = started();
    budget.observePhase(phase(1));
    // 33 is a valid diagnostic index for an attempted, rejected request;
    // the request guard cannot emit a real fetch-start at that index.
    budget.observePhase(phase(33));
    expect(() => budget.finish(receipt())).toThrow('ANALYSIS_USAGE_INVALID');
    expect(budget.domainSnapshot().attempts[0]).toMatchObject({
      settlement: 'unknown',
      receiptDigest: null,
      dispatchWitness: { status: 'started', observedRequests: 1 },
      reservation: { requests: 4 },
    });
  });
  it('produces an empty bound ledger without manufacturing an attempt or dispatch proof', () => {
    const s = setup();
    s.bind();
    const d = s.budget.domainSnapshot();
    expect(d.attempts).toEqual([]);
    expect(d.totals.complete?.requests).toBe(0);
    expect(d.identity).toEqual(s.domain.identity);
    expect(d.deadlineAtMs).toBe(45000);
    expect(s.budget.ledger.domainSnapshot()).toEqual(d);
  });
  it.each([
    'ANALYSIS_USAGE_INVALID',
    'B09_ANALYSIS_AUTH_EXPIRED',
    'B09_EVAL_ATTEMPT_LIMIT',
    'EACCES',
    'EEXIST',
    'ENOSPC',
    'EPERM',
  ])(
    'R27-E1: versioned Host projection retains the exact failure %s',
    (code) => {
      const s = started();
      s.budget.fail(code);
      const ledger = s.budget.domainSnapshot();
      expect(ledger).toMatchObject({
        schemaVersion: 2,
        attempts: [
          {
            firstFailure: code,
            settlement: 'unknown',
            receiptDigest: null,
            knownUsage: null,
          },
        ],
        totals: {
          complete: null,
          knownSubtotal: { requests: 0 },
          reservations: { requests: 4 },
        },
      });
      const old = {
        ...ledger,
        schemaVersion: 1,
        kind: 'pov-analysis-attempt-ledger-1',
      };
      expect(() => validateAnalysisAttemptLedger(old)).toThrow(
        'ANALYSIS_LEDGER_INVALID',
      );
      expect(readAnalysisAttemptLedger(JSON.stringify(ledger)).ledger).toEqual(
        ledger,
      );
    },
  );
  it.each(['no-reservation', 'domain-receipt'] as const)(
    'R28-03: failed v2 unknown usage cannot declare %s',
    (kind) => {
      const s = started();
      s.budget.finish(receipt({ usage: null }));
      const clean = s.budget.domainSnapshot();
      expect(readAnalysisAttemptLedger(JSON.stringify(clean)).ledger).toEqual(
        clean,
      );
      const invalid = structuredClone(clean);
      if (kind === 'no-reservation') {
        invalid.attempts[0]!.reservation.requests = 0;
        invalid.totals.reservations.requests = 0;
      } else invalid.attempts[0]!.receiptDigest = H;
      expect(() => readAnalysisAttemptLedger(JSON.stringify(invalid))).toThrow(
        'ANALYSIS_LEDGER_INVALID',
      );
    },
  );
  it('R29-05: a v2 unknown reserve accepts uncapped null and v1 keeps its historical read semantics', () => {
    const { budget } = started();
    budget.fail('MODEL_NETWORK_ERROR');
    const v1 = budget.domainSnapshot();
    expect(v1.schemaVersion).toBe(1);
    expect(v1.attempts[0]!.reservation.costUsd).toBe(null);
    const v2 = {
      ...structuredClone(v1),
      schemaVersion: 2,
      kind: 'pov-analysis-attempt-ledger-2',
    };
    expect(validateAnalysisAttemptLedger(v2)).toEqual(v2);
    v1.attempts[0]!.reservation.tokens = v1.totals.reservations.tokens = 0;
    expect(validateAnalysisAttemptLedger(v1)).toEqual(v1);
  });
  it('R28-03: reads known settlement followed by EACCES but refuses a subsequent grant', () => {
    const s = started();
    s.budget.finish(receipt());
    s.budget.begin();
    s.budget.finish(receipt());
    const invalid = structuredClone(s.budget.domainSnapshot());
    const [first] = invalid.attempts;
    invalid.schemaVersion = 2;
    invalid.kind = 'pov-analysis-attempt-ledger-2';
    first!.firstFailure = 'EACCES';
    const actuallyStopped = started();
    actuallyStopped.budget.finish(receipt());
    actuallyStopped.budget.noteFailure('EACCES');
    const clean = actuallyStopped.budget.domainSnapshot();
    expect(readAnalysisAttemptLedger(JSON.stringify(clean)).ledger).toEqual(
      clean,
    );
    expect(clean.totals.complete?.requests).toBe(2);
    expect(actuallyStopped.budget.canRepair()).toBe(false);
    expect(() => readAnalysisAttemptLedger(JSON.stringify(invalid))).toThrow(
      'ANALYSIS_LEDGER_INVALID',
    );
  });
  it.each([null, 0, 100, 100 + 1e-13, 120])(
    'R28-04: v2 read bounds a one-thousand-token estimate of %s',
    (costUsd) => {
      const s = started();
      s.budget.finish(receipt());
      s.budget.noteFailure('EACCES'); // Force v2 even at null, zero or the old ceiling.
      const l = structuredClone(s.budget.domainSnapshot());
      const usage = { ...l.attempts[0]!.knownUsage!, tokens: 1000, costUsd };
      l.attempts[0]!.knownUsage =
        l.totals.complete =
        l.totals.knownSubtotal =
          usage;
      const read = () => readAnalysisAttemptLedger(JSON.stringify(l)).ledger;
      if (costUsd === 120) expect(read).toThrow('ANALYSIS_LEDGER_INVALID');
      else expect(read().totals.complete).toEqual(usage);
    },
  );
  it('publishes the original running grant reservation as unknown, not zero consumption', () => {
    const s = started(),
      d = s.budget.domainSnapshot(),
      f = s.budget.accountingSnapshot();
    expect(d.attempts[0]).toMatchObject({
      attemptId: f.records[0]!.attemptId,
      grantId: f.records[0]!.grantId,
      execution: 'running',
      candidate: 'absent',
      candidateDigest: null,
      validationReportDigest: null,
      settlement: 'unknown',
      receiptDigest: null,
      knownUsage: null,
      endedAtMs: null,
      cleanup: { status: 'unknown', workerExited: null },
      dispatchWitness: { status: 'indeterminate', observedRequests: 0 },
    });
    expect(d.totals).toEqual(f.totals);
    expect(d.totals.complete).toBeNull();
    expect(d.totals.reservations.requests).toBe(4);
  });
  it('uses the same Host settlement, exact receipt bytes and zero reservation after completion', () => {
    const s = started();
    s.budget.finish(receipt());
    const d = s.budget.domainSnapshot(),
      f = s.budget.accountingSnapshot(),
      e = s.budget.domainReceiptEvidence(1);
    expect(validateAnalysisAttemptLedger(d)).toEqual(d);
    expect(d.totals).toEqual(f.totals);
    expect(d.attempts[0]).toMatchObject({
      execution: 'completed',
      settlement: 'known',
      knownUsage: { requests: 2, tokens: 100 },
      receiptDigest: e.sha256,
      candidate: 'absent',
      validationReportDigest: null,
    });
    expect(sha(e.text)).toBe(e.sha256);
    expect(e.text.endsWith('\n')).toBe(true);
    expect(f.records[0]!.receiptFingerprint).toBe(sha(e.text.slice(0, -1)));
    expect(f.records[0]!.receiptFingerprint).not.toBe(e.sha256);
    expect(s.budget.usageKnown).toBe(true);
  });
  it('seals the exact returned ledger/receipt bytes with real wx and reads them independently', () => {
    const s = started();
    s.budget.finish(receipt());
    const d = s.budget.domainSnapshot(),
      e = s.budget.domainReceiptEvidence(1),
      dir = mkdtempSync(join(tmpdir(), 'pov-c5-owned-'));
    try {
      const text = JSON.stringify(d) + '\n';
      writeFileSync(join(dir, 'ledger.json'), text, { flag: 'wx' });
      writeFileSync(join(dir, 'receipt.json'), e.text, { flag: 'wx' });
      const read = readAnalysisAttemptLedger(
        readFileSync(join(dir, 'ledger.json'), 'utf8'),
      );
      expect(read.byteSha256).toBe(sha(text));
      expect(read.ledger.attempts[0]!.receiptDigest).toBe(
        sha(readFileSync(join(dir, 'receipt.json'), 'utf8')),
      );
      expect(() =>
        writeFileSync(join(dir, 'receipt.json'), 'replace', { flag: 'wx' }),
      ).toThrow();
      expect(s.budget.domainSnapshot().totals.complete?.requests).toBe(2);
      expect(readFileSync(join(dir, 'receipt.json'), 'utf8')).toBe(e.text);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
  it('does not hold a reference to caller receipt objects or returned snapshots', () => {
    const s = started(),
      r = receipt();
    s.budget.finish(r);
    const e = s.budget.domainReceiptEvidence(1),
      d = s.budget.domainSnapshot();
    r.modelRequests = 4;
    r.usage!.totalTokens = 900;
    d.totals.knownSubtotal.requests = 999;
    d.identity.sourceSha256 = Q;
    d.attempts[0]!.knownUsage!.tokens = 999;
    expect(s.budget.domainReceiptEvidence(1)).toEqual(e);
    expect(s.budget.domainSnapshot().totals.complete?.requests).toBe(2);
    expect(s.budget.domainSnapshot().identity.sourceSha256).toBe(H);
  });
  it('freezes identity before consumer mutation and retains both original config algorithms', () => {
    const s = setup();
    s.bind();
    const original = structuredClone(s.domain.identity);
    s.domain.identity.sourceSha256 = Q;
    s.domain.config.model = 'mutated';
    expect(s.budget.domainSnapshot().identity).toEqual(original);
    s.budget.begin();
    s.budget.finish(receipt());
    expect(s.budget.domainSnapshot().totals.known).toBe(true);
  });
  it.each([false, true])(
    'keeps receipt pricing enumeration distinct from canonical config hashing: reversed=%s',
    (reversed) => {
      const s = setup();
      const entries = Object.entries(s.config.pricing!);
      s.domain.config.pricing = Object.fromEntries(
        reversed ? entries.reverse() : entries,
      );
      s.binding.receiptConfigSha256 = sha(
        JSON.stringify(validateModelConfig(s.domain.config)),
      );
      s.domain.identity.configSha256 = analysisContractDigest(
        validateModelConfig(s.domain.config),
      );
      s.bind();
      s.budget.begin();
      s.budget.finish(receipt({ configSha256: s.binding.receiptConfigSha256 }));
      expect(s.budget.domainSnapshot().identity.configSha256).toBe(
        s.domain.identity.configSha256,
      );
    },
  );
  it.each(['config', 'pricing'])(
    'retains old ordinary-prototype requirements for %s',
    (field) => {
      const s = setup();
      if (field === 'config')
        s.domain.config = Object.assign(Object.create(null), s.domain.config);
      else
        s.domain.config.pricing = Object.assign(
          Object.create(null),
          s.domain.config.pricing,
        );
      expect(() => s.bind()).toThrowError('ANALYSIS_USAGE_INVALID');
      expect(s.budget.accountingSnapshot().binding).toBeNull();
    },
  );
  it('can bind a corrected identity after a rejected preflight without half-installation', () => {
    const s = setup();
    s.domain.identity.sourceSha256 = 'bad';
    expect(() => s.bind()).toThrow();
    s.domain.identity.sourceSha256 = H;
    s.bind();
    expect(s.budget.domainSnapshot().attempts).toEqual([]);
  });
  it('does not infer domain receipt/ACK/acceptance from the legacy v1 adapters', () => {
    const s = started();
    s.budget.receivedCandidate();
    s.budget.finish(receipt());
    s.budget.recordValidation(true, []);
    expect(s.budget.accountingSnapshot().records[0]).toMatchObject({
      candidateReturnedToOrchestrator: true,
      legacyValidation: 'accepted',
    });
    expect(s.budget.domainSnapshot().attempts[0]).toMatchObject({
      candidate: 'absent',
      candidateDigest: null,
      validationReportDigest: null,
    });
  });
  it.each([H, null])(
    'records only an explicit current-attempt candidate observation without pretending settlement: %s',
    (digest) => {
      const s = started(),
        id = s.budget.accountingSnapshot().records[0]!.attemptId;
      s.budget.observeDomainCandidateReceived(id, digest);
      expect(s.budget.domainSnapshot().attempts[0]).toMatchObject({
        candidate: 'received',
        candidateDigest: digest,
        validationReportDigest: null,
        settlement: 'unknown',
      });
      s.budget.finish(receipt());
      s.budget.recordValidation(false, ['ANALYSIS_QUOTE_MISMATCH']);
      expect(s.budget.domainSnapshot().attempts[0]).toMatchObject({
        candidate: 'received',
        validationReportDigest: null,
        firstFailure: 'ANALYSIS_QUOTE_MISMATCH',
      });
    },
  );
  it('rejects cross-attempt, duplicate, malformed and post-terminal candidate observations without mutation', () => {
    const s = started(),
      id = s.budget.accountingSnapshot().records[0]!.attemptId;
    expect(() =>
      s.budget.observeDomainCandidateReceived('foreign', H),
    ).toThrow();
    expect(() => s.budget.observeDomainCandidateReceived(id, 'bad')).toThrow();
    s.budget.observeDomainCandidateReceived(id, H);
    const before = s.budget.domainSnapshot();
    expect(() => s.budget.observeDomainCandidateReceived(id, Q)).toThrow();
    expect(s.budget.domainSnapshot()).toEqual(before);
    s.budget.finish(receipt());
    expect(() => s.budget.observeDomainCandidateReceived(id, Q)).toThrow();
  });
  it.each([
    ['MODEL_CANCELLED', 'cancelled'],
    ['MODEL_DEADLINE_EXCEEDED', 'timed_out'],
    ['MODEL_NETWORK_ERROR', 'failed'],
  ])(
    'keeps actual failure %s unknown without inferring OS exit from diagnostics',
    (code, execution) => {
      const s = started();
      s.budget.fail(code, true);
      const d = s.budget.domainSnapshot();
      expect(d.attempts[0]).toMatchObject({
        execution,
        firstFailure: code,
        settlement: 'unknown',
        receiptDigest: null,
        cleanup: { status: 'unknown', workerExited: null },
      });
      expect(d.totals.complete).toBeNull();
      expect(d.totals.reservations.requests).toBe(4);
      expect(s.budget.canRepair()).toBe(false);
    },
  );
  it('preserves the first known attempt and its receipt when the second has no receipt', () => {
    const s = started();
    s.budget.finish(receipt());
    const e = s.budget.domainReceiptEvidence(1);
    s.budget.begin();
    s.budget.fail('MODEL_NETWORK_ERROR');
    const d = s.budget.domainSnapshot();
    expect(d.attempts).toHaveLength(2);
    expect(d.totals).toEqual(s.budget.accountingSnapshot().totals);
    expect(d.totals.complete).toBeNull();
    expect(d.totals.knownSubtotal.requests).toBe(2);
    expect(d.totals.reservations.requests).toBe(2);
    expect(d.attempts[0]!.receiptDigest).toBe(e.sha256);
    expect(s.budget.domainReceiptEvidence(1)).toEqual(e);
    expect(() => s.budget.domainReceiptEvidence(2)).toThrow();
  });
  it('does not merge attempts or overwrite receipt snapshots after two normal settlements', () => {
    const s = started();
    s.budget.finish(receipt());
    const e = s.budget.domainReceiptEvidence(1);
    s.budget.begin();
    s.budget.finish(receipt({ modelRequests: 1 }));
    const d = s.budget.domainSnapshot();
    expect(d.attempts.map((a) => a.attemptIndex)).toEqual([1, 2]);
    expect(new Set(d.attempts.map((a) => a.attemptId)).size).toBe(2);
    expect(new Set(d.attempts.map((a) => a.grantId)).size).toBe(2);
    expect(d.totals.complete?.requests).toBe(3);
    expect(s.budget.domainReceiptEvidence(1)).toEqual(e);
    expect(s.budget.domainReceiptEvidence(2).attemptId).not.toBe(e.attemptId);
    expect(s.budget.canRepair()).toBe(false);
  });
  it('rejects duplicate settlement before rewriting the existing byte evidence', () => {
    const s = started();
    s.budget.finish(receipt());
    const e = s.budget.domainReceiptEvidence(1);
    expect(() => s.budget.finish(receipt({ modelRequests: 1 }))).toThrowError(
      'ANALYSIS_BUDGET_STATE',
    );
    expect(s.budget.domainReceiptEvidence(1)).toEqual(e);
  });
  it('keeps event history bounded independently of repeated normalized SDK phases', () => {
    const s = started(),
      id = s.budget.accountingSnapshot().records[0]!.attemptId;
    for (let n = 0; n < 200; n++) s.budget.observePhase(phase(1));
    s.budget.observeDomainCandidateReceived(id, H);
    s.budget.finish(receipt());
    const events = s.budget.domainEvents();
    expect(events[0]!.events).toEqual([
      'started',
      'candidate_received',
      'receipt_observed',
      'execution_terminal',
    ]);
    expect(events[0]!.events.length).toBeLessThanOrEqual(8);
    expect(events.flatMap((a) => a.events).length).toBeLessThanOrEqual(24);
    events[0]!.events.length = 0;
    expect(s.budget.domainEvents()[0]!.events).toHaveLength(4);
    expect(s.budget.domainSnapshot().totals.dispatchWitnesses).toBe(1);
  });
  it('fails closed on unrepresentable firstFailure without rewriting known finance or allowing a new attempt', () => {
    const s = started();
    s.budget.finish(receipt());
    const e = s.budget.domainReceiptEvidence(1);
    s.budget.noteFailure('EACCES');
    const ledger = s.budget.domainSnapshot();
    expect(ledger).toMatchObject({
      schemaVersion: 2,
      attempts: [{ firstFailure: 'EACCES', settlement: 'known' }],
      totals: { complete: { requests: 2 } },
    });
    expect(() =>
      validateAnalysisAttemptLedger({
        ...ledger,
        schemaVersion: 1,
        kind: 'pov-analysis-attempt-ledger-1',
      }),
    ).toThrow('ANALYSIS_LEDGER_INVALID');
    expect(s.budget.accountingSnapshot().records[0]).toMatchObject({
      firstFailure: 'EACCES',
      settlement: 'known',
      knownUsage: { requests: 2 },
    });
    expect(s.budget.usageKnown).toBe(true);
    expect(s.budget.canRepair()).toBe(false);
    expect(s.budget.domainReceiptEvidence(1)).toEqual(e);
  });
  it('never erases settled money when serialized receipt bytes exceed their fixed bound by one LF', () => {
    const s = started(),
      r = receipt();
    const n =
      24576 - Buffer.byteLength(JSON.stringify(r)) + r.responseId!.length;
    r.responseId = 'x'.repeat(n);
    expect(Buffer.byteLength(JSON.stringify(r))).toBe(24576);
    s.budget.finish(r);
    expect(s.budget.usageKnown).toBe(true);
    expect(s.budget.accountingSnapshot().totals.complete?.requests).toBe(2);
    expect(() => s.budget.domainSnapshot()).toThrowError(
      'ANALYSIS_RESULT_LIMIT',
    );
    expect(s.budget.canRepair()).toBe(false);
    expect(() => s.budget.domainReceiptEvidence(1)).toThrow();
  });
  it('rejects a witness count beyond its receipt while keeping the financial record and not fabricating complete domain evidence', () => {
    const s = started();
    [1, 2, 3].forEach((n) => s.budget.observePhase(phase(n)));
    // R29-02 replaces rejection by the reader after an invalid settlement
    // with a Host rejection before any settlement. The same failure now reads.
    expect(() => s.budget.finish(receipt())).toThrow('ANALYSIS_USAGE_INVALID');
    const ledger = s.budget.domainSnapshot();
    expect(readAnalysisAttemptLedger(JSON.stringify(ledger)).ledger).toEqual(
      ledger,
    );
    expect(ledger.totals).toMatchObject({
      complete: null,
      knownSubtotal: { requests: 0 },
      reservations: { requests: 4 },
      dispatchWitnesses: 3,
    });
    expect(() => s.budget.domainReceiptEvidence(1)).toThrow();
    expect(s.budget.canRepair()).toBe(false);
  });
  it('does not expose new domain methods as an implicit upgrade of the old finance-only path', () => {
    const s = setup();
    s.budget.bindAccounting(s.binding, 45000);
    s.budget.begin();
    s.budget.finish(receipt());
    expect(s.budget.accountingSnapshot().kind).toBe(
      'pov-analysis-attempt-accounting-1',
    );
    expect(() => s.budget.domainSnapshot()).toThrowError(
      'ANALYSIS_BUDGET_STATE',
    );
    expect(() => s.budget.domainReceiptEvidence(1)).toThrow();
    expect(() => s.budget.domainEvents()).toThrow();
    expect(s.budget.canRepair()).toBe(true);
  });
  it('blocks another grant on unrepresentable metadata even when no consumer requested a domain snapshot', () => {
    const s = started();
    s.budget.finish(receipt());
    s.budget.noteFailure('EACCES');
    // The v1 shape cannot represent it; v2 preserves it without reopening the grant.
    expect(s.budget.canRepair()).toBe(false);
    expect(() => s.budget.begin()).toThrowError('ANALYSIS_BUDGET_EXHAUSTED');
    expect(s.budget.attempts).toBe(1);
    expect(s.budget.usageKnown).toBe(true);
    expect(s.budget.domainSnapshot()).toMatchObject({
      schemaVersion: 2,
      attempts: [{ firstFailure: 'EACCES', settlement: 'known' }],
    });
  });
  it('retains product max-three without expanding the explicit evaluation max-two policy', () => {
    const s = setup({ maxAttempts: 3, maxRequests: 6 });
    s.bind();
    for (let i = 0; i < 3; i++) {
      s.budget.begin();
      s.budget.finish(receipt());
    }
    const d = s.budget.domainSnapshot();
    expect(d.attempts).toHaveLength(3);
    expect(d.totals.complete?.requests).toBe(6);
    expect(
      s.budget.domainEvents().flatMap((a) => a.events).length,
    ).toBeLessThanOrEqual(24);
    expect(() => s.budget.begin()).toThrowError('ANALYSIS_BUDGET_EXHAUSTED');
  });
  it('accepts exactly bounded receipt text and does not confuse it with the +1 LF rejection', () => {
    const s = started(),
      r = receipt();
    r.responseId = 'x'.repeat(
      24575 - Buffer.byteLength(JSON.stringify(r)) + r.responseId!.length,
    );
    s.budget.finish(r);
    expect(Buffer.byteLength(s.budget.domainReceiptEvidence(1).text)).toBe(
      24576,
    );
    expect(s.budget.domainSnapshot().totals.known).toBe(true);
  });
  it('preserves known payment before the original absolute deadline equality error', () => {
    let now = 1000;
    const s = setup(undefined, () => now);
    s.bind();
    s.budget.begin();
    now = s.budget.deadlineAtMs;
    expect(() => s.budget.finish(receipt())).toThrowError(
      'MODEL_DEADLINE_EXCEEDED',
    );
    expect(s.budget.domainSnapshot().totals.complete?.requests).toBe(2);
    expect(s.budget.canRepair()).toBe(false);
  });
  it('keeps a rejected receipt as diagnostic bytes, never as evidence of known settlement', () => {
    const s = started();
    expect(() => s.budget.finish(receipt({ configSha256: Q }))).toThrowError(
      'ANALYSIS_USAGE_INVALID',
    );
    // Accounting may retain the rejected observation's fingerprint, but
    // only the diagnostic collector may retain its shape-safe bytes.
    expect(
      s.budget.accountingSnapshot().records[0]?.receiptFingerprint,
    ).toMatch(/^[a-f0-9]{64}$/);
    expect(() => s.budget.domainReceiptEvidence(1)).toThrow(
      'ANALYSIS_BUDGET_STATE',
    );
    expect(s.budget.usageKnown).toBe(false);
    expect(s.budget.accountingSnapshot().totals.complete).toBeNull();
    expect(s.budget.domainSnapshot()).toMatchObject({
      schemaVersion: 2,
      attempts: [
        {
          firstFailure: 'ANALYSIS_USAGE_INVALID',
          receiptDigest: null,
          settlement: 'unknown',
        },
      ],
      totals: { complete: null, reservations: { requests: 4 } },
    });
  });
  it('does not invoke an unsafe receipt accessor or manufacture receipt evidence', () => {
    const s = started();
    let calls = 0;
    const r = {
      ...receipt(),
      get usage() {
        calls++;
        return null;
      },
    };
    expect(() => s.budget.finish(r as any)).toThrowError(
      'ANALYSIS_USAGE_INVALID',
    );
    expect(calls).toBe(0);
    expect(() => s.budget.domainReceiptEvidence(1)).toThrow();
    expect(s.budget.accountingSnapshot().totals.complete).toBeNull();
  });
  it.each(['accessor', 'proxy'])(
    'rejects unsafe pricing %s before reading its original order',
    (mode) => {
      const s = setup();
      let calls = 0;
      if (mode === 'accessor')
        Object.defineProperty(s.domain.config.pricing, 'input', {
          enumerable: true,
          get() {
            calls++;
            return 1;
          },
        });
      else
        s.domain.config.pricing = new Proxy(s.domain.config.pricing, {
          ownKeys() {
            calls++;
            return [];
          },
        });
      expect(() => s.bind()).toThrowError('ANALYSIS_USAGE_INVALID');
      expect(calls).toBe(0);
    },
  );
  it.each([0, -1, 1.5, 3])(
    'rejects absent or invalid receipt indices without inventing a snapshot: %s',
    (n) => {
      const s = started();
      s.budget.finish(receipt());
      expect(() => s.budget.domainReceiptEvidence(n)).toThrowError(
        'ANALYSIS_BUDGET_STATE',
      );
      expect(s.budget.domainSnapshot().totals.complete?.requests).toBe(2);
    },
  );
});
