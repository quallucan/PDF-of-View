import { copyDependencyResources } from '../../tools/package-backend.mjs';
import { describe, it, expect } from 'vitest';
import {
  readFileSync,
  mkdtempSync,
  rmSync,
  mkdirSync,
  writeFileSync,
  existsSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ANALYSIS_RUNTIME_FILES,
  copyAnalysisResources,
  copyBackendCli,
} from '../../tools/analysis-runtime.mjs';
import { sourceFingerprint } from '../../tools/runtime-common.mjs';
import { loadAnalysisHarness } from '../../services/host/src/analysis/context-builder.js';
const root = fileURLToPath(new URL('../../', import.meta.url));
describe('B09 audited assets, packaging and exact Harness scope', () => {
  it('control: actual fixed prompt/schema hashes are verified and source fingerprint includes all resources', async () => {
    const h = loadAnalysisHarness(),
      s = await sourceFingerprint(root);
    expect(h.prompts['prompts/overview.md']).toContain('D0');
    expect(h.prompts['prompts/overview.md']).toContain('D1');
    for (const f of [
      'packages/harness/manifest.json',
      'packages/harness/prompts/overview.md',
      'packages/harness/prompts/section-detail.md',
    ])
      expect((s.files as Record<string, string>)[f]).toMatch(/^[a-f0-9]{64}$/);
  });
  it('declares and actually copies only the three audited runtime assets into a standalone bundle layout', () => {
    // Original three v1 bytes remain; ADR013 publishes three separately-versioned
    // v2 assets. Retain this original named copy test, extending its exact list.
    expect(ANALYSIS_RUNTIME_FILES).toEqual([
      'packages/harness/manifest-v2.json',
      'packages/harness/manifest.json',
      'packages/harness/prompts/overview-v2.md',
      'packages/harness/prompts/overview.md',
      'packages/harness/prompts/section-detail-v2.md',
      'packages/harness/prompts/section-detail.md',
    ]);
    const out = mkdtempSync(join(tmpdir(), 'pov-b09-assets-'));
    try {
      copyAnalysisResources(root, out);
      for (const f of ANALYSIS_RUNTIME_FILES)
        expect(readFileSync(join(out, f))).toEqual(readFileSync(join(root, f)));
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  });
  it('missing/tampered/extra Harness assets cannot become successful package payload', () => {
    const from = mkdtempSync(join(tmpdir(), 'pov-b09-untrusted-')),
      to = mkdtempSync(join(tmpdir(), 'pov-b09-copy-'));
    try {
      mkdirSync(join(from, 'packages/harness/prompts'), { recursive: true });
      writeFileSync(join(from, 'packages/harness/manifest.json'), '{}');
      expect(() => copyAnalysisResources(from, to)).toThrow();
      expect(existsSync(join(to, 'packages/harness/manifest.json'))).toBe(
        false,
      );
    } finally {
      rmSync(from, { recursive: true, force: true });
      rmSync(to, { recursive: true, force: true });
    }
  });
  it('maps real B09 tests and fail-closed current real-evaluation evidence, never group/Gate success flags', () => {
    const j = JSON.parse(
        readFileSync(join(root, 'tools/harness/rounds.json'), 'utf8'),
      ),
      r = j.rounds.B09;
    expect(r.implemented).toBe(true);
    expect(r.prerequisites).toEqual(['B08']);
    for (const f of [
      'overview',
      'evidence',
      'budget',
      'classification',
      'persistence',
      'jobs',
      'worker',
      'harness',
    ])
      expect(r.testFiles).toContain('tests/analysis/' + f + '.test.ts');
    expect(
      r.postChecks.some((p: any) => p.script === 'tools/verify-b09.mjs'),
    ).toBe(true);
    expect(r.sourceFiles).toContain(
      'packages/contracts/schema/analysis-result.schema.json',
    );
    expect(r.sourceFiles).toContain('packages/harness/manifest.json');
    for (const g of Object.values(j.gates) as any[])
      expect(g.implemented).toBe(false);
  });
});

it('B09 standalone bundle carries the exact existing stdin-safe CLI beside its own host/runtime', () => {
  const out = mkdtempSync(join(tmpdir(), 'pov-b09-cli-asset-'));
  try {
    copyBackendCli(root, out);
    expect(readFileSync(join(out, 'tools/backend-cli.mjs'))).toEqual(
      readFileSync(join(root, 'tools/backend-cli.mjs')),
    );
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

describe('B09 actual dependency resource copy matches own contracts receipt', () => {
  for (const own of [true, false])
    it(
      (own ? 'retains own exported' : 'still strips third-party') +
        ' type declarations without changing parser subset policy',
      () => {
        const source = mkdtempSync(join(tmpdir(), 'pov-b09-contract-source-')),
          target = mkdtempSync(join(tmpdir(), 'pov-b09-contract-target-'));
        try {
          mkdirSync(join(source, 'src'));
          writeFileSync(
            join(source, 'package.json'),
            JSON.stringify({
              name: own ? '@pdf-of-view/contracts' : 'fixture-third-party',
              exports: {
                './model-security': {
                  types: './src/model-security.d.mts',
                  import: './src/model-security.mjs',
                },
              },
            }),
          );
          writeFileSync(
            join(source, 'src/model-security.mjs'),
            'export const owned=true;',
          );
          writeFileSync(
            join(source, 'src/model-security.d.mts'),
            'export declare const owned: boolean;',
          );
          copyDependencyResources(
            own ? '@pdf-of-view/contracts' : 'fixture-third-party',
            source,
            target,
          );
          expect(existsSync(join(target, 'src/model-security.d.mts'))).toBe(
            own,
          );
          expect(
            readFileSync(join(target, 'src/model-security.mjs'), 'utf8'),
          ).toBe('export const owned=true;');
        } finally {
          rmSync(source, { recursive: true, force: true });
          rmSync(target, { recursive: true, force: true });
        }
      },
    );
});

it('B09 explicit live configuration actually registers analysis instead of returning zero tests', () => {
  const live = readFileSync(join(root, 'vitest.live.config.ts'), 'utf8'),
    offline = readFileSync(join(root, 'vitest.config.ts'), 'utf8');
  expect(live).toContain('tests/live/analysis.test.ts');
  expect(live).toContain('passWithNoTests: false');
  expect(offline).toContain('tests/live/**');
});
