import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { Ajv } from 'ajv';
import { describe, expect, it } from 'vitest';
import type {
  ParseArtifact,
  EvidenceBlock,
  ParseCandidate,
  ParseConfig,
} from '@pdf-of-view/contracts/parsing-types';
import {
  validateParseArtifact,
  validateEvidenceBlock,
  validateParseCandidate,
} from '../../services/host/src/storage/parsing-contracts.js';
import {
  canonicalJson,
  parseConfigHash,
  createParsePublication,
} from '../../services/host/src/parsing/artifacts.js';

const id = '11111111-1111-4111-8111-111111111111',
  other = '22222222-2222-4222-8222-222222222222',
  sha = 'a'.repeat(64),
  cfg = 'b'.repeat(64),
  now = '2024-01-01T00:00:00.000Z';
const config: ParseConfig = {
  version: 'digital-text-v1',
  readingOrder: 'columns-v1',
  coordinateConvention: 'visible-rotated-top-left-normalized-v1',
  maxPages: 1000,
  maxBlocks: 20000,
  maxTextCharacters: 2000000,
  maxBlockCharacters: 65536,
};
const geometry = {
  viewBox: [0, 0, 300, 200] as [number, number, number, number],
  rotation: 0 as const,
  userUnit: 1,
  width: 300,
  height: 200,
  origin: 'top_left' as const,
  unit: 'pt' as const,
};
const block: EvidenceBlock = {
  schemaVersion: 1,
  id,
  parseArtifactId: other,
  documentVersionId: id,
  pdfSha256: sha,
  parserVersion: 'pdfjs-6.5.438/pov-text-1',
  configVersion: 'digital-text-v1',
  configSha256: cfg,
  pageIndex: 0,
  blockIndex: 0,
  sourceItemIndex: 0,
  text: 'alpha',
  coordinateQuality: 'approximate',
  rect: { left: 0.1, top: 0.2, right: 0.3, bottom: 0.4 },
  coordinateReason: 'FONT_METRICS_ESTIMATE',
};
const raw = {
  sourceItemIndex: 0,
  order: 0,
  text: 'alpha',
  coordinateQuality: 'approximate' as const,
  rect: block.rect,
  coordinateReason: 'FONT_METRICS_ESTIMATE' as const,
};
const candidate: ParseCandidate = {
  schemaVersion: 1,
  documentVersionId: id,
  pdfSha256: sha,
  parserVersion: 'pdfjs-6.5.438/pov-text-1',
  configVersion: 'digital-text-v1',
  configSha256: cfg,
  status: 'completed',
  pageCount: 1,
  pages: [
    {
      pageIndex: 0,
      geometry,
      layout: 'single_column',
      sourceItemCount: 1,
      blocks: [raw],
      errorCode: null,
    },
  ],
};
const artifact: ParseArtifact = {
  schemaVersion: 1,
  id: other,
  documentVersionId: id,
  pdfSha256: sha,
  parserVersion: block.parserVersion,
  configVersion: block.configVersion,
  configSha256: cfg,
  resultSha256: 'c'.repeat(64),
  objectSha256: sha,
  objectRef: 'blobs/aa/' + sha,
  byteLength: 123,
  status: 'completed',
  pageCount: 1,
  pages: [
    {
      pageIndex: 0,
      geometry,
      layout: 'single_column',
      sourceItemCount: 1,
      blockCount: 1,
      textCharacters: 5,
      errorCode: null,
    },
  ],
  blockCount: 1,
  textCharacters: 5,
  quality: {
    exactBlocks: 0,
    approximateBlocks: 1,
    pageOnlyBlocks: 0,
    textPages: 1,
    noTextPages: 0,
    failedPages: 0,
  },
  errors: [],
  createdAt: now,
};
const clone = <T>(x: T): T => structuredClone(x);
const require = createRequire(import.meta.url);
function schemaCheck(name: string) {
  const ajv = new Ajv({ strict: true, ownProperties: true });
  const e = JSON.parse(
    readFileSync(
      require.resolve('@pdf-of-view/contracts/schema/evidence-block'),
      'utf8',
    ),
  );
  const p = JSON.parse(
    readFileSync(
      require.resolve('@pdf-of-view/contracts/schema/parse-artifact'),
      'utf8',
    ),
  );
  ajv.addSchema(e);
  ajv.addSchema(p);
  return ajv.compile({ $ref: 'https://pdf-of-view.invalid/schema/' + name });
}

