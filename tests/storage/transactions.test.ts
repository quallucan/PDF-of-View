import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import {
  openLibrary,
  validatePaper,
  validateDocumentVersion,
} from '../../services/host/src/storage/database.js';
import { fixture, now, paper, version } from './fixtures.js';
let f: ReturnType<typeof fixture>;
let lib: any;
beforeEach(() => {
  f = fixture();
});
afterEach(() => {
  lib?.close();
  lib = undefined;
  f.dispose();
});
describe('B03 host-only real SQLite transactions', () => {
  it('creates core foreign-key tables and passes integrity_check', async () => {
    lib = await openLibrary(f.root);
    expect(lib.integrityCheck()).toBe(true);
    const db = new DatabaseSync(join(f.root, 'library.sqlite'), {
      readOnly: true,
    });
    try {
      const names = db
        .prepare("SELECT name FROM sqlite_master WHERE type='table'")
        .all()
        .map((x) => x.name);
      for (const name of [
        'papers',
        'bibliographic_records',
        'document_versions',
        'attachments',
        'parse_artifacts',
        'evidence_blocks',
        'analysis_runs',
        'sections',
        'cards',
        'card_revisions',
        'user_notes',
        'jobs',
        'backup_records',
        'backup_pins',
      ])
        expect(names).toContain(name);
      expect(
        db.prepare('PRAGMA foreign_key_list(document_versions)').all().length,
      ).toBeGreaterThanOrEqual(2);
    } finally {
      db.close();
    }
  });
  it('persists stable paper IDs and distinguishes all three times', async () => {
    lib = await openLibrary(f.root);
    const p = paper();
    lib.transaction((tx: any) => tx.putPaper(p));
    lib.close();
    lib = await openLibrary(f.root);
    expect(lib.getPaper(p.id)).toEqual(p);
  });
  it('rolls back every domain write on an interrupted transaction', async () => {
    lib = await openLibrary(f.root);
    const p = paper();
    const id = randomUUID();
    expect(() =>
      lib.transaction((tx: any) => {
        tx.putPaper(p);
        tx.putJob({
          id,
          paperId: p.id,
          status: 'queued',
          idempotencyKey: 'job-1',
          checkpoint: null,
          cancelRequested: false,
          failureCode: null,
          retryCount: 0,
        });
        throw Error('abort');
      }),
    ).toThrow();
    expect(lib.getPaper(p.id)).toBeNull();
    expect(lib.getJob(id)).toBeNull();
    expect(lib.integrityCheck()).toBe(true);
  });
  it('enforces foreign keys and rolls back preceding writes', async () => {
    lib = await openLibrary(f.root);
    const p = paper();
    expect(() =>
      lib.transaction((tx: any) => {
        tx.putPaper(p);
        tx.putNote({
          id: randomUUID(),
          paperId: randomUUID(),
          text: 'orphan',
          createdAt: now,
        });
      }),
    ).toThrow();
    expect(lib.getPaper(p.id)).toBeNull();
  });
  it('revokes transaction capabilities after commit', async () => {
    lib = await openLibrary(f.root);
    let captured: any;
    lib.transaction((tx: any) => {
      captured = tx;
    });
    expect(() => captured.putPaper(paper())).toThrow('WRITE_SCOPE_CLOSED');
  });
  it('rejects asynchronous and nested writes instead of leaking half transactions', async () => {
    lib = await openLibrary(f.root);
    const p = paper();
    expect(() =>
      lib.transaction((tx: any) => {
        tx.putPaper(p);
        return Promise.resolve();
      }),
    ).toThrow('ASYNC_TRANSACTION');
    expect(lib.getPaper(p.id)).toBeNull();
    expect(() => lib.transaction(() => lib.transaction(() => {}))).toThrow(
      'NESTED_TRANSACTION',
    );
  });
  it('permits only one host writer across library handles', async () => {
    lib = await openLibrary(f.root);
    await expect(openLibrary(f.root)).rejects.toThrow('LIBRARY_BUSY');
    lib.close();
    lib = await openLibrary(f.root);
    expect(lib.integrityCheck()).toBe(true);
  });
  it('keeps independent user notes and idempotency keys persistent', async () => {
    lib = await openLibrary(f.root);
    const p = paper(),
      id = randomUUID(),
      jobId = randomUUID();
    lib.transaction((tx: any) => {
      tx.putPaper(p);
      tx.putNote({ id, paperId: p.id, text: 'human note', createdAt: now });
      tx.putJob({
        id: jobId,
        paperId: p.id,
        status: 'partial',
        idempotencyKey: 'run-1',
        checkpoint: { page: 2 },
        cancelRequested: true,
        failureCode: null,
        retryCount: 1,
      });
    });
    expect(() =>
      lib.transaction((tx: any) =>
        tx.putJob({
          id: randomUUID(),
          paperId: p.id,
          status: 'queued',
          idempotencyKey: 'run-1',
          checkpoint: null,
          cancelRequested: false,
          failureCode: null,
          retryCount: 0,
        }),
      ),
    ).toThrow();
    lib.close();
    lib = await openLibrary(f.root);
    expect(lib.getNote(id).text).toBe('human note');
    expect(lib.getJob(jobId).status).toBe('partial');
  });
  it('persists ordered bibliography, precision, first affiliation and source separately', async () => {
    lib = await openLibrary(f.root);
    const p = paper(),
      id = randomUUID();
    const record = {
      id,
      paperId: p.id,
      documentVersionId: null,
      title: '保存的标题',
      authors: [
        { id: 'a2', name: 'Second Name' },
        { id: 'a1', name: 'First Name' },
      ],
      publicationDates: [
        { value: '2024', precision: 'year', kind: 'preprint' },
      ],
      affiliations: [
        { id: 'u2', name: 'First Listed Unit' },
        { id: 'u1', name: 'Other Unit' },
      ],
      authorAffiliationLinks: [{ authorId: 'a1', affiliationId: 'u1' }],
      firstAffiliationId: 'u2',
      rawLabels: [
        { dimension: 'researchNature', value: 'observational', source: 'pdf' },
      ],
      fieldSources: { title: { source: 'pdf', verified: false } },
      manualRevision: true,
    };
    lib.transaction((tx: any) => {
      tx.putPaper(p);
      tx.putBibliographicRecord(record);
      tx.putPaper({ ...p, bibliographicRecordId: id });
    });
    lib.close();
    lib = await openLibrary(f.root);
    expect(lib.getBibliographicRecord(id)).toEqual(record);
    expect(lib.getPaper(p.id).importedAt).not.toBe(
      record.publicationDates[0]!.value,
    );
  });
  it('rejects unknown or local-path properties at the contract boundary', () => {
    const p = paper(),
      v = version(p.id);
    expect(validatePaper(p)).toBe(true);
    expect(validateDocumentVersion(v)).toBe(true);
    expect(validatePaper({ ...p, path: 'C:\\private\\a.pdf' })).toBe(false);
    expect(validateDocumentVersion({ ...v, objectRef: '../a.pdf' })).toBe(
      false,
    );
    expect(validateDocumentVersion({ ...v, objectRef: 'C:\\a.pdf' })).toBe(
      false,
    );
    expect(
      validateDocumentVersion({
        ...v,
        source: { ...v.source, uri: 'file:///tmp/private.pdf' },
      }),
    ).toBe(false);
  });
  it('refuses invalid IDs without exposing a raw SQL API', async () => {
    lib = await openLibrary(f.root);
    expect(() =>
      lib.transaction((tx: any) =>
        tx.putPaper({ ...paper(), id: "x'; DROP TABLE papers;--" }),
      ),
    ).toThrow();
    expect(lib.exec).toBeUndefined();
    expect(lib.db).toBeUndefined();
    expect(lib.integrityCheck()).toBe(true);
  });
  it('refuses reparenting notes without changing either relational or JSON ownership', async () => {
    lib = await openLibrary(f.root);
    const a = paper(),
      b = paper(),
      id = randomUUID();
    lib.transaction((tx: any) => {
      tx.putPaper(a);
      tx.putPaper(b);
      tx.putNote({ id, paperId: a.id, text: 'original', createdAt: now });
    });
    expect(() =>
      lib.transaction((tx: any) =>
        tx.putNote({ id, paperId: b.id, text: 'wrong owner', createdAt: now }),
      ),
    ).toThrow('RECORD_OWNER_MISMATCH');
    expect(lib.getNote(id).paperId).toBe(a.id);
  });
  it('keeps job ownership and idempotency key immutable on updates', async () => {
    lib = await openLibrary(f.root);
    const p = paper(),
      id = randomUUID();
    const job = {
      id,
      paperId: p.id,
      status: 'queued',
      idempotencyKey: 'stable-key',
      checkpoint: null,
      cancelRequested: false,
      failureCode: null,
      retryCount: 0,
    };
    lib.transaction((tx: any) => {
      tx.putPaper(p);
      tx.putJob(job);
    });
    expect(() =>
      lib.transaction((tx: any) =>
        tx.putJob({ ...job, idempotencyKey: 'replacement-key' }),
      ),
    ).toThrow('RECORD_OWNER_MISMATCH');
    expect(lib.getJob(id).idempotencyKey).toBe('stable-key');
  });
  it.each([
    'C:\\private\\checkpoint.pdf',
    '/tmp/private.pdf',
    'file:///private.pdf',
  ])('rejects nonportable checkpoint reference %s', async (path) => {
    lib = await openLibrary(f.root);
    expect(() =>
      lib.transaction((tx: any) =>
        tx.putJob({
          id: randomUUID(),
          paperId: null,
          status: 'queued',
          idempotencyKey: 'portable',
          checkpoint: { path },
          cancelRequested: false,
          failureCode: null,
          retryCount: 0,
        }),
      ),
    ).toThrow('INVALID_JOB');
  });
  it('rejects non-JSON checkpoint values rather than silently dropping them', async () => {
    lib = await openLibrary(f.root);
    expect(() =>
      lib.transaction((tx: any) =>
        tx.putJob({
          id: randomUUID(),
          paperId: null,
          status: 'queued',
          idempotencyKey: 'json',
          checkpoint: undefined,
          cancelRequested: false,
          failureCode: null,
          retryCount: 0,
        }),
      ),
    ).toThrow('INVALID_JOB');
  });
  it('B03-R1-02 rejects a returned import before I/O and never commits after outer rollback', async () => {
    lib = await openLibrary(f.root);
    const p = paper(),
      bytes = Buffer.from('%PDF escaped import'),
      v = version(p.id, bytes);
    let reads = 0;
    let pending: Promise<any> | undefined;
    const content = (async function* () {
      reads++;
      yield bytes;
    })();
    expect(() =>
      lib.transaction((tx: any) => {
        tx.putPaper(p);
        pending = lib.importDocument({ paper: p, version: v, content });
        pending!.catch(() => {});
        return pending;
      }),
    ).toThrow('ASYNC_TRANSACTION');
    await expect(pending!).rejects.toThrow('NESTED_TRANSACTION');
    expect(reads).toBe(0);
    expect(readdirSync(join(f.root, 'staging'))).toEqual([]);
    expect(readdirSync(join(f.root, 'blobs'))).toEqual([]);
    expect(lib.getPaper(p.id)).toBeNull();
    expect(lib.getDocumentVersion(v.id)).toBeNull();
    expect(lib.integrityCheck()).toBe(true);
    lib.close();
    lib = await openLibrary(f.root);
    expect(lib.getPaper(p.id)).toBeNull();
  });
  it('B03-R1-02 rejects an import even when the outer action throws synchronously', async () => {
    lib = await openLibrary(f.root);
    const p = paper(),
      bytes = Buffer.from('%PDF thrown import'),
      v = version(p.id, bytes);
    let pending: Promise<any> | undefined;
    expect(() =>
      lib.transaction((tx: any) => {
        tx.putPaper(p);
        pending = lib.importDocument({ paper: p, version: v, content: bytes });
        pending!.catch(() => {});
        throw Error('abort outer');
      }),
    ).toThrow('STORAGE_TRANSACTION_FAILED');
    await expect(pending!).rejects.toThrow('NESTED_TRANSACTION');
    expect(lib.getPaper(p.id)).toBeNull();
    expect(lib.getDocumentVersion(v.id)).toBeNull();
    expect(readdirSync(join(f.root, 'staging'))).toEqual([]);
    expect(readdirSync(join(f.root, 'blobs'))).toEqual([]);
  });
  it('B03-R1-02 rejects an unreturned import without rolling back valid synchronous parent work', async () => {
    lib = await openLibrary(f.root);
    const outer = paper(),
      p = paper(),
      bytes = Buffer.from('%PDF unreturned import'),
      v = version(p.id, bytes);
    let pending: Promise<any> | undefined;
    lib.transaction((tx: any) => {
      tx.putPaper(outer);
      pending = lib.importDocument({ paper: p, version: v, content: bytes });
      pending!.catch(() => {});
    });
    await expect(pending!).rejects.toThrow('NESTED_TRANSACTION');
    expect(lib.getPaper(outer.id)).toEqual(outer);
    expect(lib.getPaper(p.id)).toBeNull();
    expect(lib.getDocumentVersion(v.id)).toBeNull();
    expect(readdirSync(join(f.root, 'blobs'))).toEqual([]);
  });
  const compiled = new URL(
    '../../services/host/dist/storage/database.js',
    import.meta.url,
  ).href;
  it('recovers a process interrupted inside an uncommitted transaction', async () => {
    const p = paper();
    const result = spawnSync(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        `import {openLibrary} from ${JSON.stringify(compiled)};const lib=await openLibrary(process.argv[1]);lib.transaction(tx=>{tx.putPaper(JSON.parse(process.argv[2]));process.exit(77);});`,
        f.root,
        JSON.stringify(p),
      ],
      { encoding: 'utf8', timeout: 8000, killSignal: 'SIGKILL', shell: false },
    );
    expect(result.error).toBeUndefined();
    expect(result.status, result.stderr).toBe(77);
    lib = await openLibrary(f.root);
    expect(lib.getPaper(p.id)).toBeNull();
    expect(lib.integrityCheck()).toBe(true);
  });
  it('keeps a promoted but unpublished orphan after an interrupted import', async () => {
    const p = paper(),
      bytes = Buffer.from('%PDF orphan fixture'),
      v = version(p.id, bytes);
    const result = spawnSync(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        `import {openLibrary} from ${JSON.stringify(compiled)};const lib=await openLibrary(process.argv[1]);const bytes=Buffer.from('%PDF orphan fixture');const v=JSON.parse(process.argv[2]);const stage=await lib.blobs.stage(bytes,v.pdfSha256,v.byteLength);await lib.blobs.commit(stage);process.exit(78);`,
        f.root,
        JSON.stringify(v),
      ],
      { encoding: 'utf8', timeout: 8000, killSignal: 'SIGKILL', shell: false },
    );
    expect(result.error).toBeUndefined();
    expect(result.status, result.stderr).toBe(78);
    lib = await openLibrary(f.root);
    expect(lib.getPaper(p.id)).toBeNull();
    expect(lib.getDocumentVersion(v.id)).toBeNull();
    expect(existsSync(join(f.root, v.objectRef))).toBe(true);
    expect(lib.integrityCheck()).toBe(true);
  });
  it('enforces the writer lease against a second real Node process', async () => {
    lib = await openLibrary(f.root);
    const result = spawnSync(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        `import {openLibrary} from ${JSON.stringify(compiled)};try{const lib=await openLibrary(process.argv[1]);lib.close();process.exit(2);}catch(e){process.exit(e.code==='LIBRARY_BUSY'?42:1);}`,
        f.root,
      ],
      { encoding: 'utf8', timeout: 8000, killSignal: 'SIGKILL', shell: false },
    );
    expect(result.error).toBeUndefined();
    expect(result.status, result.stderr).toBe(42);
  });
});
