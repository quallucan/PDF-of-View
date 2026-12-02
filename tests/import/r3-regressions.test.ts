import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { normalizeDoi, sameDoi } from '../../services/host/src/import/doi.js';
import { ImportService } from '../../services/host/src/import/import-service.js';
import { ImportError } from '../../services/host/src/import/errors.js';
import {
  openLibrary,
  type LibraryDatabase,
} from '../../services/host/src/storage/database.js';
import { blankPdf, ownedLibrary, fixtureHttp, metadata } from './fixtures.js';
const RAW = '10.5555/J\u030C',
  KEY = '10.5555/\u01F0',
  LOWER = '10.5555/j\u030C',
  A = '10.5555/pov.001',
  B = '10.5555/unrelated';

describe('B04 R3 post-lowercase NFC is an idempotent identity key', () => {
  it('includes the R3 regressions in formal B04 tests and all affected input maps', () => {
    const config = JSON.parse(
      readFileSync(
        new URL('../../tools/harness/rounds.json', import.meta.url),
        'utf8',
      ),
    );
    for (const id of ['B01', 'B02', 'B03', 'B04'])
      expect(config.rounds[id].sourceFiles).toContain(
        'tests/import/r3-regressions.test.ts',
      );
    expect(config.rounds.B04.testFiles).toContain(
      'tests/import/r3-regressions.test.ts',
    );
  });
  it.each([RAW, KEY, LOWER])(
    'canonicalizes %s to the same composed stable key',
    (value) => {
      const actual = normalizeDoi(value);
      expect(actual).toBe(KEY);
      expect(actual).toBe(actual.normalize('NFC'));
      expect(normalizeDoi(actual)).toBe(actual);
    },
  );
  it('does not change an accepted key when composed callers normalize it repeatedly', () => {
    const results: string[] = [];
    let value = RAW;
    for (let i = 0; i < 5; i++) {
      value = normalizeDoi(value);
      results.push(value);
    }
    expect(new Set(results).size).toBe(1);
    expect(results[0]).toBe(KEY);
  });
  it.each([
    [RAW, KEY],
    [KEY, RAW],
    [RAW, LOWER],
    [KEY, LOWER],
  ])('compares %s and %s as the same known DOI', (left, right) => {
    expect(sameDoi(left, right)).toBe(true);
  });
  it.each([
    'DOI: ' + RAW,
    'https://doi.org/' + encodeURIComponent(RAW),
    'https://dx.doi.org/' + encodeURIComponent(RAW),
  ])('keeps the same stable key through accepted alias %s', (value) => {
    expect(normalizeDoi(value)).toBe(KEY);
    expect(normalizeDoi(normalizeDoi(value))).toBe(KEY);
  });
  it('does not switch to compatibility/case folding or equate unknowns', () => {
    for (const [left, right] of [
      ['10.5555/\uFF2A', '10.5555/J'],
      ['10.5555/\uFB00', '10.5555/ff'],
      ['10.5555/\u00DF', '10.5555/SS'],
    ])
      expect(sameDoi(left, right)).toBe(false);
    expect(sameDoi(null, null)).toBe(false);
  });
  it('retains URL trust, single decoding, invisible-character and final byte guards', () => {
    expect(() =>
      normalizeDoi('https://untrusted.example/' + encodeURIComponent(RAW)),
    ).toThrow('INVALID_DOI_URL');
    expect(() =>
      normalizeDoi('https://user:pass@doi.org/' + encodeURIComponent(RAW)),
    ).toThrow('INVALID_DOI_URL');
    expect(
      normalizeDoi('https://doi.org/' + encodeURIComponent('10.5555/a%2Fb')),
    ).toBe('10.5555/a%2fb');
    expect(() => normalizeDoi(RAW + '\u200B')).toThrow('INVALID_DOI');
    expect(() => normalizeDoi('10.5555/' + 'A'.repeat(2049))).toThrow(
      'INVALID_DOI',
    );
  });
  it('satisfies composition/idempotence across bounded casing/combining/context vectors', () => {
    const suffixes = [
      'J\u030C',
      'H\u0331',
      'T\u0308',
      'W\u030A',
      'Y\u030A',
      '\u0130',
      'A\u0301',
      '\u03A3A',
      'A\u03A3',
      '\uFB00',
      '\uFF2A',
    ];
    for (const prefix of ['', 'PRE-', 'part/', '(ABC)'])
      for (const suffix of suffixes) {
        const raw = '10.5555/' + prefix + suffix,
          key = normalizeDoi(raw);
        expect(key).toBe(key.normalize('NFC'));
        expect(normalizeDoi(key)).toBe(key);
        expect(sameDoi(raw, key)).toBe(true);
      }
  });
});

