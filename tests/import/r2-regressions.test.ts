import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import {
  openLibrary,
  type LibraryDatabase,
} from '../../services/host/src/storage/database.js';
import {
  ImportService,
  type ImportOutcome,
} from '../../services/host/src/import/import-service.js';
import { blankPdf, ownedLibrary, fixtureHttp } from './fixtures.js';
const A = '10.5555/pov.001',
  UPPER = '10.5555/POV.001',
  URL_ALIAS = 'https://doi.org/10.5555%2FPOV.001',
  B = '10.5555/different-paper';
let fixture: ReturnType<typeof ownedLibrary>,
  library: LibraryDatabase,
  basePdf: Buffer;
beforeEach(async () => {
  fixture = ownedLibrary();
  library = await openLibrary(join(fixture.root, 'library'));
  basePdf = await blankPdf(1, 'R2 original version', {
    keywords: ['doi:' + A],
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  library?.close();
  fixture.dispose();
});
const service = () =>
  new ImportService({ library, http: fixtureHttp(basePdf) });
const sha = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
const file = (bytes: Buffer, name = 'R2 中文 & additional.pdf') => {
  const path = join(fixture.root, name);
  writeFileSync(path, bytes);
  return path;
};
const setDoi = (id: string, doi: string | null) =>
  library.transaction((tx) => tx.putPaper({ ...library.getPaper(id)!, doi }));
async function target(doi: string | null = A, withDocument = false) {
  const first = await service().importDoi(A, { downloadOpenAccess: false });
  let versionId: string | null = null;
  if (withDocument) {
    const doc = await service().importFile(file(basePdf, 'R2 original.pdf'), {
      paperId: first.paperId!,
      manuscript: 'published',
    });
    expect(doc.status).toBe('completed');
    versionId = doc.documentVersionId;
  }
  const original = library.getPaper(first.paperId!)!,
    bib = library.getBibliographicRecord(original.bibliographicRecordId!)!,
    note = {
      id: randomUUID(),
      paperId: original.id,
      text: 'R2 human note retained',
      createdAt: new Date().toISOString(),
    };
  library.transaction((tx) => {
    tx.putBibliographicRecord({
      ...bib,
      title: 'R2 human-selected title',
      rawLabels: [
        ...bib.rawLabels,
        {
          dimension: 'researchNature',
          value: 'human classification',
          source: 'user',
        },
      ],
      manualRevision: true,
    });
    tx.putPaper({
      ...original,
      doi,
      tags: ['R2 human tag'],
      readingState: 'reading',
    });
    tx.putNote(note);
  });
  return {
    paper: library.getPaper(original.id)!,
    bibliography: library.getBibliographicRecord(bib.id)!,
    note,
    version: versionId ? library.getDocumentVersion(versionId)! : null,
  };
}
async function reopen() {
  library.close();
  library = await openLibrary(join(fixture.root, 'library'));
}
function injectObjectBoundary(
  method: 'stage' | 'commit' | 'verify',
  mutation: () => void,
) {
  if (method === 'stage') {
    const original = library.blobs.stage.bind(library.blobs);
    vi.spyOn(library.blobs, 'stage').mockImplementationOnce(async (...args) => {
      const token = await original(...args);
      mutation();
      return token;
    });
  } else if (method === 'commit') {
    const original = library.blobs.commit.bind(library.blobs);
    vi.spyOn(library.blobs, 'commit').mockImplementationOnce(
      async (...args) => {
        const ref = await original(...args);
        mutation();
        return ref;
      },
    );
  } else {
    const original = library.blobs.verify.bind(library.blobs);
    vi.spyOn(library.blobs, 'verify').mockImplementationOnce(
      async (...args) => {
        const ref = await original(...args);
        mutation();
        return ref;
      },
    );
  }
}
async function failedAndPersistent(
  result: ImportOutcome,
  expectedCode: string,
  paperId: string,
  bytes: Buffer,
) {
  expect(result).toMatchObject({
    status: 'failed',
    code: expectedCode,
    paperId,
    documentVersionId: null,
    fulltextStatus: 'failed',
  });
  expect(library.findDocumentByHash(sha(bytes))).toBeNull();
  const paper = library.getPaper(paperId)!,
    bib = library.getBibliographicRecord(paper.bibliographicRecordId!)!,
    job = library.getJob(result.jobId)!;
  expect(job).toMatchObject({
    paperId,
    status: 'failed',
    failureCode: expectedCode,
  });
  expect(library.integrityCheck()).toBe(true);
  await reopen();
  expect(library.getPaper(paperId)).toEqual(paper);
  expect(library.getBibliographicRecord(bib.id)).toEqual(bib);
  expect(library.getJob(job.id)).toEqual(job);
  expect(library.findDocumentByHash(sha(bytes))).toBeNull();
  expect(library.integrityCheck()).toBe(true);
}

describe('B04 R2 normalized DOI identity without rewriting human originals', () => {
  it('includes this R2 suite in formal leaf tests and every affected complete input map', () => {
    const config = JSON.parse(
      readFileSync(
        new URL('../../tools/harness/rounds.json', import.meta.url),
        'utf8',
      ),
    );
    for (const id of ['B01', 'B02', 'B03', 'B04'])
      expect(config.rounds[id].sourceFiles).toContain(
        'tests/import/r2-regressions.test.ts',
      );
    expect(config.rounds.B04.testFiles).toContain(
      'tests/import/r2-regressions.test.ts',
    );
  });
  it.each([UPPER, 'DOI: ' + UPPER, URL_ALIAS])(
    'reuses the same metadata-only paper after human spelling %s and restart',
    async (alias) => {
      const saved = await target(alias, true),
        result = await service().importDoi(A, { downloadOpenAccess: false });
      expect(result.paperId).toBe(saved.paper.id);
      expect(result.status).toBe('metadata_only');
      expect(library.getPaper(saved.paper.id)).toEqual(saved.paper);
      expect(library.getBibliographicRecord(saved.bibliography.id)).toEqual(
        saved.bibliography,
      );
      expect(library.getNote(saved.note.id)).toEqual(saved.note);
      expect(library.findPapersByDoi(A).map((p) => p.id)).toEqual([
        saved.paper.id,
      ]);
      await reopen();
      expect(library.findPapersByDoi(A).map((p) => p.id)).toEqual([
        saved.paper.id,
      ]);
      expect(library.getPaper(saved.paper.id)).toEqual(saved.paper);
      expect(library.getDocumentVersion(saved.version!.id)).toEqual(
        saved.version,
      );
      expect(library.getBibliographicRecord(saved.bibliography.id)).toEqual(
        saved.bibliography,
      );
      expect(library.getNote(saved.note.id)).toEqual(saved.note);
    },
  );
  it.each([A, 'DOI: ' + A, 'https://doi.org/10.5555%2Fpov.001'])(
    'uses canonical identity at the direct host lookup boundary for %s',
    async (requested) => {
      const saved = await target(UPPER);
      expect(library.findPapersByDoi(requested)).toEqual([saved.paper]);
      expect(library.getPaper(saved.paper.id)!.doi).toBe(UPPER);
    },
  );
  it('uses the same NFC and Unicode case normalization as import entry without rewriting raw DOI', async () => {
    const raw = '10.5555/POV.E\u0301',
      saved = await target(raw);
    expect(library.findPapersByDoi('10.5555/pov.é')).toEqual([saved.paper]);
    expect(library.getPaper(saved.paper.id)!.doi).toBe(raw);
  });
  it('does not rewrite unrelated legacy/manual unknown DOI text while matching known identities', async () => {
    const saved = await target(),
      unknown = {
        ...saved.paper,
        id: randomUUID(),
        doi: 'manual value awaiting review',
        bibliographicRecordId: null,
        selectedDocumentVersionId: null,
      };
    library.transaction((tx) => tx.putPaper(unknown));
    expect(library.findPapersByDoi(A)).toEqual([saved.paper]);
    expect(library.getPaper(unknown.id)).toEqual(unknown);
  });
  it.each([UPPER, URL_ALIAS])(
    'rejects ambiguous equivalent historical papers without selecting or merging %s',
    async (alias) => {
      const saved = await target(),
        other = {
          ...saved.paper,
          id: randomUUID(),
          doi: alias,
          bibliographicRecordId: null,
          selectedDocumentVersionId: null,
        };
      library.transaction((tx) => tx.putPaper(other));
      await expect(
        service().importDoi(A, { downloadOpenAccess: false }),
      ).rejects.toThrow('AMBIGUOUS_PAPER_MATCH');
      expect(
        library
          .findPapersByDoi(A)
          .map((p) => p.id)
          .sort(),
      ).toEqual([saved.paper.id, other.id].sort());
      expect(library.getPaper(saved.paper.id)).toEqual(saved.paper);
      expect(library.getPaper(other.id)).toEqual(other);
      expect(library.getBibliographicRecord(saved.bibliography.id)).toEqual(
        saved.bibliography,
      );
      expect(library.getNote(saved.note.id)).toEqual(saved.note);
      expect(library.integrityCheck()).toBe(true);
    },
  );
  it.each([UPPER, URL_ALIAS])(
    'adds a genuinely different local PDF hash for equivalent target %s without replacing selections',
    async (alias) => {
      const saved = await target(alias, true),
        bytes = await blankPdf(2, 'R2 different local version', {
          keywords: ['doi:' + A],
        });
      expect(sha(bytes)).not.toBe(sha(basePdf));
      const result = await service().importFile(file(bytes), {
        paperId: saved.paper.id,
        manuscript: 'accepted',
      });
      expect(result.status).toBe('completed');
      expect(result.paperId).toBe(saved.paper.id);
      expect(result.documentVersionId).not.toBe(saved.version!.id);
      expect(
        library.getDocumentVersion(result.documentVersionId!)!.paperId,
      ).toBe(saved.paper.id);
      expect(library.getPaper(saved.paper.id)).toEqual(saved.paper);
      expect(library.getBibliographicRecord(saved.bibliography.id)).toEqual(
        saved.bibliography,
      );
      expect(library.getNote(saved.note.id)).toEqual(saved.note);
      await reopen();
      expect(library.getPaper(saved.paper.id)).toEqual(saved.paper);
      expect(
        library.getDocumentVersion(result.documentVersionId!)!.pdfSha256,
      ).toBe(sha(bytes));
      expect(library.getDocumentVersion(saved.version!.id)).toEqual(
        saved.version,
      );
    },
  );
  it('still rejects a truly different DOI in a new local hash', async () => {
    const saved = await target(UPPER),
      bytes = await blankPdf(2, 'R2 wrong DOI local version', {
        keywords: ['doi:' + B],
      }),
      result = await service().importFile(file(bytes), {
        paperId: saved.paper.id,
      });
    await failedAndPersistent(
      result,
      'DOCUMENT_DOI_MISMATCH',
      saved.paper.id,
      bytes,
    );
    expect(library.getPaper(saved.paper.id)).toEqual(saved.paper);
  });
  it('keeps equivalent-identity same-hash duplicate imports idempotent', async () => {
    const saved = await target(UPPER, true),
      result = await service().importFile(file(basePdf), {
        paperId: saved.paper.id,
      });
    expect(result).toMatchObject({
      status: 'duplicate',
      paperId: saved.paper.id,
      documentVersionId: saved.version!.id,
      doi: UPPER,
    });
    expect(library.getPaper(saved.paper.id)).toEqual(saved.paper);
    expect(library.getNote(saved.note.id)).toEqual(saved.note);
  });
  it('does not let the earlier same-hash branch hide a now-known different DOI', async () => {
    const saved = await target(B, true),
      result = await service().importFile(file(basePdf), {
        paperId: saved.paper.id,
      });
    expect(result).toMatchObject({
      status: 'failed',
      code: 'DOCUMENT_DOI_MISMATCH',
      paperId: saved.paper.id,
      documentVersionId: null,
    });
    expect(library.getJob(result.jobId)).toMatchObject({
      status: 'failed',
      failureCode: 'DOCUMENT_DOI_MISMATCH',
      paperId: saved.paper.id,
    });
    expect(library.getPaper(saved.paper.id)).toEqual(saved.paper);
    expect(library.getDocumentVersion(saved.version!.id)).toEqual(
      saved.version,
    );
  });
});

describe('B04 R2 local import final transaction precondition', () => {
  const races = (['stage', 'commit', 'verify'] as const).flatMap((method) =>
    [B, null].map((doi) => ({ method, doi })),
  );
  it.each(races)(
    'rejects local $method identity mutation to $doi with a durable failure Job',
    async ({ method, doi }) => {
      const saved = await target(),
        bytes = await blankPdf(2, 'R2 object-window PDF', {
          keywords: ['doi:' + A],
        });
      injectObjectBoundary(method, () => setDoi(saved.paper.id, doi));
      const result = await service().importFile(file(bytes), {
        paperId: saved.paper.id,
      });
      await failedAndPersistent(
        result,
        'PAPER_DOI_CHANGED',
        saved.paper.id,
        bytes,
      );
      expect(library.getPaper(saved.paper.id)).toEqual({ ...saved.paper, doi });
      expect(library.getBibliographicRecord(saved.bibliography.id)).toEqual(
        saved.bibliography,
      );
      expect(library.getNote(saved.note.id)).toEqual(saved.note);
    },
  );
  it('still commits a stable explicitly associated local import and preserves all manual content', async () => {
    const saved = await target(),
      bytes = await blankPdf(2, 'R2 stable target local version', {
        keywords: ['doi:' + A],
      }),
      result = await service().importFile(file(bytes), {
        paperId: saved.paper.id,
        manuscript: 'accepted',
      });
    expect(result).toMatchObject({
      status: 'completed',
      paperId: saved.paper.id,
      doi: A,
    });
    expect(library.getPaper(saved.paper.id)!.selectedDocumentVersionId).toBe(
      result.documentVersionId,
    );
    expect(library.getBibliographicRecord(saved.bibliography.id)).toEqual(
      saved.bibliography,
    );
    expect(library.getNote(saved.note.id)).toEqual(saved.note);
    expect(library.getPaper(saved.paper.id)!.tags).toEqual(saved.paper.tags);
    await reopen();
    expect(library.getJob(result.jobId)!.status).toBe('completed');
    expect(library.getDocumentVersion(result.documentVersionId!)!.paperId).toBe(
      saved.paper.id,
    );
  });
  it('rejects changed same-DOI human metadata at the final transaction and permits a fresh explicit local retry', async () => {
    const saved = await target(),
      bytes = await blankPdf(2, 'R2 human metadata window', {
        keywords: ['doi:' + A],
      }),
      path = file(bytes);
    injectObjectBoundary('commit', () =>
      library.transaction((tx) =>
        tx.putBibliographicRecord({
          ...saved.bibliography,
          title: 'Later human correction',
        }),
      ),
    );
    const result = await service().importFile(path, {
      paperId: saved.paper.id,
    });
    await failedAndPersistent(
      result,
      'METADATA_CHANGED_RECONFIRM',
      saved.paper.id,
      bytes,
    );
    expect(library.getBibliographicRecord(saved.bibliography.id)!.title).toBe(
      'Later human correction',
    );
    const retried = await service().importFile(path, {
      paperId: saved.paper.id,
    });
    expect(retried.status).toBe('completed');
    expect(library.getBibliographicRecord(saved.bibliography.id)!.title).toBe(
      'Later human correction',
    );
    expect(library.getJob(result.jobId)!.status).toBe('failed');
  });
  it('does not replace or remove an existing selected version when a later local version loses its target identity', async () => {
    const saved = await target(A, true),
      bytes = await blankPdf(2, 'R2 preserve previous version', {
        keywords: ['doi:' + A],
      });
    injectObjectBoundary('stage', () => setDoi(saved.paper.id, B));
    const result = await service().importFile(file(bytes), {
      paperId: saved.paper.id,
    });
    await failedAndPersistent(
      result,
      'PAPER_DOI_CHANGED',
      saved.paper.id,
      bytes,
    );
    expect(library.getPaper(saved.paper.id)!.selectedDocumentVersionId).toBe(
      saved.version!.id,
    );
    expect(library.getDocumentVersion(saved.version!.id)).toEqual(
      saved.version,
    );
    expect(library.getBibliographicRecord(saved.bibliography.id)).toEqual(
      saved.bibliography,
    );
    expect(library.getNote(saved.note.id)).toEqual(saved.note);
  });
  it('also protects the final transaction when the new PDF has no explicit DOI metadata', async () => {
    const saved = await target(),
      bytes = await blankPdf(2, 'R2 PDF without DOI assertion');
    injectObjectBoundary('commit', () => setDoi(saved.paper.id, null));
    const result = await service().importFile(file(bytes), {
      paperId: saved.paper.id,
    });
    await failedAndPersistent(
      result,
      'PAPER_DOI_CHANGED',
      saved.paper.id,
      bytes,
    );
    expect(library.getPaper(saved.paper.id)!.doi).toBeNull();
  });
  it('retains an explicitly unknown target DOI when a stable local import is user-associated', async () => {
    const saved = await target(null),
      result = await service().importFile(file(basePdf), {
        paperId: saved.paper.id,
      });
    expect(result).toMatchObject({
      status: 'completed',
      paperId: saved.paper.id,
      doi: null,
    });
    expect(library.getPaper(saved.paper.id)!.doi).toBeNull();
    expect(library.getBibliographicRecord(saved.bibliography.id)).toEqual(
      saved.bibliography,
    );
  });
  it('reconciles a concurrent duplicate using the persisted paper identity and selected metadata', async () => {
    const saved = await target(),
      path = file(basePdf),
      stage = library.blobs.stage.bind(library.blobs);
    vi.spyOn(library.blobs, 'stage').mockImplementationOnce(async (...args) => {
      const token = await stage(...args),
        inner = await service().importFile(path, { paperId: saved.paper.id });
      expect(inner.status).toBe('completed');
      setDoi(saved.paper.id, UPPER);
      return token;
    });
    const result = await service().importFile(path);
    expect(result).toMatchObject({
      status: 'duplicate',
      paperId: saved.paper.id,
      doi: UPPER,
      metadataStatus: 'preserved_existing',
    });
    expect(library.getDocumentVersion(result.documentVersionId!)!.paperId).toBe(
      saved.paper.id,
    );
    expect(library.getBibliographicRecord(saved.bibliography.id)).toEqual(
      saved.bibliography,
    );
    expect(library.getNote(saved.note.id)).toEqual(saved.note);
  });
  it('does not let concurrent duplicate reconciliation attach to a now-conflicting DOI', async () => {
    const saved = await target(),
      path = file(basePdf),
      stage = library.blobs.stage.bind(library.blobs);
    vi.spyOn(library.blobs, 'stage').mockImplementationOnce(async (...args) => {
      const token = await stage(...args),
        inner = await service().importFile(path, { paperId: saved.paper.id });
      expect(inner.status).toBe('completed');
      setDoi(saved.paper.id, B);
      return token;
    });
    const result = await service().importFile(path);
    expect(result).toMatchObject({
      status: 'failed',
      code: 'DOCUMENT_DOI_MISMATCH',
      documentVersionId: null,
    });
    expect(library.getJob(result.jobId)!.status).toBe('failed');
    expect(library.getPaper(saved.paper.id)!.doi).toBe(B);
    expect(library.getBibliographicRecord(saved.bibliography.id)).toEqual(
      saved.bibliography,
    );
    expect(library.getNote(saved.note.id)).toEqual(saved.note);
    expect(library.findDocumentByHash(sha(basePdf))!.paperId).toBe(
      saved.paper.id,
    );
    expect(library.integrityCheck()).toBe(true);
  });
});
