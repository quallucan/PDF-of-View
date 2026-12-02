import type { JobExecution } from '../jobs/state-machine.js';
import { createHash, randomUUID } from 'node:crypto';
import { lstat, open } from 'node:fs/promises';
import { isAbsolute } from 'node:path';
import type { LibraryDatabase } from '../storage/database.js';
import type {
  DocumentVersion,
  Paper,
  BibliographicRecord,
  Job,
} from '../storage/contracts.js';
import { ImportError, importFailure } from './errors.js';
import { PublicHttpClient, type JsonClient } from './download.js';
import { normalizeDoi, sameDoi, doiResolverUrl } from './doi.js';
import { StorageError } from '../storage/safety.js';
import { registrationAgency, fetchCrossref } from './providers/crossref.js';
import { fetchDataCite } from './providers/datacite.js';
import { fetchUnpaywallLocations } from './providers/unpaywall.js';
import type { MetadataCandidate, FulltextLocation } from './providers/types.js';
import {
  inspectPdf,
  type PdfInfo,
  type PdfInspectionDiagnostic,
} from './pdf-inspect.js';
export type ImportOutcome = {
  jobId: string;
  paperId: string | null;
  documentVersionId: string | null;
  doi: string | null;
  status:
    | 'completed'
    | 'duplicate'
    | 'metadata_only'
    | 'confirmation_required'
    | 'failed';
  metadataStatus: string;
  fulltextStatus: string;
  code: string | null;
  candidate?: {
    sha256: string;
    byteLength: number;
    pageCount: number;
    manuscript: DocumentVersion['manuscript'];
  };
};
export interface ImportHttp extends JsonClient {
  bytes(url: string, accept?: 'json' | 'pdf'): Promise<Buffer>;
}
export type ImportOptions = {
  library: LibraryDatabase;
  http?: ImportHttp;
  unpaywallEmail?: string;
  maxBytes?: number;
  maxPages?: number;
  inspectionTimeoutMs?: number;
  onInspectionDiagnostic?: (event: PdfInspectionDiagnostic) => void;
  execution?: JobExecution;
};
type Pending = {
  sha256: string;
  objectRef: string;
  byteLength: number;
  pageCount: number;
  metadataFingerprint: string;
  versionId: string;
  license: string | null;
  providerVersion: DocumentVersion['manuscript'];
};
type Checkpoint = {
  formatVersion: 1;
  phase: 'import';
  result: ImportOutcome;
  pending?: Pending;
  confirmedManuscript?: DocumentVersion['manuscript'];
  candidateMetadataRecordId?: string;
};
const now = () => new Date().toISOString();
const normalizedTitle = (value: string | null) =>
  value?.normalize('NFC').toLowerCase() ?? null;
