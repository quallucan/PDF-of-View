import { AnalysisService, type AnalysisStart } from '../analysis/service.js';
import { ModelService, modelJobSummary } from '../models/model-service.js';
import { validateModelConfig } from '@pdf-of-view/contracts/model-security';
import type {
  ModelConfig,
  ModelLimits,
  ModelScopeInput,
} from '@pdf-of-view/contracts/ipc-types';
import type {
  IpcCommand,
  PaperReadSection,
  PaperReadReference,
  PaperReadChunk,
  HistoryCardProjection,
  HistoryIpcPage,
} from '@pdf-of-view/contracts/ipc-types';
import { createHash } from 'node:crypto';
import { historyCard } from '../library/history-query.js';
import { JobRunner, type JobAction } from '../jobs/job-runner.js';
import { ImportService, type ImportHttp } from '../import/import-service.js';
import {
  ParserService,
  defaultParseConfig,
} from '../parsing/parser-service.js';
import { parseConfigHash } from '../parsing/artifacts.js';
import { normalizeDoi } from '../import/doi.js';
import type { DocumentVersion } from '../storage/contracts.js';
import { Ajv } from 'ajv';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import type { LibraryDatabase } from '../storage/database.js';
import { LibraryService } from '../library/library-service.js';
import { StorageError } from '../storage/safety.js';
import type {
  HistoryRequest,
  HistoryCard,
  MetadataSource,
} from '@pdf-of-view/contracts/library-types';
export type Command = IpcCommand;
export type Envelope = Record<string, unknown>;
export const requestIdPattern = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const require = createRequire(import.meta.url),
  ajv = new Ajv({ strict: true, allErrors: true, ownProperties: true });
export const envelopeSchema = JSON.parse(
  readFileSync(
    require.resolve('@pdf-of-view/contracts/schema/envelope'),
    'utf8',
  ),
) as object;
const envelopeCheck = ajv.compile(envelopeSchema),
  commands = JSON.parse(
    readFileSync(
      require.resolve('@pdf-of-view/contracts/schema/commands'),
      'utf8',
    ),
  ) as {
    oneOf: { properties: { method: { const: string }; payload: object } }[];
  },
  payloadChecks = new Map(
    commands.oneOf.map((x) => [
      x.properties.method.const,
      ajv.compile(x.properties.payload),
    ]),
  );
