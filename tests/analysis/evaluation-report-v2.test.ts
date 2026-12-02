// Copyright (c) 2026 quallucan
// Synthetic metadata controls only: no model/SDK/DB/readback execution or live grant.
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { describe, it, expect, vi } from 'vitest';
import {
  validateAnalysisEvaluationReport,
  verifyAnalysisEvidence,
} from '../../tools/verify-b09.mjs';
const examples = JSON.parse(
  readFileSync(
    new URL('./report-v2-metadata-fixture.json', import.meta.url),
    'utf8',
  ),
);
const H = '1'.repeat(64);
const context: any = {
  scope: 'storage',
  sourceFingerprint: H,
  buildReceiptSha256: H,
  nodeSha256: H,
  datasetSha256: H,
};
function report(id = 'single-attempt-nonempty-two-case-report'): any {
  const r = structuredClone(
    examples.scenarios.find((s: any) => s.id === id).value.report,
  );
  r.operationsEndedAt = '2026-11-15T00:00:25.000Z';
  r.endedAt = '2026-11-15T00:00:26.000Z';
  r.files[r.authorizationRef] = r.authorizationSha256;
  r.cases.forEach((c: any, i: number) => {
    c.startedAt = `2026-11-15T00:00:${String(i * 10 + 1).padStart(2, '0')}.000Z`;
    c.operationsEndedAt = `2026-11-15T00:00:${String(i * 10 + 4).padStart(2, '0')}.000Z`;
    for (const key of [
      'resultRef',
      'comparisonRef',
      'receiptsRef',
      'eventsRef',
      'readbackRef',
      'ledgerRef',
    ]) {
      if (c[key] !== null)
        r.files[c[key]] = key === 'ledgerRef' ? c.ledgerSha256 : H;
    }
  });
  return r;
}
const check = (r: any) => {
  const out = validateAnalysisEvaluationReport(r, context);
  if (!('successAdmission' in out))
    throw new Error('STORAGE_RESULT_SCOPE_MISSING');
  return out;
};
describe('v2 storage domain through the production report validation entry', () => {
  it.each([
    'single-attempt-nonempty-two-case-report',
    'two-attempt-nonempty-two-case-report',
    'known-first-unknown-second-receipt-absent',
    'first-attempt-no-receipt-comparison-not-reached',
    'comparison-not-reached-with-result-preserved',
    'independent-readback-failed',
  ])(
    'saves declared metadata without claiming artifact or admission verification: %s',
    (id) => {
      const r = report(id),
        before = JSON.stringify(r),
        out = check(r);
      expect(out.status).toBe('storage_validated');
      expect(out.scope).toBe('report_structure_only');
      expect(out.successAdmission).toBe(false);
      expect(out.artifactsVerified).toBe(false);
      expect(out.hostLedgerVerified).toBe(false);
      expect(JSON.stringify(r)).toBe(before);
    },
  );
  it('preserves a preparation failure with both cases explicitly not reached', () => {
    const r = report();
    r.status = 'failed';
    r.cases = [];
    r.notStartedCases = ['conference-review', 'letter-experiment'].map(
      (id) => ({ id, reason: 'preparation_failed' }),
    );
    const zero = { requests: 0, toolCalls: 0, tokens: 0, costUsd: 0 };
    r.totals = { ...zero };
    r.knownSubtotal = { ...zero };
    r.reservations = { ...zero };
    expect(check(r).successAdmission).toBe(false);
  });
  it('does not upgrade unknown complete usage to the known subset', () => {
    const r = report('known-first-unknown-second-receipt-absent');
    expect(r.totals).toBeNull();
    expect(r.totalsKnown).toBe(false);
    expect(check(r).modelRequests).toBeNull();
    r.totals = { ...r.knownSubtotal };
    r.totalsKnown = true;
    expect(() => check(r)).toThrow();
  });
  it('R6-01 rejects joint case/root promotion of a known subset while unknown reservations remain', () => {
    const r = report('known-first-unknown-second-receipt-absent');
    r.cases[0].usage = { ...r.cases[0].knownSubtotal };
    r.totals = { ...r.knownSubtotal };
    r.totalsKnown = true;
    const before = JSON.stringify(r);
    expect(r.cases[0].attemptRefs).toHaveLength(2);
    expect(r.cases[0].attemptRefs[1].receiptDigest).toBeNull();
    expect(() => check(r)).toThrow();
    expect(JSON.stringify(r)).toBe(before);
  });
  it.each([
    ['requests', 1],
    ['toolCalls', 1],
    ['tokens', 1],
    ['costUsd', 0.001],
    ['costUsd', 1e-15],
    ['costUsd', null],
  ] as const)(
    'R6-01 complete usage rejects joint case/root reservation %s=%s',
    (field, value) => {
      const r = report();
      r.status = 'failed';
      r.cases[0].reservations[field] = value;
      r.reservations[field] = value;
      const before = JSON.stringify(r);
      expect(() => check(r)).toThrow();
      expect(JSON.stringify(r)).toBe(before);
    },
  );
  it('R6-01 does not treat a near-zero root reservation as zero via cost tolerance', () => {
    const r = report();
    r.status = 'failed';
    r.reservations.costUsd = 1e-15;
    expect(() => check(r)).toThrow();
  });
  it('R6-01 checks known case reservations even when another case keeps the root unknown', () => {
    const r = report();
    r.status = 'failed';
    r.cases[0].reservations.tokens = 1;
    r.cases[1].status = 'failed';
    r.cases[1].usage = null;
    r.cases[1].reservations.tokens = 150;
    r.reservations.tokens = 151;
    r.totals = null;
    r.totalsKnown = false;
    expect(() => check(r)).toThrow();
  });
  it('R6-01 retains genuine unknown complete usage, its subset and unresolved reservations', () => {
    const r = report('known-first-unknown-second-receipt-absent'),
      before = JSON.stringify(r);
    const out = check(r);
    expect(r.cases[0].usage).toBeNull();
    expect(r.totals).toBeNull();
    expect(r.totalsKnown).toBe(false);
    expect(r.knownSubtotal.requests).toBe(2);
    expect(r.reservations.requests).toBe(2);
    expect(out.modelRequests).toBeNull();
    expect(out.successAdmission).toBe(false);
    expect(JSON.stringify(r)).toBe(before);
  });
  it('R6-01 zero declared reservations alone never promote unknown to known', () => {
    // Deliberately only a metadata declaration, not an authenticated Host ledger.
    const r = report('known-first-unknown-second-receipt-absent');
    const zero = { requests: 0, toolCalls: 0, tokens: 0, costUsd: 0 };
    r.cases[0].reservations = { ...zero };
    r.reservations = { ...zero };
    const before = JSON.stringify(r),
      out = check(r);
    expect(out.modelRequests).toBeNull();
    expect(out.hostLedgerVerified).toBe(false);
    expect(r.cases[0].usage).toBeNull();
    expect(r.totals).toBeNull();
    expect(r.totalsKnown).toBe(false);
    expect(JSON.stringify(r)).toBe(before);
  });
  it('R6-01 known usage with explicit zero reservations stays storage-only', () => {
    const r = report(),
      before = JSON.stringify(r),
      out = check(r);
    for (const c of r.cases)
      expect(Object.values(c.reservations)).toEqual([0, 0, 0, 0]);
    expect(out.modelRequests).toBe(r.totals.requests);
    expect(out.successAdmission).toBe(false);
    expect(out.hostLedgerVerified).toBe(false);
    expect(JSON.stringify(r)).toBe(before);
  });
  it.each([
    'single-attempt-nonempty-two-case-report',
    'two-attempt-nonempty-two-case-report',
  ])(
    'R6-01 retains already-settled usage despite later receipt artifact failure: %s',
    (id) => {
      // Synthetic shape of the R4/R5 protected situation; not new SDK/I/O proof.
      const r = report(id),
        c = r.cases[0],
        complete = structuredClone(r.totals);
      r.status = 'failed';
      c.status = 'failed';
      for (const field of [
        'receiptsRef',
        'eventsRef',
        'resultRef',
        'comparisonRef',
        'readbackRef',
      ]) {
        delete r.files[c[field]];
        c[field] = null;
      }
      for (const a of c.attemptRefs) {
        a.receiptDigest = null;
        a.eventsDigest = null;
      }
      c.steps = {
        result: { state: 'failed', reason: 'publication_blocked' },
        comparison: { state: 'not_reached', reason: 'prior_stage_failed' },
        readback: { state: 'not_reached', reason: 'prior_stage_failed' },
      };
      c.comparisonPassed = null;
      c.independentReadback = null;
      const before = JSON.stringify(r),
        out = check(r);
      expect(out.modelRequests).toBe(complete.requests);
      expect(out.totalTokens).toBe(complete.tokens);
      expect(out.estimatedCostUsd).toBe(complete.costUsd);
      expect(out.successAdmission).toBe(false);
      expect(out.artifactsVerified).toBe(false);
      expect(out.hostLedgerVerified).toBe(false);
      expect(r.totalsKnown).toBe(true);
      expect(r.totals).toEqual(complete);
      expect(c.usage).toEqual(c.knownSubtotal);
      expect(Object.values(c.reservations)).toEqual([0, 0, 0, 0]);
      expect(JSON.stringify(r)).toBe(before);
    },
  );
  it.each(['provider_live', 'contract_fixture', undefined])(
    'storage validation is not successful admission in scope %s',
    (scope) => {
      expect(() =>
        validateAnalysisEvaluationReport(report(), { ...context, scope }),
      ).toThrow();
    },
  );
  it('the actual file verifier rejects v2 before reading declared artifacts', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'pov-v2-storage-file-'));
    try {
      const path = join(dir, 'report.json');
      writeFileSync(path, JSON.stringify(report()));
      await expect(verifyAnalysisEvidence(path)).rejects.toMatchObject({
        code: 'B09_EVAL_V2_ADMISSION_NOT_IMPLEMENTED',
      });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
  it('the actual formal CLI cannot turn storage-valid metadata into passed', () => {
    const dir = mkdtempSync(join(tmpdir(), 'pov-v2-storage-cli-'));
    try {
      const path = join(dir, 'report.json');
      writeFileSync(path, JSON.stringify(report()));
      const cli = spawnSync(
        process.execPath,
        [fileURLToPath(new URL('../../tools/verify-b09.mjs', import.meta.url))],
        {
          encoding: 'utf8',
          env: { ...process.env, POV_B09_ANALYSIS_REPORT: path },
        },
      );
      expect(cli.status).toBe(2);
      expect(cli.stdout.trim()).toBe('');
      expect(cli.stderr.trim()).toBe('B09_EVAL_V2_ADMISSION_NOT_IMPLEMENTED');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
  it('cannot turn a fixture into provider evidence by changing its mode alone', () => {
    const r = report();
    r.evidenceMode = 'provider_live';
    expect(() => check(r)).toThrow();
    r.mock = false;
    expect(check(r).successAdmission).toBe(false);
    expect(() =>
      validateAnalysisEvaluationReport(r, {
        ...context,
        scope: 'provider_live',
      }),
    ).toThrow();
  });
  const mutations: [string, (r: any) => void][] = [
    ['missing case coverage', (r) => r.cases.pop()],
    ['duplicate case', (r) => (r.cases[1].id = r.cases[0].id)],
    [
      'case also not started',
      (r) => {
        r.status = 'failed';
        r.notStartedCases = [{ id: r.cases[0].id, reason: 'prior_failure' }];
      },
    ],
    ['root request total', (r) => r.totals.requests++],
    ['root tools subtotal', (r) => r.knownSubtotal.toolCalls++],
    ['root token total', (r) => r.totals.tokens++],
    ['root cost total', (r) => (r.totals.costUsd = 0)],
    ['case known subtotal', (r) => r.cases[0].knownSubtotal.requests++],
    ['root reservations', (r) => r.reservations.requests++],
    [
      'comparison ref missing after execution',
      (r) => (r.cases[0].comparisonRef = null),
    ],
    [
      'comparison bool missing after execution',
      (r) => (r.cases[0].comparisonPassed = null),
    ],
    [
      'readback executed without successful comparison',
      (r) => {
        r.cases[0].steps.comparison = {
          state: 'failed',
          reason: 'comparison_failed',
        };
        r.cases[0].comparisonPassed = false;
      },
    ],
    [
      'failed result still carries a result ref',
      (r) => {
        r.cases[0].steps.result = { state: 'failed', reason: 'host_rejected' };
      },
    ],
    [
      'not reached is not a failed check',
      (r) => {
        r.cases[0].steps.readback = {
          state: 'not_reached',
          reason: 'prior_stage_failed',
        };
        r.cases[0].independentReadback = false;
        r.cases[0].readbackRef = null;
      },
    ],
    ['missing ledger file hash', (r) => delete r.files[r.cases[0].ledgerRef]],
    [
      'wrong ledger byte hash',
      (r) => (r.files[r.cases[0].ledgerRef] = '2'.repeat(64)),
    ],
    ['missing result file hash', (r) => delete r.files[r.cases[0].resultRef]],
    ['unsafe ref', (r) => (r.cases[0].ledgerRef = '../ledger.json')],
    ['unsafe extra file', (r) => (r.files['../other.json'] = H)],
    [
      'duplicate attempt id',
      (r) => {
        const a = r.cases[0].attemptRefs;
        r.cases[0].attemptRefs = [a[0], { ...a[0], attemptIndex: 2 }];
      },
    ],
    ['attempt index gap', (r) => (r.cases[0].attemptRefs[0].attemptIndex = 2)],
    [
      'three attempts cannot claim passed',
      (r) => {
        const a = r.cases[0].attemptRefs[0];
        r.cases[0].attemptRefs = [1, 2, 3].map((i) => ({
          ...a,
          attemptIndex: i,
          attemptId: 'a' + i,
        }));
      },
    ],
    [
      'passed report with missing receipt',
      (r) => (r.cases[0].attemptRefs[0].receiptDigest = null),
    ],
    [
      'passed report with unknown complete cost',
      (r) => {
        r.cases[0].usage.costUsd = null;
        r.cases[0].knownSubtotal.costUsd = null;
        r.totals.costUsd = null;
        r.knownSubtotal.costUsd = null;
      },
    ],
    [
      'case outside root time',
      (r) => (r.cases[0].operationsEndedAt = '2026-11-15T00:00:27.000Z'),
    ],
    [
      'case overlapping prior case',
      (r) => (r.cases[1].startedAt = r.cases[0].startedAt),
    ],
    ['invalid ISO time', (r) => (r.startedAt = '2026-11-15 not a date')],
    ['stale source binding', (r) => (r.sourceFingerprint = '2'.repeat(64))],
    ['unknown field', (r) => (r.apiKey = 'not-a-real-key')],
  ];
  it.each(mutations)('rejects %s', (_name, mutate) => {
    const r = report();
    mutate(r);
    expect(() => check(r)).toThrow();
  });
  it('rejects an accessor before reading schemaVersion', () => {
    const get = vi.fn(() => 2),
      r = report();
    Object.defineProperty(r, 'schemaVersion', { enumerable: true, get });
    expect(() => check(r)).toThrow();
    expect(get).not.toHaveBeenCalled();
  });
  it('does not invoke getters, proxy traps or toJSON', () => {
    const trap = vi.fn();
    for (const field of ['cases', 'files']) {
      const r = report();
      Object.defineProperty(r, field, { enumerable: true, get: trap });
      expect(() => check(r)).toThrow();
    }
    const p = new Proxy(report(), { ownKeys: trap });
    expect(() => check(p)).toThrow();
    const r = report();
    r.toJSON = trap;
    expect(() => check(r)).toThrow();
    expect(trap).not.toHaveBeenCalled();
  });
  it('rejects sparse arrays and excessive file entries without increasing old limits', () => {
    const r = report();
    delete r.cases[0];
    expect(() => check(r)).toThrow();
    const large = report();
    for (let i = 0; i < 1025; i++) large.files['extra/' + i + '.json'] = H;
    expect(() => check(large)).toThrow();
  });
});