describe('B05.a strict portable evidence/parse contracts', () => {
  it('accepts valid linked candidate, artifact and approximate block structures', () => {
    expect(validateParseCandidate(candidate)).toBe(true);
    expect(validateParseArtifact(artifact)).toBe(true);
    expect(validateEvidenceBlock(block)).toBe(true);
  });
  it('both public schemas accept valid examples', () => {
    expect(schemaCheck('evidence-block')(block)).toBe(true);
    expect(schemaCheck('parse-artifact')(artifact)).toBe(true);
  });
  it.each([
    'id',
    'parseArtifactId',
    'documentVersionId',
    'pdfSha256',
    'parserVersion',
    'pageIndex',
    'text',
    'coordinateQuality',
    'rect',
  ] as const)('evidence schema requires %s', (field) => {
    const x = clone(block) as unknown as Record<string, unknown>;
    delete x[field];
    expect(schemaCheck('evidence-block')(x)).toBe(false);
  });
  it.each([
    'objectRef',
    'objectSha256',
    'documentVersionId',
    'parserVersion',
    'configSha256',
    'resultSha256',
    'pages',
    'quality',
    'createdAt',
  ] as const)('parse schema requires %s', (field) => {
    const x = clone(artifact) as unknown as Record<string, unknown>;
    delete x[field];
    expect(schemaCheck('parse-artifact')(x)).toBe(false);
  });
  it.each([
    { pageIndex: -1 },
    { pageIndex: 0.5 },
    { pdfSha256: 'A'.repeat(64) },
    { documentVersionId: 'not-a-uuid' },
    { rect: { left: 0, top: 0, right: 1.01, bottom: 1 } },
    { rect: { left: 0.5, top: 0, right: 0.1, bottom: 1 } },
    { rect: { left: 0, top: 0, right: NaN, bottom: 1 } },
    { coordinateQuality: 'page_only' },
    { coordinateQuality: 'exact', rect: null },
    { text: 'bad\u0000quote' },
    { extra: 'unknown' },
  ])('rejects invalid evidence body %#', (patch) => {
    expect(validateEvidenceBlock({ ...clone(block), ...patch })).toBe(false);
  });
  it('page-only carries original text but never a fake highlighter rectangle', () => {
    expect(
      validateEvidenceBlock({
        ...block,
        coordinateQuality: 'page_only',
        rect: null,
        coordinateReason: 'MISSING_GEOMETRY',
      }),
    ).toBe(true);
  });
  it.each([
    { objectRef: 'C:\\private\\result.json' },
    { objectRef: '../outside.json' },
    { objectRef: 'blobs/bb/' + sha },
    { pageCount: 0 },
    { pageCount: 2 },
    { blockCount: 2 },
    { textCharacters: 6 },
    { createdAt: '2024-02-31T00:00:00.000Z' },
    { quality: { ...artifact.quality, approximateBlocks: 2 } },
    { extra: 'unknown' },
  ])('rejects invalid or inconsistent parse artifact %#', (patch) => {
    expect(validateParseArtifact({ ...clone(artifact), ...patch })).toBe(false);
  });
  it('rejects a shifted model-created page index even if scalar range is legal', () => {
    const x = clone(candidate);
    x.pages[0]!.pageIndex = 1;
    expect(validateParseCandidate(x)).toBe(false);
  });
  it('rejects missing or duplicate actual pages instead of treating a header count as proof', () => {
    const x = clone(candidate);
    x.pages = [];
    expect(validateParseCandidate(x)).toBe(false);
    const y = clone(candidate);
    y.pageCount = 2;
    y.pages.push(clone(y.pages[0]!));
    expect(validateParseCandidate(y)).toBe(false);
  });
  it('does not allow active typographic-only adapter to elevate a candidate to exact ink precision', () => {
    const x = clone(candidate);
    x.pages[0]!.blocks[0]!.coordinateQuality = 'exact';
    x.pages[0]!.blocks[0]!.coordinateReason = null;
    expect(validateParseCandidate(x)).toBe(false);
  });
  it('rejects reused source item indices or noncontiguous reading order', () => {
    const x = clone(candidate);
    x.pages[0]!.blocks.push({ ...clone(raw), order: 1 });
    expect(validateParseCandidate(x)).toBe(false);
    const y = clone(candidate);
    y.pages[0]!.blocks[0]!.order = 2;
    expect(validateParseCandidate(y)).toBe(false);
  });
  it('does not call an image/no-text page completed', () => {
    const x = clone(candidate);
    x.pages[0]!.blocks = [];
    x.pages[0]!.sourceItemCount = 0;
    x.pages[0]!.layout = 'no_text';
    x.pages[0]!.errorCode = 'NO_EXTRACTABLE_TEXT';
    expect(validateParseCandidate(x)).toBe(false);
    x.status = 'no_text';
    expect(validateParseCandidate(x)).toBe(true);
  });
  it('preserves an unsupported page as truthful partial, not successful complete', () => {
    const x = clone(candidate);
    x.pages[0]!.blocks = [];
    x.pages[0]!.sourceItemCount = 0;
    x.pages[0]!.layout = 'no_text';
    x.pages[0]!.errorCode = 'PAGE_TEXT_FAILED';
    x.status = 'partial';
    expect(validateParseCandidate(x)).toBe(true);
  });
});

