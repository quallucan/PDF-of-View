import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
function below(path: string): string[] {
  return readdirSync(join(root, path), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? below(path + '/' + e.name) : [path + '/' + e.name],
  );
}
it('declares actual B05 tests, parser/config/schema/corpus/license/report inputs and shared build dependencies without enabling later rounds', () => {
  const m = JSON.parse(
      readFileSync(join(root, 'tools/harness/rounds.json'), 'utf8'),
    ),
    b = m.rounds.B05,
    tests = below('tests/parsing')
      .filter((x) => x.endsWith('.test.ts'))
      .sort(),
    required = [
      ...below('services/parser-worker/src'),
      ...below('services/host/src/parsing'),
      ...below('tests/parsing'),
      ...below('tests/fixtures/pdfs'),
      'services/parser-worker/package.json',
      'services/parser-worker/tsconfig.json',
      'services/host/src/storage/parsing-contracts.ts',
      'packages/contracts/src/parsing.d.ts',
      'packages/contracts/schema/parse-artifact.schema.json',
      'packages/contracts/schema/evidence-block.schema.json',
      'tools/generate-parser-fixtures.mjs',
      'tools/b05-parse-check.mjs',
      'tools/verify-b05.mjs',
      'docs/licenses/vendor/pdfjs-6.5.438-runtime.json',
      'docs/licenses/vendor/pdfjs-6.5.438-Apache-2.0-LICENSE.txt',
      'docs/licenses/vendor/pdfjs-6.5.438-Adobe-CMaps-LICENSE.txt',
      'docs/licenses/vendor/pdfjs-6.5.438-Foxit-LICENSE.txt',
      'docs/licenses/vendor/core-js-3.51.0-LICENSE.txt',
    ];
  expect(b.implemented).toBe(true);
  expect([...b.testFiles].sort()).toEqual(tests);
  expect(b.prerequisites).toEqual(['B04']);
  expect(b.postChecks).toEqual([
    { name: 'parsing-comparison', script: 'tools/verify-b05.mjs', args: [] },
  ]);
  for (const id of ['B01', 'B02', 'B03', 'B04', 'B05', 'B06', 'B07', 'B08'])
    for (const file of required)
      expect(m.rounds[id].sourceFiles, id + ' omits ' + file).toContain(file);
  // B06/B07/B08/B09 are explicitly operator-authorized; B10+ and all Gates remain fail-closed.
  expect(m.rounds.B06.implemented).toBe(true);
  expect(m.rounds.B07.implemented).toBe(true);
  expect(m.rounds.B08.implemented).toBe(true);
  expect(m.rounds.B09.implemented).toBe(true);
  for (const id of [
    'B10',
    'B11',
    'B12',
    'B13',
    'F01',
    'F02',
    'F03',
    'F04',
    'F05',
    'F06',
    'V01',
    'V02',
  ])
    expect(m.rounds[id].implemented).toBe(false);
});