describe('B04 R3 Unicode identity through real owned storage and local PDF imports', () => {
  let fixture: ReturnType<typeof ownedLibrary>,
    library: LibraryDatabase,
    basePdf: Buffer;
  beforeEach(async () => {
    fixture = ownedLibrary();
    library = await openLibrary(join(fixture.root, 'library'));
    basePdf = await blankPdf(1, 'R3 initial PDF without DOI assertion');
  });
  afterEach(() => {
    vi.restoreAllMocks();
    library?.close();
    fixture.dispose();
  });
  const file = (bytes: Buffer, name = 'R3 Unicode 中文 & version.pdf') => {
      const path = join(fixture.root, name);
      writeFileSync(path, bytes);
      return path;
    },
    sha = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
  const baseService = () =>
    new ImportService({ library, http: fixtureHttp(basePdf) });
  const unavailable = () => ({
    json: vi.fn(async () => {
      throw new ImportError('HTTP_NOT_FOUND', 404);
    }),
    bytes: vi.fn(async () => {
      throw Error('NO_PDF_IN_METADATA_FIXTURE');
    }),
  });
  const fetched = () => {
    const body = structuredClone(metadata.crossref);
    body.message.DOI = KEY;
    return {
      json: vi.fn(async (url: string) =>
        url.endsWith('/agency')
          ? { message: { DOI: KEY, agency: { id: 'crossref' } } }
          : body,
      ),
      bytes: vi.fn(async () => {
        throw Error('NO_PDF_IN_METADATA_FIXTURE');
      }),
    };
  };
  async function savedTarget() {
    const first = await baseService().importDoi(A, {
        downloadOpenAccess: false,
      }),
      doc = await baseService().importFile(file(basePdf, 'R3 initial.pdf'), {
        paperId: first.paperId!,
      });
    expect(doc.status).toBe('completed');
    const p = library.getPaper(first.paperId!)!,
      b = library.getBibliographicRecord(p.bibliographicRecordId!)!,
      note = {
        id: randomUUID(),
        paperId: p.id,
        text: 'R3 human note retained',
        createdAt: new Date().toISOString(),
      };
    library.transaction((tx) => {
      tx.putBibliographicRecord({
        ...b,
        title: 'R3 human selected title',
        rawLabels: [
          ...b.rawLabels,
          {
            dimension: 'researchNature',
            value: 'human classification',
            source: 'user',
          },
        ],
        manualRevision: true,
      });
      tx.putPaper({
        ...p,
        doi: RAW,
        tags: ['R3 human tag'],
        readingState: 'reading',
      });
      tx.putNote(note);
    });
    return {
      paper: library.getPaper(p.id)!,
      bibliography: library.getBibliographicRecord(b.id)!,
      note,
      version: library.getDocumentVersion(doc.documentVersionId!)!,
    };
  }
  async function reopen() {
    library.close();
    library = await openLibrary(join(fixture.root, 'library'));
  }
  function unchanged(saved: Awaited<ReturnType<typeof savedTarget>>) {
    expect(library.getPaper(saved.paper.id)).toEqual(saved.paper);
    expect(Buffer.from(library.getPaper(saved.paper.id)!.doi!)).toEqual(
      Buffer.from(RAW),
    );
    expect(library.getBibliographicRecord(saved.bibliography.id)).toEqual(
      saved.bibliography,
    );
    expect(library.getNote(saved.note.id)).toEqual(saved.note);
    expect(library.getDocumentVersion(saved.version.id)).toEqual(saved.version);
    expect(library.integrityCheck()).toBe(true);
  }
  it.each([RAW, KEY, LOWER])(
    'finds the original raw Paper for lookup %s and keeps all originals after reopen',
    async (query) => {
      const saved = await savedTarget();
      expect(library.findPapersByDoi(query)).toEqual([saved.paper]);
      unchanged(saved);
      await reopen();
      expect(library.findPapersByDoi(query)).toEqual([saved.paper]);
      unchanged(saved);
    },
  );
  it.each([RAW, KEY])(
    'reuses a human Unicode Paper for unavailable metadata %s instead of creating a new card',
    async (query) => {
      const saved = await savedTarget(),
        http = unavailable(),
        result = await new ImportService({ library, http }).importDoi(query, {
          downloadOpenAccess: false,
        });
      expect(result.paperId).toBe(saved.paper.id);
      expect(result.status).toBe('metadata_only');
      expect(result.metadataStatus).toBe('unavailable');
      expect(result.code).toBe('HTTP_NOT_FOUND');
      expect(result.doi).toBe(KEY);
      expect(http.bytes).not.toHaveBeenCalled();
      unchanged(saved);
      await reopen();
      expect(library.findPapersByDoi(KEY).map((p) => p.id)).toEqual([
        saved.paper.id,
      ]);
      unchanged(saved);
    },
  );
  it('also reuses the same Paper for successful synthetic provider metadata and keeps the human selection', async () => {
    const saved = await savedTarget(),
      http = fetched(),
      result = await new ImportService({ library, http }).importDoi(RAW, {
        downloadOpenAccess: false,
      });
    expect(result).toMatchObject({
      paperId: saved.paper.id,
      doi: KEY,
      status: 'metadata_only',
      metadataStatus: 'preserved_existing',
      code: null,
    });
    expect(http.json).toHaveBeenCalledTimes(2);
    expect(http.bytes).not.toHaveBeenCalled();
    unchanged(saved);
    await reopen();
    expect(library.findPapersByDoi(RAW).map((p) => p.id)).toEqual([
      saved.paper.id,
    ]);
    unchanged(saved);
  });
  it('adds a different local PDF hash for the equivalent composed DOI without changing original selection or spelling', async () => {
    const saved = await savedTarget(),
      bytes = await blankPdf(2, 'R3 Unicode additional version', {
        keywords: ['doi:' + KEY],
      });
    expect(sha(bytes)).not.toBe(sha(basePdf));
    const result = await baseService().importFile(file(bytes), {
      paperId: saved.paper.id,
      manuscript: 'accepted',
    });
    expect(result).toMatchObject({
      status: 'completed',
      paperId: saved.paper.id,
      doi: RAW,
    });
    expect(result.documentVersionId).not.toBe(saved.version.id);
    expect(
      library.getDocumentVersion(result.documentVersionId!)!.pdfSha256,
    ).toBe(sha(bytes));
    unchanged(saved);
    await reopen();
    expect(library.getDocumentVersion(result.documentVersionId!)!.paperId).toBe(
      saved.paper.id,
    );
    unchanged(saved);
  });
  it('still rejects a truly different local DOI and preserves existing records plus the failure Job', async () => {
    const saved = await savedTarget(),
      bytes = await blankPdf(2, 'R3 mismatching local version', {
        keywords: ['doi:' + B],
      }),
      result = await baseService().importFile(file(bytes), {
        paperId: saved.paper.id,
      });
    expect(result).toMatchObject({
      status: 'failed',
      code: 'DOCUMENT_DOI_MISMATCH',
      paperId: saved.paper.id,
      documentVersionId: null,
    });
    expect(library.findDocumentByHash(sha(bytes))).toBeNull();
    const job = library.getJob(result.jobId);
    expect(job).toMatchObject({
      paperId: saved.paper.id,
      status: 'failed',
      failureCode: 'DOCUMENT_DOI_MISMATCH',
    });
    unchanged(saved);
    await reopen();
    expect(library.getJob(result.jobId)).toEqual(job);
    unchanged(saved);
  });
  it('rejects multiple equivalent Unicode Papers without choosing, merging or rewriting either original', async () => {
    const saved = await savedTarget(),
      other = {
        ...saved.paper,
        id: randomUUID(),
        doi: KEY,
        bibliographicRecordId: null,
        selectedDocumentVersionId: null,
      };
    library.transaction((tx) => tx.putPaper(other));
    const http = unavailable();
    await expect(
      new ImportService({ library, http }).importDoi(KEY, {
        downloadOpenAccess: false,
      }),
    ).rejects.toThrow('AMBIGUOUS_PAPER_MATCH');
    expect(
      library
        .findPapersByDoi(RAW)
        .map((p) => p.id)
        .sort(),
    ).toEqual([saved.paper.id, other.id].sort());
    expect(library.getPaper(other.id)).toEqual(other);
    unchanged(saved);
    await reopen();
    expect(library.getPaper(other.id)).toEqual(other);
    unchanged(saved);
  });
});
