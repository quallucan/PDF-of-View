import { describe, it, expect } from 'vitest';
import { LibraryService } from '../../services/host/src/library/library-service.js';
import { addPaper, record, setup } from './fixtures.js';
describe('B06 stable paper history', () => {
  it('lists persisted papers once per stable Paper ID even with the same DOI', async () => {
    const f = await setup();
    try {
      const a = addPaper(f.db, record(), { doi: '10.5555/b06' }),
        b = addPaper(f.db, record(), { doi: '10.5555/b06' });
      const s = new LibraryService(f.db);
      const page = s.history.list();
      expect(page.items.map((x: any) => x.paperId).sort()).toEqual(
        [a.id, b.id].sort(),
      );
      expect(page.nextCursor).toBeNull();
    } finally {
      f.close();
    }
  });
  it('paper.open updates only recency and does not create another paper or job', async () => {
    const f = await setup();
    try {
      const a = addPaper(f.db);
      const time = '2026-11-04T17:00:00.000Z',
        s = new LibraryService(f.db, () => time);
      await s.paper.open(a.id);
      await s.paper.open(a.id);
      expect(f.db.getPaper(a.id)).toEqual({ ...a, lastOpenedAt: time });
      expect(s.history.list().items).toHaveLength(1);
    } finally {
      f.close();
    }
  });
});

