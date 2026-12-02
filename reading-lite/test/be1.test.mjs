// Copyright (c) 2026 quallucan · MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const pkg = fileURLToPath(
  new URL(
    `../dist/${process.env.LITE_BUILD ?? 'demo-win-x64'}/ReadingLite/`,
    import.meta.url,
  ),
);
const mod = (path) => import(pathToFileURL(join(pkg, path)).href);
const { openStore } = await mod('app/store.mjs');
const { scopeOf } = await mod('app/reader.mjs');
const { acceptCard } = await mod('app/card.mjs');
const { runParserWorker, validateParserResponse } = await mod(
  'services/host/dist/parsing/worker-client.js',
);
const { parseConfigHash } = await mod(
  'services/host/dist/parsing/artifacts.js',
);
const { checkedRequest } = await mod('services/parser-worker/dist/policy.js');
const sample = join(pkg, 'sample/conference-review.pdf');
const fixture = (name) =>
  fileURLToPath(new URL(`../../tests/fixtures/pdfs/${name}`, import.meta.url));
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');

function parseRequest(bytes, lite, configOverrides, budgetOverrides) {
  const config = {
    version: lite ? 'reading-lite-page-v1' : 'digital-text-v1',
    readingOrder: 'columns-v1',
    coordinateConvention: 'visible-rotated-top-left-normalized-v1',
    maxPages: 160,
    maxBlocks: 4000,
    maxTextCharacters: 200000,
    maxBlockCharacters: 16384,
    ...configOverrides,
  };
  return {
    protocolVersion: 1,
    kind: 'parse',
    documentVersionId: randomUUID(),
    pdfSha256: hash(bytes),
    byteLength: bytes.length,
    config,
    configSha256: parseConfigHash(config),
    budget: {
      maxBytes: 12 * 1024 * 1024,
      timeoutMs: 20000,
      maxOutputBytes: 4 * 1024 * 1024,
      ...budgetOverrides,
    },
  };
}

test('旧 profile 保留整文限制；轻量 profile 明示启用、逐页限制且保留响应封顶', async () => {
  const multi = readFileSync(fixture('multi-page.pdf'));
  const profile = parseRequest(multi, true);
  assert.throws(
    () => checkedRequest(profile),
    /^ParserError: INVALID_PARSE_REQUEST$/,
  );
  assert.equal(checkedRequest(profile, true), profile);
  const { candidate } = await runParserWorker(multi, profile);
  const lengths = candidate.pages.map((page) => page.blocks.length);
  const maxBlocks = Math.max(...lengths);
  assert.ok(lengths.reduce((a, b) => a + b) > maxBlocks && maxBlocks > 0);
  await assert.rejects(
    runParserWorker(multi, parseRequest(multi, false, { maxBlocks })),
    /PDF_BLOCK_LIMIT/,
  );
  const limited = await runParserWorker(
    multi,
    parseRequest(multi, true, { maxBlocks }),
  );
  assert.deepEqual(
    limited.candidate.pages.map((page) => page.blocks.length),
    lengths,
  );
  const demo = readFileSync(sample);
  await assert.rejects(
    runParserWorker(demo, parseRequest(demo, true, { maxBlocks: 1 })),
    /PDF_BLOCK_LIMIT/,
  );
  await assert.rejects(
    runParserWorker(demo, parseRequest(demo, true, { maxTextCharacters: 1 })),
    /PDF_TEXT_LIMIT/,
  );
  await assert.rejects(
    runParserWorker(
      demo,
      parseRequest(demo, true, {}, { maxOutputBytes: 1024 }),
    ),
    /PARSE_OUTPUT_LIMIT/,
  );
});

