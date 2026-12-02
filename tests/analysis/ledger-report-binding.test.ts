// Copyright (c) 2026 quallucan
// Owned, synthetic non-content ledger declarations, not Host/provider receipts.
import { createHash } from 'node:crypto';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateAnalysisEvaluationReport } from '../../tools/verify-b09.mjs';
import {
  analysisContractSnapshot,
  canonicalAnalysisJson,
  analysisContractDigest,
  validateAnalysisAttemptLedger,
  readAnalysisAttemptLedger,
} from '@pdf-of-view/contracts/analysis-attempt-ledger';
import { AnalysisBudget } from '../../services/host/src/analysis/budget.js';
const H = '1'.repeat(64),
  J = '2'.repeat(64);
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const zero = () => ({ requests: 0, toolCalls: 0, tokens: 0, costUsd: 0 });
const examples = JSON.parse(
  readFileSync(
    new URL('./report-v2-metadata-fixture.json', import.meta.url),
    'utf8',
  ),
);
function fixture(two = false) {
  const r: any = structuredClone(
    examples.scenarios.find(
      (s: any) =>
        s.id ===
        (two
          ? 'two-attempt-nonempty-two-case-report'
          : 'single-attempt-nonempty-two-case-report'),
    ).value.report,
  );
  const ledgerFiles: any = {},
    ledgers: any[] = [];
  r.operationsEndedAt = '2026-11-15T00:00:25.000Z';
  r.endedAt = '2026-11-15T00:00:26.000Z';
  r.files[r.authorizationRef] = r.authorizationSha256;
  r.cases.forEach((c: any, i: number) => {
    c.startedAt = `2026-11-15T00:00:${String(i * 10 + 1).padStart(2, '0')}.000Z`;
    c.operationsEndedAt = `2026-11-15T00:00:${String(i * 10 + 4).padStart(2, '0')}.000Z`;
    for (const k of [
      'resultRef',
      'comparisonRef',
      'receiptsRef',
      'eventsRef',
      'readbackRef',
    ])
      if (c[k] !== null) r.files[c[k]] = H;
    ledgers.push({
      schemaVersion: 1,
      kind: 'pov-analysis-attempt-ledger-1',
      parentRunId: c.analysisRunId,
      policyVersion: r.policyVersion,
      identity: {
        documentBinding: {
          paperId: 'paper-' + i,
          documentVersionId: c.documentVersionId,
          parseArtifactId: c.parseArtifactId,
          pdfSha256: c.pdfSha256,
        },
        sourceSha256: H,
        harnessSha256: H,
        candidateSchemaSha256: H,
        rulesSha256: H,
        configSha256: H,
        datasetSha256: H,
        budgetSha256: H,
      },
      deadlineAtMs: Date.parse(c.startedAt) + 45000,
      attempts: c.attemptRefs.map((a: any, n: number) => ({
        attemptId: a.attemptId,
        attemptIndex: n + 1,
        grantId: c.analysisRunId + ':grant:' + (n + 1),
        execution: 'completed',
        candidate: 'accepted',
        candidateDigest: H,
        validationReportDigest: H,
        settlement: 'known',
        receiptDigest: a.receiptDigest,
        knownUsage: { requests: 2, toolCalls: 1, tokens: 100, costUsd: 0.001 },
        reservation: zero(),
        dispatchWitness: { status: 'started', observedRequests: 2 },
        firstFailure: null,
        cleanup: { status: 'exited', workerExited: true },
        startedAtMs: Date.parse(c.startedAt) + 100 + n * 300,
        endedAtMs: Date.parse(c.startedAt) + 200 + n * 300,
      })),
      totals: {
        known: true,
        complete: { ...c.usage },
        knownSubtotal: { ...c.knownSubtotal },
        reservations: zero(),
        dispatchWitnesses: c.usage.requests,
      },
    });
  });
  const f = {
    r,
    ledgerFiles,
    ledgers,
    context: {
      scope: 'storage',
      sourceFingerprint: H,
      buildReceiptSha256: H,
      nodeSha256: H,
      datasetSha256: H,
      ledgerFiles,
    },
  };
  ledgers.forEach((_, i) => seal(f, i));
  return f;
}
function seal(f: ReturnType<typeof fixture>, i = 0) {
  const c = f.r.cases[i],
    text = JSON.stringify(f.ledgers[i]) + '\n';
  f.ledgerFiles[c.ledgerRef] = text;
  c.ledgerSha256 = sha(text);
  f.r.files[c.ledgerRef] = c.ledgerSha256;
}
const check = (f: ReturnType<typeof fixture>) =>
  validateAnalysisEvaluationReport(f.r, f.context);
