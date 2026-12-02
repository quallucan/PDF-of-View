import { describe, it, expect } from 'vitest';
import {
  validateAnalysisEvaluationReport,
  verifyAnalysisEvidence,
} from '../../tools/verify-b09.mjs';
describe('B09 real evaluation read-only admission (no actual provider permission)', () => {
  it('missing current real report fails with the specific due-evidence code without starting an SDK/Key/network operation', async () => {
    await expect(verifyAnalysisEvidence(undefined)).rejects.toMatchObject({
      code: 'B09_EVAL_REPORT_REQUIRED',
    });
  });
  for (const report of [
    null,
    {},
    { mock: true, status: 'passed' },
    {
      schemaVersion: 1,
      kind: 'pov-b09-local-native-v1',
      mockProvider: true,
      status: 'passed',
    },
    {
      schemaVersion: 1,
      kind: 'pov-b09-analysis-evaluation-v1',
      mock: false,
      status: 'passed',
      sourceFingerprint: 'old',
    },
  ])
    it(
      'rejects fabricated, mock or incomplete reports ' +
        JSON.stringify(report),
      () => {
        expect(() =>
          validateAnalysisEvaluationReport(report, {
            sourceFingerprint: 'a'.repeat(64),
          }),
        ).toThrowError(/B09_EVAL_REPORT_INVALID|B09_EVAL_SOURCE_MISMATCH/);
      },
    );
});

// Synthetic structural admission data only. Never execute this object as a live authorization.
function unitReport() {
  const source = 'a'.repeat(64),
    dataset = 'b'.repeat(64),
    hash = 'c'.repeat(64),
    node = 'd'.repeat(64),
    notBefore = '2026-11-06T00:00:00.000Z',
    config = {
      provider: 'unit-only-model',
      model: 'unit-model',
      api: 'openai-completions',
      baseUrl: 'https://unit.example.invalid',
      pricing: { input: 1, output: 1, cacheRead: 1, cacheWrite: 1 },
    },
    authorization = {
      schemaVersion: 1,
      round: 'B09',
      approved: true,
      notBefore,
      expiresAt: '2026-11-06T00:30:00.000Z',
      sourceFingerprint: source,
      datasetSha256: dataset,
      config,
      credentialMode: 'system',
      confirmations: {
        allowExternalSyntheticContent: true,
        allowProviderCalls: true,
        allowSystemAvailabilityProbe: true,
        allowSystemCredentialRead: true,
        preserveExistingKey: true,
      },
      limits: {
        maxRequests: 8,
        maxOutputTokens: 2048,
        maxTotalTokens: 65536,
        maxCostUsd: 0.1,
        timeoutMs: 60000,
      },
      stopOnFirstError: true,
    },
    files: any = { 'authorization.json': hash },
    cases = ['conference-review', 'letter-experiment'].map((id, i) => {
      const prefix = 'cases/' + id;
      for (const f of [
        'result.json',
        'comparison.json',
        'receipts.json',
        'events.json',
        'readback.json',
      ])
        files[prefix + '/' + f] = hash;
      return {
        id,
        api: config.api,
        startedAt:
          '2026-11-06T00:00:' + String(i * 10).padStart(2, '0') + '.000Z',
        operationsEndedAt:
          '2026-11-06T00:00:' + String(i * 10 + 9).padStart(2, '0') + '.000Z',
        analysisRunId: 'run-unit-' + i,
        documentVersionId: 'doc-unit-' + i,
        pdfSha256: hash,
        parseArtifactId: 'parse-unit-' + i,
        status: 'completed',
        resultRef: prefix + '/result.json',
        comparisonRef: prefix + '/comparison.json',
        receiptsRef: prefix + '/receipts.json',
        eventsRef: prefix + '/events.json',
        readbackRef: prefix + '/readback.json',
        usage: { requests: 2, tokens: 100, costUsd: 0.0001 },
        comparisonPassed: true,
        independentReadback: true,
        credentialMode: 'system',
        keyPreserved: true,
      };
    });
  return {
    context: {
      sourceFingerprint: source,
      buildReceiptSha256: hash,
      nodeSha256: node,
      datasetSha256: dataset,
      authorization,
    },
    report: {
      schemaVersion: 1,
      kind: 'pov-b09-analysis-evaluation-v1',
      generator: 'tools/b09-analysis-check.mjs',
      mock: false,
      status: 'passed',
      sourceFingerprint: source,
      buildReceiptSha256: hash,
      sdkVersion: '1.4.0',
      runtime: { nodeVersion: 'v24.22.2', sha256: node },
      authorizationRef: 'authorization.json',
      authorizationSha256: hash,
      dataset: {
        id: 'b09-synthetic-annotations-v2',
        sha256: dataset,
        caseCount: 2,
        license: 'MIT',
        scientificHumanReview: false,
      },
      startedAt: notBefore,
      operationsEndedAt: '2026-11-06T00:00:19.000Z',
      endedAt: '2026-11-06T00:00:21.000Z',
      cases,
      totals: { requests: 4, tokens: 200, costUsd: 0.0002 },
      totalsKnown: true,
      permissionsClosedAfterOperation: true,
      files,
    },
  };
}
describe('B09 structural admission controls, not actual native/live evidence', () => {
  it('control accepts a complete shaped unit object without certifying actual execution', () => {
    const { report, context } = unitReport();
    expect(validateAnalysisEvaluationReport(report, context)).toMatchObject({
      status: 'passed',
      cases: 2,
      modelRequests: 4,
      scientificHumanReview: false,
      doesNotAuthenticateReviewerOrGrantPermission: true,
    });
  });
  for (const variant of [
    'source',
    'build',
    'sdk',
    'node',
    'dataset',
    'expired-stop',
    'over-time',
    'missing-cost',
    'nan-cost',
    'extra-secret-field',
    'empty-cases',
    'duplicate-id',
    'wrong-api',
    'memory',
    'readback',
    'comparison',
    'hash',
    'path',
    'sum',
    'unknown-usage',
    'revoked-permission',
  ] as const)
    it('rejects changed admission invariant ' + variant, () => {
      const { report, context } = unitReport();
      const r: any = report;
      if (variant === 'source') r.sourceFingerprint = 'e'.repeat(64);
      if (variant === 'build') r.buildReceiptSha256 = 'e'.repeat(64);
      if (variant === 'sdk') r.sdkVersion = 'other';
      if (variant === 'node') r.runtime.nodeVersion = 'v24.13.0';
      if (variant === 'dataset') r.dataset.sha256 = 'e'.repeat(64);
      if (variant === 'expired-stop')
        r.operationsEndedAt = '2026-11-06T00:31:00.000Z';
      if (variant === 'over-time')
        r.operationsEndedAt = '2026-11-06T00:01:01.000Z';
      if (variant === 'missing-cost') delete r.totals.costUsd;
      if (variant === 'nan-cost') r.totals.costUsd = NaN;
      if (variant === 'extra-secret-field') r.rawKey = 'not-a-real-Key';
      if (variant === 'empty-cases') r.cases = [];
      if (variant === 'duplicate-id') r.cases[1].id = r.cases[0].id;
      if (variant === 'wrong-api') r.cases[0].api = 'anthropic-messages';
      if (variant === 'memory') r.cases[0].credentialMode = 'memory';
      if (variant === 'readback') r.cases[0].independentReadback = false;
      if (variant === 'comparison') r.cases[0].comparisonPassed = false;
      if (variant === 'hash') r.files['authorization.json'] = 'invalid';
      if (variant === 'path') r.files['../outside'] = 'e'.repeat(64);
      if (variant === 'sum') r.totals.requests = 5;
      if (variant === 'unknown-usage') r.totalsKnown = false;
      if (variant === 'revoked-permission')
        context.authorization.confirmations.allowProviderCalls = false;
      expect(() => validateAnalysisEvaluationReport(r, context)).toThrow();
    });
});