test('Lite Host 拒绝 worker 将私用字形标为正常，旧 profile 语义不变', async () => {
  const bytes = readFileSync(sample);
  for (const lite of [false, true]) {
    const request = parseRequest(bytes, lite);
    const { candidate, metrics } = await runParserWorker(bytes, request);
    const page = candidate.pages[0];
    page.blocks[0].text = 'mixed \u{f0000}';
    const check = () =>
      validateParserResponse(
        JSON.stringify({
          protocolVersion: 1,
          kind: 'result',
          candidate,
          metrics,
        }) + '\n',
        request,
        process.versions.node,
      );
    if (!lite) {
      assert.doesNotThrow(check);
      continue;
    }
    assert.throws(check, /PARSER_INVALID_RESPONSE/);
    page.errorCode = 'UNSUPPORTED_TEXT_ENCODING';
    candidate.status = 'partial';
    Object.assign(page.blocks[0], {
      coordinateQuality: 'page_only',
      rect: null,
      coordinateReason: 'COORDINATES_UNRELIABLE',
    });
    assert.doesNotThrow(check);
  }
});

test('未解码字形保留块 ID、只显示；旧快照也不能被逐字引用', async () => {
  const temp = mkdtempSync(join(tmpdir(), 'pov-be1-unit-'));
  const s = openStore(join(temp, 'reading-lite-test-library'));
  try {
    const version = await s.importFile(sample);
    const first = s.page(version, 1);
    assert.equal(first.version, version);
    assert.equal(first.blocks.length, 7);
    assert.deepEqual(s.source(version, { includeBlocks: false }).blocks, []);
    assert.throws(() => s.page(version, 2), /INVALID_PAGE/);
    const unresolved = [
      'test \ufffd',
      '\ue000',
      'mixed \u{f0000}',
      '\u{100000}',
    ];
    const normal = '正常文本 with µm and accents: naïve';
    const blocks = first.blocks.map((block, i) => ({
      ...block,
      text: unresolved[i] ?? (i === unresolved.length ? normal : block.text),
    }));
    // Simulate older stored text/geometry without re-parsing or changing artifact metadata.
    s.db
      .prepare('UPDATE source SET blocks=? WHERE version=?')
      .run(JSON.stringify(blocks), version);
    const row = s.page(version, 1);
    assert.equal(row.errorCode, 'UNSUPPORTED_TEXT_ENCODING');
    assert.deepEqual(
      row.blocks.map((b) => b.id),
      first.blocks.map((b) => b.id),
    );
    const scopes = [
      scopeOf(s.source(version, { includeBlocks: false }), 1, () => row.blocks),
      scopeOf(s.source(version), null),
    ];
    const cardFor = ({ block, text }) => ({
      v: 1,
      question: null,
      object: null,
      method: null,
      claims: [],
      data: [],
      limits: [],
      evidence: [{ id: 'e1', block, quote: text }],
    });
    for (const [i, text] of unresolved.entries()) {
      const bad = row.blocks[i];
      assert.equal(bad.text, text);
      assert.equal(bad.textQuality, 'degraded');
      assert.equal(bad.quality, 'page_only');
      assert.equal(bad.rect, null);
      assert.equal(bad.quoteEligible, false);
      const card = cardFor(bad);
      for (const scope of scopes) {
        assert.equal(scope.blocks.length, 7 - unresolved.length);
        assert.ok(!scope.blocks.some((b) => b.block === bad.block));
        assert.throws(
          () => acceptCard(JSON.stringify(card), scope.blocks),
          /CARD_EVIDENCE/,
        );
      }
      const id = randomUUID();
      // Seed an older snapshot without asking the current Turn writer to accept a degraded block.
      s.db
        .prepare('INSERT INTO turn VALUES(?,?,?,?,?,?,?,?,?,?,?)')
        .run(
          id,
          version,
          'card',
          null,
          JSON.stringify({ page: 1, blocks: [bad.block] }),
          'fixture',
          'reading-card/1',
          'ok',
          JSON.stringify(card),
          null,
          new Date().toISOString(),
        );
      assert.throws(
        () => s.locate(version, id, 'e1'),
        /CITATION_TEXT_UNRELIABLE/,
      );
    }
    const clean = row.blocks[unresolved.length];
    assert.equal(clean.textQuality, 'clean');
    assert.equal(clean.quoteEligible, true);
    for (const scope of scopes)
      assert.deepEqual(
        acceptCard(JSON.stringify(cardFor(clean)), scope.blocks),
        cardFor(clean),
      );
  } finally {
    s.close();
    rmSync(temp, { recursive: true, force: true });
  }
});
