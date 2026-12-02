import { describe, expect, it } from 'vitest';
import { validateB05Metadata } from '../../tools/verify-b05.mjs';
import { corpus } from './fixtures.js';
const sha = 'a'.repeat(64),
  manifest = 'b'.repeat(64),
  expected = {
    sourceFingerprint: sha,
    corpusManifestSha256: manifest,
    nodeVersion: '24.22.2',
    cases: corpus.records.map((x) => ({ id: x.id, sha256: x.sha256 })),
  };
const good = {
  schemaVersion: 1,
  kind: 'B05-owned-synthetic-parsing',
  generatedBy: 'tools/b05-parse-check.mjs',
  mock: false,
  status: 'passed',
  scope: 'b05_development_synthetic_text_only',
  sourceFingerprint: sha,
  buildReceiptSha256: sha,
  corpusManifestSha256: manifest,
  runtime: {
    node: '24.22.2',
    sqlite: '3.53.4',
    platform: 'win32',
    arch: 'x64',
  },
  cases: corpus.records.map((x) => ({
    id: x.id,
    fixtureSha256: x.sha256,
    snapshot: 'snapshots/' + x.id + '.json',
    snapshotSha256: sha,
    matched: true,
  })),
  guards: { file: 'guards.json', sha256: sha },
  readback: { file: 'readback.json', sha256: sha, separateProcess: true },
  evidenceReceipt: { file: 'build-receipt.json', sha256: sha },
  startedAt: '2026-11-04T00:00:00.000Z',
  finishedAt: '2026-11-04T00:01:00.000Z',
};
describe('B05 report metadata admission using explicitly synthetic fixtures, not fabricated runtime evidence', () => {
  it('accepts the exact declared local synthetic comparison shape', () => {
    expect(() => validateB05Metadata(good, expected)).not.toThrow();
  });
  it.each([
    { mock: true },
    { status: 'failed' },
    { generatedBy: 'unknown' },
    { scope: 'all_platform_release' },
    { cases: [] },
    { cases: [...good.cases, good.cases[0]] },
    { runtime: { ...good.runtime, node: '24.13.0' } },
    { runtime: { ...good.runtime, platform: 'deferred_by_user' } },
    { finishedAt: 'not-time' },
    { readback: { ...good.readback, separateProcess: false } },
    { guards: { file: '../outside.json', sha256: sha } },
  ])(
    'fails closed on invalid/mock/incomplete comparison metadata %#',
    (patch) => {
      expect(() =>
        validateB05Metadata({ ...structuredClone(good), ...patch }, expected),
      ).toThrow('INVALID_PARSING_EVIDENCE');
    },
  );
  it('does not relabel an old-source report as current positive evidence', () => {
    expect(() =>
      validateB05Metadata(
        { ...good, sourceFingerprint: 'f'.repeat(64) },
        expected,
      ),
    ).toThrow('PARSING_SOURCE_MISMATCH');
  });
  it('does not reuse a differently hashed fixture corpus', () => {
    expect(() =>
      validateB05Metadata(
        { ...good, corpusManifestSha256: 'f'.repeat(64) },
        expected,
      ),
    ).toThrow('PARSING_FIXTURE_MISMATCH');
  });
  it('does not accept a forged case path/source identity or claimed mismatch as success', () => {
    const x = structuredClone(good);
    x.cases[0] = {
      ...x.cases[0]!,
      snapshot: '../outside.json',
      fixtureSha256: 'f'.repeat(64),
      matched: false,
    };
    expect(() => validateB05Metadata(x, expected)).toThrow(
      'INVALID_PARSING_EVIDENCE',
    );
  });
});
