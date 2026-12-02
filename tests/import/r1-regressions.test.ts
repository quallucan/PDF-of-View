import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import {
  openLibrary,
  type LibraryDatabase,
} from '../../services/host/src/storage/database.js';
import { StorageError } from '../../services/host/src/storage/safety.js';
import { ImportService } from '../../services/host/src/import/import-service.js';
import { dataciteMetadata } from '../../services/host/src/import/providers/datacite.js';
import { blankPdf, ownedLibrary, fixtureHttp, metadata } from './fixtures.js';
const A = '10.5555/pov.001',
  B = '10.5555/another-target',
  D = '10.12345/pov-data';
let fixture: ReturnType<typeof ownedLibrary>,
  library: LibraryDatabase,
  pdf: Buffer;
beforeEach(async () => {
  fixture = ownedLibrary();
  library = await openLibrary(join(fixture.root, 'library'));
  pdf = await blankPdf(1, 'R1 owned article', { keywords: ['doi:' + A] });
});
afterEach(() => {
  vi.restoreAllMocks();
  library?.close();
  fixture.dispose();
});
const hash = (bytes: Buffer) =>
  createHash('sha256').update(bytes).digest('hex');
const path = () => {
  const p = join(fixture.root, 'R1 中文 & .pdf');
  writeFileSync(p, pdf);
  return p;
};
function setDoi(id: string, doi: string | null) {
  library.transaction((tx) => tx.putPaper({ ...library.getPaper(id)!, doi }));
}
function confirm(job: { jobId: string; candidate?: { sha256: string } }) {
  return {
    jobId: job.jobId,
    doi: A,
    sha256: job.candidate!.sha256,
    manuscript: 'published' as const,
    identityConfirmed: true,
  };
}
function dataBody() {
  const body = structuredClone(metadata.datacite);
  body.data.attributes.types = {
    resourceType: 'Article',
    resourceTypeGeneral: 'Preprint',
  };
  return body;
}
function dataHttp() {
  return {
    json: vi.fn(async (url: string) =>
      url.endsWith('/agency')
        ? { message: { DOI: D, agency: { id: 'datacite' } } }
        : dataBody(),
    ),
    bytes: vi.fn(async () => pdf),
  };
}