export function validateEnvelope(value: unknown): boolean {
  return envelopeCheck(value) as boolean;
}
export const errorEnvelope = (
  code: string,
  requestId: string | null = null,
): Envelope => ({
  protocolVersion: '1',
  requestId,
  type: 'error',
  error: {
    code,
    message:
      code === 'INVALID_JSON'
        ? 'Expected valid UTF-8 JSON'
        : code === 'INVALID_ENVELOPE'
          ? 'Invalid command envelope'
          : code === 'UNSUPPORTED_PROTOCOL_VERSION'
            ? 'Only protocol version 1 is supported'
            : code === 'LINE_TOO_LARGE'
              ? 'JSONL frame exceeds 64 KiB'
              : 'Operation rejected: ' + code,
  },
});
export function commandError(value: unknown): Envelope | null {
  const v =
      value !== null && typeof value === 'object' && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : null,
    id =
      typeof v?.requestId === 'string' && requestIdPattern.test(v.requestId)
        ? v.requestId
        : null;
  if (typeof v?.protocolVersion === 'string' && v.protocolVersion !== '1')
    return errorEnvelope('UNSUPPORTED_PROTOCOL_VERSION', id);
  if (
    !v ||
    v.protocolVersion !== '1' ||
    v.type !== 'command' ||
    !id ||
    typeof v.method !== 'string' ||
    !payloadChecks.has(v.method) ||
    Object.keys(v).some(
      (k) =>
        !['protocolVersion', 'type', 'method', 'requestId', 'payload'].includes(
          k,
        ),
    )
  )
    return errorEnvelope('INVALID_ENVELOPE', id);
  if (!payloadChecks.get(v.method)!(v.payload))
    return errorEnvelope('INVALID_PAYLOAD', id);
  return null;
}
export function helloPayload(capabilities = ['hello']) {
  return { appName: 'PDF of View', hostVersion: '0.1.0', capabilities };
}
export function result(command: Command, payload: unknown): Envelope {
  return {
    protocolVersion: '1',
    requestId: command.requestId,
    type: 'result',
    method: command.method,
    payload,
  };
}
export function safeErrorCode(error: unknown): string {
  if (
    error instanceof Error &&
    'code' in error &&
    typeof error.code === 'string' &&
    /^[A-Z0-9_]{1,128}$/.test(error.code)
  )
    return error.code;
  return 'OPERATION_FAILED';
}
export type RequestContext = {
  signal: AbortSignal;
  requestId?: string;
  method?: string;
};
export type MethodHandler = (
  payload: Record<string, unknown>,
  context: RequestContext,
) => unknown | Promise<unknown>;
const accepted = Symbol('accepted');
type Accepted = {
  [accepted]: { jobId: string; state: string; duplicate: boolean };
};
const accept = (value: {
  jobId: string;
  state: string;
  duplicate: boolean;
}): Accepted => ({ [accepted]: value });
const PAPER_INLINE_BYTES = 48 * 1024;
const PAPER_CARD_INLINE_BYTES = 32 * 1024;
const PAPER_CHUNK_BYTES = 24 * 1024;
const paperSections = [
  'paper',
  'card',
  'bibliographicRecords',
  'metadataRevisions',
  'documentVersions',
  'latestJob',
] as const;
type OpenedPaper = Awaited<ReturnType<LibraryService['paper']['open']>>;
function paperReference(
  paperId: string,
  section: PaperReadSection,
  value: unknown,
): { reference: PaperReadReference; bytes: Buffer } {
  const bytes = Buffer.from(JSON.stringify(value ?? null));
  return {
    bytes,
    reference: {
      paperId,
      section,
      sha256: createHash('sha256').update(bytes).digest('hex'),
      byteLength: bytes.length,
      ...(Array.isArray(value) ? { count: value.length } : {}),
    },
  };
}
function boundedPaperOpen(opened: OpenedPaper) {
  // Keep the entire compatible shape when small. Never return a silently shortened array.
  // Leave room for the envelope/request id; large individual fields remain readable by reference.
  if (Buffer.byteLength(JSON.stringify(opened)) <= PAPER_INLINE_BYTES)
    return { ...opened, dataMode: 'inline' as const };
  const references = Object.fromEntries(
    paperSections.map((section) => [
      section,
      paperReference(opened.paper.id, section, opened[section]).reference,
    ]),
  ) as Record<PaperReadSection, PaperReadReference>;
  return {
    dataMode: 'referenced' as const,
    paperId: opened.paper.id,
    selectedDocumentVersionId: opened.paper.selectedDocumentVersionId,
    card:
      references.card.byteLength <= PAPER_CARD_INLINE_BYTES
        ? opened.card
        : null,
    fileState: opened.fileState,
    failureCode: opened.failureCode,
    references,
  };
}
function readPaperSection(
  database: LibraryDatabase,
  p: Record<string, unknown>,
): PaperReadChunk {
  const paperId = p.paperId as string,
    section = p.section as PaperReadSection,
    offset = p.offset as number,
    maxBytes = (p.maxBytes ?? PAPER_CHUNK_BYTES) as number;
  if (
    !paperSections.includes(section) ||
    !Number.isSafeInteger(offset) ||
    offset < 0 ||
    !Number.isSafeInteger(maxBytes) ||
    maxBytes < 1 ||
    maxBytes > PAPER_CHUNK_BYTES
  )
    throw new StorageError('INVALID_PAYLOAD');
  const paper = database.getPaper(paperId);
  if (!paper) throw new StorageError('PAPER_NOT_FOUND');
  if (database.getLibrarySettings(paperId).deletedAt !== null)
    throw new StorageError('PAPER_DELETED');
  // This read does not call paper.open: changing lastOpenedAt per chunk would invalidate its own reference.
  const value =
    section === 'paper'
      ? paper
      : section === 'card'
        ? historyCard(database, paper)
        : section === 'bibliographicRecords'
          ? database.listBibliographicRecords(paperId)
          : section === 'metadataRevisions'
            ? database.listMetadataRevisions(paperId)
            : section === 'documentVersions'
              ? database.listDocumentVersions(paperId)
              : database.getLatestJob(paperId);
  const { reference, bytes } = paperReference(paperId, section, value);
  if (reference.sha256 !== p.sha256)
    throw new StorageError('PAPER_CONTENT_CHANGED');
  if (offset > bytes.length) throw new StorageError('PAPER_READ_RANGE');
  const end = Math.min(offset + maxBytes, bytes.length);
  // Base64 encodes only this bounded JSON slice (never PDFs/files), preserving split UTF-8 bytes exactly.
  return {
    ...reference,
    offset,
    nextOffset: end < bytes.length ? end : null,
    eof: end === bytes.length,
    encoding: 'base64',
    data: bytes.subarray(offset, end).toString('base64'),
  };
}

