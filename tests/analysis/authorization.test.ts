import { describe, it, expect } from 'vitest';
import {
  validateAnalysisAuthorization,
  runAnalysisEvaluation,
  analysisDatasetIdentity,
} from '../../tools/b09-analysis-check.mjs';
import { fileURLToPath } from 'node:url';
import { modelConfig } from './fixtures.js';
const now = 1800000000000,
  context = {
    now,
    sourceFingerprint: 'a'.repeat(64),
    datasetSha256: 'b'.repeat(64),
  };
const auth = () => ({
  schemaVersion: 1,
  round: 'B09',
  approved: true,
  notBefore: new Date(now - 1000).toISOString(),
  expiresAt: new Date(now + 600000).toISOString(),
  sourceFingerprint: context.sourceFingerprint,
  datasetSha256: context.datasetSha256,
  config: modelConfig,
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
});
describe('B09 authorization contract only, not permission to execute fixture inputs', () => {
  it('control accepts a bounded explicitly shaped unit grant without accessing any Key/API', () =>
    expect(validateAnalysisAuthorization(auth(), context).config.model).toBe(
      modelConfig.model,
    ));
  for (const name of [
    'round',
    'approved',
    'secret-field',
    'memory',
    'retry',
    'permission',
    'expired',
    'future',
    'long-window',
    'source',
    'dataset',
    'requests',
    'output',
    'tokens',
    'cost',
    'time',
    'unknown-price',
  ] as const)
    it('rejects missing authorization invariant ' + name, () => {
      const a: any = auth();
      if (name === 'round') a.round = 'B08';
      if (name === 'approved') a.approved = false;
      if (name === 'secret-field') a.apiKey = 'owned-unit-not-real';
      if (name === 'memory') a.credentialMode = 'memory';
      if (name === 'retry') a.stopOnFirstError = false;
      if (name === 'permission')
        a.confirmations.allowSystemCredentialRead = false;
      if (name === 'expired') a.expiresAt = new Date(now - 1).toISOString();
      if (name === 'future') a.notBefore = new Date(now + 1).toISOString();
      if (name === 'long-window')
        a.expiresAt = new Date(now + 1800001).toISOString();
      if (name === 'source') a.sourceFingerprint = 'c'.repeat(64);
      if (name === 'dataset') a.datasetSha256 = 'c'.repeat(64);
      if (name === 'requests') a.limits.maxRequests = 9;
      if (name === 'output') a.limits.maxOutputTokens = 2049;
      if (name === 'tokens') a.limits.maxTotalTokens = 65537;
      if (name === 'cost') a.limits.maxCostUsd = 0.11;
      if (name === 'time') a.limits.timeoutMs = 60001;
      if (name === 'unknown-price') {
        a.config = { ...a.config };
        delete a.config.pricing;
      }
      expect(() => validateAnalysisAuthorization(a, context)).toThrow();
    });
  it('missing operator authorization refuses before preparing data, SDK/SQLite or native credential access', async () => {
    await expect(runAnalysisEvaluation({})).rejects.toMatchObject({
      code: 'B09_ANALYSIS_AUTH_REQUIRED',
    });
  });
  it('self-authored annotated PDF dataset is exactly hash-bound, not an external quality corpus', () => {
    const d = analysisDatasetIdentity(
      fileURLToPath(new URL('../../', import.meta.url)),
    );
    expect(d.annotation.cases).toHaveLength(2);
    expect(d.manifest.selfAuthoredSynthetic).toBe(true);
    expect(d.manifest.scientificHumanReview).toBe(false);
    expect(d.sha256).toMatch(/^[a-f0-9]{64}$/);
  });
});
