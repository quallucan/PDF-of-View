import { snapshotAnalysisSource } from '../analysis/source.js';
import {
  fixtureModelConfigMatches,
  validateResultV2Facts,
  validateFixtureResultFacts,
  validateFixtureResultStructure,
} from '../analysis/result-v2.js';
import {
  isFixtureOperation,
  type FixtureOperation,
} from '../analysis/fixture-operation.js';
import { matchesStoredAnalysisRevision } from '@pdf-of-view/contracts/analysis-contract';
import {
  AnalysisError,
  type AnalysisSource,
  type AnalysisContext,
} from '../analysis/types.js';
import {
  analysisSourceHash,
  analysisStableId,
  analysisHash,
  analysisCanonical,
} from '../analysis/context-builder.js';
import {
  validateAnalysisResultStructure,
  validateAnalysisCandidate,
} from '../analysis/validator.js';
import {
  assertJobLease as validateJobLease,
  jobCheckpoint,
  type JobLease,
} from '../jobs/state-machine.js';
import type { ClassificationCandidatePage } from '@pdf-of-view/contracts/library-types';
import { lstatSync } from 'node:fs';
import type {
  ParseCandidate,
  ParseArtifact,
  EvidenceBlock,
} from '@pdf-of-view/contracts/parsing-types';
import {
  createParsePublication,
  canonicalJson,
  ParseContractError,
} from '../parsing/artifacts.js';
import {
  validateParseArtifact,
  validateEvidenceBlock,
} from './parsing-contracts.js';
import { createHash } from 'node:crypto';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { BlobStore, type BlobSource } from './blob-store.js';
import { normalizeDoi, sameDoi } from '../import/doi.js';
import { libraryRoot, libraryPath, StorageError, fail } from './safety.js';
import {
  checkCompatibility,
  migrateDatabase,
  packagedMigrations,
} from './migrations.js';
import {
  validatePaper,
  validateDocumentVersion,
  assertBibliography,
  assertJob,
  assertNote,
  validId,
  type Paper,
  type DocumentVersion,
  type BibliographicRecord,
  type Job,
  type UserNote,
} from './contracts.js';
import {
  assertLibrarySettings,
  assertMetadataRevision,
  validateCandidatePage,
  defaultSettings,
  type LibrarySettings,
  type MetadataRevision,
} from '../library/metadata.js';
import {
  prepareHistoryQuery,
  prepareCandidateQuery,
  encodeCandidateCursor,
  encodeHistoryCursor,
  searchFold,
} from '../library/history-query.js';
export { validatePaper, validateDocumentVersion } from './contracts.js';
type FixtureResultLane = false | 'fixed' | 'storage';
// Process-local observation only. Distinguish refusal to begin, an
// explicit Host rollback, and a write error after SQLite ended the transaction.
type FixtureTransactionFailure =
  'begin_failed' | 'rolled_back' | 'ended_during_write';
type FixtureWriterResultRefusal = 'write_refused' | 'reread_refused';
type TransactionCleanup = 'rolled_back' | 'unconfirmed';
const fixtureTransactionFailures = new WeakMap<
  StorageError,
  {
    operation: FixtureOperation;
    phase: FixtureTransactionFailure | null;
    nativeWrite: boolean;
    refusal: FixtureWriterResultRefusal | null;
    cleanup: TransactionCleanup | null;
  }
