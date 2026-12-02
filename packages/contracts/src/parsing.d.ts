export type ParserVersion = 'pdfjs-6.5.438/pov-text-1';
// The lite profile is enabled only by the Reading Lite worker/package.
export type ConfigVersion = 'digital-text-v1' | 'reading-lite-page-v1';
export type CoordinateQuality = 'exact' | 'approximate' | 'page_only';
export type NormalizedRect = {
  left: number;
  top: number;
  right: number;
  bottom: number;
};
export type PageGeometry = {
  viewBox: [number, number, number, number];
  rotation: 0 | 90 | 180 | 270;
  userUnit: number;
  width: number;
  height: number;
  origin: 'top_left';
  unit: 'pt';
};
export type CoordinateReason =
  | null
  | 'FONT_METRICS_ESTIMATE'
  | 'MISSING_GEOMETRY'
  | 'INVALID_GEOMETRY'
  | 'CLIPPED'
  | 'COORDINATES_UNRELIABLE';
export type ParsePageError =
  | null
  | 'NO_EXTRACTABLE_TEXT'
  | 'PAGE_TEXT_FAILED'
  | 'PAGE_GEOMETRY_UNRELIABLE'
  | 'UNSUPPORTED_TEXT_ENCODING';
export type ParseStatus = 'completed' | 'partial' | 'no_text';
export type Layout = 'single_column' | 'two_column' | 'ambiguous' | 'no_text';
export type ParseConfig = {
  version: ConfigVersion;
  readingOrder: 'columns-v1';
  coordinateConvention: 'visible-rotated-top-left-normalized-v1';
  maxPages: number;
  maxBlocks: number;
  maxTextCharacters: number;
  maxBlockCharacters: number;
};
export type ParserBudget = {
  maxBytes: number;
  timeoutMs: number;
  maxOutputBytes: number;
};
export type ParseRequest = {
  protocolVersion: 1;
  kind: 'parse';
  documentVersionId: string;
  pdfSha256: string;
  byteLength: number;
  config: ParseConfig;
  configSha256: string;
  budget: ParserBudget;
};
export type CandidateBlock = {
  sourceItemIndex: number;
  order: number;
  text: string;
  coordinateQuality: CoordinateQuality;
  rect: NormalizedRect | null;
  coordinateReason: CoordinateReason;
};
export type CandidatePage = {
  pageIndex: number;
  geometry: PageGeometry | null;
  layout: Layout;
  sourceItemCount: number;
  blocks: CandidateBlock[];
  errorCode: ParsePageError;
};
export type ParseCandidate = {
  schemaVersion: 1;
  documentVersionId: string;
  pdfSha256: string;
  parserVersion: ParserVersion;
  configVersion: ConfigVersion;
  configSha256: string;
  status: ParseStatus;
  pageCount: number;
  pages: CandidatePage[];
};
export type EvidenceBlock = {
  schemaVersion: 1;
  id: string;
  parseArtifactId: string;
  documentVersionId: string;
  pdfSha256: string;
  parserVersion: ParserVersion;
  configVersion: ConfigVersion;
  configSha256: string;
  pageIndex: number;
  blockIndex: number;
  sourceItemIndex: number;
  text: string;
  coordinateQuality: CoordinateQuality;
  rect: NormalizedRect | null;
  coordinateReason: CoordinateReason;
};
export type ParsePageSummary = Omit<CandidatePage, 'blocks'> & {
  blockCount: number;
  textCharacters: number;
};
export type ParseArtifact = {
  schemaVersion: 1;
  id: string;
  documentVersionId: string;
  pdfSha256: string;
  parserVersion: ParserVersion;
  configVersion: ConfigVersion;
  configSha256: string;
  resultSha256: string;
  objectSha256: string;
  objectRef: string;
  byteLength: number;
  status: ParseStatus;
  pageCount: number;
  pages: ParsePageSummary[];
  blockCount: number;
  textCharacters: number;
  quality: {
    exactBlocks: number;
    approximateBlocks: number;
    pageOnlyBlocks: number;
    textPages: number;
    noTextPages: number;
    failedPages: number;
  };
  errors: { pageIndex: number; code: Exclude<ParsePageError, null> }[];
  createdAt: string;
};
export type ParsePublication = {
  artifact: ParseArtifact;
  blocks: EvidenceBlock[];
  content: Uint8Array;
};
export type ParserMetrics = {
  elapsedMs: number;
  peakHeapUsed: number;
  peakRss: number;
  nodeVersion: string;
  nodePermission: {
    addons: boolean;
    child: boolean;
    worker: boolean;
    fsWrite: boolean;
  };
};
export type ParseResponse =
  | {
      protocolVersion: 1;
      kind: 'result';
      candidate: ParseCandidate;
      metrics: ParserMetrics;
    }
  | { protocolVersion: 1; kind: 'error'; code: string };