function newPaper(doi: string | null, title: string | null): Paper {
  return {
    schemaVersion: 1,
    id: randomUUID(),
    doi,
    normalizedTitle: normalizedTitle(title),
    tags: [],
    readingState: 'unread',
    importedAt: now(),
    lastOpenedAt: null,
    selectedDocumentVersionId: null,
    bibliographicRecordId: null,
  };
}
function bibliography(
  paperId: string,
  info: {
    title: string | null;
    candidate?: MetadataCandidate;
    documentVersionId?: string;
  },
): BibliographicRecord {
  const c = info.candidate,
    units: { id: string; name: string }[] = [],
    unitIds = new Map<string, string>(),
    links: { authorId: string; affiliationId: string }[] = [];
  const authors = (c?.authors ?? []).map((a, i) => {
    const id = 'a' + i;
    for (const name of a.affiliations) {
      let unit = unitIds.get(name);
      if (!unit) {
        unit = 'u' + units.length;
        unitIds.set(name, unit);
        units.push({ id: unit, name });
      }
      links.push({ authorId: id, affiliationId: unit });
    }
    return { id, name: a.name };
  });
  const fieldSource = c
    ? {
        source: c.provider === 'crossref' ? 'crossref' : 'other',
        verified: false,
        url: c.sourceUrl,
      }
    : { source: 'pdf', verified: false };
  return {
    id: randomUUID(),
    paperId,
    documentVersionId: info.documentVersionId ?? null,
    title: info.title,
    authors,
    publicationDates: c?.publicationDates ?? [],
    affiliations: units,
    authorAffiliationLinks: links,
    firstAffiliationId: null,
    rawLabels: c?.labels ?? [],
    fieldSources: {
      title: { ...fieldSource },
      authors: { ...fieldSource },
      publicationDates: { ...fieldSource },
      affiliations: { ...fieldSource },
    },
    manualRevision: false,
  };
}
function codeOf(error: unknown): string {
  const code =
    error && typeof error === 'object'
      ? (error as { code?: unknown }).code
      : null;
  return typeof code === 'string' && /^[A-Z0-9_]{1,128}$/.test(code)
    ? code
    : 'IMPORT_FAILED';
}
function pdfDoi(info: PdfInfo): string | null {
  for (const raw of [info.subject, info.keywords]) {
    if (raw && /^(?:doi:|https?:\/\/(?:dx\.)?doi\.org\/)/i.test(raw.trim())) {
      try {
        return normalizeDoi(raw.trim());
      } catch {}
    }
  }
  return null;
}
function manuscript(value: unknown): value is DocumentVersion['manuscript'] {
  return (
    typeof value === 'string' &&
    ['submitted', 'accepted', 'published', 'preprint', 'unknown'].includes(
      value,
    )
  );
}
async function readSelectedFile(
  path: string,
  maximum: number,
): Promise<Buffer> {
  if (
    typeof path !== 'string' ||
    !isAbsolute(path) ||
    /[\u0000-\u001f]/.test(path) ||
    (process.platform === 'win32' && path.slice(2).includes(':'))
  )
    return importFailure('INVALID_LOCAL_FILE');
  const before = await lstat(path);
  if (before.isSymbolicLink() || !before.isFile())
    return importFailure('INVALID_LOCAL_FILE');
  if (before.size > maximum) return importFailure('PDF_BYTE_LIMIT');
  const fd = await open(path, 'r');
  try {
    const stat = await fd.stat();
    if (
      stat.dev !== before.dev ||
      stat.ino !== before.ino ||
      stat.size !== before.size
    )
      return importFailure('SOURCE_CHANGED');
    const chunks: Buffer[] = [];
    let count = 0;
    for (;;) {
      const chunk = Buffer.alloc(Math.min(64 * 1024, maximum - count + 1)),
        r = await fd.read(chunk, 0, chunk.length);
      if (!r.bytesRead) break;
      count += r.bytesRead;
      if (count > maximum) return importFailure('PDF_BYTE_LIMIT');
      chunks.push(chunk.subarray(0, r.bytesRead));
    }
    const after = await fd.stat();
    if (
      after.size !== before.size ||
      after.mtimeMs !== before.mtimeMs ||
      count !== before.size
    )
      return importFailure('SOURCE_CHANGED');
    return Buffer.concat(chunks, count);
  } finally {
    await fd.close();
  }
}
export class ImportService {
  readonly #library: LibraryDatabase;
  readonly #http: ImportHttp;
  readonly #email: string | undefined;
  readonly #maxBytes: number;
  readonly #maxPages: number;
  readonly #inspectionTimeout: number;
  readonly #onInspectionDiagnostic: ImportOptions['onInspectionDiagnostic'];
  readonly #execution: JobExecution | undefined;
  constructor(options: ImportOptions) {
    this.#execution = options.execution;
    this.#library = options.library;
    this.#maxBytes = options.maxBytes ?? 32 * 1024 * 1024;
    this.#maxPages = options.maxPages ?? 1000;
    this.#inspectionTimeout = options.inspectionTimeoutMs ?? 5000;
    this.#onInspectionDiagnostic = options.onInspectionDiagnostic;
    this.#http =
      options.http ??
      new PublicHttpClient({
        maxBytes: this.#maxBytes,
        signal: options.execution?.signal,
      });
    this.#email = options.unpaywallEmail;
    if (
      (this.#onInspectionDiagnostic !== undefined &&
        typeof this.#onInspectionDiagnostic !== 'function') ||
      !Number.isSafeInteger(this.#maxBytes) ||
      this.#maxBytes < 1 ||
      this.#maxBytes > 64 * 1024 * 1024 ||
      !Number.isInteger(this.#maxPages) ||
      this.#maxPages < 1 ||
      this.#maxPages > 10000 ||
      !Number.isInteger(this.#inspectionTimeout) ||
      this.#inspectionTimeout < 1 ||
      this.#inspectionTimeout > 30000
    )
      importFailure('INVALID_IMPORT_BUDGET');
  }
  #inspect(bytes: Buffer): Promise<PdfInfo> {
    return inspectPdf(bytes, {
      maxBytes: this.#maxBytes,
      maxPages: this.#maxPages,
      timeoutMs: this.#inspectionTimeout,
      onDiagnostic: this.#onInspectionDiagnostic,
      signal: this.#execution?.signal,
    });
  }
  #base(
    jobId: string,
    paperId: string | null,
    doi: string | null,
  ): ImportOutcome {
    return {
      jobId,
      paperId,
      doi,
      documentVersionId: null,
      status: 'metadata_only',
      metadataStatus: 'unavailable',
      fulltextStatus: 'not_attempted',
      code: null,
    };
  }
  #job(
    result: ImportOutcome,
    extra: Partial<Omit<Checkpoint, 'result' | 'formatVersion' | 'phase'>> = {},
  ): Job {
    return {
      id: result.jobId,
      paperId: result.paperId,
      status:
        result.status === 'failed'
          ? 'failed'
          : ['completed', 'duplicate'].includes(result.status)
            ? 'completed'
            : 'partial',
      idempotencyKey: 'import:' + result.jobId,
      checkpoint: { formatVersion: 1, phase: 'import', result, ...extra },
      cancelRequested: false,
      failureCode: result.code,
      retryCount: 0,
    };
  }
  #save(
    result: ImportOutcome,
    extra: Partial<Omit<Checkpoint, 'result' | 'formatVersion' | 'phase'>> = {},
  ): ImportOutcome {
    this.#execution?.assertActive();
    if (result.status !== 'failed') this.#execution?.prepareCommit();
    this.#library.transaction((tx) => {
      const job = this.#job(result, extra);
      if (this.#execution) this.#execution.writeJob(tx, job, true);
      else tx.putJob(job);
    });
    return result;
  }
  #checkpoint(jobId: string): { job: Job; checkpoint: Checkpoint } {
    const job = this.#library.getJob(jobId);
    if (!job || !job.checkpoint || typeof job.checkpoint !== 'object')
      return importFailure('IMPORT_NOT_FOUND');
    const stored = job.checkpoint as Record<string, unknown>,
      c = (stored.kind === 'ipc' ? stored.domain : stored) as Checkpoint,
      r = c?.result;
    if (
      !c ||
      c.formatVersion !== 1 ||
      c.phase !== 'import' ||
      !r ||
      r.jobId !== job.id ||
      r.paperId !== job.paperId ||
      ![
        'completed',
        'duplicate',
        'metadata_only',
        'confirmation_required',
        'failed',
      ].includes(r.status)
    )
      return importFailure('INVALID_IMPORT_STATE');
    return { job, checkpoint: structuredClone(c) };
  }
  getResult(jobId: string): ImportOutcome {
    return this.#checkpoint(jobId).checkpoint.result;
  }
  #targetPaper(paperId: string, doi: string | null): Paper {
    const current = this.#library.getPaper(paperId);
    if (!current || !sameDoi(current.doi, doi))
      return importFailure('PAPER_DOI_CHANGED');
    return current;
  }
  #assertLocalDoi(target: Paper, suggested: string | null): void {
    if (target.doi && suggested && !sameDoi(target.doi, suggested))
      return importFailure('DOCUMENT_DOI_MISMATCH');
  }
  refreshDownloadConfirmation(jobId: string): ImportOutcome {
    this.#library.assertImportAllowed();
    const { checkpoint } = this.#checkpoint(jobId),
      r = checkpoint.result;
    if (
      r.status !== 'confirmation_required' ||
      !r.paperId ||
      !checkpoint.pending
    )
      return importFailure('CONFIRMATION_NOT_PENDING');
    // Refresh may acknowledge metadata edits, never rebind the immutable DOI target.
    this.#targetPaper(r.paperId, r.doi);
    const pending = {
      ...checkpoint.pending,
      metadataFingerprint: this.#library.paperImportFingerprint(r.paperId),
    };
    return this.#save(
      { ...r, metadataStatus: 'preserved_existing', code: null },
      {
        pending,
        ...(checkpoint.candidateMetadataRecordId
          ? { candidateMetadataRecordId: checkpoint.candidateMetadataRecordId }
          : {}),
      },
    );
  }
  async importFile(
    path: string,
    options: {
      paperId?: string;
      manuscript?: DocumentVersion['manuscript'];
      expectedSha256?: string;
    } = {},
  ): Promise<ImportOutcome> {
    this.#library.assertImportAllowed();
    const jobId = this.#execution?.jobId ?? randomUUID();
    let target: Paper | null = null;
    try {
      if (options.manuscript !== undefined && !manuscript(options.manuscript))
        return importFailure('INVALID_MANUSCRIPT');
      this.#execution?.assertActive();
      const bytes = await readSelectedFile(path, this.#maxBytes);
      this.#execution?.assertActive();
      if (
        options.expectedSha256 !== undefined &&
        createHash('sha256').update(bytes).digest('hex') !==
          options.expectedSha256
      )
        return importFailure('SOURCE_CHANGED');
      const info = await this.#inspect(bytes),
        suggested = pdfDoi(info),
        old = this.#library.findDocumentByHash(info.sha256);
      if (old) {
        if (options.paperId && options.paperId !== old.paperId)
          return importFailure('DOCUMENT_TARGET_CONFLICT');
        target = this.#library.getPaper(old.paperId);
        if (!target) return importFailure('PAPER_NOT_FOUND');
        this.#assertLocalDoi(target, suggested);
        return this.#save({
          ...this.#base(jobId, target.id, target.doi),
          documentVersionId: old.id,
          status: 'duplicate',
          metadataStatus: 'preserved_existing',
          fulltextStatus: 'saved',
        });
      }
      target = options.paperId
        ? this.#library.getPaper(options.paperId)
        : newPaper(null, info.title);
      if (!target) return importFailure('PAPER_NOT_FOUND');
      this.#assertLocalDoi(target, suggested);
      // Bind the exact validated view before any asynchronous blob operation.
      const expectedPaperSnapshot = options.paperId
        ? this.#library.paperImportFingerprint(target.id)
        : undefined;
      const v: DocumentVersion = {
        schemaVersion: 1,
        id: randomUUID(),
        paperId: target.id,
        pdfSha256: info.sha256,
        objectRef: `blobs/${info.sha256.slice(0, 2)}/${info.sha256}`,
        byteLength: info.byteLength,
        source: { kind: 'local', uri: null, license: null },
        manuscript: options.manuscript ?? 'unknown',
        pageCount: info.pageCount,
        extractability: 'unknown',
        createdAt: now(),
      };
      const b = target.bibliographicRecordId
          ? undefined
          : bibliography(target.id, {
              title: info.title,
              documentVersionId: v.id,
            }),
        result: ImportOutcome = {
          ...this.#base(jobId, target.id, target.doi),
          documentVersionId: v.id,
          status: 'completed',
          metadataStatus: b ? 'pdf_metadata' : 'preserved_existing',
          fulltextStatus: 'saved',
        };
      try {
        this.#execution?.prepareCommit();
        await this.#library.importDocument({
          paper: target,
          version: v,
          content: bytes,
          bibliography: b,
          job: this.#job(result),
          selectVersion: true,
          expectedPaperSnapshot,
          jobLease: this.#execution?.lease,
          mapJob: this.#execution
            ? (job) => this.#execution!.mapJob(job, true)
            : undefined,
        });
        return result;
      } catch (error) {
        if (codeOf(error) !== 'DOCUMENT_ALREADY_IMPORTED') throw error;
        const saved = this.#library.findDocumentByHash(info.sha256),
          savedPaper = saved ? this.#library.getPaper(saved.paperId) : null;
        if (
          !saved ||
          !savedPaper ||
          (options.paperId && saved.paperId !== options.paperId)
        )
          throw error;
        target = savedPaper;
        this.#assertLocalDoi(savedPaper, suggested);
        return this.#save({
          ...result,
          paperId: savedPaper.id,
          doi: savedPaper.doi,
          documentVersionId: saved.id,
          status: 'duplicate',
          metadataStatus: 'preserved_existing',
        });
      }
    } catch (error) {
      // The new target may only have existed in memory when object/SQL work failed.
      // A failed Job must not introduce a FK to an uncommitted Paper or mask its cause.
      const persistedTarget = target ? this.#library.getPaper(target.id) : null,
        cause = codeOf(error),
        code =
          cause === 'IMPORT_METADATA_CHANGED'
            ? target &&
              persistedTarget &&
              (target.doi === persistedTarget.doi ||
                sameDoi(target.doi, persistedTarget.doi))
              ? 'METADATA_CHANGED_RECONFIRM'
              : 'PAPER_DOI_CHANGED'
            : cause;
      return this.#save({
        ...this.#base(
          jobId,
          persistedTarget?.id ?? null,
          persistedTarget?.doi ?? null,
        ),
        status: 'failed',
        fulltextStatus: 'failed',
        code,
      });
    }
  }
  #saveMetadata(
    doi: string,
    candidate: MetadataCandidate | undefined,
    jobId: string,
    code: string | null,
  ): { paper: Paper; result: ImportOutcome; candidateRecordId?: string } {
    return this.#library.transaction((tx) => {
      this.#execution?.assertActive();
      const matches = this.#library.findPapersByDoi(doi);
      // Preserve this domain conflict through the storage transaction boundary.
      if (matches.length > 1) throw new StorageError('AMBIGUOUS_PAPER_MATCH');
      let p = matches[0] ?? newPaper(doi, candidate?.title ?? null),
        candidateRecordId: string | undefined;
      if (!matches.length) tx.putPaper(p);
      if (candidate) {
        const b = bibliography(p.id, { title: candidate.title, candidate });
        tx.putBibliographicRecord(b);
        candidateRecordId = b.id;
        if (!p.bibliographicRecordId) {
          p = { ...p, bibliographicRecordId: b.id };
          tx.putPaper(p);
        }
      }
      const result: ImportOutcome = {
        ...this.#base(jobId, p.id, doi),
        metadataStatus: candidate
          ? matches[0]?.bibliographicRecordId
            ? 'preserved_existing'
            : 'fetched'
          : 'unavailable',
        fulltextStatus: 'unavailable',
        code,
      };
      const metadataJob = this.#job(
        result,
        candidateRecordId
          ? { candidateMetadataRecordId: candidateRecordId }
          : {},
      );
      if (this.#execution) this.#execution.writeJob(tx, metadataJob, false);
      else tx.putJob(metadataJob);
      return { paper: p, result, candidateRecordId };
    });
  }
  async importDoi(
    input: unknown,
    options: { downloadOpenAccess?: boolean } = {},
  ): Promise<ImportOutcome> {
    this.#library.assertImportAllowed();
    const doi = normalizeDoi(input),
      jobId = this.#execution?.jobId ?? randomUUID();
    let candidate: MetadataCandidate | undefined,
      code: string | null = null;
    try {
      const agency = await registrationAgency(doi, this.#http);
      if (agency === 'crossref')
        candidate = await fetchCrossref(doi, this.#http);
      else if (agency === 'datacite')
        candidate = await fetchDataCite(doi, this.#http);
      else code = 'DOI_AGENCY_UNSUPPORTED';
    } catch (error) {
      code = codeOf(error);
    }
    const stored = this.#saveMetadata(doi, candidate, jobId, code),
      base = stored.result,
      extra = stored.candidateRecordId
        ? { candidateMetadataRecordId: stored.candidateRecordId }
        : {};
    if (options.downloadOpenAccess === false)
      return this.#save({ ...base, fulltextStatus: 'not_requested' }, extra);
    if (!candidate) return this.#save(base, extra);
    const locations: FulltextLocation[] = [...candidate.locations];
    if (this.#email) {
      try {
        locations.push(
          ...(await fetchUnpaywallLocations(doi, this.#email, this.#http)),
        );
      } catch (error) {
        code = codeOf(error);
      }
    }
    const seen = new Set<string>();
    let attempts = 0;
    for (const location of locations) {
      if (seen.has(location.url)) continue;
      seen.add(location.url);
      if (++attempts > 2) break;
      try {
        this.#targetPaper(stored.paper.id, doi);
        const bytes = await this.#http.bytes(location.url, 'pdf'),
          info = await this.#inspect(bytes),
          suggested = pdfDoi(info);
        this.#targetPaper(stored.paper.id, doi);
        if (suggested && suggested !== doi)
          return this.#save({ ...base, code: 'DOCUMENT_DOI_MISMATCH' }, extra);
        const old = this.#library.findDocumentByHash(info.sha256);
        if (old) {
          if (old.paperId !== stored.paper.id)
            return this.#save(
              { ...base, code: 'DOCUMENT_TARGET_CONFLICT' },
              extra,
            );
          return this.#save(
            {
              ...base,
              status: 'duplicate',
              documentVersionId: old.id,
              fulltextStatus: 'saved',
              code: null,
            },
            extra,
          );
        }
        const staged = await this.#library.blobs.stage(
            bytes,
            info.sha256,
            info.byteLength,
          ),
          ref = await this.#library.blobs.commit(staged);
        this.#targetPaper(stored.paper.id, doi);
        const pending: Pending = {
          ...ref,
          pageCount: info.pageCount,
          metadataFingerprint: this.#library.paperImportFingerprint(
            stored.paper.id,
          ),
          versionId: randomUUID(),
          license: location.license,
          providerVersion: location.manuscript,
        };
        return this.#save(
          {
            ...base,
            status: 'confirmation_required',
            fulltextStatus: 'awaiting_identity_version_confirmation',
            code: null,
            candidate: {
              sha256: info.sha256,
              byteLength: info.byteLength,
              pageCount: info.pageCount,
              manuscript: location.manuscript,
            },
          },
          { ...extra, pending },
        );
      } catch (error) {
        code = codeOf(error);
        if (code === 'PAPER_DOI_CHANGED')
          return this.#save(
            { ...base, fulltextStatus: 'unavailable', code },
            extra,
          );
      }
    }
    return this.#save(
      {
        ...base,
        fulltextStatus: 'unavailable',
        code: code ?? 'FULLTEXT_UNAVAILABLE',
      },
      extra,
    );
  }
  async confirmDownload(value: {
    jobId: string;
    doi: string;
    sha256: string;
    manuscript: DocumentVersion['manuscript'];
    identityConfirmed: boolean;
  }): Promise<ImportOutcome> {
    this.#library.assertImportAllowed();
    if (!value || value.identityConfirmed !== true)
      return importFailure('CONFIRMATION_REQUIRED');
    const { checkpoint } = this.#checkpoint(value.jobId),
      r = checkpoint.result,
      pending = checkpoint.pending;
    if (
      !pending ||
      normalizeDoi(value.doi) !== r.doi ||
      value.sha256 !== pending.sha256 ||
      !manuscript(value.manuscript) ||
      !r.paperId ||
      pending.objectRef !==
        `blobs/${pending.sha256.slice(0, 2)}/${pending.sha256}`
    )
      return importFailure('CONFIRMATION_MISMATCH');
    this.#targetPaper(r.paperId, r.doi);
    if (r.status === 'completed' || r.status === 'duplicate') {
      const doc = r.documentVersionId
        ? this.#library.getDocumentVersion(r.documentVersionId)
        : null;
      if (
        !doc ||
        doc.pdfSha256 !== value.sha256 ||
        doc.manuscript !== value.manuscript
      )
        return importFailure('CONFIRMATION_MISMATCH');
      return r;
    }
    if (r.status !== 'confirmation_required')
      return importFailure('CONFIRMATION_MISMATCH');
    if (
      this.#library.paperImportFingerprint(r.paperId) !==
      pending.metadataFingerprint
    )
      return importFailure('METADATA_CHANGED_RECONFIRM');
    if (
      !Number.isSafeInteger(pending.byteLength) ||
      pending.byteLength > this.#maxBytes ||
      !Number.isInteger(pending.pageCount) ||
      pending.pageCount < 1 ||
      pending.pageCount > this.#maxPages
    )
      return importFailure('INVALID_IMPORT_STATE');
    const bytes = await this.#library.blobs.read(pending.objectRef),
      p = this.#targetPaper(r.paperId, r.doi);
    const v: DocumentVersion = {
        schemaVersion: 1,
        id: pending.versionId,
        paperId: p.id,
        pdfSha256: pending.sha256,
        objectRef: pending.objectRef,
        byteLength: pending.byteLength,
        source: {
          kind: 'doi',
          uri: doiResolverUrl(r.doi!),
          license: pending.license,
        },
        manuscript: value.manuscript,
        pageCount: pending.pageCount,
        extractability: 'unknown',
        createdAt: now(),
      },
      done: ImportOutcome = {
        ...r,
        status: 'completed',
        fulltextStatus: 'saved',
        documentVersionId: v.id,
        code: null,
      };
    try {
      this.#execution?.prepareCommit();
      await this.#library.importDocument({
        paper: p,
        version: v,
        content: bytes,
        job: this.#job(done, {
          pending,
          confirmedManuscript: value.manuscript,
          ...(checkpoint.candidateMetadataRecordId
            ? {
                candidateMetadataRecordId: checkpoint.candidateMetadataRecordId,
              }
            : {}),
        }),
        selectVersion: true,
        expectedPaperSnapshot: pending.metadataFingerprint,
        jobLease: this.#execution?.lease,
        mapJob: this.#execution
          ? (job) => this.#execution!.mapJob(job, true)
          : undefined,
      });
      return done;
    } catch (error) {
      if (codeOf(error) === 'IMPORT_METADATA_CHANGED') {
        // The existing transaction fingerprint is the final, post-I/O precondition.
        this.#targetPaper(r.paperId, r.doi);
        return importFailure('METADATA_CHANGED_RECONFIRM');
      }
      throw error;
    }
  }
}
