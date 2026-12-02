import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  openLibrary,
  type LibraryDatabase,
} from '../../services/host/src/storage/database.js';
import type {
  Paper,
  DocumentVersion,
  BibliographicRecord,
  UserNote,
} from '../../services/host/src/storage/contracts.js';
import {
  assertBibliography,
  assertNote,
} from '../../services/host/src/storage/contracts.js';
import { ParserService } from '../../services/host/src/parsing/parser-service.js';
import { paper, version } from '../storage/fixtures.js';
import { fixture, root as projectRoot } from './fixtures.js';
const opened: { root: string; library: LibraryDatabase }[] = [];
afterEach(() => {
  vi.restoreAllMocks();
  const all = opened.splice(0);
  for (const x of all) x.library.close();
  for (const root of new Set(all.map((x) => x.root)))
    rmSync(root, { recursive: true, force: true });
});
async function setup(name = 'single-column') {
  const root = mkdtempSync(join(tmpdir(), 'pov-B05 解析 中文 & ')),
    library = await openLibrary(root);
  opened.push({ root, library });
  const { bytes, record } = fixture(name),
    p = paper() as Paper,
    v = {
      ...version(p.id, bytes),
      pageCount: record.expected.pageCount ?? null,
    } as DocumentVersion;
  await library.importDocument({
    paper: p,
    version: v,
    content: bytes,
    selectVersion: true,
  });
  return { root, library, p: library.getPaper(p.id)!, v };
}
function human(
  paperId: string,
  documentVersionId: string,
): BibliographicRecord {
  return {
    id: randomUUID(),
    paperId,
    documentVersionId,
    title: 'Human saved title',
    authors: [{ id: 'author-0', name: 'Human Author' }],
    publicationDates: [{ value: '2020-02', precision: 'month', kind: 'issue' }],
    affiliations: [{ id: 'unit-0', name: 'Human Institute' }],
    authorAffiliationLinks: [{ authorId: 'author-0', affiliationId: 'unit-0' }],
    firstAffiliationId: 'unit-0',
    rawLabels: [],
    fieldSources: { title: { source: 'manual', verified: true } },
    manualRevision: true,
  };
}
describe('B05.c real direct-child supervision, persistence and no human-data overwrite', () => {
  it('actual worker publishes durable saved evidence and a matching completed Job', async () => {
    const x = await setup(),
      seen: number[] = [],
      service = new ParserService({
        library: x.library,
        onWorkerStarted: (p) => seen.push(p),
      }),
      outcome = await service.parse(x.v.id);
    expect(outcome.status).toBe('completed');
    expect(outcome.code).toBeNull();
    expect(outcome.parseArtifactId).not.toBeNull();
    expect(seen).toHaveLength(1);
    expect(seen[0]).toBeGreaterThan(0);
    expect(outcome.metrics?.nodePermission).toEqual({
      addons: false,
      child: false,
      worker: false,
      fsWrite: false,
    });
    const saved = service.getSaved(outcome.parseArtifactId!);
    expect(saved?.blocks.map((x) => x.text)).toEqual([
      'Single column title',
      'Line one evidence',
      'Line two evidence',
    ]);
    expect(x.library.getJob(outcome.jobId)).toMatchObject({
      paperId: x.p.id,
      status: 'completed',
      failureCode: null,
      checkpoint: {
        parseArtifactId: outcome.parseArtifactId,
        documentVersionId: x.v.id,
      },
    });
    expect(x.library.integrityCheck()).toBe(true);
  }, 35000);
  it('explicit rerun deduplicates parsing/evidence IDs and does not add/reselect Papers or DocumentVersions', async () => {
    const x = await setup(),
      service = new ParserService({ library: x.library }),
      a = await service.parse(x.v.id),
      b = await service.parse(x.v.id);
    expect(a.status).toBe('completed');
    expect(b.status).toBe('completed');
    expect(b.duplicate).toBe(true);
    expect(b.parseArtifactId).toBe(a.parseArtifactId);
    expect(x.library.listParseArtifacts(x.v.id)).toHaveLength(1);
    expect(x.library.getPaper(x.p.id)).toEqual(x.p);
    expect(x.library.getDocumentVersion(x.v.id)).toEqual(x.v);
  }, 35000);
  it('human title/date/author/first-unit, tags/selection and note edits during actual parsing survive exact reopen', async () => {
    const x = await setup(),
      bibliography = human(x.p.id, x.v.id),
      note: UserNote = {
        id: randomUUID(),
        paperId: x.p.id,
        text: 'Owned human note',
        createdAt: '2026-11-04T00:00:00.000Z',
      };
    assertBibliography(bibliography);
    assertNote(note);
    let edited: Paper | undefined;
    const service = new ParserService({
        library: x.library,
        onWorkerStarted: () => {
          edited = {
            ...x.library.getPaper(x.p.id)!,
            tags: ['manual'],
            readingState: 'reading',
            bibliographicRecordId: bibliography.id,
          };
          x.library.transaction((w) => {
            w.putBibliographicRecord(bibliography);
            w.putNote(note);
            w.putPaper(edited!);
          });
        },
      }),
      outcome = await service.parse(x.v.id);
    expect(outcome.status).toBe('completed');
    expect(x.library.getPaper(x.p.id)).toEqual(edited);
    expect(x.library.getBibliographicRecord(bibliography.id)).toEqual(
      bibliography,
    );
    expect(x.library.getNote(note.id)).toEqual(note);
    const saved = service.getSaved(outcome.parseArtifactId!);
    x.library.close();
    const reopened = await openLibrary(x.root);
    opened.push({ root: x.root, library: reopened });
    expect(reopened.getPaper(x.p.id)).toEqual(edited);
    expect(reopened.getBibliographicRecord(bibliography.id)).toEqual(
      bibliography,
    );
    expect(reopened.getNote(note.id)).toEqual(note);
    expect(
      new ParserService({ library: reopened }).getSaved(
        outcome.parseArtifactId!,
      ),
    ).toEqual(saved);
  }, 35000);
  it('offline saved reading in a genuinely subsequent Node process needs no parser invocation or model/API', async () => {
    const x = await setup(),
      service = new ParserService({ library: x.library }),
      outcome = await service.parse(x.v.id),
      saved = service.getSaved(outcome.parseArtifactId!);
    x.library.close();
    const code = `import{openLibrary}from ${JSON.stringify(pathToFileURL(join(projectRoot, 'services/host/dist/storage/database.js')).href)};const l=await openLibrary(process.argv[1]);try{process.stdout.write(JSON.stringify({artifact:l.getParseArtifact(process.argv[2]),blocks:l.listEvidenceBlocks(process.argv[2]),integrity:l.integrityCheck()}));}finally{l.close();}`;
    const r = spawnSync(
      process.execPath,
      ['--input-type=module', '-e', code, x.root, outcome.parseArtifactId!],
      {
        cwd: projectRoot,
        encoding: 'utf8',
        timeout: 10000,
        killSignal: 'SIGKILL',
        shell: false,
      },
    );
    expect(r.status).toBe(0);
    expect(JSON.parse(r.stdout)).toEqual({ ...saved, integrity: true });
  }, 35000);
  it('an own raster with no text remains no_text/partial Job and never gets OCR or fabricated evidence', async () => {
    const x = await setup('raster-no-text'),
      outcome = await new ParserService({ library: x.library }).parse(x.v.id);
    expect(outcome.status).toBe('no_text');
    expect(outcome.code).toBe('NO_EXTRACTABLE_TEXT');
    expect(x.library.getJob(outcome.jobId)).toMatchObject({
      status: 'partial',
      failureCode: 'NO_EXTRACTABLE_TEXT',
    });
    expect(x.library.listEvidenceBlocks(outcome.parseArtifactId!)).toEqual([]);
    expect(
      x.library.getParseArtifact(outcome.parseArtifactId!)?.quality.noTextPages,
    ).toBe(1);
  }, 35000);
  it.each(['encrypted', 'damaged'] as const)(
    'durably records actual %s rejection without publishing any successful parse',
    async (name) => {
      const x = await setup(name),
        outcome = await new ParserService({ library: x.library }).parse(x.v.id);
      expect(outcome.status).toBe('failed');
      expect(outcome.code).toBe(
        name === 'encrypted' ? 'ENCRYPTED_PDF' : 'INVALID_PDF',
      );
      expect(outcome.parseArtifactId).toBeNull();
      expect(x.library.listParseArtifacts(x.v.id)).toEqual([]);
      expect(x.library.getJob(outcome.jobId)).toMatchObject({
        paperId: x.p.id,
        status: 'failed',
        failureCode: outcome.code,
      });
      expect(x.library.integrityCheck()).toBe(true);
    },
    35000,
  );
  it('page quota failure is durable and a later explicit normal parse reuses the same source version', async () => {
    const x = await setup('five-pages'),
      bad = await new ParserService({
        library: x.library,
        config: { maxPages: 2 },
      }).parse(x.v.id);
    expect(bad).toMatchObject({
      status: 'failed',
      code: 'PDF_PAGE_LIMIT',
      parseArtifactId: null,
    });
    expect(x.library.listParseArtifacts(x.v.id)).toEqual([]);
    const good = await new ParserService({ library: x.library }).parse(x.v.id);
    expect(good.status).toBe('completed');
    expect(x.library.getParseArtifact(good.parseArtifactId!)?.pageCount).toBe(
      5,
    );
    expect(x.library.getJob(bad.jobId)?.failureCode).toBe('PDF_PAGE_LIMIT');
  }, 35000);
  it('byte limit rejects before reading/launching a worker, with truthful failed Job', async () => {
    const x = await setup(),
      observer = vi.fn(),
      read = vi.spyOn(x.library.blobs, 'read'),
      outcome = await new ParserService({
        library: x.library,
        budget: { maxBytes: 8 },
        onWorkerStarted: observer,
      }).parse(x.v.id);
    expect(outcome).toMatchObject({
      status: 'failed',
      code: 'PDF_BYTE_LIMIT',
      parseArtifactId: null,
    });
    expect(observer).not.toHaveBeenCalled();
    expect(read).not.toHaveBeenCalled();
    expect(x.library.getJob(outcome.jobId)?.status).toBe('failed');
  });
  it('actual1ms parent watchdog kills/reaps its child, and normal reuse remains possible', async () => {
    const x = await setup(),
      bad = await new ParserService({
        library: x.library,
        budget: { timeoutMs: 1 },
      }).parse(x.v.id);
    expect(bad).toMatchObject({
      status: 'failed',
      code: 'PARSER_TIMEOUT',
      parseArtifactId: null,
    });
    expect(x.library.getJob(bad.jobId)?.failureCode).toBe('PARSER_TIMEOUT');
    expect(x.library.integrityCheck()).toBe(true);
    const good = await new ParserService({ library: x.library }).parse(x.v.id);
    expect(good.status).toBe('completed');
  }, 35000);
  it('pre-aborted intent is durable cancelled with no worker and no publication', async () => {
    const x = await setup(),
      controller = new AbortController(),
      observer = vi.fn();
    controller.abort();
    const outcome = await new ParserService({
      library: x.library,
      onWorkerStarted: observer,
    }).parse(x.v.id, { signal: controller.signal });
    expect(outcome).toMatchObject({
      status: 'cancelled',
      code: 'PARSE_CANCELLED',
      parseArtifactId: null,
    });
    expect(observer).not.toHaveBeenCalled();
    expect(x.library.getJob(outcome.jobId)).toMatchObject({
      status: 'cancelled',
      cancelRequested: true,
    });
    expect(x.library.listParseArtifacts(x.v.id)).toEqual([]);
  });
  it('cancellation of a genuinely started child waits for closure and never late-publishes', async () => {
    const x = await setup(),
      controller = new AbortController(),
      seen: number[] = [],
      service = new ParserService({
        library: x.library,
        onWorkerStarted: (pid) => {
          seen.push(pid);
          controller.abort();
        },
      }),
      outcome = await service.parse(x.v.id, { signal: controller.signal });
    expect(seen).toHaveLength(1);
    expect(outcome).toMatchObject({
      status: 'cancelled',
      code: 'PARSE_CANCELLED',
      parseArtifactId: null,
    });
    expect(x.library.getJob(outcome.jobId)?.status).toBe('cancelled');
    expect(x.library.listParseArtifacts(x.v.id)).toEqual([]);
    expect(x.library.integrityCheck()).toBe(true);
    expect(() => x.library.close()).not.toThrow();
  }, 35000);
  it('an externally killed owned parser cannot leave successful rows or damage existing records', async () => {
    const x = await setup(),
      seen: number[] = [],
      outcome = await new ParserService({
        library: x.library,
        onWorkerStarted: (pid) => {
          seen.push(pid);
          process.kill(pid, 'SIGKILL');
        },
      }).parse(x.v.id);
    expect(seen).toHaveLength(1);
    expect(outcome).toMatchObject({
      status: 'failed',
      code: 'PARSER_PROCESS_FAILED',
      parseArtifactId: null,
    });
    expect(x.library.getJob(outcome.jobId)?.status).toBe('failed');
    expect(x.library.getPaper(x.p.id)).toEqual(x.p);
    expect(x.library.listParseArtifacts(x.v.id)).toEqual([]);
    expect(x.library.integrityCheck()).toBe(true);
  }, 35000);
  it('nested synchronous write rejects parsing before any process/blob/job side effect', async () => {
    const x = await setup(),
      observer = vi.fn(),
      service = new ParserService({
        library: x.library,
        onWorkerStarted: observer,
      });
    let promise: ReturnType<ParserService['parse']> | undefined;
    expect(() =>
      x.library.transaction(() => {
        promise = service.parse(x.v.id);
        promise.catch(() => {});
        return promise;
      }),
    ).toThrow('ASYNC_TRANSACTION');
    await expect(promise).rejects.toMatchObject({ code: 'NESTED_TRANSACTION' });
    expect(observer).not.toHaveBeenCalled();
    expect(x.library.listParseArtifacts(x.v.id)).toEqual([]);
  });
  it.each([
    { budget: { timeoutMs: 0 } },
    { budget: { maxBytes: Infinity } },
    { budget: { maxOutputBytes: 128 } },
    { config: { maxPages: 0 } },
    { config: { url: 'http://127.0.0.1:1' } },
  ])(
    'constructor rejects invalid/unknown resource options %#',
    async (options) => {
      const x = await setup();
      expect(
        () =>
          new ParserService({
            library: x.library,
            ...options,
          } as ConstructorParameters<typeof ParserService>[0]),
      ).toThrow();
    },
  );
  it('unknown document version fails before a worker rather than creating a dangling Paper Job', async () => {
    const x = await setup(),
      observer = vi.fn();
    await expect(
      new ParserService({
        library: x.library,
        onWorkerStarted: observer,
      }).parse(randomUUID()),
    ).rejects.toMatchObject({ code: 'DOCUMENT_VERSION_NOT_FOUND' });
    expect(observer).not.toHaveBeenCalled();
  });
});