const HISTORY_PAGE_LIMIT = 10;
const HISTORY_INLINE_CARD_BYTES = 2 * 1024;
const HISTORY_PAGE_BYTES = 48 * 1024;
function historyText(value: string | null, maxBytes = 128) {
  if (value === null) return { value: null, truncated: false };
  let preview = '';
  // Limit encoded JSON bytes, not JS units, and never split a UTF-8 code point.
  for (const char of value) {
    if (Buffer.byteLength(JSON.stringify(preview + char)) > maxBytes) break;
    preview += char;
  }
  return { value: preview, truncated: preview.length !== value.length };
}
function historySource(source: MetadataSource | null) {
  if (source === null || Buffer.byteLength(JSON.stringify(source)) <= 256)
    return { source, sourceTruncated: false };
  return {
    source: { source: source.source, verified: source.verified },
    sourceTruncated: true,
  };
}
function projectHistoryCard(card: HistoryCard): HistoryCardProjection {
  const names = card.authors.values
    .slice(0, 2)
    .map((author) => historyText(author.name, 64));
  const projection: HistoryCardProjection = {
    paperId: card.paperId,
    dataMode: 'referenced',
    cardReference: {
      ...paperReference(card.paperId, 'card', card).reference,
      readMethod: 'history.read',
    },
    summary: {
      title: {
        ...historyText(card.title.value),
        state: card.title.state,
        ...historySource(card.title.source),
      },
      authors: {
        names,
        totalCount: card.authors.values.length,
        truncated:
          card.authors.values.length > names.length ||
          names.some((n) => n.truncated),
        state: card.authors.state,
        ...historySource(card.authors.source),
      },
      publicationDate: {
        ...card.publicationDate,
        ...historySource(card.publicationDate.source),
      },
      firstAffiliation: {
        ...historyText(card.firstAffiliation.value?.name ?? null),
        state: card.firstAffiliation.state,
        ...historySource(card.firstAffiliation.source),
      },
    },
  };
  if (Buffer.byteLength(JSON.stringify(projection)) > 4096)
    throw new StorageError('INVALID_HISTORY_PROJECTION');
  return projection;
}
function boundedHistoryPage(
  service: LibraryService,
  p: Record<string, unknown>,
): HistoryIpcPage {
  // Preserve the existing B06 query/cursor implementation. The wire page-size
  // hint is capped explicitly and the same effective limit is used on every page.
  const effectivePageSize = Math.min(
    (p.pageSize ?? 50) as number,
    HISTORY_PAGE_LIMIT,
  );
  const page = service.history.list({
      ...p,
      pageSize: effectivePageSize,
    } as HistoryRequest),
    transport = { pageSizeLimit: HISTORY_PAGE_LIMIT as 10, effectivePageSize };
  const inline = { ...page, transport };
  if (Buffer.byteLength(JSON.stringify(inline)) <= HISTORY_PAGE_BYTES)
    return inline;
  const result = {
    ...page,
    items: page.items.map((card) =>
      Buffer.byteLength(JSON.stringify(card)) <= HISTORY_INLINE_CARD_BYTES
        ? card
        : projectHistoryCard(card),
    ),
    transport,
  };
  // Ten items <=4KiB each plus the existing <=2048-byte cursor leaves headroom
  // for JSON/envelope fields; no valid row is dropped to meet the wire limit.
  if (Buffer.byteLength(JSON.stringify(result)) > HISTORY_PAGE_BYTES)
    throw new StorageError('INVALID_HISTORY_PROJECTION');
  return result;
}
function readHistoryCard(
  database: LibraryDatabase,
  p: Record<string, unknown>,
): PaperReadChunk {
  const offset = p.offset as number,
    maxBytes = (p.maxBytes ?? PAPER_CHUNK_BYTES) as number;
  if (
    !Number.isSafeInteger(offset) ||
    offset < 0 ||
    !Number.isSafeInteger(maxBytes) ||
    maxBytes < 1 ||
    maxBytes > PAPER_CHUNK_BYTES
  )
    throw new StorageError('INVALID_PAYLOAD');
  const paper = database.getPaper(p.paperId as string);
  if (!paper) throw new StorageError('PAPER_NOT_FOUND');
  // This is only the existing list-visible card, including a trash view.
  // It does not open an attachment or relax paper.open/read's deletion checks.
  const { reference, bytes } = paperReference(
    paper.id,
    'card',
    historyCard(database, paper),
  );
  if (reference.sha256 !== p.sha256)
    throw new StorageError('PAPER_CONTENT_CHANGED');
  if (offset > bytes.length) throw new StorageError('PAPER_READ_RANGE');
  const end = Math.min(offset + maxBytes, bytes.length);
  return {
    ...reference,
    offset,
    nextOffset: end < bytes.length ? end : null,
    eof: end === bytes.length,
    encoding: 'base64',
    data: bytes.subarray(offset, end).toString('base64'),
  };
}

