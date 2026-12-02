import type { JobExecution } from '../jobs/state-machine.js';
import { randomUUID } from 'node:crypto';
import type {
  ParseConfig,
  ParserBudget,
  ParserMetrics,
  ParseArtifact,
  EvidenceBlock,
  ParseRequest,
} from '@pdf-of-view/contracts/parsing-types';
import type { LibraryDatabase } from '../storage/database.js';
import { validId, type Job } from '../storage/contracts.js';
import { StorageError } from '../storage/safety.js';
import { validateParseConfig } from '../storage/parsing-contracts.js';
import {
  parseConfigHash,
  createParsePublication,
  ParseContractError,
} from './artifacts.js';
import { runParserWorker } from './worker-client.js';
import { ParsingError } from './errors.js';
export { ParsingError } from './errors.js';
export type ParserServiceOptions = {
  library: LibraryDatabase;
  config?: Partial<ParseConfig>;
  budget?: Partial<ParserBudget>;
  onWorkerStarted?: (pid: number) => void;
  execution?: JobExecution;
};
export type ParseOutcome = {
  jobId: string;
  documentVersionId: string;
  parseArtifactId: string | null;
  status: 'completed' | 'partial' | 'no_text' | 'failed' | 'cancelled';
  code: string | null;
  duplicate: boolean;
  metrics: ParserMetrics | null;
};
export const defaultParseConfig: ParseConfig = Object.freeze({
  version: 'digital-text-v1',
  readingOrder: 'columns-v1',
  coordinateConvention: 'visible-rotated-top-left-normalized-v1',
  maxPages: 1000,
  maxBlocks: 20000,
  maxTextCharacters: 2000000,
  maxBlockCharacters: 65536,
});
export const defaultParserBudget: ParserBudget = Object.freeze({
  maxBytes: 32 * 1024 * 1024,
  timeoutMs: 30000,
  maxOutputBytes: 16 * 1024 * 1024,
});
const object = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === 'object' && !Array.isArray(v);
const integer = (v: unknown, min: number, max: number) =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= min && v <= max;
function failureCode(error: unknown): string {
  return (error instanceof ParsingError ||
    error instanceof StorageError ||
    error instanceof ParseContractError) &&
    /^[A-Z0-9_]{1,128}$/.test(error.code)
    ? error.code
    : 'PARSER_FAILED';
}
export class ParserService {
  readonly library: LibraryDatabase;
  readonly config: ParseConfig;
  readonly budget: ParserBudget;
  readonly #onWorkerStarted: ((pid: number) => void) | undefined;
  readonly #execution: JobExecution | undefined;
  constructor(options: ParserServiceOptions) {
    this.#execution = options?.execution;
    if (
      !options ||
      !options.library ||
      Object.keys(options).some(
        (k) =>
          ![
            'library',
            'config',
            'budget',
            'onWorkerStarted',
            'execution',
          ].includes(k),
      ) ||
      (options.onWorkerStarted !== undefined &&
        typeof options.onWorkerStarted !== 'function')
    )
      throw new ParsingError('INVALID_PARSER_OPTIONS');
    if (options.config !== undefined && !object(options.config))
      throw new ParsingError('INVALID_PARSE_CONFIG');
    const config = { ...defaultParseConfig, ...options.config };
    if (!validateParseConfig(config))
      throw new ParsingError('INVALID_PARSE_CONFIG');
    if (options.budget !== undefined && !object(options.budget))
      throw new ParsingError('INVALID_PARSE_BUDGET');
    const budget = { ...defaultParserBudget, ...options.budget };
    if (
      Object.keys(budget).some(
        (k) => !['maxBytes', 'timeoutMs', 'maxOutputBytes'].includes(k),
      ) ||
      !integer(budget.maxBytes, 1, 64 * 1024 * 1024) ||
      !integer(budget.timeoutMs, 1, 120000) ||
      !integer(budget.maxOutputBytes, 1024, 32 * 1024 * 1024)
    )
      throw new ParsingError('INVALID_PARSE_BUDGET');
    this.library = options.library;
    this.config = Object.freeze(config);
    this.budget = Object.freeze(budget);
    this.#onWorkerStarted = options.onWorkerStarted;
  }
  async parse(
    documentVersionId: string,
    options: { signal?: AbortSignal } = {},
  ): Promise<ParseOutcome> {
    this.library.assertImportAllowed();
    if (!validId(documentVersionId))
      throw new ParsingError('INVALID_DOCUMENT_VERSION_ID');
    const source = this.library.getDocumentVersion(documentVersionId);
    if (!source) throw new ParsingError('DOCUMENT_VERSION_NOT_FOUND');
    return this.library.withOperation(async (): Promise<ParseOutcome> => {
      const id = this.#execution?.jobId ?? randomUUID(),
        configSha256 = parseConfigHash(this.config),
        checkpoint = {
          formatVersion: 1,
          kind: 'parse',
          phase: 'running',
          documentVersionId,
          pdfSha256: source.pdfSha256,
          parserVersion: 'pdfjs-6.5.438/pov-text-1',
          configVersion: this.config.version,
          configSha256,
        },
        job: Job = {
          id,
          paperId: source.paperId,
          status: 'running',
          idempotencyKey: 'parse:' + id,
          checkpoint,
          cancelRequested: false,
          failureCode: null,
          retryCount: 0,
        };
      this.library.transaction((w) => {
        if (this.#execution) this.#execution.writeJob(w, job, false);
        else w.putJob(job);
      });
      let metrics: ParserMetrics | null = null;
      try {
        if (options.signal?.aborted) throw new ParsingError('PARSE_CANCELLED');
        if (source.byteLength > this.budget.maxBytes)
          throw new ParsingError('PDF_BYTE_LIMIT');
        await this.library.blobs.verify(source.objectRef, source.byteLength);
        if (options.signal?.aborted) throw new ParsingError('PARSE_CANCELLED');
        const bytes = await this.library.blobs.read(source.objectRef);
        if (bytes.length !== source.byteLength)
          throw new ParsingError('PARSE_INPUT_LENGTH_MISMATCH');
        const request: ParseRequest = {
          protocolVersion: 1,
          kind: 'parse',
          documentVersionId,
          pdfSha256: source.pdfSha256,
          byteLength: source.byteLength,
          config: { ...this.config },
          configSha256,
          budget: { ...this.budget },
        };
        const result = await runParserWorker(bytes, request, {
          signal: options.signal,
          onWorkerStarted: this.#onWorkerStarted,
        });
        metrics = result.metrics;
        if (options.signal?.aborted) throw new ParsingError('PARSE_CANCELLED');
        this.#execution?.prepareCommit();
        const createdAt = new Date().toISOString(),
          publication = createParsePublication(result.candidate, createdAt),
          code =
            result.candidate.status === 'no_text'
              ? 'NO_EXTRACTABLE_TEXT'
              : result.candidate.status === 'partial'
                ? 'PARTIAL_PDF_PARSE'
                : null;
        const terminal: Job = {
          ...job,
          status:
            result.candidate.status === 'completed' ? 'completed' : 'partial',
          failureCode: code,
          checkpoint: {
            ...checkpoint,
            phase: 'published',
            parseArtifactId: publication.artifact.id,
            status: result.candidate.status,
            pageCount: publication.artifact.pageCount,
            blockCount: publication.artifact.blockCount,
          },
        };
        const published = await this.library.publishParse({
          candidate: result.candidate,
          createdAt,
          job: terminal,
          signal: options.signal,
          jobLease: this.#execution?.lease,
          mapJob: this.#execution
            ? (job) => this.#execution!.mapJob(job, true)
            : undefined,
        });
        return {
          jobId: id,
          documentVersionId,
          parseArtifactId: published.artifact.id,
          status: published.artifact.status,
          code,
          duplicate: published.duplicate,
          metrics,
        };
      } catch (error) {
        const code = failureCode(error),
          cancelled = code === 'PARSE_CANCELLED';
        const terminal: Job = {
          ...job,
          status: cancelled ? 'cancelled' : 'failed',
          cancelRequested: cancelled,
          failureCode: code,
          checkpoint: {
            ...checkpoint,
            phase: cancelled ? 'cancelled' : 'failed',
            code,
          },
        };
        this.library.transaction((w) => {
          if (this.#execution) this.#execution.writeJob(w, terminal, true);
          else w.putJob(terminal);
        });
        return {
          jobId: id,
          documentVersionId,
          parseArtifactId: null,
          status: cancelled ? 'cancelled' : 'failed',
          code,
          duplicate: false,
          metrics,
        };
      }
    });
  }
  getSaved(
    parseArtifactId: string,
  ): { artifact: ParseArtifact; blocks: EvidenceBlock[] } | null {
    const artifact = this.library.getParseArtifact(parseArtifactId);
    return artifact
      ? { artifact, blocks: this.library.listEvidenceBlocks(parseArtifactId) }
      : null;
  }
}
