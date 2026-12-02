import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID, createHash } from 'node:crypto';
import {
  openLibrary,
  type LibraryDatabase,
} from '../../services/host/src/storage/database.js';
import { ImportService } from '../../services/host/src/import/import-service.js';
import { ImportError } from '../../services/host/src/import/errors.js';
import { inspectPdf } from '../../services/host/src/import/pdf-inspect.js';
import { blankPdf, ownedLibrary, fixtureHttp, metadata } from './fixtures.js';
import { paper, version } from '../storage/fixtures.js';
let f: ReturnType<typeof ownedLibrary>, lib: LibraryDatabase, bytes: Buffer;
beforeEach(async () => {
  f = ownedLibrary();
  lib = await openLibrary(join(f.root, 'library'));
  bytes = await blankPdf();
});
afterEach(() => {
  lib?.close();
  f.dispose();
});
const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex');
const local = (name = '源 文件 & .pdf', data = bytes) => {
  const path = join(f.root, name);
  writeFileSync(path, data);
  return path;
};
describe('B04 real PDF preflight and persistent import', () => {
  it('inspects actual digital PDFs under bounded owned child processes', async () => {
    const info = await inspectPdf(bytes);
    expect(info).toMatchObject({
      sha256: sha(bytes),
      byteLength: bytes.length,
      pageCount: 1,
      title: 'Owned synthetic article',
    });
  });
  it('enforces true page count, byte and owned-child deadline budgets', async () => {
    const many = await blankPdf(3);
    await expect(inspectPdf(many, { maxPages: 2 })).rejects.toThrow(
      'PDF_PAGE_LIMIT',
    );
    await expect(inspectPdf(bytes, { maxBytes: 8 })).rejects.toThrow(
      'PDF_BYTE_LIMIT',
    );
    await expect(inspectPdf(bytes, { timeoutMs: 1 })).rejects.toThrow(
      'PDF_INSPECTION_TIMEOUT',
    );
    expect((await inspectPdf(bytes)).pageCount).toBe(1);
  });
  it('rejects HTML or fake PDF bytes even with a PDF filename/header', async () => {
    await expect(inspectPdf(Buffer.from('<html>login</html>'))).rejects.toThrow(
      'INVALID_PDF_HEADER',
    );
    await expect(
      inspectPdf(Buffer.from('%PDF-1.7\nnot a valid PDF\n%%EOF')),
    ).rejects.toThrow('INVALID_PDF');
  });
  it('never executes PDF JavaScript actions while inspecting', async () => {
    const marker = join(f.root, 'never-created');
    const data = await blankPdf(1, 'Action fixture', {
      javascript: `require('node:fs').writeFileSync(${JSON.stringify(marker)},'bad')`,
    });
    expect((await inspectPdf(data)).pageCount).toBe(1);
    expect(() => readFileSync(marker)).toThrow();
  });
  it('imports a selected Chinese/space/& file with portable references and real metadata', async () => {
    const service = new ImportService({
        library: lib,
        http: fixtureHttp(bytes),
      }),
      result = await service.importFile(local());
    expect(result.status).toBe('completed');
    const p = lib.getPaper(result.paperId!)!,
      v = lib.getDocumentVersion(result.documentVersionId!)!,
      b = lib.getBibliographicRecord(p.bibliographicRecordId!)!;
    expect(v).toMatchObject({
      pageCount: 1,
      source: { kind: 'local', uri: null, license: null },
    });
    expect(b.title).toBe('Owned synthetic article');
    expect(b.publicationDates).toEqual([]);
    expect(b.authors).toEqual([]);
    expect(b.firstAffiliationId).toBeNull();
    expect(
      JSON.stringify({ result, p, v, b, job: lib.getJob(result.jobId) }),
    ).not.toContain(f.root);
    lib.close();
    lib = await openLibrary(join(f.root, 'library'));
    expect(
      lib.getBibliographicRecord(lib.getPaper(p.id)!.bibliographicRecordId!)!
        .title,
    ).toBe(b.title);
  });
  it('returns stable IDs and preserves human notes on duplicate local import', async () => {
    const service = new ImportService({ library: lib }),
      path = local(),
      first = await service.importFile(path),
      id = randomUUID();
    lib.transaction((tx) =>
      tx.putNote({
        id,
        paperId: first.paperId!,
        text: 'keep human note',
        createdAt: new Date().toISOString(),
      }),
    );
    const next = await service.importFile(path);
    expect(next.status).toBe('duplicate');
    expect(next.paperId).toBe(first.paperId);
    expect(next.documentVersionId).toBe(first.documentVersionId);
    expect(lib.getNote(id)!.text).toBe('keep human note');
  });
  it('keeps different manuscripts within the explicitly selected paper', async () => {
    const service = new ImportService({ library: lib }),
      first = await service.importFile(local()),
      second = await service.importFile(
        local('second.pdf', await blankPdf(2, 'Other manuscript')),
        { paperId: first.paperId!, manuscript: 'accepted' },
      );
    expect(second.paperId).toBe(first.paperId);
    expect(second.documentVersionId).not.toBe(first.documentVersionId);
    expect(lib.getDocumentVersion(second.documentVersionId!)!.pageCount).toBe(
      2,
    );
    expect(lib.getDocumentVersion(first.documentVersionId!)!.pageCount).toBe(1);
  });
  it('does not use filename or import time as confirmed bibliographic title/date', async () => {
    const result = await new ImportService({ library: lib }).importFile(
      local('Misleading title 2025.pdf', await blankPdf(1, null)),
    );
    const p = lib.getPaper(result.paperId!)!,
      b = lib.getBibliographicRecord(p.bibliographicRecordId!)!;
    expect(b.title).toBeNull();
    expect(b.publicationDates).toEqual([]);
  });
  it('records failed local input as a failed job without a successful paper', async () => {
    const result = await new ImportService({ library: lib }).importFile(
      local('bad.pdf', Buffer.from('<html>not PDF</html>')),
    );
    expect(result.status).toBe('failed');
    expect(result.paperId).toBeNull();
    expect(lib.getJob(result.jobId)!.status).toBe('failed');
  });
  it('does not publish any PDF reference above the page budget', async () => {
    const result = await new ImportService({
      library: lib,
      maxPages: 1,
    }).importFile(local('many.pdf', await blankPdf(2)));
    expect(result.status).toBe('failed');
    expect(result.code).toBe('PDF_PAGE_LIMIT');
    expect(result.documentVersionId).toBeNull();
    expect(lib.integrityCheck()).toBe(true);
  });
  it('rolls back optional bibliography/job records with the document when their owner is invalid', async () => {
    const p = paper(),
      v = version(p.id, Buffer.from(bytes)),
      bib = {
        id: randomUUID(),
        paperId: randomUUID(),
        documentVersionId: null,
        title: 'wrong owner',
        authors: [],
        publicationDates: [],
        affiliations: [],
        authorAffiliationLinks: [],
        firstAffiliationId: null,
        rawLabels: [],
        fieldSources: {},
        manualRevision: false,
      };
    await expect(
      lib.importDocument({
        paper: p,
        version: v,
        content: bytes,
        bibliography: bib,
      } as any),
    ).rejects.toThrow('INVALID_DOCUMENT_IMPORT');
    expect(lib.getPaper(p.id)).toBeNull();
  });
  it('persists metadata-only DOI imports and reopens without any network', async () => {
    const http = fixtureHttp(bytes),
      result = await new ImportService({ library: lib, http }).importDoi(
        'https://doi.org/10.5555/POV.001',
        { downloadOpenAccess: false },
      );
    expect(result.status).toBe('metadata_only');
    const p = lib.getPaper(result.paperId!)!,
      b = lib.getBibliographicRecord(p.bibliographicRecordId!)!;
    expect(p.doi).toBe('10.5555/pov.001');
    expect(b.authors.map((a) => a.name)).toEqual(['甲 Author', '乙 Author']);
    expect(b.publicationDates[0]!.value).toBe('2024');
    expect(b.firstAffiliationId).toBeNull();
    expect(b.affiliations.map((a) => a.name)).toEqual(['Unit B', 'Unit A']);
    lib.close();
    lib = await openLibrary(join(f.root, 'library'));
    const offline = {
      json: vi.fn(async () => {
        throw Error('network prohibited');
      }),
      bytes: vi.fn(async () => {
        throw Error('network prohibited');
      }),
    };
    expect(
      new ImportService({ library: lib, http: offline }).getResult(result.jobId)
        .status,
    ).toBe('metadata_only');
    expect(offline.json).not.toHaveBeenCalled();
  });
  it('does not duplicate a DOI paper or overwrite manual metadata when fetching again', async () => {
    const http = fixtureHttp(bytes),
      service = new ImportService({ library: lib, http }),
      first = await service.importDoi('10.5555/pov.001', {
        downloadOpenAccess: false,
      }),
      p = lib.getPaper(first.paperId!)!,
      b = lib.getBibliographicRecord(p.bibliographicRecordId!)!;
    lib.transaction((tx) =>
      tx.putBibliographicRecord({
        ...b,
        title: 'Human correction',
        manualRevision: true,
      }),
    );
    const next = await service.importDoi('10.5555/POV.001', {
      downloadOpenAccess: false,
    });
    expect(next.paperId).toBe(first.paperId);
    expect(
      lib.getBibliographicRecord(lib.getPaper(p.id)!.bibliographicRecordId!)!
        .title,
    ).toBe('Human correction');
  });
  it('keeps closed/fulltext-unavailable metadata valid and permits later manual PDF import', async () => {
    const http = fixtureHttp(bytes),
      closed = structuredClone(metadata.crossref);
    delete closed.message.link;
    delete closed.message.license;
    http.json = vi.fn(async (url: string) =>
      url.endsWith('/agency')
        ? { message: { DOI: '10.5555/pov.001', agency: { id: 'crossref' } } }
        : closed,
    );
    const service = new ImportService({ library: lib, http }),
      result = await service.importDoi('10.5555/pov.001');
    expect(result.status).toBe('metadata_only');
    expect(result.fulltextStatus).toBe('unavailable');
    expect(lib.getPaper(result.paperId!)!.doi).toBe('10.5555/pov.001');
    expect(
      (await service.importFile(local(), { paperId: result.paperId! })).paperId,
    ).toBe(result.paperId);
  });
  it('explains an unsupported registration agency without declaring the DOI invalid', async () => {
    const http = fixtureHttp(bytes);
    http.json = vi.fn(async () => ({
      message: { DOI: '10.5555/pov.001', agency: { id: 'medra' } },
    }));
    const result = await new ImportService({ library: lib, http }).importDoi(
      '10.5555/pov.001',
    );
    expect(result.status).toBe('metadata_only');
    expect(result.code).toBe('DOI_AGENCY_UNSUPPORTED');
    expect(lib.getPaper(result.paperId!)!.doi).toBe('10.5555/pov.001');
    expect(http.json).toHaveBeenCalledTimes(1);
  });
  it.each([
    [403, 'HTTP_FORBIDDEN'],
    [404, 'HTTP_NOT_FOUND'],
    [429, 'HTTP_RATE_LIMITED'],
  ])(
    'keeps recoverable metadata state for provider HTTP %s',
    async (status, code) => {
      const http = fixtureHttp(bytes);
      http.json = vi.fn(async (url: string) => {
        if (url.endsWith('/agency'))
          return {
            message: { DOI: '10.5555/pov.001', agency: { id: 'crossref' } },
          };
        throw new ImportError(code as string, status as number);
      });
      const result = await new ImportService({ library: lib, http }).importDoi(
        '10.5555/pov.001',
      );
      expect(result.status).toBe('metadata_only');
      expect(result.code).toBe(code);
      expect(lib.getJob(result.jobId)!.status).toBe('partial');
      expect(http.bytes).not.toHaveBeenCalled();
    },
  );
  it('never auto-publishes a remote PDF before explicit DOI/hash/version confirmation', async () => {
    const http = fixtureHttp(
        await blankPdf(1, 'Different title; requires human confirmation'),
      ),
      service = new ImportService({ library: lib, http }),
      result = await service.importDoi('10.5555/pov.001');
    expect(result.status).toBe('confirmation_required');
    expect(result.documentVersionId).toBeNull();
    expect(lib.getPaper(result.paperId!)!.selectedDocumentVersionId).toBeNull();
    const done = await service.confirmDownload({
      jobId: result.jobId,
      doi: '10.5555/pov.001',
      sha256: result.candidate!.sha256,
      manuscript: 'published',
      identityConfirmed: true,
    });
    expect(done.status).toBe('completed');
    expect(lib.getDocumentVersion(done.documentVersionId!)!.source.uri).toBe(
      'https://doi.org/10.5555/pov.001',
    );
  });
  it('rejects wrong hash/DOI or absent human confirmation without committing', async () => {
    const service = new ImportService({
        library: lib,
        http: fixtureHttp(bytes),
      }),
      pending = await service.importDoi('10.5555/pov.001'),
      base = {
        jobId: pending.jobId,
        doi: '10.5555/pov.001',
        sha256: pending.candidate!.sha256,
        manuscript: 'published' as const,
        identityConfirmed: true,
      };
    await expect(
      service.confirmDownload({ ...base, sha256: '0'.repeat(64) }),
    ).rejects.toThrow('CONFIRMATION_MISMATCH');
    await expect(
      service.confirmDownload({ ...base, doi: '10.5555/other' }),
    ).rejects.toThrow('CONFIRMATION_MISMATCH');
    await expect(
      service.confirmDownload({ ...base, identityConfirmed: false }),
    ).rejects.toThrow('CONFIRMATION_REQUIRED');
    expect(
      lib.getPaper(pending.paperId!)!.selectedDocumentVersionId,
    ).toBeNull();
  });
  it('retains a pending candidate across restart without redownloading and makes confirmation idempotent', async () => {
    const result = await new ImportService({
      library: lib,
      http: fixtureHttp(bytes),
    }).importDoi('10.5555/pov.001');
    lib.close();
    lib = await openLibrary(join(f.root, 'library'));
    const http = fixtureHttp(bytes),
      service = new ImportService({ library: lib, http }),
      confirm = {
        jobId: result.jobId,
        doi: '10.5555/pov.001',
        sha256: result.candidate!.sha256,
        manuscript: 'accepted' as const,
        identityConfirmed: true,
      };
    const a = await service.confirmDownload(confirm),
      b = await service.confirmDownload(confirm);
    expect(b.documentVersionId).toBe(a.documentVersionId);
    expect(http.bytes).not.toHaveBeenCalled();
    expect(http.json).not.toHaveBeenCalled();
  });
  it('requires reconfirmation when selected metadata changes after download', async () => {
    const service = new ImportService({
        library: lib,
        http: fixtureHttp(bytes),
      }),
      result = await service.importDoi('10.5555/pov.001'),
      p = lib.getPaper(result.paperId!)!,
      b = lib.getBibliographicRecord(p.bibliographicRecordId!)!;
    lib.transaction((tx) =>
      tx.putBibliographicRecord({
        ...b,
        title: 'New human title',
        manualRevision: true,
      }),
    );
    await expect(
      service.confirmDownload({
        jobId: result.jobId,
        doi: '10.5555/pov.001',
        sha256: result.candidate!.sha256,
        manuscript: 'published',
        identityConfirmed: true,
      }),
    ).rejects.toThrow('METADATA_CHANGED_RECONFIRM');
  });
  it('rejects a PDF metadata DOI conflict while retaining metadata-only state', async () => {
    const wrong = await blankPdf(1, 'Wrong article', {
      keywords: ['doi:10.5555/not-the-target'],
    });
    const result = await new ImportService({
      library: lib,
      http: fixtureHttp(wrong),
    }).importDoi('10.5555/pov.001');
    expect(result.status).toBe('metadata_only');
    expect(result.code).toBe('DOCUMENT_DOI_MISMATCH');
    expect(result.documentVersionId).toBeNull();
  });
  it('does not persist query tokens or request contact in portable provenance', async () => {
    const http = fixtureHttp(bytes),
      body = structuredClone(metadata.crossref);
    body.message.link[0].URL += '?access_token=not-a-real-secret';
    http.json = vi.fn(async (url: string) =>
      url.endsWith('/agency')
        ? { message: { DOI: '10.5555/pov.001', agency: { id: 'crossref' } } }
        : body,
    );
    const service = new ImportService({ library: lib, http }),
      result = await service.importDoi('10.5555/pov.001');
    expect(JSON.stringify(lib.getJob(result.jobId))).not.toContain(
      'not-a-real-secret',
    );
    const done = await service.confirmDownload({
      jobId: result.jobId,
      doi: '10.5555/pov.001',
      sha256: result.candidate!.sha256,
      manuscript: 'published',
      identityConfirmed: true,
    });
    expect(
      JSON.stringify(lib.getDocumentVersion(done.documentVersionId!)),
    ).not.toContain('not-a-real-secret');
  });
  it('rejects service-level asynchronous import inside a synchronous storage transaction before networking', async () => {
    const http = fixtureHttp(bytes),
      service = new ImportService({ library: lib, http });
    let pending: Promise<unknown> | undefined;
    expect(() =>
      lib.transaction(() => {
        pending = service.importDoi('10.5555/pov.001');
        pending.catch(() => {});
        return pending;
      }),
    ).toThrow('ASYNC_TRANSACTION');
    await expect(pending!).rejects.toThrow('NESTED_TRANSACTION');
    expect(http.json).not.toHaveBeenCalled();
  });
  it('rejects local service imports before source I/O when called in a synchronous transaction', async () => {
    const service = new ImportService({ library: lib });
    let pending: Promise<unknown> | undefined;
    expect(() =>
      lib.transaction(() => {
        pending = service.importFile(join(f.root, 'never-read.pdf'));
        pending.catch(() => {});
        return pending;
      }),
    ).toThrow('ASYNC_TRANSACTION');
    await expect(pending!).rejects.toThrow('NESTED_TRANSACTION');
  });
  it('rechecks metadata inside the publishing transaction after asynchronous confirmation I/O', async () => {
    const service = new ImportService({
        library: lib,
        http: fixtureHttp(bytes),
      }),
      result = await service.importDoi('10.5555/pov.001'),
      p = lib.getPaper(result.paperId!)!,
      b = lib.getBibliographicRecord(p.bibliographicRecordId!)!;
    const pending = service.confirmDownload({
      jobId: result.jobId,
      doi: '10.5555/pov.001',
      sha256: result.candidate!.sha256,
      manuscript: 'published',
      identityConfirmed: true,
    });
    lib.transaction((tx) =>
      tx.putBibliographicRecord({
        ...b,
        title: 'Changed while awaiting file I/O',
        manualRevision: true,
      }),
    );
    await expect(pending).rejects.toThrow('METADATA_CHANGED_RECONFIRM');
    expect(lib.getPaper(p.id)!.selectedDocumentVersionId).toBeNull();
    expect(lib.getJob(result.jobId)!.status).toBe('partial');
  });
  it('refreshes the explicit confirmation view after metadata changes without redownloading', async () => {
    const http = fixtureHttp(bytes),
      service = new ImportService({ library: lib, http }),
      result = await service.importDoi('10.5555/pov.001'),
      p = lib.getPaper(result.paperId!)!,
      b = lib.getBibliographicRecord(p.bibliographicRecordId!)!;
    lib.transaction((tx) =>
      tx.putBibliographicRecord({
        ...b,
        title: 'Human reviewed title',
        manualRevision: true,
      }),
    );
    const requests = http.json.mock.calls.length + http.bytes.mock.calls.length;
    const view = service.refreshDownloadConfirmation(result.jobId);
    expect(view.candidate!.sha256).toBe(result.candidate!.sha256);
    const done = await service.confirmDownload({
      jobId: result.jobId,
      doi: '10.5555/pov.001',
      sha256: view.candidate!.sha256,
      manuscript: 'published',
      identityConfirmed: true,
    });
    expect(done.status).toBe('completed');
    expect(http.json.mock.calls.length + http.bytes.mock.calls.length).toBe(
      requests,
    );
    expect(lib.getBibliographicRecord(b.id)!.title).toBe(
      'Human reviewed title',
    );
  });
});
