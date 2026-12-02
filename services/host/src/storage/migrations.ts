import { createHash, randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { DatabaseSync, backup } from 'node:sqlite';
import { libraryPath, syncDirectory, fail } from './safety.js';
import {
  canonicalMigrationSql,
  MIGRATION_TEXT_FORMAT,
} from './migration-text.js';
export const APPLICATION_ID = 0x504f5601;
export type Migration = Readonly<{ version: number; sql: string }>;
const sha = (bytes: Uint8Array | string) =>
  createHash('sha256').update(bytes).digest('hex');
export const MIGRATION_FILES = ['001-initial.sql', '002-library.sql'] as const;
export function packagedMigrations(): Migration[] {
  return MIGRATION_FILES.map((file, index) => ({
    version: index + 1,
    sql: canonicalMigrationSql(
      readFileSync(new URL('./migrations/' + file, import.meta.url), 'utf8'),
    ),
  }));
}
const versionOf = (db: DatabaseSync) =>
  Number(db.prepare('PRAGMA user_version').get()!.user_version);
export function checkCompatibility(
  db: DatabaseSync,
  migrations: Migration[],
): number {
  if (
    !migrations.length ||
    migrations.some(
      (x, i) =>
        x.version !== i + 1 ||
        typeof x.sql !== 'string' ||
        !canonicalMigrationSql(x.sql).trim(),
    )
  )
    fail('INVALID_MIGRATION_PLAN');
  const version = versionOf(db),
    app = Number(db.prepare('PRAGMA application_id').get()!.application_id);
  if (version > migrations.length || version < 0)
    fail('UNSUPPORTED_SCHEMA_VERSION');
  if (version === 0) {
    if (
      app !== 0 ||
      db
        .prepare(
          "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'",
        )
        .all().length
    )
      fail('FOREIGN_DATABASE');
  } else {
    if (app !== APPLICATION_ID) fail('FOREIGN_DATABASE');
    let history;
    try {
      history = db
        .prepare(
          'SELECT version,sha256 FROM schema_migrations ORDER BY version',
        )
        .all();
    } catch {
      return fail('MIGRATION_HISTORY_MISMATCH');
    }
    if (
      history.length !== version ||
      history.some(
        (x, i) =>
          Number(x.version) !== i + 1 ||
          x.sha256 !== sha(canonicalMigrationSql(migrations[i]!.sql)),
      )
    )
      fail('MIGRATION_HISTORY_MISMATCH');
  }
  return version;
}
export async function migrateDatabase(
  db: DatabaseSync,
  root: string,
  migrations: Migration[] = packagedMigrations(),
): Promise<{ version: number; recoveryPoint: string | null }> {
  const from = checkCompatibility(db, migrations);
  if (from === migrations.length) return { version: from, recoveryPoint: null };
  let recoveryPoint: string | null = null;
  if (from > 0) {
    recoveryPoint = `backups-local/migrations/${randomUUID()}`;
    libraryPath(root, recoveryPoint, true);
    const snapshot = libraryPath(root, recoveryPoint + '/snapshot.sqlite');
    await backup(db, snapshot);
    const check = new DatabaseSync(snapshot, { readOnly: true });
    try {
      if (
        check.prepare('PRAGMA integrity_check').get()!.integrity_check !==
          'ok' ||
        check.prepare('PRAGMA foreign_key_check').all().length ||
        versionOf(check) !== from ||
        Number(check.prepare('PRAGMA application_id').get()!.application_id) !==
          APPLICATION_ID
      )
        fail('INVALID_RECOVERY_POINT');
    } finally {
      check.close();
    }
    const fd = await import('node:fs/promises').then((m) =>
      m.open(snapshot, 'r+'),
    );
    try {
      await fd.sync();
    } finally {
      await fd.close();
    }
    const manifest = libraryPath(root, recoveryPoint + '/manifest.json');
    writeFileSync(
      manifest,
      JSON.stringify({
        formatVersion: 1,
        migrationTextFormat: MIGRATION_TEXT_FORMAT,
        schemaVersion: from,
        targetSchemaVersion: migrations.length,
        snapshotSha256: sha(readFileSync(snapshot)),
        createdAt: new Date().toISOString(),
      }) + '\n',
      { flag: 'wx', mode: 0o600 },
    );
    const manifestFd = await import('node:fs/promises').then((m) =>
      m.open(manifest, 'r+'),
    );
    try {
      await manifestFd.sync();
    } finally {
      await manifestFd.close();
    }
    syncDirectory(libraryPath(root, recoveryPoint, true));
  }
  db.exec('PRAGMA foreign_keys=ON');
  db.exec('BEGIN IMMEDIATE');
  try {
    for (const migration of migrations.slice(from)) {
      const sql = canonicalMigrationSql(migration.sql);
      db.exec(sql);
      db.prepare(
        'INSERT INTO schema_migrations(version,sha256,applied_at) VALUES(?,?,?)',
      ).run(migration.version, sha(sql), new Date().toISOString());
      db.exec(`PRAGMA user_version=${migration.version}`);
    }
    db.exec(`PRAGMA application_id=${APPLICATION_ID}`);
    if (db.prepare('PRAGMA foreign_key_check').all().length)
      fail('MIGRATION_FAILED');
    db.exec('COMMIT');
  } catch {
    if (db.isTransaction) db.exec('ROLLBACK');
    fail('MIGRATION_FAILED');
  }
  return { version: migrations.length, recoveryPoint };
}