import { afterEach } from 'vitest';
import { randomUUID } from 'node:crypto';
import { readFileSync, unlinkSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { openLibrary } from '../../services/host/src/storage/database.js';
import type {
  Paper,
  DocumentVersion,
  Job,
} from '../../services/host/src/storage/contracts.js';
import {
  checkCompatibility,
  migrateDatabase,
  packagedMigrations,
} from '../../services/host/src/storage/migrations.js';
import { fixture, paper, version, now } from '../storage/fixtures.js';
const closes: (() => void)[] = [];
afterEach(() => {
  while (closes.length) closes.pop()!();
});
async function saved() {
  const f = await setup();
  closes.push(f.close);
  const b = record(),
    p = addPaper(f.db, b);
  return {
    ...f,
    b,
    p,
    s: new LibraryService(f.db, () => '2026-11-04T17:06:00.000Z'),
  };
}
describe('B06 saved library behavior and restart', () => {
  it('shows explicit unknown metadata for a metadata-only paper', async () => {
    const f = await saved(),
      p = addPaper(f.db, null);
    const card = f.s.history.list().items.find((x) => x.paperId === p.id)!;
    expect(card.title.state).toBe('unknown');
    expect(card.publicationDate.value).toBeNull();
    expect(card.firstAffiliation.state).toBe('needs_confirmation');
    const opened = await f.s.paper.open(p.id);
    expect(opened.fileState).toBe('metadata_only');
    expect(opened.failureCode).toBeNull();
  });
  it('keeps failed and partial job status visible without running or creating a job', async () => {
    const f = await saved();
    const job: Job = {
      id: randomUUID(),
      paperId: f.p.id,
      status: 'partial',
      idempotencyKey: randomUUID(),
      checkpoint: null,
      cancelRequested: false,
      failureCode: 'NO_TEXT',
      retryCount: 0,
    };
    f.db.transaction((tx) => tx.putJob(job));
    const opened = await f.s.paper.open(f.p.id);
    expect(opened.latestJob).toEqual(job);
    expect(opened.card.lastJobStatus).toBe('partial');
    expect(f.db.getJob(job.id)).toEqual(job);
  });
  it('preserves tags, favorites and reading state independently from opening', async () => {
    const f = await saved();
    f.s.organize(f.p.id, {
      tags: [' 中文 ', 'science'],
      favorite: true,
      readingState: 'read',
    });
    await f.s.paper.open(f.p.id);
    const card = f.s.history.list().items[0]!;
    expect(card).toMatchObject({
      tags: ['中文', 'science'],
      favorite: true,
      readingState: 'read',
      lastOpenedAt: '2026-11-04T17:06:00.000Z',
    });
  });
  it('soft deletion hides by default, supports explicit trash/restore, and retains original metadata', async () => {
    const f = await saved();
    f.s.deletePaper(f.p.id);
    expect(f.s.history.list().items).toEqual([]);
    expect(
      f.s.history.list({ deleted: 'only' }).items.map((x) => x.paperId),
    ).toEqual([f.p.id]);
    await expect(f.s.paper.open(f.p.id)).rejects.toThrow('PAPER_DELETED');
    expect(f.db.getBibliographicRecord(f.b.id)).toEqual(f.b);
    f.s.restorePaper(f.p.id);
    expect(f.s.history.list().items[0]!.deletedAt).toBeNull();
  });
  it('opens an attached PDF and preserves one card across different document versions and duplicate import', async () => {
    const f = await saved(),
      bytes = readFileSync(resolve('tests/fixtures/pdfs/single-column.pdf'));
    const v = version(f.p.id, bytes) as DocumentVersion;
    await f.db.importDocument({
      paper: f.p,
      version: v,
      content: bytes,
      selectVersion: true,
    });
    const again = await f.db.importDocument({
      paper: f.p,
      version: v,
      content: bytes,
    });
    expect(again.duplicate).toBe(true);
    const second = Buffer.concat([
        bytes,
        Buffer.from('\n%B06 fixture version\n'),
      ]),
      v2 = version(f.p.id, second) as DocumentVersion;
    await f.db.importDocument({ paper: f.p, version: v2, content: second });
    const opened = await f.s.paper.open(f.p.id);
    expect(opened.fileState).toBe('available');
    expect(opened.documentVersions.map((x) => x.id).sort()).toEqual(
      [v.id, v2.id].sort(),
    );
    expect(opened.card.selectedDocumentVersionId).toBe(v.id);
    expect(f.s.history.list().items).toHaveLength(1);
    expect(f.db.getDocumentVersion(v2.id)).not.toBeNull();
  });
  it('missing attachment is an explicit readable saved-paper failure, not a fabricated success', async () => {
    const f = await saved(),
      bytes = readFileSync(resolve('tests/fixtures/pdfs/single-column.pdf')),
      v = version(f.p.id, bytes) as DocumentVersion;
    await f.db.importDocument({
      paper: f.p,
      version: v,
      content: bytes,
      selectVersion: true,
    });
    unlinkSync(join(f.root, v.objectRef));
    const opened = await f.s.paper.open(f.p.id);
    expect(opened.fileState).toBe('unavailable');
    expect(opened.failureCode).not.toBeNull();
    expect(opened.card.title.value).toBe(f.b.title);
    expect(f.db.getDocumentVersion(v.id)).toEqual(v);
  });
  it.each([
    { tags: [''] },
    { tags: ['a', 'a'] },
    { favorite: 'true' },
    { readingState: 'done' },
    { deletedAt: now },
    { tags: Array(1001).fill('x') },
    {},
  ])('rejects malformed organization updates: %j', async (patch) => {
    const f = await saved();
    expect(() => f.s.organize(f.p.id, patch)).toThrow();
    expect(f.db.getPaper(f.p.id)).toEqual(f.p);
  });
  it('round-trips manual metadata, four dimensions, organization and unknown dates after closing and a separate real Node reader', async () => {
    const f = await saved();
    f.s.reviseMetadata(f.p.id, {
      title: '离线人工文章',
      publicationDates: [
        { value: '2022', precision: 'year', kind: 'preprint' },
      ],
    });
    f.s.setClassification(f.p.id, {
      publicationVenue: ['journal'],
      articleForm: ['review'],
      researchNature: ['theoretical'],
      subject: ['光学'],
    });
    f.s.organize(f.p.id, {
      tags: ['离线'],
      favorite: true,
      readingState: 'read',
    });
    await f.s.paper.open(f.p.id);
    const expected = f.s.history.list().items;
    f.db.close();
    const dbUrl = pathToFileURL(
        resolve('services/host/dist/storage/database.js'),
      ).href,
      svcUrl = pathToFileURL(
        resolve('services/host/dist/library/library-service.js'),
      ).href;
    const code =
      'import {openLibrary} from ' +
      JSON.stringify(dbUrl) +
      ';import {LibraryService} from ' +
      JSON.stringify(svcUrl) +
      ';const db=await openLibrary(process.argv[1]);try{console.log(JSON.stringify({items:new LibraryService(db).history.list().items,integrity:db.integrityCheck()}));}finally{db.close();}';
    const child = spawnSync(
      process.execPath,
      ['--input-type=module', '-e', code, f.root],
      { encoding: 'utf8', shell: false, timeout: 15000 },
    );
    expect(child.status, child.stderr).toBe(0);
    expect(JSON.parse(child.stdout)).toEqual({
      items: expected,
      integrity: true,
    });
    const reopened = await openLibrary(f.root);
    try {
      expect(new LibraryService(reopened).history.list().items).toEqual(
        expected,
      );
    } finally {
      reopened.close();
    }
  });
  it('migrates a real v1 library using an online consistent recovery point and refuses a pre-B06 reader afterwards', async () => {
    const f = fixture();
    closes.push(f.dispose);
    const file = join(f.root, 'library.sqlite');
    let raw = new DatabaseSync(file);
    const v1 = [packagedMigrations()[0]!];
    await migrateDatabase(raw, f.root, v1);
    const p = paper() as Paper;
    raw
      .prepare(
        'INSERT INTO papers(id,doi,normalized_title,selected_document_version_id,bibliographic_record_id,body) VALUES(?,?,?,?,?,?)',
      )
      .run(p.id, null, null, null, null, JSON.stringify(p));
    raw.close();
    const db = await openLibrary(f.root);
    try {
      expect(db.getPaper(p.id)).toEqual(p);
      expect(new LibraryService(db).history.list().items[0]!.paperId).toBe(
        p.id,
      );
    } finally {
      db.close();
    }
    raw = new DatabaseSync(file, { readOnly: true });
    try {
      expect(raw.prepare('PRAGMA user_version').get()!.user_version).toBe(2);
      expect(() => checkCompatibility(raw, v1)).toThrow(
        'UNSUPPORTED_SCHEMA_VERSION',
      );
    } finally {
      raw.close();
    }
    const snapshots = readdirSync(join(f.root, 'backups-local', 'migrations'));
    expect(snapshots).toHaveLength(1);
    const snapshot = new DatabaseSync(
      join(
        f.root,
        'backups-local',
        'migrations',
        snapshots[0]!,
        'snapshot.sqlite',
      ),
      { readOnly: true },
    );
    try {
      expect(snapshot.prepare('PRAGMA user_version').get()!.user_version).toBe(
        1,
      );
      expect(
        JSON.parse(
          String(
            snapshot.prepare('SELECT body FROM papers WHERE id=?').get(p.id)!
              .body,
          ),
        ),
      ).toEqual(p);
      expect(
        snapshot.prepare('PRAGMA integrity_check').get()!.integrity_check,
      ).toBe('ok');
    } finally {
      snapshot.close();
    }
  });
  it('rejects use after close, foreign IDs and opening an unknown paper', async () => {
    const f = await saved();
    await expect(f.s.paper.open(randomUUID())).rejects.toThrow(
      'PAPER_NOT_FOUND',
    );
    expect(() => f.s.organize('../outside', { favorite: true })).toThrow();
    f.db.close();
    expect(() => f.s.history.list()).toThrow('LIBRARY_CLOSED');
  });
});

describe('B06 guarded PDF verification interleavings (controlled, not arbitrary concurrency proof)', () => {
  it.each(['organization', 'delete', 'version'] as const)(
    'does not write a stale Paper after an intervening %s operation',
    async (change) => {
      const f = await saved(),
        bytes = readFileSync(resolve('tests/fixtures/pdfs/single-column.pdf')),
        v = version(f.p.id, bytes) as DocumentVersion;
      await f.db.importDocument({
        paper: f.p,
        version: v,
        content: bytes,
        selectVersion: true,
      });
      const bytes2 = Buffer.concat([bytes, Buffer.from('\n%B06 other\n')]),
        v2 = version(f.p.id, bytes2) as DocumentVersion;
      await f.db.importDocument({ paper: f.p, version: v2, content: bytes2 });
      let release!: () => void;
      const gate = new Promise<void>((r) => (release = r)),
        verify = f.db.blobs.verify.bind(f.db.blobs);
      f.db.blobs.verify = async (...args) => {
        await gate;
        return verify(...args);
      };
      const opening = f.s.paper.open(f.p.id);
      try {
        expect(() => f.db.close()).toThrow('LIBRARY_BUSY');
        if (change === 'organization')
          f.s.organize(f.p.id, { tags: ['saved-during-open'], favorite: true });
        if (change === 'delete') f.s.deletePaper(f.p.id);
        if (change === 'version')
          f.db.transaction((tx) =>
            tx.putPaper({
              ...f.db.getPaper(f.p.id)!,
              selectedDocumentVersionId: v2.id,
            }),
          );
        release();
        if (change === 'delete') {
          await expect(opening).rejects.toThrow('PAPER_DELETED');
          expect(f.db.getPaper(f.p.id)!.lastOpenedAt).toBeNull();
        } else {
          const result = await opening;
          if (change === 'organization')
            expect(result.card).toMatchObject({
              tags: ['saved-during-open'],
              favorite: true,
            });
          if (change === 'version')
            expect(result).toMatchObject({
              fileState: 'unavailable',
              failureCode: 'OPEN_DOCUMENT_CHANGED',
              card: { selectedDocumentVersionId: v2.id },
            });
        }
      } finally {
        release();
        await opening.catch(() => {});
      }
    },
  );
});