export class MethodRegistry {
  readonly handlers = new Map<string, MethodHandler>();
  readonly library: LibraryService | undefined;
  readonly jobs: JobRunner | undefined;
  readonly models: ModelService | undefined;
  readonly analysis: AnalysisService | undefined;
  constructor(
    readonly database?: LibraryDatabase,
    readonly options: { http?: ImportHttp; jobTimeoutMs?: number } = {},
  ) {
    if (database) {
      this.library = new LibraryService(database);
      this.models = new ModelService(database);
      this.analysis = new AnalysisService(database, this.models);
      this.jobs = new JobRunner(database, { timeoutMs: options.jobTimeoutMs });
    }
    this.handlers.set('hello', () =>
      helloPayload(database ? [...this.handlers.keys()] : ['hello']),
    );
    this.handlers.set('ping', () => ({ alive: true }));
    this.handlers.set('shutdown', async () => {
      await this.jobs?.close('shutdown');
      await this.models?.close();
      return { stopped: true };
    });
    if (database) {
      const jobs = this.jobs!,
        service = this.library!,
        imports = () =>
          new ImportService({ library: database, http: options.http });
      const models = this.models!;
      this.handlers.set('models.list', (p) => models.modelsList(p));
      this.handlers.set('credentials.set', (p) =>
        models.setCredential(
          p.provider as string,
          p.value,
          p.mode as 'memory' | 'system',
        ),
      );
      this.handlers.set('credentials.remove', (p) =>
        models.removeCredential(
          p.provider as string,
          p.mode as 'memory' | 'system',
        ),
      );
      this.handlers.set('credentials.status', (p) =>
        models.credentialStatus(p.mode as 'memory' | 'system'),
      );
      this.handlers.set('connection.test', (p, c) => {
        const config = validateModelConfig(p.config),
          input = {
            config: config as ModelConfig,
            credentialMode: p.credentialMode as 'memory' | 'system',
            limits: p.limits as ModelLimits | undefined,
            scope: p.scope as ModelScopeInput | undefined,
          };
        models.assertScope(input.scope);
        return accept(
          jobs.submit(
            'connection.test',
            p,
            input,
            c.requestId!,
            async (e) => {
              e.assertActive();
              const receipt = await models.connectionTest(input, {
                signal: e.signal,
                deadlineAtMs: e.deadlineAtMs,
              });
              e.assertActive();
              return modelJobSummary(receipt);
            },
            'verifying',
            input.scope?.paperId ?? null,
          ),
        );
      });
      this.handlers.set('analysis.start', (p, c) => {
        const requested: AnalysisStart = {
            documentVersionId: p.documentVersionId as string,
            config: validateModelConfig(p.config) as ModelConfig,
            credentialMode: p.credentialMode as 'memory' | 'system',
            scope: (p.scope ?? 'overview') as AnalysisStart['scope'],
            budget: p.budget as AnalysisStart['budget'],
            force: (p.force ?? false) as boolean,
          },
          plan = this.analysis!.prepare(requested),
          input: AnalysisStart = Object.freeze({
            ...requested,
            budget: plan.policy,
          });
        return accept(
          jobs.submit(
            'analysis.start',
            p,
            { ...input, cacheKey: plan.context.cacheKey },
            c.requestId!,
            (e) =>
              this.analysis!.run(input, {
                execution: e,
                expectedCacheKey: plan.context.cacheKey,
              }),
            'analyzing',
            plan.source.paperId,
            plan.policy.timeoutMs,
          ),
        );
      });
      this.handlers.set('analysis.get', (p) =>
        this.analysis!.get(p.analysisRunId as string),
      );
      this.handlers.set('history.list', (p) => boundedHistoryPage(service, p));
      this.handlers.set('history.read', (p) => readHistoryCard(database, p));
      this.handlers.set('paper.open', async (p) =>
        boundedPaperOpen(await service.paper.open(p.paperId as string)),
      );
      this.handlers.set('paper.read', (p) => readPaperSection(database, p));
      this.handlers.set('job.get', (p) => jobs.view(p.jobId as string));
      this.handlers.set('job.cancel', (p) => jobs.cancel(p.jobId as string));
      this.handlers.set('library.import', (p, c) =>
        accept(
          jobs.submit(
            'library.import',
            p,
            {
              sha256: p.sha256,
              paperId: p.paperId ?? null,
              manuscript: p.manuscript ?? 'unknown',
            },
            c.requestId!,
            (e) =>
              new ImportService({
                library: database,
                execution: e,
                http: options.http,
              }).importFile(p.path as string, {
                paperId: p.paperId as string | undefined,
                manuscript: p.manuscript as
                  DocumentVersion['manuscript'] | undefined,
                expectedSha256: p.sha256 as string,
              }),
            'importing',
          ),
        ),
      );
      this.handlers.set('doi.resolve', (p, c) => {
        const doi = normalizeDoi(p.doi);
        return accept(
          jobs.submit(
            'doi.resolve',
            p,
            { doi, downloadOpenAccess: p.downloadOpenAccess !== false },
            c.requestId!,
            (e) =>
              new ImportService({
                library: database,
                execution: e,
                http: options.http,
              }).importDoi(doi, {
                downloadOpenAccess: p.downloadOpenAccess as boolean | undefined,
              }),
            'importing',
          ),
        );
      });
      this.handlers.set('document.parse', (p, c) => {
        const doc = database.getDocumentVersion(p.documentVersionId as string);
        if (!doc) throw new StorageError('DOCUMENT_VERSION_NOT_FOUND');
        return accept(
          jobs.submit(
            'document.parse',
            p,
            {
              documentVersionId: doc.id,
              pdfSha256: doc.pdfSha256,
              parserVersion: 'pdfjs-6.5.438/pov-text-1',
              configSha256: parseConfigHash(defaultParseConfig),
            },
            c.requestId!,
            (e) =>
              new ParserService({ library: database, execution: e }).parse(
                doc.id,
                { signal: e.signal },
              ),
            'parsing',
            doc.paperId,
          ),
        );
      });
      this.handlers.set('import.get', (p) =>
        imports().getResult(p.jobId as string),
      );
      this.handlers.set('import.candidate', (p) =>
        imports().getResult(p.jobId as string),
      );
      this.handlers.set('library.confirm', (p, c) =>
        accept(
          jobs.submitConfirmation(p, c.requestId!, (e) =>
            new ImportService({
              library: database,
              execution: e,
              http: options.http,
            }).confirmDownload({
              jobId: p.jobId as string,
              doi: p.doi as string,
              sha256: p.sha256 as string,
              manuscript: p.manuscript as DocumentVersion['manuscript'],
              identityConfirmed: p.identityConfirmed === true,
            }),
          ),
        ),
      );
      this.handlers.set('library.refreshConfirmation', (p, c) =>
        accept(
          jobs.submitConfirmation(
            p,
            c.requestId!,
            (e) =>
              new ImportService({
                library: database,
                execution: e,
                http: options.http,
              }).refreshDownloadConfirmation(p.jobId as string),
            'library.refreshConfirmation',
          ),
        ),
      );
      this.handlers.set('classification.listCandidates', (p) => {
        const { paperId, ...rest } = p;
        return service.classification.listCandidates(paperId as string, rest);
      });
      for (const [method, action] of [
        [
          'paper.update',
          (service: LibraryService, id: string, patch: unknown) =>
            service.organize(id, patch),
        ],
        [
          'metadata.revise',
          (service: LibraryService, id: string, patch: unknown) =>
            service.reviseMetadata(id, patch),
        ],
        [
          'classification.set',
          (service: LibraryService, id: string, patch: unknown) =>
            service.setClassification(id, patch),
        ],
        [
          'paper.delete',
          (service: LibraryService, id: string) => service.deletePaper(id),
        ],
        [
          'paper.restore',
          (service: LibraryService, id: string) => service.restorePaper(id),
        ],
      ] as const) {
        this.handlers.set(method, (p, c) => {
          const paper = database.getPaper(p.paperId as string);
          if (!paper) throw new StorageError('PAPER_NOT_FOUND');
          return accept(
            jobs.submit(
              method,
              p,
              { paperId: paper.id, patch: p.patch ?? null },
              c.requestId!,
              (e) =>
                action(
                  new LibraryService(database, undefined, e),
                  paper.id,
                  p.patch,
                ),
              'verifying',
              paper.id,
            ),
          );
        });
      }
      this.handlers.set('parse.get', (p) => {
        const saved = new ParserService({ library: database }).getSaved(
          p.parseArtifactId as string,
        );
        if (!saved) throw new StorageError('PARSE_NOT_FOUND');
        const offset = (p.offset ?? 0) as number,
          limit = (p.limit ?? 20) as number,
          blocks = saved.blocks.slice(offset, offset + limit);
        return {
          artifact: saved.artifact,
          blocks,
          offset,
          nextOffset:
            offset + blocks.length < saved.blocks.length
              ? offset + blocks.length
              : null,
        };
      });
    }
  }
  async dispatch(command: Command, context: RequestContext): Promise<Envelope> {
    if (context.signal.aborted) throw new StorageError('REQUEST_CANCELLED');
    const handler = this.handlers.get(command.method);
    if (!handler)
      return errorEnvelope(
        this.database ? 'METHOD_NOT_AVAILABLE' : 'LIBRARY_NOT_CONFIGURED',
        command.requestId,
      );
    const value = await handler(command.payload, {
      ...context,
      requestId: command.requestId,
      method: command.method,
    });
    if (value && typeof value === 'object' && accepted in value) {
      const a = (value as Accepted)[accepted];
      return {
        protocolVersion: '1',
        requestId: command.requestId,
        type: 'accepted',
        method: command.method,
        jobId: a.jobId,
        payload: { state: a.state, duplicate: a.duplicate },
      };
    }
    return result(command, value);
  }
  async close(reason: 'eof' | 'shutdown' | 'disconnect'): Promise<void> {
    await this.jobs?.close(reason === 'eof' ? 'disconnect' : reason);
    await this.models?.close();
  }
}