>();
function fixtureTransactionObservation(error: unknown, operation: unknown) {
  const observed =
    error instanceof StorageError && fixtureTransactionFailures.get(error);
  return observed &&
    isFixtureOperation(operation) &&
    observed.operation === operation
    ? observed
    : null;
}
export function readFixtureTransactionFailure(
  error: unknown,
  operation: unknown,
): FixtureTransactionFailure | null {
  return fixtureTransactionObservation(error, operation)?.phase ?? null;
}
export function readFixtureNativeWriteFailure(
  error: unknown,
  operation: unknown,
): boolean {
  return fixtureTransactionObservation(error, operation)?.nativeWrite ?? false;
}
export function readFixtureWriterResultRefusal(
  error: unknown,
  operation: unknown,
): FixtureWriterResultRefusal | null {
  return fixtureTransactionObservation(error, operation)?.refusal ?? null;
}
export function readFixtureTransactionCleanup(
  error: unknown,
  operation: unknown,
): TransactionCleanup | null {
  return fixtureTransactionObservation(error, operation)?.cleanup ?? null;
}
export function readFixtureTransactionRollback(
  error: unknown,
  operation: unknown,
): boolean {
  return readFixtureTransactionCleanup(error, operation) === 'rolled_back';
}
function validateBoundResultV2(
  value: unknown,
  source: AnalysisSource,
  mode: 'history' | 'publication',
  fixture: FixtureResultLane = false,
) {
  try {
    if (fixture)
      validateFixtureResultFacts(value, source, fixture === 'storage', mode);
    else validateResultV2Facts(value, source, mode);
  } catch (error) {
    if (
      error instanceof AnalysisError &&
      error.code === 'ANALYSIS_RESULT_INVALID'
    )
      fail(
        mode === 'history'
          ? 'INVALID_STORED_ANALYSIS'
          : 'INVALID_ANALYSIS_RESULT',
      );
    throw error;
  }
}
function sqliteFile(root: string, name: string): string {
  for (const suffix of ['', '-wal', '-shm', '-journal']) {
    const path = libraryPath(root, name + suffix);
    try {
      if (lstatSync(path).nlink !== 1) fail('UNSAFE_LIBRARY_PATH');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }
  return libraryPath(root, name);
}
export type LibraryWriter = {
  putAnalysisResult(value: any): void;
  putFixtureAnalysisResult(
    value: any,
    operation: FixtureOperation,
    context: AnalysisContext,
  ): void;
  putPaper(value: Paper): void;
  putBibliographicRecord(value: BibliographicRecord): void;
  putJob(value: Job): void;
  putGuardedJob(value: Job, lease: JobLease): void;
  putNote(value: UserNote): void;
  putLibrarySettings(value: LibrarySettings): void;
  appendMetadataRevision(value: MetadataRevision): void;
};
export type DocumentImport = {
  paper: Paper;
  version: DocumentVersion;
  content: BlobSource;
  bibliography?: BibliographicRecord;
  job?: Job;
  selectVersion?: boolean;
  expectedPaperSnapshot?: string;
  jobLease?: JobLease;
  mapJob?: (value: Job) => Job;
};
export type ParseImport = {
  candidate: ParseCandidate;
  createdAt: string;
  job?: Job;
  signal?: AbortSignal;
  jobLease?: JobLease;
  mapJob?: (value: Job) => Job;
};
export type PublishedParse = {
  artifact: ParseArtifact;
  blocks: EvidenceBlock[];
  duplicate: boolean;
};
// Host owns this service; no raw SQLite handle/SQL or library path is given to UI/Pi workers.
// The separate SQLite mutex uses OS-managed file locks, including automatic crash release.
// It is coordination, not protection against another same-user program ignoring this service.
export async function openLibrary(
  input: string,
  operation?: FixtureOperation,
  fixtureStorage = false,
): Promise<LibraryDatabase> {
  if (
    (operation !== undefined || fixtureStorage) &&
    !isFixtureOperation(operation)
  )
    fail('INVALID_ANALYSIS_RESULT');
  const root = libraryRoot(input);
  if (operation) {
    try {
      lstatSync(sqliteFile(root, 'library.sqlite'));
      fail('INVALID_ANALYSIS_RESULT');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }
  let mutex: DatabaseSync | undefined, db: DatabaseSync | undefined;
  try {
    const mutexPath = sqliteFile(root, '.host-writer.sqlite');
    mutex = new DatabaseSync(mutexPath, { allowExtension: false });
    try {
      mutex.exec('PRAGMA busy_timeout=0; BEGIN EXCLUSIVE');
    } catch {
      return fail('LIBRARY_BUSY');
    }
    const file = sqliteFile(root, 'library.sqlite');
    db = new DatabaseSync(file, {
      allowExtension: false,
      enableForeignKeyConstraints: true,
    });
    // Reject foreign/future schemas before changing journal mode or database content.
    checkCompatibility(db, packagedMigrations());
    db.exec(
      'PRAGMA foreign_keys=ON; PRAGMA trusted_schema=OFF; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=1000',
    );
    await migrateDatabase(db, root);
    if (
      db.prepare('PRAGMA integrity_check').get()!.integrity_check !== 'ok' ||
      db.prepare('PRAGMA foreign_key_check').all().length
    )
      fail('DATABASE_INTEGRITY_FAILED');
    return new LibraryDatabase(
      db,
      mutex,
      new BlobStore(root),
      operation,
      fixtureStorage,
    );
  } catch (error) {
    db?.close();
    try {
      if (mutex?.isTransaction) mutex.exec('ROLLBACK');
      mutex?.close();
    } catch {}
    throw error;
  }
}
export class LibraryDatabase {
  readonly #db: DatabaseSync;
  readonly #mutex: DatabaseSync | null;
  readonly #blobs: BlobStore | null;
  get blobs(): BlobStore {
    this.#open();
    return this.#blobs ?? fail('INVALID_LIBRARY_OPERATION');
  }
  #closed = false;
  #rollbackUnconfirmed = false;
  #writing = false;
  #operations = 0;
  readonly #fixtureOperation?: FixtureOperation;
  readonly #fixtureStorage: boolean;
  // Construction requires host handles; openLibrary is the normal entry point.
  constructor(
    db: DatabaseSync,
    mutex: DatabaseSync | null,
    blobs: BlobStore | null,
    operation?: FixtureOperation,
    fixtureStorage = false,
  ) {
    this.#fixtureOperation = operation;
    this.#fixtureStorage = fixtureStorage;
    this.#db = db;
    this.#mutex = mutex;
    this.#blobs = blobs;
    db.function('pov_library_fold', { deterministic: true }, (value) =>
      typeof value === 'string' ? searchFold(value) : '',
    );
  }
  #open(): void {
    if (this.#closed || this.#rollbackUnconfirmed) fail('LIBRARY_CLOSED');
  }
  assertImportAllowed(): void {
    this.#open();
    if (this.#writing) fail('NESTED_TRANSACTION');
  }
  findPapersByDoi(doi: string): Paper[] {
    this.#open();
    let identity: string;
    try {
      identity = normalizeDoi(doi);
    } catch {
      return fail('INVALID_DOI');
    }
    // Derive identity from the existing raw column without a migration, rewrite,
    // implicit merge, or SQLite's ASCII-only lower(). Unknown legacy text has no
    // known DOI identity. Return every equivalent row so callers reject ambiguity.
    return this.#db
      .prepare('SELECT id,doi FROM papers WHERE doi IS NOT NULL ORDER BY id')
      .all()
      .filter((row) => sameDoi(row.doi, identity))
      .map((row) => this.getPaper(String(row.id))!);
  }
  paperImportFingerprint(id: string): string {
    const p = this.getPaper(id);
    if (!p) return fail('PAPER_NOT_FOUND');
    const bibliography = p.bibliographicRecordId
      ? this.getBibliographicRecord(p.bibliographicRecordId)
      : null;
    return createHash('sha256')
      .update(
        JSON.stringify({
          id: p.id,
          doi: p.doi,
          bibliographicRecordId: p.bibliographicRecordId,
          selectedDocumentVersionId: p.selectedDocumentVersionId,
          bibliography,
        }),
      )
      .digest('hex');
  }
  findDocumentByHash(sha256: string): DocumentVersion | null {
    this.#open();
    if (!/^[a-f0-9]{64}$/.test(sha256)) fail('INVALID_BLOB_HASH');
    const row = this.#db
      .prepare('SELECT id FROM document_versions WHERE pdf_sha256=?')
      .get(sha256);
    return row ? this.getDocumentVersion(String(row.id)) : null;
  }
  close(): void {
    if (this.#closed) return;
    if (this.#writing || this.#operations) fail('LIBRARY_BUSY');
    this.#db.close();
    this.#mutex?.exec('ROLLBACK');
    this.#mutex?.close();
    this.#closed = true;
  }
  integrityCheck(): boolean {
    this.#open();
    return (
      this.#db.prepare('PRAGMA integrity_check').get()!.integrity_check ===
        'ok' && !this.#db.prepare('PRAGMA foreign_key_check').all().length
    );
  }
  #get(table: string, id: string): unknown {
    this.#open();
    if (!validId(id)) fail('INVALID_ID');
    // table is selected only by the fixed methods below, never supplied by external callers.
    const row = this.#db
      .prepare(`SELECT body FROM ${table} WHERE id=?`)
      .get(id);
    return row ? JSON.parse(String(row.body)) : null;
  }
  async withOperation<T>(action: () => Promise<T>): Promise<T> {
    this.assertImportAllowed();
    if (typeof action !== 'function') fail('INVALID_LIBRARY_OPERATION');
    this.#operations++;
    try {
      return await action();
    } finally {
      this.#operations--;
    }
  }
  getParseArtifact(id: string): ParseArtifact | null {
    this.#open();
    if (!validId(id)) fail('INVALID_ID');
    const row = this.#db
      .prepare('SELECT * FROM parse_artifacts WHERE id=?')
      .get(id);
    if (!row) return null;
    const value = JSON.parse(String(row.body)) as ParseArtifact;
    if (
      !validateParseArtifact(value) ||
      value.id !== id ||
      value.documentVersionId !== row.document_version_id ||
      value.objectSha256 !== row.object_sha256 ||
      value.parserVersion !== row.parser_version
    )
      fail('INVALID_STORED_RECORD');
    const source = this.getDocumentVersion(value.documentVersionId);
    if (
      !source ||
      source.pdfSha256 !== value.pdfSha256 ||
      (source.pageCount !== null && source.pageCount !== value.pageCount)
    )
      fail('INVALID_STORED_RECORD');
    return value;
  }
  listParseArtifacts(documentVersionId: string): ParseArtifact[] {
    this.#open();
    if (!validId(documentVersionId)) fail('INVALID_ID');
    return this.#db
      .prepare(
        "SELECT id FROM parse_artifacts WHERE document_version_id=? ORDER BY json_extract(body,'$.createdAt'),id",
      )
      .all(documentVersionId)
      .map((row) => this.getParseArtifact(String(row.id))!);
  }
  #evidence(
    row: Record<string, unknown>,
    parent: ParseArtifact,
  ): EvidenceBlock {
    const value = JSON.parse(String(row.body)) as EvidenceBlock;
    if (
      !validateEvidenceBlock(value) ||
      value.id !== row.id ||
      value.parseArtifactId !== row.parse_artifact_id ||
      value.documentVersionId !== row.document_version_id ||
      value.pageIndex !== Number(row.page_index) ||
      value.coordinateQuality !== row.quality ||
      value.parseArtifactId !== parent.id ||
      value.documentVersionId !== parent.documentVersionId ||
      value.pdfSha256 !== parent.pdfSha256 ||
      value.parserVersion !== parent.parserVersion ||
      value.configVersion !== parent.configVersion ||
      value.configSha256 !== parent.configSha256 ||
      value.pageIndex >= parent.pageCount ||
      value.blockIndex >= parent.pages[value.pageIndex]!.blockCount ||
      value.sourceItemIndex >= parent.pages[value.pageIndex]!.sourceItemCount
    )
      fail('INVALID_STORED_RECORD');
    return value;
  }
  getEvidenceBlock(id: string): EvidenceBlock | null {
    this.#open();
    if (!validId(id)) fail('INVALID_ID');
    const row = this.#db
      .prepare('SELECT * FROM evidence_blocks WHERE id=?')
      .get(id);
    if (!row) return null;
    const parent = this.getParseArtifact(String(row.parse_artifact_id));
    if (!parent) return fail('INVALID_STORED_RECORD');
    return this.#evidence(row, parent);
  }
  listEvidenceBlocks(parseArtifactId: string): EvidenceBlock[] {
    this.#open();
    if (!validId(parseArtifactId)) fail('INVALID_ID');
    const parent = this.getParseArtifact(parseArtifactId);
    if (!parent) return [];
    const blocks = this.#db
      .prepare(
        "SELECT * FROM evidence_blocks WHERE parse_artifact_id=? ORDER BY page_index,json_extract(body,'$.blockIndex'),id",
      )
      .all(parseArtifactId)
      .map((row) => this.#evidence(row, parent));
    const counts = new Map<number, number>();
    for (const block of blocks) {
      const order = counts.get(block.pageIndex) ?? 0;
      if (block.blockIndex !== order) fail('INVALID_STORED_RECORD');
      counts.set(block.pageIndex, order + 1);
    }
    if (
      blocks.length !== parent.blockCount ||
      parent.pages.some((p) => (counts.get(p.pageIndex) ?? 0) !== p.blockCount)
    )
      fail('INVALID_STORED_RECORD');
    return blocks;
  }
  async publishParse(input: ParseImport): Promise<PublishedParse> {
    this.assertImportAllowed();
    if (!input) return fail('INVALID_PARSE_RESULT');
    if (input.signal?.aborted) return fail('PARSE_CANCELLED');
    if (input.jobLease) this.assertJobLease(input.jobLease);
    let publication;
    try {
      publication = createParsePublication(input.candidate, input.createdAt);
    } catch (error) {
      return fail(
        error instanceof ParseContractError
          ? error.code
          : 'INVALID_PARSE_RESULT',
      );
    }
    const { artifact, blocks, content } = publication,
      source = this.getDocumentVersion(artifact.documentVersionId),
      signal = input.signal;
    if (!source) return fail('DOCUMENT_VERSION_NOT_FOUND');
    if (
      source.pdfSha256 !== artifact.pdfSha256 ||
      (source.pageCount !== null && source.pageCount !== artifact.pageCount)
    )
      return fail('PARSE_SOURCE_MISMATCH');
    let job: Job | undefined;
    if (input.job) {
      assertJob(input.job);
      if (input.job.paperId !== source.paperId)
        return fail('RECORD_OWNER_MISMATCH');
      job = structuredClone(input.job);
    }
    const cancelled = () => {
      if (signal?.aborted) fail('PARSE_CANCELLED');
      if (input.jobLease) this.assertJobLease(input.jobLease);
    };
    this.#operations++;
    try {
      await this.blobs.verify(source.objectRef, source.byteLength);
      cancelled();
      const staged = await this.blobs.stage(
        content,
        artifact.objectSha256,
        artifact.byteLength,
      );
      if (signal?.aborted) {
        await this.blobs.discard(staged);
        return fail('PARSE_CANCELLED');
      }
      await this.blobs.commit(staged);
      cancelled();
      await this.blobs.verify(artifact.objectRef, artifact.byteLength);
      cancelled();
      this.#open();
      return this.transaction((writer) => {
        cancelled();
        const current = this.getDocumentVersion(source.id);
        if (
          !current ||
          current.pdfSha256 !== source.pdfSha256 ||
          current.objectRef !== source.objectRef ||
          current.byteLength !== source.byteLength ||
          current.paperId !== source.paperId ||
          (current.pageCount !== null &&
            current.pageCount !== artifact.pageCount)
        )
          fail('PARSE_SOURCE_MISMATCH');
        const existing = this.getParseArtifact(artifact.id);
        if (existing) {
          const oldBlocks = this.listEvidenceBlocks(existing.id);
          if (
            canonicalJson({ ...existing, createdAt: artifact.createdAt }) !==
              canonicalJson(artifact) ||
            canonicalJson(oldBlocks) !== canonicalJson(blocks)
          )
            fail('PARSE_IDENTITY_CONFLICT');
          if (job) {
            const value = input.mapJob ? input.mapJob(job) : job;
            if (input.jobLease) writer.putGuardedJob(value, input.jobLease);
            else writer.putJob(value);
          }
          return { artifact: existing, blocks: oldBlocks, duplicate: true };
        }
        this.#db
          .prepare(
            'INSERT INTO attachments(sha256,relative_path,byte_length,media_type) VALUES(?,?,?,?) ON CONFLICT(sha256) DO NOTHING',
          )
          .run(
            artifact.objectSha256,
            artifact.objectRef,
            artifact.byteLength,
            'application/vnd.pdf-of-view.parse+json',
          );
        const attachment = this.#db
          .prepare(
            'SELECT relative_path,byte_length,media_type FROM attachments WHERE sha256=?',
          )
          .get(artifact.objectSha256)!;
        if (
          attachment.relative_path !== artifact.objectRef ||
          Number(attachment.byte_length) !== artifact.byteLength ||
          attachment.media_type !== 'application/vnd.pdf-of-view.parse+json'
        )
          fail('INVALID_ATTACHMENT_RECORD');
        this.#db
          .prepare(
            'INSERT INTO parse_artifacts(id,document_version_id,object_sha256,parser_version,body) VALUES(?,?,?,?,?)',
          )
          .run(
            artifact.id,
            artifact.documentVersionId,
            artifact.objectSha256,
            artifact.parserVersion,
            JSON.stringify(artifact),
          );
        const insert = this.#db.prepare(
          'INSERT INTO evidence_blocks(id,parse_artifact_id,document_version_id,page_index,quality,body) VALUES(?,?,?,?,?,?)',
        );
        for (const block of blocks)
          insert.run(
            block.id,
            block.parseArtifactId,
            block.documentVersionId,
            block.pageIndex,
            block.coordinateQuality,
            JSON.stringify(block),
          );
        if (job) {
          const value = input.mapJob ? input.mapJob(job) : job;
          if (input.jobLease) writer.putGuardedJob(value, input.jobLease);
          else writer.putJob(value);
        }
        return { artifact, blocks, duplicate: false };
      });
    } finally {
      this.#operations--;
    }
  }
  getPaper(id: string): Paper | null {
    const v = this.#get('papers', id);
    if (v !== null && !validatePaper(v)) fail('INVALID_STORED_RECORD');
    return v as Paper | null;
  }
  getDocumentVersion(id: string): DocumentVersion | null {
    const v = this.#get('document_versions', id);
    if (v !== null && !validateDocumentVersion(v))
      fail('INVALID_STORED_RECORD');
    return v as DocumentVersion | null;
  }
  getBibliographicRecord(id: string): BibliographicRecord | null {
    const v = this.#get('bibliographic_records', id);
    if (v !== null) assertBibliography(v);
    return v as BibliographicRecord | null;
  }
  assertJobLease(lease: JobLease): void {
    validateJobLease(this.getJob(lease.jobId), lease);
  }
  getJobByIdempotencyKey(key: string): Job | null {
    this.#open();
    if (typeof key !== 'string' || !/^[A-Za-z0-9._:-]{1,128}$/.test(key))
      fail('INVALID_JOB');
    const row = this.#db
      .prepare('SELECT body FROM jobs WHERE idempotency_key=?')
      .get(key);
    if (!row) return null;
    const job = JSON.parse(String(row.body)) as Job;
    assertJob(job);
    return job;
  }
  listPendingJobs(limit = 128): Job[] {
    this.#open();
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 256)
      fail('INVALID_JOB_LIMIT');
    return this.#db
      .prepare(
        "SELECT body FROM jobs WHERE status IN ('queued','running') ORDER BY id LIMIT ?",
      )
      .all(limit)
      .map((row) => {
        const job = JSON.parse(String(row.body)) as Job;
        assertJob(job);
        return job;
      });
  }
  interruptPendingJobs(): number {
    let count = 0;
    for (;;) {
      const pending = this.listPendingJobs();
      if (!pending.length) return count;
      this.transaction((w) => {
        for (const job of pending) {
          const c = jobCheckpoint(job),
            managed = c?.kind === 'ipc';
          w.putJob({
            ...job,
            status: 'interrupted',
            failureCode: 'PROCESS_RESTARTED',
            checkpoint: managed
              ? {
                  ...c,
                  state: 'interrupted',
                  sequence: Number(c?.sequence ?? 0) + 1,
                  attemptToken: null,
                  updatedAt: new Date().toISOString(),
                }
              : job.checkpoint,
          });
          count++;
        }
      });
    }
  }
  getJob(id: string): Job | null {
    const v = this.#get('jobs', id) as Job | null;
    if (v !== null) assertJob(v);
    return v;
  }
  getNote(id: string): UserNote | null {
    const v = this.#get('user_notes', id) as UserNote | null;
    if (v !== null) assertNote(v);
    return v;
  }
  #ownedRows(table: string, paperId: string): unknown[] {
    this.#open();
    if (!validId(paperId)) fail('INVALID_ID');
    return this.#db
      .prepare('SELECT body FROM ' + table + ' WHERE paper_id=? ORDER BY rowid')
      .all(paperId)
      .map((row) => JSON.parse(String(row.body)));
  }
  *iterateBibliographicRecords(
    paperId: string,
  ): IterableIterator<BibliographicRecord> {
    this.#open();
    if (!validId(paperId)) fail('INVALID_ID');
    const rows = this.#db
      .prepare(
        'SELECT id,body FROM bibliographic_records WHERE paper_id=? ORDER BY rowid',
      )
      .iterate(paperId);
    let exhausted = false,
      failed = false;
    try {
      for (;;) {
        // A suspended generator may outlive an otherwise usable handle.
        this.#open();
        const next = rows.next();
        if (next.done) {
          exhausted = true;
          return;
        }
        const row = next.value;
        const value: unknown = JSON.parse(String(row.body));
        assertBibliography(value);
        if (value.paperId !== paperId || value.id !== row.id)
          fail('INVALID_STORED_RECORD');
        yield value;
      }
    } catch (error) {
      failed = true;
      throw error;
    } finally {
      if (!exhausted) {
        try {
          rows.return?.();
        } catch (error) {
          // As with IteratorClose, release cannot replace the first error.
          if (!failed) throw error;
        }
      }
    }
  }
  listBibliographicRecords(paperId: string): BibliographicRecord[] {
    return [...this.iterateBibliographicRecords(paperId)];
  }
  listDocumentVersions(paperId: string): DocumentVersion[] {
    return this.#ownedRows('document_versions', paperId).map((value) => {
      if (!validateDocumentVersion(value) || value.paperId !== paperId)
        return fail('INVALID_STORED_RECORD');
      return value;
    });
  }
  getLatestJob(paperId: string): Job | null {
    this.#open();
    if (!validId(paperId)) fail('INVALID_ID');
    const row = this.#db
      .prepare(
        'SELECT id FROM jobs WHERE paper_id=? ORDER BY rowid DESC LIMIT 1',
      )
      .get(paperId);
    const job = row ? this.getJob(String(row.id)) : null;
    if (job && job.paperId !== paperId) fail('INVALID_STORED_RECORD');
    return job;
  }
  getLibrarySettings(paperId: string): LibrarySettings {
    this.#open();
    if (!validId(paperId)) fail('INVALID_ID');
    const row = this.#db
      .prepare('SELECT * FROM library_settings WHERE paper_id=?')
      .get(paperId);
    if (!row) return defaultSettings(paperId);
    const value: unknown = JSON.parse(String(row.body));
    assertLibrarySettings(value);
    if (
      value.paperId !== paperId ||
      Number(row.favorite) !== Number(value.favorite) ||
      row.deleted_at !== value.deletedAt
    )
      fail('INVALID_STORED_RECORD');
    return value;
  }
  listMetadataRevisions(paperId: string): MetadataRevision[] {
    return this.#ownedRows('library_metadata_revisions', paperId).map(
      (value) => {
        assertMetadataRevision(value);
        if (value.paperId !== paperId) fail('INVALID_STORED_RECORD');
        return value;
      },
    );
  }
  #historyContext() {
    this.#open();
    const state = this.#db
      .prepare(
        'SELECT library_id,revision FROM library_history_state WHERE singleton=1',
      )
      .get();
    if (
      !state ||
      typeof state.library_id !== 'string' ||
      !/^[a-f0-9]{32}$/.test(state.library_id) ||
      !Number.isSafeInteger(state.revision) ||
      Number(state.revision) < 0
    )
      return fail('INVALID_STORED_RECORD');
    return { libraryId: state.library_id, revision: Number(state.revision) };
  }
  queryHistoryPapers(input: unknown = {}): {
    papers: Paper[];
    nextCursor: string | null;
  } {
    const context = this.#historyContext(),
      plan = prepareHistoryQuery(input, context),
      rows = this.#db.prepare(plan.sql).all(...plan.params),
      more = rows.length > plan.pageSize;
    if (more) rows.pop();
    const papers = rows.map((row) => {
      const value: unknown = JSON.parse(String(row.body));
      if (
        !validatePaper(value) ||
        value.id !== row.id ||
        typeof row.sort_key !== 'string'
      )
        return fail('INVALID_STORED_RECORD');
      return value;
    });
    const last = rows.at(-1);
    return {
      papers,
      nextCursor:
        more && last
          ? encodeHistoryCursor(
              context,
              plan.queryHash,
              String(last.sort_key),
              String(last.id),
            )
          : null,
    };
  }
  queryClassificationCandidates(
    paperId: string,
    input: unknown = {},
  ): ClassificationCandidatePage {
    if (!this.getPaper(paperId)) return fail('PAPER_NOT_FOUND');
    const context = this.#historyContext(),
      plan = prepareCandidateQuery(paperId, input, context),
      rows = this.#db.prepare(plan.sql).all(...plan.params),
      more = rows.length > plan.pageSize;
    if (more) rows.pop();
    const items = rows.map((row) => {
      if (
        !Number.isSafeInteger(row.row_id) ||
        Number(row.row_id) < 1 ||
        !Number.isInteger(row.label_index) ||
        Number(row.label_index) < 0 ||
        Number(row.label_index) > 9999
      )
        fail('INVALID_STORED_RECORD');
      return {
        recordId: row.record_id,
        labelIndex: row.label_index,
        dimension: row.dimension,
        value: row.label_value,
        source: row.label_source,
      };
    });
    const last = rows.at(-1),
      page = {
        items,
        nextCursor:
          more && last
            ? encodeCandidateCursor(
                context,
                plan.queryHash,
                Number(last.row_id),
                Number(last.label_index),
              )
            : null,
      };
    if (!validateCandidatePage(page)) return fail('INVALID_STORED_RECORD');
    return page;
  }
  analysisLabelRecordIds(paperId: string): string[] {
    this.#open();
    if (!validId(paperId)) fail('INVALID_ID');
    return this.#db
      .prepare('SELECT id FROM analysis_runs WHERE paper_id=?')
      .all(paperId)
      .map((r) => analysisStableId('pov-analysis-labels-1', String(r.id)));
  }
  getAnalysisRun(id: string): any | null {
    return this.#readAnalysisRun(id, false);
  }
  /** Trusted offline child only: consume its existing read transaction, never open a writer or use current label heads. */
  static readOwnedFixtureAnalysisHistory(
    db: DatabaseSync,
    id: string,
  ): any | null {
    if (!db.isTransaction) fail('INVALID_STORED_ANALYSIS');
    return new LibraryDatabase(db, null, null).#readAnalysisRun(id, 'storage');
  }
  #readAnalysisRun(id: string, fixture: FixtureResultLane): any | null {
    this.#open();
    if (!validId(id)) fail('INVALID_ID');
    const row = this.#db
      .prepare('SELECT * FROM analysis_runs WHERE id=?')
      .get(id);
    if (!row) return null;
    if (
      fixture &&
      (typeof row.body !== 'string' || Buffer.byteLength(row.body) > 49152)
    )
      fail('INVALID_STORED_ANALYSIS');
    const value = JSON.parse(String(row.body));
    if (
      !(fixture
        ? validateFixtureResultStructure(value, fixture === 'storage') &&
          row.body === JSON.stringify(value)
        : validateAnalysisResultStructure(value)) ||
      value.analysisRunId !== row.id ||
      value.paperId !== row.paper_id ||
      value.documentVersionId !== row.document_version_id ||
      value.status !== row.status
    )
      fail('INVALID_STORED_ANALYSIS');
    const paper = this.getPaper(value.paperId),
      doc = this.getDocumentVersion(value.documentVersionId),
      parse = this.getParseArtifact(value.parseArtifactId);
    if (
      !paper ||
      !doc ||
      !parse ||
      doc.paperId !== paper.id ||
      doc.pdfSha256 !== value.pdfSha256 ||
      parse.documentVersionId !== doc.id ||
      parse.pdfSha256 !== value.pdfSha256
    )
      return fail('INVALID_STORED_ANALYSIS');
    if (this.getLibrarySettings(paper.id).deletedAt) fail('PAPER_DELETED');
    if (value.schemaVersion === 2 || fixture) {
      validateBoundResultV2(
        value,
        {
          paperId: paper.id,
          documentVersionId: doc.id,
          pdfSha256: doc.pdfSha256,
          artifact: parse,
          blocks: this.listEvidenceBlocks(parse.id),
          metadata: {},
        },
        'history',
        fixture,
      );
      const revision = this.#db.prepare(
        'SELECT id,card_id,parent_revision_id,source,CASE WHEN length(CAST(body AS BLOB))<=49152 THEN body END body FROM card_revisions WHERE id=? AND card_id=?',
      );
      const previousAI =
        fixture === 'storage'
          ? this.#db.prepare(
              "SELECT id FROM card_revisions WHERE card_id=? AND source='ai' AND rowid < (SELECT rowid FROM card_revisions WHERE id=?) ORDER BY rowid DESC LIMIT 1",
            )
          : null;
      const ids = new Set<string>();
      for (const section of value.sections) {
        const row = revision.get(section.revisionId, section.cardId);
        if (
          ids.has(section.revisionId) ||
          (fixture &&
            row?.parent_revision_id !==
              (previousAI?.get(section.cardId, section.revisionId)?.id ??
                null)) ||
          !matchesStoredAnalysisRevision(value, section, row)
        )
          fail('INVALID_STORED_ANALYSIS');
        ids.add(section.revisionId);
      }
    }
    for (const section of value.sections)
      for (const claim of section.claims)
        for (const cite of claim.evidence) {
          const b = this.getEvidenceBlock(cite.blockId);
          if (
            !b ||
            b.documentVersionId !== doc.id ||
            b.parseArtifactId !== parse.id ||
            b.pdfSha256 !== doc.pdfSha256 ||
            !b.text.includes(cite.quote)
          )
            fail('INVALID_STORED_ANALYSIS');
        }
    for (const section of value.sections) {
      const expected = section.claims.flatMap((c: any) =>
        c.evidence.map((e: any) => {
          const b = this.getEvidenceBlock(e.blockId)!;
          return {
            blockId: b.id,
            documentVersionId: b.documentVersionId,
            parseArtifactId: b.parseArtifactId,
            pdfSha256: b.pdfSha256,
            pageIndex: b.pageIndex,
            coordinateQuality: b.coordinateQuality,
            quoteSha256: analysisHash(e.quote),
          };
        }),
      );
      if (analysisCanonical(section.citations) !== analysisCanonical(expected))
        fail('INVALID_STORED_ANALYSIS');
    }
    return value;
  }
  findCachedAnalysis(documentVersionId: string, cacheKey: string): any | null {
    this.#open();
    if (!validId(documentVersionId) || !/^[a-f0-9]{64}$/.test(cacheKey))
      fail('INVALID_ID');
    const row = this.#db
      .prepare(
        "SELECT id FROM analysis_runs WHERE document_version_id=? AND json_extract(body,'$.cacheKey')=? ORDER BY rowid DESC LIMIT 1",
      )
      .get(documentVersionId, cacheKey);
    return row ? this.getAnalysisRun(String(row.id)) : null;
  }
  #persistAnalysis(
    value: any,
    fixture: FixtureResultLane = false,
    context?: AnalysisContext,
    onWriteFailure?: (error: unknown) => void,
  ): void {
    if (
      !(fixture
        ? validateFixtureResultStructure(value, fixture === 'storage')
        : validateAnalysisResultStructure(value))
    )
      fail('INVALID_ANALYSIS_RESULT');
    const source = snapshotAnalysisSource(this, value.documentVersionId);
    if (analysisSourceHash(source) !== value.sourceSha256)
      fail('ANALYSIS_INPUT_CHANGED');
    if (
      source.paperId !== value.paperId ||
      source.artifact.id !== value.parseArtifactId ||
      source.pdfSha256 !== value.pdfSha256
    )
      fail('INVALID_ANALYSIS_RESULT');
    if (
      fixture === 'fixed' &&
      (source.labels?.length ||
        Object.keys(source.overrides ?? {}).length ||
        this.analysisLabelRecordIds(value.paperId).length)
    )
      fail('INVALID_ANALYSIS_RESULT');
    if (
      fixture &&
      (!context ||
        context.scope !== value.scope ||
        context.sourceSha256 !== value.sourceSha256 ||
        context.cacheKey !== value.cacheKey ||
        !fixtureModelConfigMatches(value.modelRef, context.modelConfig) ||
        value.context.selectedBlockCount !== context.selectedBlocks.length ||
        value.context.indexTotal !== context.indexTotal ||
        value.context.truncated !== context.truncated)
    )
      fail('INVALID_ANALYSIS_RESULT');
    if (value.schemaVersion === 2 || fixture)
      validateBoundResultV2(value, source, 'publication', fixture);
    else {
      const modelLabels: any[] = [];
      for (const dimension of [
        'venueType',
        'articleForm',
        'researchTypes',
        'disciplines',
        'topics',
      ])
        for (const c of value.classification[dimension].candidates)
          if (c.source === 'model' && c.sourceRef === value.analysisRunId)
            modelLabels.push({
              dimension,
              rawValue: c.rawValue,
              normalizedValue: c.normalizedValue,
              evidenceBlockIds: c.evidenceBlockIds,
              missingEvidenceReason: c.missingEvidenceReason,
            });
      const candidate = {
          schemaVersion: 1,
          documentVersionId: value.documentVersionId,
          parseArtifactId: value.parseArtifactId,
          pdfSha256: value.pdfSha256,
          sections: value.sections.map((s: any) => ({
            kind: s.kind,
            claims: s.claims,
          })),
          classification: modelLabels,
        },
        checked = validateAnalysisCandidate(candidate, {
          source,
          scope: value.scope,
          schemaSha256: value.schemaSha256,
        });
      if (
        !checked.ok ||
        (checked.missingEvidence && value.validation.evidence !== 'missing') ||
        (checked.missingEvidence && value.status !== 'partial')
      )
        fail('INVALID_ANALYSIS_RESULT');
    }
    for (const section of value.sections) {
      if (
        section.cardId !==
        analysisStableId(
          'pov-card-1',
          value.paperId + ':' + value.documentVersionId + ':' + section.kind,
        )
      )
        fail('INVALID_ANALYSIS_RESULT');
      const expected = section.claims.flatMap((c: any) =>
        c.evidence.map((e: any) => {
          const b = this.getEvidenceBlock(e.blockId);
          if (!b) fail('INVALID_ANALYSIS_RESULT');
          return {
            blockId: b!.id,
            documentVersionId: b!.documentVersionId,
            parseArtifactId: b!.parseArtifactId,
            pdfSha256: b!.pdfSha256,
            pageIndex: b!.pageIndex,
            coordinateQuality: b!.coordinateQuality,
            quoteSha256: analysisHash(e.quote),
          };
        }),
      );
      if (analysisCanonical(expected) !== analysisCanonical(section.citations))
        fail('INVALID_ANALYSIS_RESULT');
    }
    if (
      this.#db
        .prepare('SELECT id FROM analysis_runs WHERE id=?')
        .get(value.analysisRunId)
    )
      fail('ANALYSIS_RUN_IMMUTABLE');
    const write = (sql: string, ...args: SQLInputValue[]) => {
      try {
        this.#db.prepare(sql).run(...args);
      } catch (error) {
        onWriteFailure?.(error);
        throw error;
      }
    };
    write(
      'INSERT INTO analysis_runs(id,paper_id,document_version_id,status,body) VALUES(?,?,?,?,?)',
      value.analysisRunId,
      value.paperId,
      value.documentVersionId,
      value.status,
      JSON.stringify(value),
    );
    for (const section of value.sections) {
      const sectionId = analysisStableId(
          'pov-section-1',
          value.paperId + ':' + value.documentVersionId + ':' + section.kind,
        ),
        sectionBody = {
          id: sectionId,
          paperId: value.paperId,
          documentVersionId: value.documentVersionId,
          analysisRunId: value.analysisRunId,
          kind: section.kind,
        };
      const oldSection = this.#db
        .prepare('SELECT paper_id,kind FROM sections WHERE id=?')
        .get(sectionId);
      if (
        oldSection &&
        (oldSection.paper_id !== value.paperId ||
          oldSection.kind !== section.kind)
      )
        fail('RECORD_OWNER_MISMATCH');
      write(
        'INSERT INTO sections(id,paper_id,analysis_run_id,kind,body) VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET analysis_run_id=excluded.analysis_run_id,body=excluded.body',
        sectionId,
        value.paperId,
        value.analysisRunId,
        section.kind,
        JSON.stringify(sectionBody),
      );
      const old = this.#db
        .prepare('SELECT * FROM cards WHERE id=?')
        .get(section.cardId);
      if (old && old.section_id !== sectionId) fail('RECORD_OWNER_MISMATCH');
      const parent = this.#db
        .prepare(
          "SELECT id FROM card_revisions WHERE card_id=? AND source='ai' ORDER BY rowid DESC LIMIT 1",
        )
        .get(section.cardId);
      if (fixture === 'fixed' && (parent || old || oldSection))
        fail('INVALID_ANALYSIS_RESULT');
      const current = old?.current_revision_id
        ? this.#db
            .prepare(
              'SELECT source FROM card_revisions WHERE id=? AND card_id=?',
            )
            .get(old.current_revision_id, section.cardId)
        : null;
      const visible =
          current?.source === 'human'
            ? String(old!.current_revision_id)
            : section.revisionId,
        card = {
          id: section.cardId,
          sectionId,
          currentRevisionId: visible,
          documentVersionId: value.documentVersionId,
        };
      write(
        'INSERT INTO cards(id,section_id,current_revision_id,body) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET current_revision_id=excluded.current_revision_id,body=excluded.body',
        section.cardId,
        sectionId,
        visible,
        JSON.stringify(card),
      );
      const revision = {
        schemaVersion: 1,
        id: section.revisionId,
        cardId: section.cardId,
        parentRevisionId: parent?.id ?? null,
        source: 'ai',
        analysisRunId: value.analysisRunId,
        content: section,
        validation: value.validation,
        createdAt: value.createdAt,
      };
      write(
        'INSERT INTO card_revisions(id,card_id,parent_revision_id,source,body) VALUES(?,?,?,?,?)',
        section.revisionId,
        section.cardId,
        parent?.id ?? null,
        'ai',
        JSON.stringify(revision),
      );
    }
    const map: Record<string, string> = {
        venueType: 'publicationVenue',
        articleForm: 'articleForm',
        researchTypes: 'researchNature',
        disciplines: 'subject',
        topics: 'subject',
      },
      rawLabels: any[] = [];
    for (const [dimension, legacy] of Object.entries(map))
      for (const c of value.classification[dimension].candidates)
        if (c.source === 'model' && c.sourceRef === value.analysisRunId)
          rawLabels.push({
            dimension: legacy,
            value: c.normalizedValue,
            source: 'model:' + value.analysisRunId,
          });
    if (rawLabels.length) {
      const b: BibliographicRecord = {
        id: analysisStableId('pov-analysis-labels-1', value.analysisRunId),
        paperId: value.paperId,
        documentVersionId: value.documentVersionId,
        title: null,
        authors: [],
        publicationDates: [],
        affiliations: [],
        authorAffiliationLinks: [],
        firstAffiliationId: null,
        rawLabels,
        fieldSources: {},
        manualRevision: false,
      };
      assertBibliography(b);
      write(
        'INSERT INTO bibliographic_records(id,paper_id,document_version_id,body) VALUES(?,?,?,?)',
        b.id,
        b.paperId,
        b.documentVersionId,
        JSON.stringify(b),
      );
    }
  }
  transaction<T>(
    action: (writer: LibraryWriter) => T,
    fixturePublication?: FixtureOperation,
  ): T {
    this.#open();
    if (this.#writing) fail('NESTED_TRANSACTION');
    if (
      fixturePublication !== undefined &&
      (!isFixtureOperation(fixturePublication) ||
        fixturePublication !== this.#fixtureOperation)
    )
      fail('INVALID_ANALYSIS_RESULT');
    this.#writing = true;
    let active = true,
      began = false;
    let fixtureWrite: FixtureOperation | undefined;
    let nativeWriteFailure:
      | { operation: FixtureOperation; error: Error; stillActive: boolean }
      | undefined;
    let writerRefusal:
      | {
          operation: FixtureOperation;
          error: StorageError;
          stage: FixtureWriterResultRefusal;
        }
      | undefined;
    let commitAttempted = false;
    const guard = () => {
      if (!active) fail('WRITE_SCOPE_CLOSED');
      this.#open();
    };
    const stableOwner = (
      table: string,
      id: string,
      fields: Record<string, string | null>,
    ) => {
      const row = this.#db.prepare(`SELECT * FROM ${table} WHERE id=?`).get(id);
      if (
        row &&
        Object.entries(fields).some(([key, value]) => row[key] !== value)
      )
        fail('RECORD_OWNER_MISMATCH');
    };
    const writer: LibraryWriter = Object.freeze({
      putAnalysisResult: (value: any) => {
        guard();
        this.#persistAnalysis(value);
      },
      putFixtureAnalysisResult: (
        value: any,
        operation: FixtureOperation,
        context: AnalysisContext,
      ) => {
        guard();
        if (
          !isFixtureOperation(operation) ||
          operation !== this.#fixtureOperation
        )
          fail('INVALID_ANALYSIS_RESULT');
        const active = () => {
          const at = operation.now();
          if (at >= operation.deadlineAtMs) fail('B09_ANALYSIS_AUTH_EXPIRED');
          if (at >= value.attemptLedger.deadlineAtMs) fail('ANALYSIS_TIMEOUT');
        };
        const lane = this.#fixtureStorage ? 'storage' : 'fixed';
        const inTransaction = this.#db.isTransaction;
        if (inTransaction) fixtureWrite = operation;
        try {
          this.#persistAnalysis(value, lane, context, (error) => {
            // Only the actual write statements can supply this observation,
            // not source reads, domain checks, COMMIT, or cleanup.
            if (
              inTransaction &&
              operation === fixturePublication &&
              error instanceof Error &&
              'code' in error &&
              error.code === 'ERR_SQLITE_ERROR' &&
              'errcode' in error &&
              Number.isInteger(error.errcode)
            )
              nativeWriteFailure = {
                operation,
                error,
                stillActive: this.#db.isTransaction,
              };
          });
        } catch (error) {
          if (
            inTransaction &&
            this.#db.isTransaction &&
            error instanceof StorageError &&
            error.code === 'INVALID_ANALYSIS_RESULT'
          )
            writerRefusal = { operation, error, stage: 'write_refused' };
          throw error;
        }
        active();
        try {
          if (!this.#readAnalysisRun(value.analysisRunId, lane))
            fail('INVALID_STORED_ANALYSIS');
        } catch (error) {
          if (
            inTransaction &&
            this.#db.isTransaction &&
            error instanceof StorageError &&
            error.code === 'INVALID_STORED_ANALYSIS'
          )
            writerRefusal = { operation, error, stage: 'reread_refused' };
          throw error;
        }
        active();
      },
      putLibrarySettings: (v: LibrarySettings) => {
        guard();
        assertLibrarySettings(v);
        this.#db
          .prepare(
            'INSERT INTO library_settings(paper_id,favorite,deleted_at,body) VALUES(?,?,?,?) ON CONFLICT(paper_id) DO UPDATE SET favorite=excluded.favorite,deleted_at=excluded.deleted_at,body=excluded.body',
          )
          .run(v.paperId, Number(v.favorite), v.deletedAt, JSON.stringify(v));
      },
      appendMetadataRevision: (v: MetadataRevision) => {
        guard();
        assertMetadataRevision(v);
        const before = v.beforeRecordId
            ? this.getBibliographicRecord(v.beforeRecordId)
            : null,
          after = this.getBibliographicRecord(v.afterRecordId);
        if (
          (v.beforeRecordId && (!before || before.paperId !== v.paperId)) ||
          !after ||
          after.paperId !== v.paperId ||
          !after.manualRevision
        )
          fail('INVALID_METADATA_REVISION');
        this.#db
          .prepare(
            'INSERT INTO library_metadata_revisions(id,paper_id,before_record_id,after_record_id,body) VALUES(?,?,?,?,?)',
          )
          .run(
            v.id,
            v.paperId,
            v.beforeRecordId,
            v.afterRecordId,
            JSON.stringify(v),
          );
      },
      putPaper: (v: Paper) => {
        guard();
        if (!validatePaper(v)) fail('INVALID_PAPER');
        this.#db
          .prepare(
            'INSERT INTO papers(id,doi,normalized_title,selected_document_version_id,bibliographic_record_id,body) VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET doi=excluded.doi,normalized_title=excluded.normalized_title,selected_document_version_id=excluded.selected_document_version_id,bibliographic_record_id=excluded.bibliographic_record_id,body=excluded.body',
          )
          .run(
            v.id,
            v.doi,
            v.normalizedTitle,
            v.selectedDocumentVersionId,
            v.bibliographicRecordId,
            JSON.stringify(v),
          );
      },
      putBibliographicRecord: (v: BibliographicRecord) => {
        guard();
        assertBibliography(v);
        stableOwner('bibliographic_records', v.id, {
          paper_id: v.paperId,
          document_version_id: v.documentVersionId,
        });
        this.#db
          .prepare(
            'INSERT INTO bibliographic_records(id,paper_id,document_version_id,body) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body',
          )
          .run(v.id, v.paperId, v.documentVersionId, JSON.stringify(v));
      },
      putJob: (v: Job) => {
        guard();
        assertJob(v);
        stableOwner('jobs', v.id, {
          paper_id: v.paperId,
          idempotency_key: v.idempotencyKey,
        });
        this.#db
          .prepare(
            'INSERT INTO jobs(id,paper_id,status,idempotency_key,body) VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET status=excluded.status,body=excluded.body',
          )
          .run(v.id, v.paperId, v.status, v.idempotencyKey, JSON.stringify(v));
      },
      putGuardedJob: (v: Job, lease: JobLease) => {
        guard();
        assertJob(v);
        this.assertJobLease(lease);
        const old = this.getJob(lease.jobId)!;
        if (
          v.id !== old.id ||
          v.idempotencyKey !== old.idempotencyKey ||
          (old.paperId !== null && old.paperId !== v.paperId)
        )
          fail('RECORD_OWNER_MISMATCH');
        this.#db
          .prepare('UPDATE jobs SET paper_id=?,status=?,body=? WHERE id=?')
          .run(v.paperId, v.status, JSON.stringify(v), v.id);
      },
      putNote: (v: UserNote) => {
        guard();
        assertNote(v);
        stableOwner('user_notes', v.id, { paper_id: v.paperId });
        this.#db
          .prepare(
            'INSERT INTO user_notes(id,paper_id,body) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body',
          )
          .run(v.id, v.paperId, JSON.stringify(v));
      },
    });
    try {
      this.#db.exec('BEGIN IMMEDIATE');
      began = true;
      const result = action(writer);
      if (result && typeof (result as { then?: unknown }).then === 'function') {
        Promise.resolve(result).catch(() => {});
        fail('ASYNC_TRANSACTION');
      }
      commitAttempted = true;
      this.#db.exec('COMMIT');
      return result;
    } catch (error) {
      const failure =
        error instanceof StorageError
          ? error
          : new StorageError('STORAGE_TRANSACTION_FAILED');
      const hadTransaction = this.#db.isTransaction;
      let cleanup: TransactionCleanup | null = null;
      if (hadTransaction) {
        cleanup = 'unconfirmed';
        try {
          this.#db.exec('ROLLBACK');
          if (!this.#db.isTransaction) cleanup = 'rolled_back';
        } catch {
          // Keep the first failure. Do not retry or re-use a connection
          // with unverified transaction state; close() remains available.
        }
        if (cleanup === 'unconfirmed') this.#rollbackUnconfirmed = true;
      }
      const operation = fixtureWrite ?? fixturePublication;
      if (operation) {
        const writeFailure =
          began &&
          !commitAttempted &&
          failure !== error &&
          nativeWriteFailure &&
          nativeWriteFailure.operation === operation &&
          nativeWriteFailure.error === error
            ? nativeWriteFailure
            : null;
        const refusal =
          began &&
          !commitAttempted &&
          hadTransaction &&
          writerRefusal?.operation === operation &&
          writerRefusal.error === error
            ? writerRefusal.stage
            : null;
        let phase: FixtureTransactionFailure | null = null;
        if (failure !== error) {
          if (fixturePublication && !began && !hadTransaction)
            phase = 'begin_failed';
          else if (fixtureWrite && cleanup === 'rolled_back')
            phase = 'rolled_back';
          else if (writeFailure && !writeFailure.stillActive && !hadTransaction)
            phase = 'ended_during_write';
        }
        if (phase || writeFailure || refusal || cleanup)
          fixtureTransactionFailures.set(failure, {
            operation,
            phase,
            nativeWrite: writeFailure !== null,
            refusal,
            cleanup,
          });
      }
      throw failure;
    } finally {
      active = false;
      this.#writing = false;
    }
  }
  async importDocument(
    input: DocumentImport,
  ): Promise<{ paper: Paper; version: DocumentVersion; duplicate: boolean }> {
    // Shared ingress guard also protects service-level imports before network/file I/O.
    this.assertImportAllowed();
    if (
      !input ||
      !validatePaper(input.paper) ||
      !validateDocumentVersion(input.version) ||
      input.paper.id !== input.version.paperId
    )
      fail('INVALID_DOCUMENT_IMPORT');
    if (input.bibliography) {
      assertBibliography(input.bibliography);
      if (
        input.bibliography.paperId !== input.paper.id ||
        (input.bibliography.documentVersionId !== null &&
          input.bibliography.documentVersionId !== input.version.id)
      )
        fail('INVALID_DOCUMENT_IMPORT');
    }
    if (input.job) {
      assertJob(input.job);
      if (input.job.paperId !== input.paper.id) fail('INVALID_DOCUMENT_IMPORT');
    }
    if (
      input.selectVersion !== undefined &&
      typeof input.selectVersion !== 'boolean'
    )
      fail('INVALID_DOCUMENT_IMPORT');
    if (
      input.expectedPaperSnapshot !== undefined &&
      !/^[a-f0-9]{64}$/.test(input.expectedPaperSnapshot)
    )
      fail('INVALID_DOCUMENT_IMPORT');
    const p = structuredClone(input.paper),
      v = structuredClone(input.version),
      bibliography = input.bibliography
        ? structuredClone(input.bibliography)
        : undefined,
      job = input.job ? structuredClone(input.job) : undefined,
      selectVersion = input.selectVersion === true,
      expectedPaperSnapshot = input.expectedPaperSnapshot;
    if (input.jobLease) this.assertJobLease(input.jobLease);
    this.#operations++;
    try {
      const staged = await this.blobs.stage(
        input.content,
        v.pdfSha256,
        v.byteLength,
      );
      await this.blobs.commit(staged);
      await this.blobs.verify(v.objectRef, v.byteLength);
      this.#open();
      return this.transaction((writer) => {
        if (input.jobLease) this.assertJobLease(input.jobLease);
        if (
          expectedPaperSnapshot !== undefined &&
          this.paperImportFingerprint(p.id) !== expectedPaperSnapshot
        )
          fail('IMPORT_METADATA_CHANGED');
        const old = this.#db
          .prepare(
            'SELECT id,paper_id FROM document_versions WHERE pdf_sha256=?',
          )
          .get(v.pdfSha256);
        if (old) {
          // Domain import callers with atomic records must reconcile an existing
          // document first, rather than persist a job pointing at the unused new ID.
          if (bibliography || job) fail('DOCUMENT_ALREADY_IMPORTED');
          return {
            paper: this.getPaper(String(old.paper_id))!,
            version: this.getDocumentVersion(String(old.id))!,
            duplicate: true,
          };
        }
        const existing = this.getPaper(p.id);
        if (!existing) writer.putPaper(p);
        this.#db
          .prepare(
            'INSERT INTO attachments(sha256,relative_path,byte_length,media_type) VALUES(?,?,?,?) ON CONFLICT(sha256) DO NOTHING',
          )
          .run(v.pdfSha256, v.objectRef, v.byteLength, 'application/pdf');
        const attachment = this.#db
          .prepare(
            'SELECT relative_path,byte_length FROM attachments WHERE sha256=?',
          )
          .get(v.pdfSha256)!;
        if (
          attachment.relative_path !== v.objectRef ||
          Number(attachment.byte_length) !== v.byteLength
        )
          fail('INVALID_ATTACHMENT_RECORD');
        this.#db
          .prepare(
            'INSERT INTO document_versions(id,paper_id,pdf_sha256,body) VALUES(?,?,?,?)',
          )
          .run(v.id, p.id, v.pdfSha256, JSON.stringify(v));
        // Optional records are host-validated and committed in the same transaction.
        // Never replace a chosen bibliography or an existing selected version implicitly.
        let resultPaper = existing ?? p;
        if (bibliography) {
          if (
            existing?.bibliographicRecordId &&
            existing.bibliographicRecordId !== bibliography.id
          )
            fail('IMPORT_METADATA_CONFLICT');
          writer.putBibliographicRecord(bibliography);
          resultPaper = {
            ...resultPaper,
            bibliographicRecordId: bibliography.id,
          };
        }
        if (selectVersion && resultPaper.selectedDocumentVersionId === null)
          resultPaper = { ...resultPaper, selectedDocumentVersionId: v.id };
        if (resultPaper !== existing && resultPaper !== p)
          writer.putPaper(resultPaper);
        if (job) {
          const value = input.mapJob ? input.mapJob(job) : job;
          if (input.jobLease) writer.putGuardedJob(value, input.jobLease);
          else writer.putJob(value);
        }
        return { paper: resultPaper, version: v, duplicate: false };
      });
    } finally {
      this.#operations--;
    }
  }
}