const rejected = (f: ReturnType<typeof fixture>) =>
  expect(() => check(f)).toThrowError('B09_EVAL_LEDGER_INVALID');
describe('F03-C4 real report entry rejects inconsistent supplied domain Ledger bytes', () => {
  it.each([false, true])(
    'retains valid one/two-attempt declarations as storage-only: two=%s',
    (two) => {
      const f = fixture(two),
        before = JSON.stringify(f),
        out: any = check(f);
      expect(out.status).toBe('storage_validated');
      expect(out.successAdmission).toBe(false);
      expect(out.hostLedgerVerified).toBe(false);
      expect(out.artifactsVerified).toBe(false);
      expect(JSON.stringify(f)).toBe(before);
    },
  );
  it('rejects ledger bytes whose extra newline is not covered by the original file hash', () => {
    const f = fixture();
    f.ledgerFiles[f.r.cases[0].ledgerRef] += '\n';
    rejected(f);
  });
  it('does not substitute canonical structural digest for original file bytes', () => {
    const f = fixture(),
      c = f.r.cases[0];
    c.ledgerSha256 = sha(JSON.stringify(f.ledgers[0]));
    f.r.files[c.ledgerRef] = c.ledgerSha256;
    rejected(f);
  });
  it('requires a supplied file for every entered case including no-receipt failures', () => {
    const f = fixture();
    delete f.ledgerFiles[f.r.cases[0].ledgerRef];
    rejected(f);
  });
  it('rejects unreferenced extra ledger files rather than silently ignoring them', () => {
    const f = fixture();
    f.ledgerFiles['other/ledger.json'] = f.ledgerFiles[f.r.cases[0].ledgerRef];
    rejected(f);
  });
  it('rejects malformed JSON even when its raw byte hash matches the report', () => {
    const f = fixture(),
      c = f.r.cases[0];
    f.ledgerFiles[c.ledgerRef] = '{';
    c.ledgerSha256 = sha('{');
    f.r.files[c.ledgerRef] = c.ledgerSha256;
    rejected(f);
  });
  it.each([
    [
      'wrong parent Run',
      (l: any) => {
        l.parentRunId = 'other-run';
      },
    ],
    [
      'wrong document',
      (l: any) => {
        l.identity.documentBinding.documentVersionId = 'other-doc';
      },
    ],
    [
      'wrong parse artifact',
      (l: any) => {
        l.identity.documentBinding.parseArtifactId = 'other-parse';
      },
    ],
    [
      'wrong PDF',
      (l: any) => {
        l.identity.documentBinding.pdfSha256 = J;
      },
    ],
    [
      'wrong source',
      (l: any) => {
        l.identity.sourceSha256 = J;
      },
    ],
    [
      'wrong dataset',
      (l: any) => {
        l.identity.datasetSha256 = J;
      },
    ],
    [
      'empty records do not cover the reported attempt',
      (l: any) => {
        l.attempts = [];
        l.totals = {
          known: true,
          complete: zero(),
          knownSubtotal: zero(),
          reservations: zero(),
          dispatchWitnesses: 0,
        };
      },
    ],
    [
      'missing receipt digest association',
      (l: any) => {
        l.attempts[0].receiptDigest = J;
      },
    ],
    [
      'noncontinuous index',
      (l: any) => {
        l.attempts[0].attemptIndex = 2;
      },
    ],
    [
      'duplicate IDs',
      (l: any) => {
        l.attempts[1] = { ...structuredClone(l.attempts[0]), attemptIndex: 2 };
      },
    ],
    [
      'duplicate grant identity',
      (l: any) => {
        l.attempts[1].grantId = l.attempts[0].grantId;
      },
    ],
    [
      'reordered real references',
      (l: any) => {
        l.attempts.reverse();
        l.attempts.forEach((a: any, i: number) => {
          a.attemptIndex = i + 1;
        });
      },
    ],
    [
      'known settlement with unknown usage',
      (l: any) => {
        l.attempts[0].knownUsage = null;
      },
    ],
    [
      'known settlement without receipt',
      (l: any) => {
        l.attempts[0].receiptDigest = null;
      },
    ],
    [
      'known settlement with positive reservation',
      (l: any) => {
        l.attempts[0].reservation.requests = 1;
      },
    ],
    [
      'known settlement with tiny cost reservation',
      (l: any) => {
        l.attempts[0].reservation.costUsd = 1e-15;
      },
    ],
    [
      'known settlement with null cost reservation',
      (l: any) => {
        l.attempts[0].reservation.costUsd = null;
      },
    ],
    [
      'known settlement while running',
      (l: any) => {
        l.attempts[0].execution = 'running';
        l.attempts[0].endedAtMs = null;
      },
    ],
    [
      'known settlement without exit observation',
      (l: any) => {
        l.attempts[0].cleanup = { status: 'unknown', workerExited: null };
      },
    ],
    [
      'unknown changed into consumption',
      (l: any) => {
        l.attempts[0].settlement = 'unknown';
      },
    ],
    [
      'unknown preceding another started attempt',
      (l: any) => {
        Object.assign(l.attempts[0], {
          settlement: 'unknown',
          knownUsage: null,
          candidate: 'received',
          validationReportDigest: null,
        });
      },
    ],
    [
      'candidate absent with domain report',
      (l: any) => {
        l.attempts[0].candidate = 'absent';
      },
    ],
    [
      'candidate received with domain report',
      (l: any) => {
        l.attempts[0].candidate = 'received';
      },
    ],
    [
      'domain acceptance missing candidate digest',
      (l: any) => {
        l.attempts[0].candidateDigest = null;
      },
    ],
    [
      'domain acceptance missing report digest',
      (l: any) => {
        l.attempts[0].validationReportDigest = null;
      },
    ],
    [
      'dispatch witness not an invoice',
      (l: any) => {
        l.attempts[0].dispatchWitness = {
          status: 'started',
          observedRequests: 0,
        };
      },
    ],
    [
      'not-dispatched flag with observed requests',
      (l: any) => {
        l.attempts[0].dispatchWitness.status = 'not_dispatched_proven';
      },
    ],
    [
      'wrong witness sum',
      (l: any) => {
        l.totals.dispatchWitnesses++;
      },
    ],
    [
      'wrong complete sum',
      (l: any) => {
        l.totals.complete.tokens++;
      },
    ],
    [
      'wrong subset sum',
      (l: any) => {
        l.totals.knownSubtotal.requests++;
      },
    ],
    [
      'wrong aggregate reservation',
      (l: any) => {
        l.totals.reservations.tokens++;
      },
    ],
    [
      'fake not-started proof',
      (l: any) => {
        l.attempts[0].execution = 'not_started';
        l.attempts[0].settlement = 'not_applicable';
      },
    ],
    [
      'overlapping attempt intervals',
      (l: any) => {
        l.attempts[1].startedAtMs = l.attempts[0].startedAtMs;
      },
    ],
    [
      'start at absolute deadline',
      (l: any) => {
        l.attempts[0].startedAtMs = l.deadlineAtMs;
        l.attempts[0].endedAtMs = l.deadlineAtMs;
      },
    ],
    [
      'state timestamp before its start',
      (l: any) => {
        l.attempts[0].endedAtMs = l.attempts[0].startedAtMs - 1;
      },
    ],
  ] as const)(
    'rejects ledger declaration despite self-consistent report metadata: %s',
    (_label, mutate) => {
      const f = fixture(true);
      mutate(f.ledgers[0]);
      seal(f);
      const before = JSON.stringify(f);
      rejected(f);
      expect(JSON.stringify(f)).toBe(before);
    },
  );
  it.each(['getter', 'proxy'] as const)(
    'rejects a %s ledger file map without invoking its traps',
    (mode) => {
      const f = fixture();
      let calls = 0;
      f.context.ledgerFiles =
        mode === 'getter'
          ? Object.defineProperty({}, f.r.cases[0].ledgerRef, {
              enumerable: true,
              get() {
                calls++;
                return '{}';
              },
            })
          : new Proxy(f.ledgerFiles, {
              ownKeys() {
                calls++;
                return [];
              },
            });
      rejected(f);
      expect(calls).toBe(0);
    },
  );
  it('does not call a declared receipt complete when more requests were observed than it covers', () => {
    const f = fixture();
    f.ledgers[0].attempts[0].dispatchWitness.observedRequests = 3;
    f.ledgers[0].totals.dispatchWitnesses = 3;
    seal(f);
    rejected(f);
  });
});

