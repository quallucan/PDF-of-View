import { createHash } from 'node:crypto';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { generateParserFixtures } from '../../tools/generate-parser-fixtures.mjs';
import { validateParseCandidate } from '../../services/host/src/storage/parsing-contracts.js';
import { corpus, root, fixture, requestFor, runWorker } from './fixtures.js';
import type { ParseCandidate } from '@pdf-of-view/contracts/parsing-types';
const cache = new Map<string, ReturnType<typeof runWorker>>();
function parsed(id: string) {
  let p = cache.get(id);
  if (!p) {
    const q = requestFor(id);
    p = runWorker(q.bytes, q.request);
    cache.set(id, p);
  }
  return p;
}
function result(value: Awaited<ReturnType<typeof runWorker>>): ParseCandidate {
  expect(value.exitCode).toBe(0);
  expect(value.response.kind).toBe('result');
  if (value.response.kind !== 'result')
    throw new Error('Expected real parser result, got ' + value.response.code);
  return value.response.candidate;
}
function baseline(
  g: NonNullable<ParseCandidate['pages'][number]['geometry']>,
  x: number,
  y: number,
) {
  const [x0, y0, x1, y1] = g.viewBox,
    dx = (x - x0) / (x1 - x0),
    dy = (y - y0) / (y1 - y0);
  switch (g.rotation) {
    case 0:
      return [dx, 1 - dy];
    case 90:
      return [dy, dx];
    case 180:
      return [1 - dx, dy];
    case 270:
      return [1 - dy, 1 - dx];
  }
}
describe('B05.b actual bounded text worker on legal owned PDFs (not reader UI or corpus quality)', () => {
  it('verifies13 original fixture bytes and generator provenance before using expected anchors', () => {
    expect(corpus.records).toHaveLength(13);
    expect(
      createHash('sha256')
        .update(readFileSync(join(root, corpus.generator)))
        .digest('hex'),
    ).toBe(corpus.generatorSha256);
    for (const r of corpus.records) {
      const { bytes } = fixture(r.id);
      expect(bytes.length).toBe(r.byteLength);
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(r.sha256);
    }
  });
  it('reproduces all synthetic PDFs byte-for-byte in a fresh owned directory', async () => {
    const temp = mkdtempSync(join(tmpdir(), 'pov-parser-corpus-'));
    try {
      const m = await generateParserFixtures(temp);
      expect(
        m.records.map((x) => ({
          id: x.id,
          sha256: x.sha256,
          byteLength: x.byteLength,
        })),
      ).toEqual(
        corpus.records.map((x) => ({
          id: x.id,
          sha256: x.sha256,
          byteLength: x.byteLength,
        })),
      );
    } finally {
      rmSync(temp, { recursive: true, force: true });
    }
  }, 30000);
  it.each(corpus.records.filter((x) => x.expected.status))(
    'extracts actual source text/pages/reading order for $id',
    async (r) => {
      const v = result(await parsed(r.id));
      expect(validateParseCandidate(v)).toBe(true);
      expect(v.pdfSha256).toBe(r.sha256);
      expect(v.documentVersionId).toBe('11111111-1111-4111-8111-111111111111');
      expect(v.parserVersion).toBe('pdfjs-6.5.438/pov-text-1');
      expect(v.status).toBe(r.expected.status);
      expect(v.pageCount).toBe(r.expected.pageCount);
      expect(v.pages.map((x) => x.pageIndex)).toEqual(
        Array.from({ length: v.pageCount }, (_, i) => i),
      );
      expect(v.pages.flatMap((x) => x.blocks.map((b) => b.text))).toEqual(
        r.expected.readingOrder,
      );
      for (const p of v.pages) {
        expect(p.blocks.map((b) => b.order)).toEqual(
          Array.from({ length: p.blocks.length }, (_, i) => i),
        );
        expect(p.blocks.every((b) => b.coordinateQuality !== 'exact')).toBe(
          true,
        );
        if (r.expected.layout) expect(p.layout).toBe(r.expected.layout);
        if (r.expected.coordinateQuality)
          expect(
            p.blocks.every(
              (b) =>
                b.coordinateQuality === r.expected.coordinateQuality &&
                b.rect === null,
            ),
          ).toBe(true);
        if (r.expected.viewBox) {
          expect(p.geometry?.viewBox).toEqual(r.expected.viewBox);
          expect(p.geometry?.rotation).toBe(r.expected.rotation);
          expect(p.geometry?.userUnit).toBe(r.expected.userUnit);
        }
      }
    },
    35000,
  );
  it('known input baselines lie in approximate estimates across all four CropBox/rotation/UserUnit cases', async () => {
    for (const r of corpus.records.filter((x) => x.expected.anchors)) {
      const v = result(await parsed(r.id));
      for (const a of r.expected.anchors!) {
        const p = v.pages[a.pageIndex]!,
          b = p.blocks.find((x) => x.text === a.text);
        expect(b?.coordinateQuality).toBe('approximate');
        expect(b?.rect).not.toBeNull();
        const [x, y] = baseline(p.geometry!, a.x, a.y),
          box = b!.rect!;
        expect(box.left).toBeLessThanOrEqual(x! + 1e-6);
        expect(box.right).toBeGreaterThanOrEqual(x! - 1e-6);
        expect(box.top).toBeLessThanOrEqual(y! + 1e-6);
        expect(box.bottom).toBeGreaterThanOrEqual(y! - 1e-6);
      }
    }
  }, 35000);
  it.each(corpus.records.filter((x) => x.expected.errorCode))(
    'truthfully rejects $id without unlocking/repair success claims',
    async (r) => {
      const q = requestFor(r.id),
        v = await runWorker(q.bytes, q.request);
      expect(v.exitCode).toBe(1);
      expect(v.response).toEqual({
        protocolVersion: 1,
        kind: 'error',
        code: r.expected.errorCode,
      });
    },
    35000,
  );
  it.each([
    { id: 'five-pages', patch: { maxPages: 2 }, code: 'PDF_PAGE_LIMIT' },
    { id: 'single-column', patch: { maxBlocks: 1 }, code: 'PDF_BLOCK_LIMIT' },
    {
      id: 'long-text',
      patch: { maxTextCharacters: 10 },
      code: 'PDF_TEXT_LIMIT',
    },
    {
      id: 'long-text',
      patch: { maxBlockCharacters: 8 },
      code: 'PDF_BLOCK_TEXT_LIMIT',
    },
  ])(
    'fails closed on $code rather than silently truncating a completed artifact',
    async ({ id, patch, code }) => {
      const q = requestFor(id, patch),
        v = await runWorker(q.bytes, q.request);
      expect(v.exitCode).toBe(1);
      expect(v.response).toEqual({ protocolVersion: 1, kind: 'error', code });
    },
    35000,
  );
  it.each(['hash', 'length', 'bytes', 'url', 'config-hash'] as const)(
    'rejects untrusted %s input before exposing a successful candidate',
    async (kind) => {
      const q = requestFor('single-column');
      let request: unknown = q.request,
        code: string;
      if (kind === 'hash') {
        q.request.pdfSha256 = 'f'.repeat(64);
        code = 'PDF_HASH_MISMATCH';
      } else if (kind === 'length') {
        q.request.byteLength++;
        code = 'PARSE_INPUT_LENGTH_MISMATCH';
      } else if (kind === 'bytes') {
        q.request.budget.maxBytes = 8;
        code = 'PDF_BYTE_LIMIT';
      } else if (kind === 'url') {
        request = {
          ...q.request,
          url: 'http://127.0.0.1:1/not-a-supported-input',
        };
        code = 'INVALID_PARSE_REQUEST';
      } else {
        q.request.configSha256 = 'f'.repeat(64);
        code = 'INVALID_PARSE_REQUEST';
      }
      const v = await runWorker(q.bytes, request);
      expect(v.exitCode).toBe(1);
      expect(v.response).toEqual({ protocolVersion: 1, kind: 'error', code });
    },
    35000,
  );
  it('records actual runtime/heap/RSS observations with no addon/child/thread/fs.write permission', async () => {
    const v = await parsed('single-column');
    result(v);
    if (v.response.kind !== 'result') throw new Error('real parse required');
    expect(v.response.metrics.nodeVersion).toBe(process.versions.node);
    expect(v.response.metrics.peakHeapUsed).toBeGreaterThan(0);
    expect(v.response.metrics.peakRss).toBeGreaterThan(0);
    expect(v.response.metrics.elapsedMs).toBeGreaterThanOrEqual(0);
    expect(v.response.metrics.nodePermission).toEqual({
      addons: false,
      child: false,
      worker: false,
      fsWrite: false,
    });
    expect(v.stderr).toBe('');
  });
});
