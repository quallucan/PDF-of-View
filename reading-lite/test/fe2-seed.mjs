// Copyright (c) 2026 quallucan · MIT
// Seed only the synthetic demo's temporary library with deterministic long history for a real scope-limit UI test.
import { randomUUID, createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(process.argv[2] ?? '');
const noText = resolve(process.argv[3] ?? '');
const mixedOut = resolve(process.argv[4] ?? '');
if (!root || !noText || !mixedOut || process.argv.length !== 5) throw Error('FE2_SEED_ARGS');
const require = createRequire(import.meta.url);
const { PDFDocument } = require(join(root, 'node_modules/pdf-lib/dist/pdf-lib.min.js'));
const demoBytes = await readFile(join(root, 'sample/conference-review.pdf'));
const mixed = await PDFDocument.load(demoBytes, { updateMetadata: false });
const raster = await PDFDocument.load(await readFile(noText), { updateMetadata: false });
const [copied] = await mixed.copyPages(raster, [0]);
mixed.addPage(copied);
const mixedBytes = await mixed.save({ useObjectStreams: false, updateFieldAppearances: false });
const mixedSha = createHash('sha256').update(mixedBytes).digest('hex');
if (mixedSha !== 'a14c287fdec85c6f716c2e8580031ce907db0f8b7a628a91aaa56c406d36ca84')
  throw Error('FE2_MIXED_FIXTURE_MISMATCH');
await writeFile(mixedOut, mixedBytes, { flag: 'wx' });
console.log('MIXED synthetic diagnostic only: 2 pages, SHA ' + mixedSha);
const { openStore } = await import(pathToFileURL(join(root, 'app/store.mjs')).href);
const store = openStore(join(root, '..', 'reading-lite-test-library'));
try {
  const version = await store.importFile(join(root, 'sample/conference-review.pdf'));
  const { block } = store.page(version, 1).blocks[0];
  for (let i = 0; i < 6; i++) {
    const id = randomUUID();
    store.begin(id, version, 'ask', '先前的用户问题', { page: null, blocks: [block] });
    store.end(id, version, 'ok', '文'.repeat(1750));
  }
  console.log('SEEDED synthetic demo only: 6 all-scope successful turns');
} finally {
  store.close();
}
