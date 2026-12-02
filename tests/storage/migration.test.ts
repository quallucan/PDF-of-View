import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';
import { readFileSync, readdirSync, writeFileSync, linkSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { openLibrary } from '../../services/host/src/storage/database.js';
import {
  APPLICATION_ID,
  migrateDatabase,
  packagedMigrations,
  checkCompatibility,
} from '../../services/host/src/storage/migrations.js';
import { fixture, hash, paper, version } from './fixtures.js';
const currentSchema = packagedMigrations().length;
let f: ReturnType<typeof fixture>;
let lib: any;
let raw: DatabaseSync | undefined;
beforeEach(() => {
  f = fixture();
});
afterEach(() => {
  raw?.close();
  raw = undefined;
  lib?.close();
  lib = undefined;
  f.dispose();
});
describe('B03 versioned schema and verified recovery points', () => {
  it('refuses SQLite sidecar hard links before opening the data file', async () => {
    const outside = join(f.root, 'owned-external');
    writeFileSync(outside, 'owned sentinel');
    linkSync(outside, join(f.root, 'library.sqlite-wal'));
    const attempt = openLibrary(f.root).then((value) => {
      lib = value;
      return value;
    });
    await expect(attempt).rejects.toThrow('UNSAFE_LIBRARY_PATH');
    expect(readFileSync(outside, 'utf8')).toBe('owned sentinel');
  });
  it('enforces same-paper analysis and same-card current/parent revision edges', async () => {
    lib = await openLibrary(f.root);
    const p = paper(),
      other = paper(),
      v = version(p.id);
    await lib.importDocument({
      paper: p,
      version: v,
      content: Buffer.from('%PDF-test'),
    });
    lib.transaction((tx: any) => tx.putPaper(other));
    raw = new DatabaseSync(join(f.root, 'library.sqlite'), {
      enableForeignKeyConstraints: true,
    });
    const run = randomUUID(),
      section = randomUUID(),
      a = randomUUID(),
      b = randomUUID(),
      ra = randomUUID(),
      rb = randomUUID();
    raw
      .prepare('INSERT INTO analysis_runs VALUES(?,?,?,?,?)')
      .run(run, p.id, v.id, 'completed', '{}');
    raw
      .prepare('INSERT INTO sections VALUES(?,?,?,?,?)')
      .run(section, p.id, run, 'methods', '{}');
    raw.prepare('INSERT INTO cards VALUES(?,?,NULL,?)').run(a, section, '{}');
    raw.prepare('INSERT INTO cards VALUES(?,?,NULL,?)').run(b, section, '{}');
    raw
      .prepare('INSERT INTO card_revisions VALUES(?,?,NULL,?,?)')
      .run(ra, a, 'human', '{}');
    raw
      .prepare('INSERT INTO card_revisions VALUES(?,?,NULL,?,?)')
      .run(rb, b, 'ai', '{}');
    expect(() =>
      raw!
        .prepare('UPDATE cards SET current_revision_id=? WHERE id=?')
        .run(rb, a),
    ).toThrow();
    expect(() =>
      raw!
        .prepare('UPDATE card_revisions SET parent_revision_id=? WHERE id=?')
        .run(rb, ra),
    ).toThrow();
    expect(() =>
      raw!
        .prepare('INSERT INTO sections VALUES(?,?,?,?,?)')
        .run(randomUUID(), other.id, run, 'methods', '{}'),
    ).toThrow();
  });
  it('initializes once, records exact migration checksum and reopens intact', async () => {
    lib = await openLibrary(f.root);
    const p = paper();
    lib.transaction((tx: any) => tx.putPaper(p));
    lib.close();
    lib = await openLibrary(f.root);
    expect(lib.getPaper(p.id)).toEqual(p);
    expect(lib.integrityCheck()).toBe(true);
    raw = new DatabaseSync(join(f.root, 'library.sqlite'), { readOnly: true });
    expect(raw.prepare('PRAGMA user_version').get()!.user_version).toBe(
      currentSchema,
    );
    expect(
      raw.prepare('SELECT sha256 FROM schema_migrations WHERE version=1').get()!
        .sha256,
    ).toBe(hash(Buffer.from(packagedMigrations()[0]!.sql)));
  });
  it('B03-R1-01 accepts CRLF checkout SQL against an unchanged LF-created library', async () => {
    lib = await openLibrary(f.root);
    const p = paper();
    lib.transaction((tx: any) => tx.putPaper(p));
    lib.close();
    lib = undefined;
    raw = new DatabaseSync(join(f.root, 'library.sqlite'));
    const before = raw
      .prepare('SELECT sha256 FROM schema_migrations WHERE version=1')
      .get()!.sha256;
    const crlf = packagedMigrations().map((m) => ({
      ...m,
      sql: m.sql.replace(/\r\n?/g, '\n').replace(/\n/g, '\r\n'),
    }));
    expect(checkCompatibility(raw, crlf)).toBe(currentSchema);
    expect(
      raw.prepare('SELECT sha256 FROM schema_migrations WHERE version=1').get()!
        .sha256,
    ).toBe(before);
    expect(raw.prepare('SELECT id FROM papers WHERE id=?').get(p.id)!.id).toBe(
      p.id,
    );
  });
  it('B03-R1-01 initializes CRLF input with the same LF identity and reopens with LF', async () => {
    const lf = packagedMigrations().map((m) => ({
        ...m,
        sql: m.sql.replace(/\r\n?/g, '\n'),
      })),
      crlf = lf.map((m) => ({ ...m, sql: m.sql.replace(/\n/g, '\r\n') }));
    raw = new DatabaseSync(join(f.root, 'library.sqlite'));
    await migrateDatabase(raw, f.root, crlf);
    expect(
      raw.prepare('SELECT sha256 FROM schema_migrations WHERE version=1').get()!
        .sha256,
    ).toBe(hash(Buffer.from(lf[0]!.sql)));
    expect(checkCompatibility(raw, lf)).toBe(currentSchema);
  });
  it('B03-R1-01 executes the same canonical text that is checksummed', async () => {
    lib = await openLibrary(f.root);
    lib.close();
    lib = undefined;
    raw = new DatabaseSync(join(f.root, 'library.sqlite'));
    const sql =
      "CREATE TABLE text_probe(value TEXT);\r\nINSERT INTO text_probe VALUES('first\r\nsecond');\r\n";
    await migrateDatabase(raw, f.root, [
      ...packagedMigrations(),
      { version: currentSchema + 1, sql },
    ]);
    expect(raw.prepare('SELECT value FROM text_probe').get()!.value).toBe(
      'first\nsecond',
    );
    expect(
      raw
        .prepare('SELECT sha256 FROM schema_migrations WHERE version=?')
        .get(currentSchema + 1)!.sha256,
    ).toBe(hash(Buffer.from(sql.replace(/\r\n/g, '\n'))));
  });
  it('B03-R1-01 still rejects real DDL changes without rewriting stored checksums', async () => {
    lib = await openLibrary(f.root);
    lib.close();
    lib = undefined;
    raw = new DatabaseSync(join(f.root, 'library.sqlite'));
    const before = raw
      .prepare('SELECT sha256 FROM schema_migrations WHERE version=1')
      .get()!.sha256;
    const changed = packagedMigrations().map((m) => ({
      ...m,
      sql: m.sql
        .replace(
          'CREATE TABLE attachments(',
          'CREATE TABLE changed_attachments(',
        )
        .replace(/\n/g, '\r\n'),
    }));
    expect(() => checkCompatibility(raw!, changed)).toThrow(
      'MIGRATION_HISTORY_MISMATCH',
    );
    expect(
      raw.prepare('SELECT sha256 FROM schema_migrations WHERE version=1').get()!
        .sha256,
    ).toBe(before);
  });
  it('snapshots committed WAL content using SQLite backup before an upgrade', async () => {
    lib = await openLibrary(f.root);
    const p = paper();
    lib.transaction((tx: any) => tx.putPaper(p));
    lib.close();
    lib = undefined;
    raw = new DatabaseSync(join(f.root, 'library.sqlite'));
    raw.exec('PRAGMA journal_mode=WAL; PRAGMA wal_autocheckpoint=0');
    const walPaper = paper();
    raw
      .prepare(
        'INSERT INTO papers(id,doi,normalized_title,selected_document_version_id,bibliographic_record_id,body) VALUES(?,NULL,NULL,NULL,NULL,?)',
      )
      .run(walPaper.id, JSON.stringify(walPaper));
    expect(
      readFileSync(join(f.root, 'library.sqlite-wal')).length,
    ).toBeGreaterThan(0);
    const outcome = await migrateDatabase(raw, f.root, [
      ...packagedMigrations(),
      {
        version: currentSchema + 1,
        sql: 'CREATE TABLE upgrade_marker (id TEXT PRIMARY KEY) STRICT;',
      },
    ]);
    expect(outcome.recoveryPoint).toMatch(/^backups-local\/migrations\//);
    const snapshot = new DatabaseSync(
      join(f.root, outcome.recoveryPoint!, 'snapshot.sqlite'),
      { readOnly: true },
    );
    try {
      expect(
        snapshot.prepare('PRAGMA integrity_check').get()!.integrity_check,
      ).toBe('ok');
      expect(
        snapshot.prepare('SELECT id FROM papers WHERE id=?').get(p.id)!.id,
      ).toBe(p.id);
      expect(snapshot.prepare('PRAGMA user_version').get()!.user_version).toBe(
        currentSchema,
      );
      expect(
        snapshot.prepare('SELECT id FROM papers WHERE id=?').get(walPaper.id)!
          .id,
      ).toBe(walPaper.id);
    } finally {
      snapshot.close();
    }
    expect(raw.prepare('PRAGMA user_version').get()!.user_version).toBe(
      currentSchema + 1,
    );
  });
  it('rolls back a failed DDL migration and retains a verified old recovery point', async () => {
    lib = await openLibrary(f.root);
    const p = paper();
    lib.transaction((tx: any) => tx.putPaper(p));
    lib.close();
    lib = undefined;
    raw = new DatabaseSync(join(f.root, 'library.sqlite'));
    await expect(
      migrateDatabase(raw, f.root, [
        ...packagedMigrations(),
        {
          version: currentSchema + 1,
          sql: 'CREATE TABLE never_commit (id INTEGER); INSERT INTO nonexistent VALUES(1);',
        },
      ]),
    ).rejects.toThrow('MIGRATION_FAILED');
    expect(raw.prepare('PRAGMA user_version').get()!.user_version).toBe(
      currentSchema,
    );
    expect(
      raw
        .prepare("SELECT name FROM sqlite_master WHERE name='never_commit'")
        .get(),
    ).toBeUndefined();
    expect(raw.prepare('SELECT id FROM papers').get()!.id).toBe(p.id);
    expect(
      readdirSync(join(f.root, 'backups-local', 'migrations')).length,
    ).toBe(1);
  });
  it('rejects a newer schema without rewriting its database bytes', async () => {
    raw = new DatabaseSync(join(f.root, 'library.sqlite'));
    raw.exec(
      `PRAGMA application_id=${APPLICATION_ID};PRAGMA user_version=99;CREATE TABLE sentinel (id INTEGER);INSERT INTO sentinel VALUES(7);`,
    );
    raw.close();
    raw = undefined;
    const before = hash(readFileSync(join(f.root, 'library.sqlite')));
    await expect(openLibrary(f.root)).rejects.toThrow(
      'UNSUPPORTED_SCHEMA_VERSION',
    );
    expect(hash(readFileSync(join(f.root, 'library.sqlite')))).toBe(before);
  });
  it('does not claim an arbitrary SQLite file is an empty library', async () => {
    raw = new DatabaseSync(join(f.root, 'library.sqlite'));
    raw.exec('CREATE TABLE unrelated (text TEXT);');
    raw.close();
    raw = undefined;
    await expect(openLibrary(f.root)).rejects.toThrow('FOREIGN_DATABASE');
  });
  it('rejects edited migration history instead of silently accepting it', async () => {
    lib = await openLibrary(f.root);
    lib.close();
    lib = undefined;
    raw = new DatabaseSync(join(f.root, 'library.sqlite'));
    raw.exec("UPDATE schema_migrations SET sha256='bad' WHERE version=1");
    raw.close();
    raw = undefined;
    await expect(openLibrary(f.root)).rejects.toThrow(
      'MIGRATION_HISTORY_MISMATCH',
    );
  });
});