describe('B04 R1 target identity cannot be rebased away', () => {
  it('rejects DOI change then refresh instead of blessing the other paper identity', async () => {
    const service = new ImportService({ library, http: fixtureHttp(pdf) }),
      pending = await service.importDoi(A);
    setDoi(pending.paperId!, B);
    expect(() => service.refreshDownloadConfirmation(pending.jobId)).toThrow(
      'PAPER_DOI_CHANGED',
    );
    expect(library.getPaper(pending.paperId!)!.doi).toBe(B);
    expect(
      library.getPaper(pending.paperId!)!.selectedDocumentVersionId,
    ).toBeNull();
    expect(library.getJob(pending.jobId)!.status).toBe('partial');
    expect(library.findDocumentByHash(hash(pdf))).toBeNull();
  });
  it('rejects changed DOI while remote bytes are pending and never offers a successful candidate', async () => {
    const http = fixtureHttp(pdf);
    let release!: (b: Buffer) => void, entered!: () => void;
    const ready = new Promise<void>((r) => {
      entered = r;
    });
    http.bytes = vi.fn(async () => {
      entered();
      return new Promise<Buffer>((r) => {
        release = r;
      });
    });
    const pending = new ImportService({ library, http }).importDoi(A);
    await ready;
    const p = library.findPapersByDoi(A)[0]!;
    setDoi(p.id, B);
    release(pdf);
    const result = await pending;
    expect(result.status).toBe('metadata_only');
    expect(result.code).toBe('PAPER_DOI_CHANGED');
    expect(result.candidate).toBeUndefined();
    expect(library.getPaper(p.id)!.selectedDocumentVersionId).toBeNull();
    expect(library.getJob(result.jobId)!.status).toBe('partial');
  });
  it('rechecks target identity after object commit before capturing its confirmation fingerprint', async () => {
    const original = library.blobs.commit.bind(library.blobs);
    vi.spyOn(library.blobs, 'commit').mockImplementationOnce(async (token) => {
      const ref = await original(token);
      const p = library.findPapersByDoi(A)[0]!;
      setDoi(p.id, B);
      return ref;
    });
    const result = await new ImportService({
      library,
      http: fixtureHttp(pdf),
    }).importDoi(A);
    expect(result.status).toBe('metadata_only');
    expect(result.code).toBe('PAPER_DOI_CHANGED');
    expect(result.candidate).toBeUndefined();
    expect(library.findDocumentByHash(hash(pdf))).toBeNull();
    expect(library.getJob(result.jobId)!.status).toBe('partial');
  });
  it('does not return duplicate/completed when DOI changed during download of an existing hash', async () => {
    const service = new ImportService({ library }),
      first = await service.importFile(path());
    setDoi(first.paperId!, A);
    const http = fixtureHttp(pdf);
    http.bytes = vi.fn(async () => {
      setDoi(first.paperId!, B);
      return pdf;
    });
    const result = await new ImportService({ library, http }).importDoi(A);
    expect(result.status).toBe('metadata_only');
    expect(result.code).toBe('PAPER_DOI_CHANGED');
    expect(library.getJob(result.jobId)!.status).toBe('partial');
    expect(library.getPaper(first.paperId!)!.doi).toBe(B);
    expect(
      library.getDocumentVersion(first.documentVersionId!)!.source.kind,
    ).toBe('local');
  });
  it('retains the final transaction fingerprint guard if DOI changes during confirmation I/O', async () => {
    const service = new ImportService({ library, http: fixtureHttp(pdf) }),
      pending = await service.importDoi(A),
      read = library.blobs.read.bind(library.blobs);
    vi.spyOn(library.blobs, 'read').mockImplementationOnce(async (ref) => {
      const bytes = await read(ref);
      setDoi(pending.paperId!, B);
      return bytes;
    });
    await expect(service.confirmDownload(confirm(pending))).rejects.toThrow(
      /PAPER_DOI_CHANGED|METADATA_CHANGED_RECONFIRM/,
    );
    expect(
      library.getPaper(pending.paperId!)!.selectedDocumentVersionId,
    ).toBeNull();
    expect(library.findDocumentByHash(hash(pdf))).toBeNull();
    expect(library.getJob(pending.jobId)!.status).toBe('partial');
  });
  it('still permits explicit refresh and confirmation for a same-DOI human title revision', async () => {
    const service = new ImportService({ library, http: fixtureHttp(pdf) }),
      pending = await service.importDoi(A),
      p = library.getPaper(pending.paperId!)!,
      b = library.getBibliographicRecord(p.bibliographicRecordId!)!;
    library.transaction((tx) =>
      tx.putBibliographicRecord({
        ...b,
        title: 'Human title retained',
        manualRevision: true,
      }),
    );
    const refreshed = service.refreshDownloadConfirmation(pending.jobId),
      done = await service.confirmDownload(confirm(refreshed));
    expect(done.status).toBe('completed');
    expect(library.getBibliographicRecord(b.id)!.title).toBe(
      'Human title retained',
    );
  });
  it('keeps the final SQLite fingerprint check when DOI changes during document staging', async () => {
    const service = new ImportService({ library, http: fixtureHttp(pdf) }),
      pending = await service.importDoi(A),
      stage = library.blobs.stage.bind(library.blobs);
    vi.spyOn(library.blobs, 'stage').mockImplementationOnce(
      async (source, sha, size) => {
        const token = await stage(source, sha, size);
        setDoi(pending.paperId!, B);
        return token;
      },
    );
    await expect(service.confirmDownload(confirm(pending))).rejects.toThrow(
      'PAPER_DOI_CHANGED',
    );
    expect(
      library.getPaper(pending.paperId!)!.selectedDocumentVersionId,
    ).toBeNull();
    expect(library.findDocumentByHash(hash(pdf))).toBeNull();
    expect(library.getJob(pending.jobId)!.status).toBe('partial');
  });
  it('treats normalized spelling of the same DOI as the same identity', async () => {
    const service = new ImportService({ library, http: fixtureHttp(pdf) }),
      pending = await service.importDoi(A);
    setDoi(pending.paperId!, '10.5555/POV.001');
    const refreshed = service.refreshDownloadConfirmation(pending.jobId);
    expect((await service.confirmDownload(confirm(refreshed))).status).toBe(
      'completed',
    );
    expect(library.getPaper(pending.paperId!)!.doi).toBe('10.5555/POV.001');
  });
});

