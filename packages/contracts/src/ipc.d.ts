import type {
  HistoryCard,
  HistoryMetadata,
  MetadataSource,
} from './library.js';
/** Protocol 1 remains JSONL; accepting a job never implies completion. */
export type IpcMethod =
  | 'hello'
  | 'ping'
  | 'shutdown'
  | 'history.list'
  | 'history.read'
  | 'paper.open'
  | 'paper.read'
  | 'job.get'
  | 'job.cancel'
  | 'library.import'
  | 'doi.resolve'
  | 'document.parse'
  | 'import.get'
  | 'import.candidate'
  | 'library.confirm'
  | 'classification.listCandidates'
  | 'paper.update'
  | 'metadata.revise'
  | 'parse.get'
  | 'classification.set'
  | 'paper.delete'
  | 'paper.restore'
  | 'library.refreshConfirmation'
  | 'models.list'
  | 'credentials.set'
  | 'credentials.remove'
  | 'credentials.status'
  | 'connection.test'
  | 'analysis.start'
  | 'analysis.get';
export type JobState =
  | 'queued'
  | 'validating'
  | 'importing'
  | 'parsing'
  | 'analyzing'
  | 'verifying'
  | 'waiting_user'
  | 'cancelling'
  | 'completed'
  | 'partial'
  | 'failed'
  | 'cancelled'
  | 'interrupted';
export type IpcCommand = {
  protocolVersion: '1';
  requestId: string;
  type: 'command';
  method: IpcMethod;
  payload: Record<string, unknown>;
};
export type IpcResult<T extends object = Record<string, unknown>> = {
  protocolVersion: '1';
  requestId: string;
  type: 'result';
  method: IpcMethod;
  payload: T;
};
export type IpcAccepted = {
  protocolVersion: '1';
  requestId: string;
  type: 'accepted';
  method: IpcMethod;
  jobId: string;
  payload: { state: JobState; duplicate: boolean };
};
export type IpcError = {
  protocolVersion: '1';
  requestId: string | null;
  type: 'error';
  error: { code: string; message: string };
};
export type JobView = {
  jobId: string;
  paperId: string | null;
  status:
    | 'queued'
    | 'running'
    | 'completed'
    | 'partial'
    | 'failed'
    | 'cancelled'
    | 'interrupted';
  state: JobState;
  cancelRequested: boolean;
  failureCode: string | null;
  retryCount: number;
  sequence: number;
  result: Record<string, unknown>;
  checkpoint: Record<string, unknown> | null;
};
export type IpcEvent = {
  protocolVersion: '1';
  type: 'event';
  jobId: string;
  requestId: string | null;
  sequence: number;
  state: JobState;
  at: string;
  payload: { failureCode: string | null; result: Record<string, unknown> };
};
export type IpcEnvelope =
  IpcCommand | IpcResult | IpcAccepted | IpcError | IpcEvent;

/** Controlled JSON sections only: never arbitrary paths, SQL, PDF or credentials. */
export type PaperReadSection =
  | 'paper'
  | 'card'
  | 'bibliographicRecords'
  | 'metadataRevisions'
  | 'documentVersions'
  | 'latestJob';
export type PaperReadReference = {
  paperId: string;
  section: PaperReadSection;
  sha256: string;
  byteLength: number;
  count?: number;
};
export type PaperReadChunk = PaperReadReference & {
  offset: number;
  nextOffset: number | null;
  eof: boolean;
  encoding: 'base64';
  data: string;
};
/** Ordinary results retain their full prior shape. Large results expose all six exact references. */
export type PaperOpenProjection = {
  dataMode: 'referenced';
  paperId: string;
  selectedDocumentVersionId: string | null;
  card: unknown | null;
  fileState: 'available' | 'unavailable' | 'metadata_only';
  failureCode: string | null;
  references: Record<PaperReadSection, PaperReadReference>;
};

/** IPC-only display previews: complete metadata remains in the exact card reference. */
export type HistoryPreviewText = { value: string | null; truncated: boolean };
export type HistorySourcePreview = {
  source: MetadataSource | null;
  sourceTruncated: boolean;
};
export type HistoryCardProjection = {
  paperId: string;
  dataMode: 'referenced';
  cardReference: PaperReadReference & { readMethod: 'history.read' };
  summary: {
    title: HistoryPreviewText &
      HistorySourcePreview & { state: HistoryMetadata['title']['state'] };
    authors: HistorySourcePreview & {
      names: HistoryPreviewText[];
      totalCount: number;
      truncated: boolean;
      state: HistoryMetadata['authors']['state'];
    };
    publicationDate: Omit<HistoryMetadata['publicationDate'], 'source'> &
      HistorySourcePreview;
    firstAffiliation: HistoryPreviewText &
      HistorySourcePreview & {
        state: HistoryMetadata['firstAffiliation']['state'];
      };
  };
};
export type HistoryIpcPage = {
  items: (HistoryCard | HistoryCardProjection)[];
  nextCursor: string | null;
  transport: { pageSizeLimit: 10; effectivePageSize: number };
};

/** B08 additive model connection boundary; no analysis.start success surface. */
export type ModelApi = 'openai-completions' | 'anthropic-messages';
export type ModelConfig = {
  provider: string;
  model: string;
  api: ModelApi;
  baseUrl: string;
  allowInsecureLocal?: boolean;
  contextWindow?: number;
  pricing?: {
    input: number;
    output: number;
    cacheRead: number;
    cacheWrite: number;
  };
};
export type ModelLimits = {
  maxToolCalls?: number;
  timeoutMs?: number;
  maxRequests?: number;
  maxOutputTokens?: number;
  maxTotalTokens?: number;
  maxCostUsd?: number;
};
export type ModelScopeInput = { paperId: string; documentVersionId: string };
export type NormalizedModelEvent = {
  type:
    'model-start' | 'text-delta' | 'tool-start' | 'tool-end' | 'model-settled';
  sequence: number;
  text?: string;
  tool?: string;
  isError?: boolean;
};
export type ModelReceipt = {
  status: 'completed';
  provider: string;
  model: string;
  api: ModelApi;
  sdkVersion: string;
  /** Provider-reported values, null if not reported; never inferred from a requested alias. */
  responseModel: string | null;
  responseId: string | null;
  configSha256: string;
  resourceSha256: string;
  settled: true;
  finishReason: 'stop';
  textSha256: string;
  textCharacters: number;
  modelRequests: number;
  toolCalls: number;
  usage: {
    input: number;
    output: number;
    cacheRead: number;
    cacheWrite: number;
    totalTokens: number;
  } | null;
  estimatedCostUsd: number | null;
  priceSource: 'user-provided' | 'unknown';
  sessionStored: false;
  activeTools: string[];
  contextFileCount: 0;
  extensionCount: 0;
  workerPid?: number;
  workerExited?: true;
};