describe('B05.a deterministic immutable publication recipes', () => {
  it('canonicalizes objects by key but preserves array ordering and raw Unicode', () => {
    expect(canonicalJson({ z: 1, a: { c: 2, b: 3 } })).toBe(
      '{"a":{"b":3,"c":2},"z":1}',
    );
    expect(canonicalJson(['b', 'a'])).toBe('["b","a"]');
    expect(canonicalJson('J\u030c')).not.toBe(canonicalJson('\u01f0'));
  });
  it.each([undefined, NaN, Infinity, 1n, () => 1, new Date(now)])(
    'rejects non-JSON recipe value %#',
    (value) => {
      expect(() => canonicalJson(value)).toThrow('INVALID_CANONICAL_VALUE');
    },
  );
  it('rejects a cyclic recipe rather than dropping data', () => {
    const x: Record<string, unknown> = {};
    x.self = x;
    expect(() => canonicalJson(x)).toThrow('INVALID_CANONICAL_VALUE');
  });
  it('hashes strict config values with stable key order and does not ignore unknown options', () => {
    expect(parseConfigHash(config)).toBe(parseConfigHash({ ...config }));
    expect(parseConfigHash({ ...config, maxPages: 20 })).not.toBe(
      parseConfigHash(config),
    );
    expect(() =>
      parseConfigHash({
        ...config,
        url: 'https://outside.invalid',
      } as ParseConfig),
    ).toThrow('INVALID_PARSE_CONFIG');
  });
  it('computes object SHA/relative ref/size from exact immutable payload bytes, not a declaration', () => {
    const p = createParsePublication(candidate, now);
    const digest = createHash('sha256').update(p.content).digest('hex');
    expect(p.artifact.objectSha256).toBe(digest);
    expect(p.artifact.objectRef).toBe(
      'blobs/' + digest.slice(0, 2) + '/' + digest,
    );
    expect(p.artifact.byteLength).toBe(p.content.length);
    expect(validateParseArtifact(p.artifact)).toBe(true);
    expect(p.blocks).toHaveLength(1);
    expect(validateEvidenceBlock(p.blocks[0])).toBe(true);
    expect(p.blocks[0]).toMatchObject({
      parseArtifactId: p.artifact.id,
      documentVersionId: id,
      pdfSha256: sha,
      pageIndex: 0,
      text: 'alpha',
    });
  });
  it('stable IDs/payload do not depend on wall time, but record creation time stays explicit', () => {
    const a = createParsePublication(candidate, now),
      b = createParsePublication(clone(candidate), '2025-01-01T00:00:00.000Z');
    expect(a.artifact.id).toBe(b.artifact.id);
    expect(a.artifact.objectSha256).toBe(b.artifact.objectSha256);
    expect(a.content).toEqual(b.content);
    expect(a.artifact.createdAt).not.toBe(b.artifact.createdAt);
    expect(a.blocks[0]!.id).toMatch(
      /^[a-f0-9]{8}-[a-f0-9]{4}-8[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/,
    );
  });
  it.each(['documentVersionId', 'pdfSha256', 'configSha256', 'text'] as const)(
    'a different actual %s binding cannot reuse an evidence identity',
    (field) => {
      const a = createParsePublication(candidate, now),
        x = clone(candidate);
      if (field === 'documentVersionId') x.documentVersionId = other;
      else if (field === 'text')
        x.pages[0]!.blocks[0]!.text = 'different raw quote';
      else x[field] = 'd'.repeat(64);
      const b = createParsePublication(x, now);
      expect(a.artifact.id).not.toBe(b.artifact.id);
      expect(a.blocks[0]!.id).not.toBe(b.blocks[0]!.id);
    },
  );
  it('does not mutate/alias the original candidate or silently repair an invalid one', () => {
    const x = clone(candidate),
      p = createParsePublication(x, now);
    x.pages[0]!.blocks[0]!.text = 'caller changed';
    expect(p.blocks[0]!.text).toBe('alpha');
    const bad = clone(candidate);
    bad.pages[0]!.pageIndex = 3;
    expect(() => createParsePublication(bad, now)).toThrow(
      'INVALID_PARSE_RESULT',
    );
  });
});