function totals(values: any[]) {
  return values.reduce(
    (a, b) =>
      Object.fromEntries(
        ['requests', 'toolCalls', 'tokens', 'costUsd'].map((k) => [
          k,
          a[k] === null || b[k] === null ? null : a[k] + b[k],
        ]),
      ),
    zero(),
  );
}
function resync(f: ReturnType<typeof fixture>) {
  f.r.cases.forEach((c: any, i: number) => {
    const l = f.ledgers[i];
    c.usage = l.totals.complete === null ? null : { ...l.totals.complete };
    c.knownSubtotal = { ...l.totals.knownSubtotal };
    c.reservations = { ...l.totals.reservations };
    seal(f, i);
  });
  f.r.totalsKnown = f.r.cases.every((c: any) => c.usage !== null);
  f.r.totals = f.r.totalsKnown
    ? totals(f.r.cases.map((c: any) => c.usage))
    : null;
  f.r.knownSubtotal = totals(f.r.cases.map((c: any) => c.knownSubtotal));
  f.r.reservations = totals(f.r.cases.map((c: any) => c.reservations));
}
function failedLast(two = false) {
  const f = fixture(two),
    c = f.r.cases[0],
    l = f.ledgers[0],
    a = l.attempts.at(-1);
  f.r.status = 'failed';
  c.status = 'failed';
  Object.assign(a, {
    execution: 'failed',
    candidate: 'received',
    validationReportDigest: null,
    settlement: 'unknown',
    receiptDigest: null,
    knownUsage: null,
    reservation: { requests: 2, toolCalls: 8, tokens: 1024, costUsd: null },
    dispatchWitness: { status: 'indeterminate', observedRequests: 0 },
    firstFailure: 'MODEL_NETWORK_ERROR',
    cleanup: { status: 'unknown', workerExited: null },
  });
  c.attemptRefs.at(-1).receiptDigest = null;
  if (!two) c.receiptsRef = null;
  c.resultRef = c.comparisonRef = c.readbackRef = null;
  c.comparisonPassed = c.independentReadback = null;
  c.steps = {
    result: { state: 'failed', reason: 'model_failed' },
    comparison: { state: 'not_reached', reason: 'prior_stage_failed' },
    readback: { state: 'not_reached', reason: 'prior_stage_failed' },
  };
  l.totals = {
    known: false,
    complete: null,
    knownSubtotal: totals(
      l.attempts.flatMap((x: any) =>
        x.knownUsage === null ? [] : [x.knownUsage],
      ),
    ),
    reservations: { ...a.reservation },
    dispatchWitnesses: two ? 2 : 0,
  };
  resync(f);
  return f;
}
describe('F03-C4 additional read-contract controls (not backdated business RED)', () => {
  it('marks supplied Ledger checks separately from grant/Host/live authentication', () => {
    const out: any = check(fixture());
    expect(out.ledgerMetadataValidated).toBe(true);
    expect(out.ledgerFilesChecked).toBe(2);
    expect(out.ledgerScope).toBe(
      'supplied_ledger_bytes_and_report_consistency_only',
    );
    expect(out.grantsReportsReceiptsAndEventsVerified).toBe(false);
    expect(out.hostLedgerVerified).toBe(false);
    expect(out.successAdmission).toBe(false);
  });
  it('keeps original storage-only scope when no ledger files are supplied', () => {
    const f = fixture(),
      { ledgerFiles: _files, ...context } = f.context;
    const out: any = validateAnalysisEvaluationReport(f.r, context);
    expect(out.scope).toBe('report_structure_only');
    expect(out).not.toHaveProperty('ledgerMetadataValidated');
    expect(out.hostLedgerVerified).toBe(false);
  });
  it.each([null, undefined, [], 1, false])(
    'does not downgrade a present invalid ledgerFiles=%s to legacy storage',
    (value) => {
      const f = fixture();
      (f.context as any).ledgerFiles = value;
      rejected(f);
    },
  );
  it('rejects a ledgerFiles context accessor without invoking it', () => {
    const f = fixture();
    let calls = 0;
    Object.defineProperty(f.context, 'ledgerFiles', {
      enumerable: true,
      get() {
        calls++;
        return f.ledgerFiles;
      },
    });
    rejected(f);
    expect(calls).toBe(0);
  });
  it.each([false, true])(
    'saves a failed missing receipt with every record retained: second=%s',
    (two) => {
      const f = failedLast(two),
        before = JSON.stringify(f),
        out: any = check(f);
      expect(out.ledgerMetadataValidated).toBe(true);
      expect(out.modelRequests).toBeNull();
      expect(out.successAdmission).toBe(false);
      expect(f.r.cases[0].attemptRefs).toHaveLength(two ? 2 : 1);
      expect(f.ledgers[0].totals.knownSubtotal.requests).toBe(two ? 2 : 0);
      expect(JSON.stringify(f)).toBe(before);
      delete f.ledgerFiles[f.r.cases[0].ledgerRef];
      rejected(f);
    },
  );
  it('does not promote an opaque diagnostic receipt digest or zero reservations into known usage', () => {
    const f = failedLast();
    f.ledgers[0].attempts[0].receiptDigest = J;
    f.r.cases[0].attemptRefs[0].receiptDigest = J;
    f.ledgers[0].attempts[0].reservation = zero();
    f.ledgers[0].totals.reservations = zero();
    resync(f);
    expect((check(f) as any).modelRequests).toBeNull();
    expect(f.ledgers[0].totals.known).toBe(false);
  });
  it('allows an observed subset of requests, without using witness count as an invoice', () => {
    const f = fixture();
    f.ledgers[0].attempts[0].dispatchWitness.observedRequests = 1;
    f.ledgers[0].totals.dispatchWitnesses = 1;
    seal(f);
    expect((check(f) as any).modelRequests).toBe(4);
    expect(f.ledgers[0].totals.complete.requests).toBe(2);
  });
  it('preserves null unknown prices rather than filling known request/token usage with zero cost', () => {
    const f = fixture();
    f.r.status = 'failed';
    f.ledgers[0].attempts[0].knownUsage.costUsd = null;
    f.ledgers[0].totals.complete.costUsd = null;
    f.ledgers[0].totals.knownSubtotal.costUsd = null;
    resync(f);
    expect((check(f) as any).estimatedCostUsd).toBeNull();
    expect(f.r.totals.costUsd).toBeNull();
    expect(f.ledgers[0].totals.known).toBe(true);
  });
  it('can retain three product-bound records in a failed declaration without allowing a third evaluation attempt', () => {
    const f = fixture(true),
      c = f.r.cases[0],
      l = f.ledgers[0],
      a = structuredClone(l.attempts[1]);
    Object.assign(a, {
      attemptId: l.parentRunId + ':3',
      attemptIndex: 3,
      grantId: l.parentRunId + ':grant:3',
      startedAtMs: a.startedAtMs + 300,
      endedAtMs: a.endedAtMs + 300,
    });
    l.attempts.push(a);
    c.attemptRefs.push({
      attemptId: a.attemptId,
      attemptIndex: 3,
      receiptDigest: a.receiptDigest,
      eventsDigest: H,
    });
    l.totals.complete = totals(l.attempts.map((x: any) => x.knownUsage));
    l.totals.knownSubtotal = { ...l.totals.complete };
    l.totals.dispatchWitnesses = 6;
    f.r.status = 'failed';
    c.status = 'failed';
    resync(f);
    expect((check(f) as any).successAdmission).toBe(false);
    f.r.status = 'passed';
    expect(() => check(f)).toThrow();
  });
  it('checks real owned wx ledger bytes without overwriting a collision or claiming formal admission', () => {
    const dir = mkdtempSync(join(tmpdir(), 'pov-ledger-contract-'));
    try {
      const f = fixture(),
        c = f.r.cases[0],
        path = join(dir, 'ledger.json');
      writeFileSync(path, f.ledgerFiles[c.ledgerRef], { flag: 'wx' });
      expect(() => writeFileSync(path, '{}', { flag: 'wx' })).toThrowError();
      f.context.ledgerFiles[c.ledgerRef] = readFileSync(path, 'utf8');
      expect((check(f) as any).ledgerFilesChecked).toBe(2);
      expect(readFileSync(path, 'utf8')).toBe(f.ledgerFiles[c.ledgerRef]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
  it.each([false, true])(
    'rejects decoded duplicate JSON keys without trusting JSON.parse last-value behavior: escaped=%s',
    (escaped) => {
      const f = fixture(),
        c = f.r.cases[0],
        key = escaped ? '\\u0073chemaVersion' : 'schemaVersion';
      const text = f.ledgerFiles[c.ledgerRef].replace(
        '"schemaVersion":1',
        '"schemaVersion":1,"' + key + '":1',
      );
      f.ledgerFiles[c.ledgerRef] = text;
      c.ledgerSha256 = sha(text);
      f.r.files[c.ledgerRef] = c.ledgerSha256;
      rejected(f);
    },
  );
  it('rejects a matching-hash Ledger text above 8192 UTF-8 bytes without truncating', () => {
    const f = fixture(),
      c = f.r.cases[0],
      text = f.ledgerFiles[c.ledgerRef].padEnd(8193, ' ');
    f.ledgerFiles[c.ledgerRef] = text;
    c.ledgerSha256 = sha(text);
    f.r.files[c.ledgerRef] = c.ledgerSha256;
    rejected(f);
  });
  it('does not relabel the actual unchanged Host accounting bridge as a domain Ledger', () => {
    const old = new AnalysisBudget(
      {},
      undefined,
      () => 1000,
    ).accountingSnapshot();
    expect(old.kind).toBe('pov-analysis-attempt-accounting-1');
    expect(() => validateAnalysisAttemptLedger(old)).toThrowError(
      'ANALYSIS_LEDGER_INVALID',
    );
  });
  it('returns independent safe clones without mutating input metadata', () => {
    const l = fixture().ledgers[0],
      before = JSON.stringify(l),
      out = validateAnalysisAttemptLedger(l);
    out.attempts[0]!.candidateDigest = J;
    expect(JSON.stringify(l)).toBe(before);
    expect(validateAnalysisAttemptLedger(l).attempts[0]!.candidateDigest).toBe(
      H,
    );
  });
  it('treats an explicit not-started declaration as data consistency, not actual dispatch proof', () => {
    const l = fixture().ledgers[0];
    Object.assign(l.attempts[0], {
      execution: 'not_started',
      candidate: 'absent',
      candidateDigest: null,
      validationReportDigest: null,
      settlement: 'not_applicable',
      receiptDigest: null,
      knownUsage: null,
      reservation: zero(),
      dispatchWitness: { status: 'not_dispatched_proven', observedRequests: 0 },
      cleanup: { status: 'not_started', workerExited: null },
      startedAtMs: null,
      endedAtMs: null,
    });
    l.totals = {
      known: true,
      complete: zero(),
      knownSubtotal: zero(),
      reservations: zero(),
      dispatchWitnesses: 0,
    };
    expect(validateAnalysisAttemptLedger(l).attempts[0]!.settlement).toBe(
      'not_applicable',
    );
    l.attempts[0].cleanup.workerExited = true;
    expect(() => validateAnalysisAttemptLedger(l)).toThrowError(
      'ANALYSIS_LEDGER_INVALID',
    );
  });
});
describe('F03-C4 shared canonical structure digest safety, not original file hash', () => {
  it('sorts integer-like object keys lexically, recursively, without sorting arrays or adding newline', () => {
    const a = {
      '2': 'two',
      '10': 'ten',
      nested: { z: 2, a: 1 },
      list: [{ b: 2, a: 1 }, 0],
    };
    const canonical =
      '{"10":"ten","2":"two","list":[{"a":1,"b":2},0],"nested":{"a":1,"z":2}}';
    expect(canonicalAnalysisJson(a)).toBe(canonical);
    expect(analysisContractDigest(a)).toBe(sha(canonical));
    expect(analysisContractDigest(a)).not.toBe(sha(JSON.stringify(a) + '\n'));
  });
  it('distinguishes original file formatting bytes from canonical structure identity', () => {
    const l = fixture().ledgers[0],
      a = JSON.stringify(l) + '\n',
      b = JSON.stringify(l, null, 2) + '\n';
    const first = readAnalysisAttemptLedger(a),
      second = readAnalysisAttemptLedger(b);
    expect(first.byteSha256).not.toBe(second.byteSha256);
    expect(analysisContractDigest(first.ledger, 8192)).toBe(
      analysisContractDigest(second.ledger, 8192),
    );
  });
  it.each(['getter', 'proxy', 'toJSON'] as const)(
    'never invokes %s while rejecting unsafe digest input',
    (kind) => {
      let calls = 0;
      const value =
        kind === 'getter'
          ? Object.defineProperty({}, 'x', {
              enumerable: true,
              get() {
                calls++;
                return 0;
              },
            })
          : kind === 'proxy'
            ? new Proxy(
                {},
                {
                  ownKeys() {
                    calls++;
                    return [];
                  },
                },
              )
            : {
                toJSON() {
                  calls++;
                  return {};
                },
              };
      expect(() => analysisContractDigest(value)).toThrowError(
        'ANALYSIS_LEDGER_INVALID',
      );
      expect(calls).toBe(0);
    },
  );
  it.each([
    NaN,
    Infinity,
    -Infinity,
    undefined,
    Symbol('not-json'),
    1n,
    new Date(0),
    new Map(),
    Object.create({ x: 1 }),
    JSON.parse('{"__proto__":{}}'),
    JSON.parse('{"constructor":0}'),
    JSON.parse('{"prototype":0}'),
  ])('rejects non-plain or unsafe input %#', (value) => {
    expect(() => analysisContractSnapshot(value)).toThrowError(
      'ANALYSIS_LEDGER_INVALID',
    );
  });
  it('rejects cycles, sparse arrays and extra array properties while permitting shared noncyclic data', () => {
    const cycle: any = {};
    cycle.self = cycle;
    expect(() => analysisContractDigest(cycle)).toThrow();
    expect(() => analysisContractDigest(new Array(1))).toThrow();
    const array: any = [0];
    array.extra = 1;
    expect(() => analysisContractDigest(array)).toThrow();
    const shared = { x: 1 };
    expect(canonicalAnalysisJson([shared, shared])).toBe('[{"x":1},{"x":1}]');
  });
  it('retains the exact 16-depth and 1000-array limits', () => {
    let value: any = 0;
    for (let i = 0; i < 16; i++) value = [value];
    expect(() => canonicalAnalysisJson(value)).not.toThrow();
    expect(() => canonicalAnalysisJson([value])).toThrow();
    expect(() => canonicalAnalysisJson(new Array(1000).fill(0))).not.toThrow();
    expect(() => canonicalAnalysisJson(new Array(1001).fill(0))).toThrow();
  });
  it('rejects node8193 without treating a large bounded byte budget as permission to raise the node cap', () => {
    const value: any = Object.fromEntries(
      Array.from({ length: 8 }, (_, i) => ['g' + i, new Array(1000).fill(0)]),
    );
    value.extra = new Array(182).fill(0);
    expect(() => canonicalAnalysisJson(value, 49152)).not.toThrow();
    value.extra.push(0);
    expect(() => canonicalAnalysisJson(value, 49152)).toThrow();
  });
  it('checks exact UTF-8/escaped JSON bytes and rejects unsupported caller limits', () => {
    expect(() => canonicalAnalysisJson('x'.repeat(8190), 8192)).not.toThrow();
    expect(() => canonicalAnalysisJson('x'.repeat(8191), 8192)).toThrow();
    expect(() => canonicalAnalysisJson('中'.repeat(2730), 8192)).not.toThrow();
    expect(() => canonicalAnalysisJson('中'.repeat(2731), 8192)).toThrow();
    expect(() => canonicalAnalysisJson({}, 1000000 as any)).toThrow();
  });
});

function runningAt(f: ReturnType<typeof fixture>, startedAtMs: number) {
  Object.assign(f.ledgers[0].attempts.at(-1), {
    execution: 'running',
    startedAtMs,
    endedAtMs: null,
  });
  seal(f);
}
describe('R12-01 actual report entry binds running starts to the inclusive case window', () => {
  it.each([false, true])(
    'rejects case-end plus1 while preserving a valid unknown Ledger: second=%s',
    (two) => {
      const f = failedLast(two),
        c = f.r.cases[0];
      runningAt(f, Date.parse(c.operationsEndedAt) + 1);
      expect(() => validateAnalysisAttemptLedger(f.ledgers[0])).not.toThrow();
      const { ledgerFiles: _files, ...context } = f.context;
      expect(validateAnalysisEvaluationReport(f.r, context).status).toBe(
        'storage_validated',
      );
      const before = JSON.stringify(f);
      rejected(f);
      expect(JSON.stringify(f)).toBe(before);
    },
  );
  it.each([false, true])(
    'rejects a start after report endedAt even if it precedes the Ledger deadline: second=%s',
    (two) => {
      const f = failedLast(two);
      runningAt(f, Date.parse(f.r.endedAt) + 1);
      expect(f.ledgers[0].attempts.at(-1).startedAtMs).toBeLessThan(
        f.ledgers[0].deadlineAtMs,
      );
      expect(() => validateAnalysisAttemptLedger(f.ledgers[0])).not.toThrow();
      rejected(f);
    },
  );
  it.each([false, true])(
    'retains a running start exactly at case operationsEndedAt: second=%s',
    (two) => {
      const f = failedLast(two);
      runningAt(f, Date.parse(f.r.cases[0].operationsEndedAt));
      const before = JSON.stringify(f),
        out: any = check(f);
      expect(out.ledgerMetadataValidated).toBe(true);
      expect(out.successAdmission).toBe(false);
      expect(out.modelRequests).toBeNull();
      expect(f.ledgers[0].totals.knownSubtotal.requests).toBe(two ? 2 : 0);
      expect(f.ledgers[0].attempts.at(-1)).toMatchObject({
        execution: 'running',
        endedAtMs: null,
        settlement: 'unknown',
        receiptDigest: null,
        knownUsage: null,
      });
      expect(f.r.cases[0].attemptRefs).toHaveLength(two ? 2 : 1);
      expect(JSON.stringify(f)).toBe(before);
    },
  );
  it.each([false, true])(
    'retains a running start just inside case operationsEndedAt: second=%s',
    (two) => {
      const f = failedLast(two);
      runningAt(f, Date.parse(f.r.cases[0].operationsEndedAt) - 1);
      const before = JSON.stringify(f);
      expect((check(f) as any).ledgerMetadataValidated).toBe(true);
      expect(JSON.stringify(f)).toBe(before);
    },
  );
  it('retains the inclusive case-start lower boundary without pretending the attempt completed', () => {
    const f = failedLast();
    runningAt(f, Date.parse(f.r.cases[0].startedAt));
    expect((check(f) as any).ledgerMetadataValidated).toBe(true);
    expect(f.ledgers[0].attempts[0].endedAtMs).toBeNull();
    expect(f.ledgers[0].totals.complete).toBeNull();
  });
  it.each([-1, 0])(
    'keeps the absolute Ledger deadline strict while case-end equality is inclusive: delta=%s',
    (delta) => {
      const f = failedLast(),
        deadline = f.ledgers[0].deadlineAtMs,
        next = f.r.cases[1],
        shift = deadline + 1000 - Date.parse(next.startedAt);
      f.r.cases[0].operationsEndedAt = new Date(deadline).toISOString();
      next.startedAt = new Date(deadline + 1000).toISOString();
      next.operationsEndedAt = new Date(deadline + 4000).toISOString();
      f.ledgers[1].deadlineAtMs += shift;
      f.ledgers[1].attempts.forEach((a: any) => {
        a.startedAtMs += shift;
        a.endedAtMs += shift;
      });
      f.r.operationsEndedAt = new Date(deadline + 5000).toISOString();
      f.r.endedAt = new Date(deadline + 6000).toISOString();
      seal(f, 1);
      runningAt(f, deadline + delta);
      if (delta === 0) {
        expect(() => validateAnalysisAttemptLedger(f.ledgers[0])).toThrowError(
          'ANALYSIS_LEDGER_INVALID',
        );
        rejected(f);
      } else {
        expect(() => validateAnalysisAttemptLedger(f.ledgers[0])).not.toThrow();
        expect((check(f) as any).ledgerMetadataValidated).toBe(true);
      }
    },
  );
  it('does not claim Ledger checking in original report-only storage when no Ledger text was supplied', () => {
    const f = failedLast();
    runningAt(f, Date.parse(f.r.cases[0].operationsEndedAt) + 1);
    const { ledgerFiles: _files, ...context } = f.context,
      out: any = validateAnalysisEvaluationReport(f.r, context);
    expect(out.scope).toBe('report_structure_only');
    expect(out).not.toHaveProperty('ledgerMetadataValidated');
    expect(out.hostLedgerVerified).toBe(false);
    expect(out.successAdmission).toBe(false);
  });
});
