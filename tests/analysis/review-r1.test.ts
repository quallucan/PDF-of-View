import { afterEach, describe, it, expect, vi } from 'vitest';
import {
  createAnalysisAttemptCollector,
  finalizeAnalysisEvaluation,
} from '../../tools/b09-analysis-check.mjs';
import { legacyTrace } from './accounted-model-fixtures.js';
// This suite checks the entire artifact-content admission, not build execution.
// Build/source provenance already has its own real checks; unit constants here
// cannot authorize a provider call; only shared teardown runs with local I/O
// doubles. Full collector orchestration and credentials are never started.
vi.mock('../../tools/runtime-common.mjs', async (original) => ({
  ...(await original<any>()),
  sourceFingerprint: async () => ({ fingerprint: 'a'.repeat(64), files: {} }),
}));
vi.mock('../../tools/build-provenance.mjs', () => ({
  verifyBuildReceipt: async () => ({ syntheticUnitOnly: true }),
}));
import { verifyAnalysisEvidence } from '../../tools/verify-b09.mjs';
import { fullOfflineEvidence, digest } from './review-artifact-fixture.js';
const cleanup: (() => void)[] = [];
afterEach(() => {
  while (cleanup.length) cleanup.pop()!();
  vi.useRealTimers();
});
async function fixture(modernCase?: number) {
  const f = await fullOfflineEvidence(modernCase);
  cleanup.push(f.dispose);
  return f;
}
describe('B09-R1-01 full offline artifact admission, not actual model proof', () => {
  it('accepts complete same-config files with the two distinct production serialization hashes', async () => {
    const f = await fixture();
    expect(f.receiptHash(f.authorization.config)).not.toBe(
      f.resultHash(f.authorization.config),
    );
    await expect(verifyAnalysisEvidence(f.path)).resolves.toMatchObject({
      status: 'passed',
      cases: 2,
      doesNotAuthenticateReviewerOrGrantPermission: true,
    });
  });
  it.each([0, 1])(
    'R19-E1: report-v1 rejects a genuine Host result-v2 in case %i at the file entry',
    async (index) => {
      const f = await fixture(index);
      expect(f.cases[index].result.schemaVersion).toBe(2);
      expect(f.cases[index].comparison.passed).toBe(true);
      expect(f.cases[1 - index].result.schemaVersion).toBe(1);
      await expect(verifyAnalysisEvidence(f.path)).rejects.toMatchObject({
        code: 'B09_EVAL_RESULT_INVALID',
      });
    },
  );
  it.each([128, 129, 1024])(
    'R19-01: file entry and legacy collector agree on %i metadata events',
    async (length) => {
      const f = await fixture(),
        c = f.cases[0];
      const collector = createAnalysisAttemptCollector(
        {
          async analyzeCandidate(_input: unknown, options: any) {
            for (const e of legacyTrace(length)) options.onEvent(e);
            return { receipt: c.receipts[0], candidate: null };
          },
        },
        {
          prefix: 'cases/' + c.id,
          legacyProtocol: true,
          active: () => {},
          save: () => {},
          inspect: () => null,
          numeric: () => null,
          observer: () => null,
        },
      );
      await collector.wrapped.analyzeCandidate({});
      c.events = collector.traces;
      f.write();
      await expect(verifyAnalysisEvidence(f.path)).resolves.toMatchObject({
        status: 'passed',
      });
      c.events[0].pop();
      f.write();
      await expect(verifyAnalysisEvidence(f.path)).rejects.toMatchObject({
        code: 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
      });
    },
  );
  it('normalizes defaults, false insecure flag, root property order and trailing URL slash before binding', async () => {
    const f = await fixture(),
      c = f.authorization.config;
    f.authorization.config = {
      pricing: c.pricing,
      baseUrl: c.baseUrl + '/',
      model: c.model,
      provider: c.provider,
      api: c.api,
      allowInsecureLocal: false,
      contextWindow: 32768,
    };
    f.write();
    await expect(verifyAnalysisEvidence(f.path)).resolves.toMatchObject({
      status: 'passed',
    });
  });
  const changes: any = {
    baseUrl: (c: any) => (c.baseUrl = 'https://unit-b.example.invalid/v1'),
    contextWindow: (c: any) => (c.contextWindow = 16384),
    allowInsecureLocal: (c: any) => (c.allowInsecureLocal = true),
    pricingInput: (c: any) => (c.pricing.input = 2),
    pricingOutput: (c: any) => (c.pricing.output = 2),
    pricingCacheRead: (c: any) => (c.pricing.cacheRead = 2),
    pricingCacheWrite: (c: any) => (c.pricing.cacheWrite = 2),
  };
  for (const field of Object.keys(changes))
    for (const retained of ['receipt', 'result'] as const)
      it(
        'rejects changed ' +
          field +
          ' with otherwise refreshed artifacts but stale ' +
          retained +
          ' hash',
        async () => {
          const f = await fixture();
          changes[field](f.authorization.config);
          for (const c of f.cases) {
            if (retained === 'receipt')
              c.result.modelRef.configSha256 = f.resultHash(
                f.authorization.config,
              );
            else
              c.receipts[0].configSha256 = f.receiptHash(
                f.authorization.config,
              );
          }
          f.write();
          await expect(verifyAnalysisEvidence(f.path)).rejects.toMatchObject({
            code: expect.stringMatching(
              /^B09_EVAL_(RESULT_INVALID|PROTOCOL_EVIDENCE_REQUIRED)$/,
            ),
          });
        },
      );
  for (const index of [0, 1])
    for (const surface of ['receipt', 'result'] as const)
      it(
        'requires the ' + surface + ' config hash for case' + index,
        async () => {
          const f = await fixture();
          if (surface === 'receipt')
            delete f.cases[index].receipts[0].configSha256;
          else delete f.cases[index].result.modelRef.configSha256;
          f.write();
          await expect(verifyAnalysisEvidence(f.path)).rejects.toMatchObject({
            code: expect.stringMatching(
              /^B09_EVAL_(RESULT_INVALID|PROTOCOL_EVIDENCE_REQUIRED)$/,
            ),
          });
        },
      );
  for (const surface of ['receipt', 'result'] as const)
    it(
      'does not interchange canonical and JSON producer hashes for ' + surface,
      async () => {
        const f = await fixture();
        if (surface === 'receipt')
          f.cases[1].receipts[0].configSha256 = f.resultHash(
            f.authorization.config,
          );
        else
          f.cases[1].result.modelRef.configSha256 = f.receiptHash(
            f.authorization.config,
          );
        f.write();
        await expect(verifyAnalysisEvidence(f.path)).rejects.toMatchObject({
          code: expect.stringMatching(
            /^B09_EVAL_(RESULT_INVALID|PROTOCOL_EVIDENCE_REQUIRED)$/,
          ),
        });
      },
    );
});
// Call the same production finalizer as CLI. No AST/source/Function slicing.
describe('B09-R1-02 production operation stop bookkeeping, no network/SDK/Key', () => {
  for (const mode of [
    'no-success-yet',
    'second-model-error',
    'second-cancel',
    'second-expired',
    'all-success',
  ])
    it(
      'records actual whole stop after managed close for ' + mode,
      async () => {
        vi.useFakeTimers();
        const base = Date.parse('2026-11-06T00:00:00.000Z'),
          iso = (n: number) => new Date(base + n).toISOString(),
          first = { operationsEndedAt: iso(1000) },
          cases =
            mode === 'no-success-yet'
              ? []
              : mode === 'all-success'
                ? [first, { operationsEndedAt: iso(2000) }]
                : [first];
        const report: any = {
          cases,
          status: mode === 'all-success' ? 'passed' : 'failed',
          files: {},
        };
        vi.setSystemTime(base + 3000);
        const controller = new AbortController();
        if (mode === 'second-cancel' || mode === 'second-expired')
          controller.abort();
        const events: string[] = [],
          models = {
            async close() {
              events.push('model-close-start');
              vi.setSystemTime(base + 4000);
              await Promise.resolve();
              vi.setSystemTime(base + 5000);
              events.push('model-close-done');
            },
          },
          library = {
            close() {
              vi.setSystemTime(base + 6000);
              events.push('library-close');
            },
          };
        let saved: any;
        await finalizeAnalysisEvaluation({
          report,
          controller,
          models,
          library,
          timer: undefined,
          filesBelow: () => ['local-seal-file'],
          output: 'owned-unused-path',
          shaFile: async () => {
            vi.setSystemTime(base + 9000);
            events.push('seal');
            return digest('unit');
          },
          save: (_file: string, value: any) => {
            saved = structuredClone(value);
          },
        });
        expect(controller.signal.aborted).toBe(true);
        expect(events).toEqual([
          'model-close-start',
          'model-close-done',
          'library-close',
          'seal',
        ]);
        expect(report.operationsEndedAt).toBe(iso(6000));
        expect(report.endedAt).toBe(iso(9000));
        expect(saved.operationsEndedAt).toBe(iso(6000));
        if (cases.length) expect(cases[0]?.operationsEndedAt).toBe(iso(1000));
      },
    );
});
