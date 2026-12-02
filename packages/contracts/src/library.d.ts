export type ClassificationDimension =
  'publicationVenue' | 'articleForm' | 'researchNature' | 'subject';
export type MetadataSource = {
  source: 'pdf' | 'crossref' | 'manual' | 'other';
  verified: boolean;
  documentVersionId?: string;
  evidenceBlockId?: string;
  url?: string;
};
export type NamedEntity = { id: string; name: string };
export type PublicationDate = {
  value: string;
  precision: 'year' | 'month' | 'day';
  kind: 'online' | 'issue' | 'preprint' | 'other';
};
export type ClassificationCandidate = {
  recordId: string;
  value: string;
  source: string;
};
export type ClassificationField = {
  values: string[];
  manual: boolean;
  conflict: boolean;
  candidates: ClassificationCandidate[];
  summary?: {
    candidateCount: number;
    candidatesTruncated: boolean;
    sourceValueCount: number | null;
    sourceValuesTruncated: boolean;
    valueLimit: 1000;
    candidateLimit: 200;
  };
};
export type Classification = { schemaVersion: 1 } & Record<
  ClassificationDimension,
  ClassificationField
>;
export type HistoryMetadata = {
  title: {
    value: string | null;
    state: 'known' | 'unknown';
    source: MetadataSource | null;
  };
  authors: {
    values: NamedEntity[];
    state: 'known' | 'unknown';
    source: MetadataSource | null;
  };
  publicationDate: {
    value: string | null;
    precision: PublicationDate['precision'] | null;
    kind: PublicationDate['kind'] | null;
    state: 'known' | 'unknown';
    source: MetadataSource | null;
  };
  firstAffiliation: {
    value: NamedEntity | null;
    state: 'known' | 'needs_confirmation';
    source: MetadataSource | null;
  };
};
export type HistorySort = 'opened' | 'published' | 'imported';
export type HistoryRequest = {
  pageSize?: number;
  sort?: HistorySort;
  search?: string;
  tag?: string;
  favorite?: boolean;
  readingState?: 'unread' | 'reading' | 'read';
  deleted?: 'exclude' | 'only' | 'include';
  cursor?: string;
};
export type HistoryCard = HistoryMetadata & {
  schemaVersion: 1;
  paperId: string;
  doi: string | null;
  tags: string[];
  favorite: boolean;
  readingState: 'unread' | 'reading' | 'read';
  importedAt: string;
  lastOpenedAt: string | null;
  deletedAt: string | null;
  selectedDocumentVersionId: string | null;
  bibliographicRecordId: string | null;
  manualRevision: boolean;
  documentState: 'metadata_only' | 'attached_unchecked';
  extractability:
    'unknown' | 'extractable' | 'not_extractable' | 'partial' | 'failed' | null;
  lastJobStatus:
    | 'queued'
    | 'running'
    | 'completed'
    | 'failed'
    | 'cancelled'
    | 'interrupted'
    | 'partial'
    | null;
  classification: Classification;
};
export type HistoryPage = { items: HistoryCard[]; nextCursor: string | null };

export type ClassificationCandidateItem = ClassificationCandidate & {
  dimension: ClassificationDimension;
  labelIndex: number;
};
export type ClassificationCandidatePage = {
  items: ClassificationCandidateItem[];
  nextCursor: string | null;
};
export type ClassificationCandidateRequest = {
  dimension?: ClassificationDimension;
  pageSize?: number;
  cursor?: string;
};