describe('B04 R1 failed imports must retain the original failure job', () => {
  it.each(['stage', 'commit', 'verify'] as const)(
    'persists a readable failed job without a nonexistent new-paper FK after %s failure',
    async (method) => {
      const reserved = { id: '' },
        original = library.importDocument.bind(library);
      vi.spyOn(library, 'importDocument').mockImplementation(async (input) => {
        reserved.id = input.paper.id;
        return original(input);
      });
      vi.spyOn(library.blobs, method).mockRejectedValueOnce(
        new StorageError('R1_OBJECT_FAILURE'),
      );
      const result = await new ImportService({ library }).importFile(path());
      expect(result).toMatchObject({
        status: 'failed',
        code: 'R1_OBJECT_FAILURE',
        paperId: null,
        documentVersionId: null,
      });
      expect(library.getPaper(reserved.id)).toBeNull();
      expect(library.findDocumentByHash(hash(pdf))).toBeNull();
      expect(library.getJob(result.jobId)).toMatchObject({
        paperId: null,
        status: 'failed',
        failureCode: 'R1_OBJECT_FAILURE',
      });
      expect(library.integrityCheck()).toBe(true);
      library.close();
      library = await openLibrary(join(fixture.root, 'library'));
      expect(library.getJob(result.jobId)).toMatchObject({
        paperId: null,
        status: 'failed',
        failureCode: 'R1_OBJECT_FAILURE',
      });
    },
  );
  it('persists the transaction rollback cause rather than masking it with another FK failure', async () => {
    const reserved = { id: '' },
      originalImport = library.importDocument.bind(library),
      originalTx = library.transaction.bind(library);
    vi.spyOn(library, 'importDocument').mockImplementation(async (input) => {
      reserved.id = input.paper.id;
      return originalImport(input);
    });
    vi.spyOn(library, 'transaction').mockImplementationOnce((action) =>
      originalTx((tx) => {
        action(tx);
        throw new StorageError('R1_DOCUMENT_TX_FAILURE');
      }),
    );
    const result = await new ImportService({ library }).importFile(path());
    expect(result).toMatchObject({
      status: 'failed',
      code: 'R1_DOCUMENT_TX_FAILURE',
      paperId: null,
      documentVersionId: null,
    });
    expect(library.getPaper(reserved.id)).toBeNull();
    expect(library.findDocumentByHash(hash(pdf))).toBeNull();
    expect(library.getJob(result.jobId)).toMatchObject({
      status: 'failed',
      failureCode: 'R1_DOCUMENT_TX_FAILURE',
      paperId: null,
    });
    expect(library.integrityCheck()).toBe(true);
    library.close();
    library = await openLibrary(join(fixture.root, 'library'));
    expect(library.getJob(result.jobId)!.failureCode).toBe(
      'R1_DOCUMENT_TX_FAILURE',
    );
  });
  it('keeps a failed job associated with an already persisted target without changing its metadata', async () => {
    const service = new ImportService({ library, http: fixtureHttp(pdf) }),
      metadataOnly = await service.importDoi(A, { downloadOpenAccess: false }),
      p = library.getPaper(metadataOnly.paperId!)!;
    vi.spyOn(library.blobs, 'commit').mockRejectedValueOnce(
      new StorageError('R1_EXISTING_OBJECT_FAILURE'),
    );
    const result = await service.importFile(path(), { paperId: p.id });
    expect(result).toMatchObject({
      status: 'failed',
      code: 'R1_EXISTING_OBJECT_FAILURE',
      paperId: p.id,
    });
    expect(library.getJob(result.jobId)!.paperId).toBe(p.id);
    expect(library.getPaper(p.id)).toEqual(p);
    expect(library.findDocumentByHash(hash(pdf))).toBeNull();
  });
});

describe('B04 R1 DataCite parallel raw types and date semantics', () => {
  it('keeps Article and Preprint independently with identifiable raw field sources', () => {
    const candidate = dataciteMetadata(D, dataBody());
    expect(candidate.labels).toEqual(
      expect.arrayContaining([
        {
          dimension: 'articleForm',
          value: 'Article',
          source: 'datacite.types.resourceType',
        },
        {
          dimension: 'articleForm',
          value: 'Preprint',
          source: 'datacite.types.resourceTypeGeneral',
        },
      ]),
    );
  });
  it('preserves both original types after persistence/restart and does not replace a human-selected bibliography', async () => {
    const http = dataHttp(),
      service = new ImportService({ library, http }),
      result = await service.importDoi(D, { downloadOpenAccess: false }),
      p = library.getPaper(result.paperId!)!,
      b = library.getBibliographicRecord(p.bibliographicRecordId!)!;
    expect(b.rawLabels).toEqual(
      expect.arrayContaining([
        {
          dimension: 'articleForm',
          value: 'Article',
          source: 'datacite.types.resourceType',
        },
        {
          dimension: 'articleForm',
          value: 'Preprint',
          source: 'datacite.types.resourceTypeGeneral',
        },
      ]),
    );
    library.transaction((tx) =>
      tx.putBibliographicRecord({
        ...b,
        title: 'Human correction',
        manualRevision: true,
      }),
    );
    await service.importDoi(D, { downloadOpenAccess: false });
    expect(library.getPaper(p.id)!.bibliographicRecordId).toBe(b.id);
    expect(library.getBibliographicRecord(b.id)!.title).toBe(
      'Human correction',
    );
    library.close();
    library = await openLibrary(join(fixture.root, 'library'));
    expect(library.getBibliographicRecord(b.id)!.rawLabels).toEqual(
      b.rawLabels,
    );
    expect(http.bytes).not.toHaveBeenCalled();
  });
  it('does not promote Submitted or Updated dates to publication dates', () => {
    const body = dataBody();
    body.data.attributes.dates.push(
      { date: '2021-05-06', dateType: 'Submitted' },
      { date: '2025-07-08', dateType: 'Updated' },
    );
    const candidate = dataciteMetadata(D, body);
    expect(candidate.publicationDates).toEqual([
      { value: '2023', precision: 'year', kind: 'other' },
      { value: '2024-06', precision: 'month', kind: 'other' },
    ]);
  });
  it('does not mislabel DataCite resource issuance/publication as a journal issue or infer a preprint event from its parallel type', () => {
    const body = dataBody();
    body.data.attributes.dates.push({ date: '2025-10', dateType: 'Published' });
    expect(dataciteMetadata(D, body).publicationDates).toEqual([
      { value: '2023', precision: 'year', kind: 'other' },
      { value: '2024-06', precision: 'month', kind: 'other' },
      { value: '2025-10', precision: 'month', kind: 'other' },
    ]);
  });
});