// R1-03 uses the same pure structural fixture; this is not live permission.
describe('B09-R1-03 exclusive authorization stop boundary', () => {
  for (const delta of [-1, 0, 1])
    it(
      'handles stop expiry ' +
        (delta < 0 ? '-1ms' : delta === 0 ? 'equal' : '+1ms') +
        ' without constraining later local sealing',
      () => {
        const { report, context } = unitReport();
        context.authorization.expiresAt = '2026-11-06T00:00:20.000Z';
        report.operationsEndedAt = new Date(
          Date.parse(context.authorization.expiresAt) + delta,
        ).toISOString();
        report.endedAt = '2026-11-06T00:00:21.000Z';
        if (delta < 0)
          expect(
            validateAnalysisEvaluationReport(report, context),
          ).toMatchObject({ status: 'passed' });
        else
          expect(() =>
            validateAnalysisEvaluationReport(report, context),
          ).toThrow('B09_EVAL_TIME_INVALID');
      },
    );
});

// User-approved v2 reference policy: the report format stays v1, but dataset identity is exact.
describe('B09 current dataset version admission, synthetic objects only', () => {
  it.each(['b09-synthetic-annotations-v1', 'b09-synthetic-annotations-v3'])(
    'rejects incompatible dataset %s',
    (id) => {
      const { report, context } = unitReport();
      report.dataset.id = id;
      expect(() => validateAnalysisEvaluationReport(report, context)).toThrow(
        'B09_EVAL_DATASET_INVALID',
      );
    },
  );
});

// Failed reports remain inadmissible even when every other structural field is complete.
describe('failed-repair receipt accounting does not weaken admission', () => {
  it.each([true, false])(
    'rejects failed status with subtotal-known=%s',
    (known) => {
      const { report, context } = unitReport();
      report.status = 'failed';
      report.totalsKnown = known;
      if (!known)
        (report as any).totals = {
          requests: null,
          tokens: null,
          costUsd: null,
        };
      expect(() => validateAnalysisEvaluationReport(report, context)).toThrow(
        'B09_EVAL_REPORT_INVALID',
      );
    },
  );
});
