import { createHash } from 'node:crypto';
import {
  readFileSync,
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  captureBuildInputs,
  verifyPackagedBuild,
} from '../../tools/build-provenance.mjs';
import { productionClosure } from '../../tools/package-backend.mjs';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
describe('B05 actual parser build/dependency participation, not native target validation', () => {
  it('captures worker compiler-program inputs instead of hashing uncompiled source only', async () => {
    const inputs = Object.entries(
      (await captureBuildInputs(root)).compilerInputs,
    );
    expect(inputs).toContainEqual([
      'services/parser-worker/src/main.ts',
      expect.stringMatching(/^[a-f0-9]{64}$/),
    ]);
    expect(inputs).toContainEqual([
      'services/parser-worker/src/coordinates.ts',
      expect.stringMatching(/^[a-f0-9]{64}$/),
    ]);
  }, 60000);
  it('includes exact parser engine in the actual host-owned production closure', () => {
    const c = productionClosure(process.platform);
    expect(
      [...c.values()].some(
        (x) => x.meta.name === 'pdfjs-dist' && x.meta.version === '6.5.438',
      ),
    ).toBe(true);
  });
  it('does not include optional canvas or its platform graph in a parser-enabled production closure', () => {
    const c = productionClosure(process.platform);
    expect(
      [...c.values()].some(
        (x) =>
          x.meta.name === '@napi-rs/canvas' ||
          x.meta.name.startsWith('@napi-rs/canvas-'),
      ),
    ).toBe(false);
  });
  it('rejects a synthetic pre-B05 receipt with no worker/schema outputs, rather than silently claiming the new parser was built', async () => {
    const temp = mkdtempSync(join(tmpdir(), 'pov-old-parser-receipt-'));
    try {
      const path = 'services/host/dist/build-manifest.json',
        r = JSON.parse(readFileSync(join(root, path), 'utf8'));
      for (const p of Object.keys(r.files))
        if (
          p.startsWith('services/parser-worker/') ||
          /schema\/(?:parse-artifact|evidence-block)\.schema\.json$/.test(p)
        )
          delete r.files[p];
      mkdirSync(dirname(join(temp, path)), { recursive: true });
      const text = JSON.stringify(r);
      writeFileSync(join(temp, path), text);
      const files: Record<string, string> = {
        [path]: createHash('sha256').update(text).digest('hex'),
      };
      for (const [p, h] of Object.entries(r.files))
        files[
          p.startsWith('packages/contracts/')
            ? p.replace(
                'packages/contracts/',
                'node_modules/@pdf-of-view/contracts/',
              )
            : p
        ] = h as string;
      await expect(
        verifyPackagedBuild(temp, {
          sourceFingerprint: r.source.fingerprint,
          files,
        }),
      ).rejects.toThrow('MISSING_BUILD_ENTRY');
    } finally {
      rmSync(temp, { recursive: true, force: true });
    }
  });
});
