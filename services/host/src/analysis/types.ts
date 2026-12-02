import type {
  ModelConfig,
  ModelLimits,
  ModelReceipt,
} from '@pdf-of-view/contracts/ipc-types';
import type { EvidenceBlock } from '@pdf-of-view/contracts/parsing-types';
import type { ModelPhaseDiagnostic } from '@pdf-of-view/contracts/model-security';
export const SECTION_KINDS = [
  'metadata',
  'background',
  'methods',
  'results',
  'limitations',
  'D0',
  'D1',
] as const;
export type SectionKind = (typeof SECTION_KINDS)[number];
export type AnalysisScope = 'overview' | SectionKind;
export type AnalysisSource = {
  paperId: string;
  documentVersionId: string;
  pdfSha256: string;
  artifact: {
    id: string;
    documentVersionId: string;
    pdfSha256: string;
    parserVersion: string;
    configSha256: string;
    objectSha256: string;
    status: string;
  };
  blocks: EvidenceBlock[];
  metadata: Record<string, unknown>;
  labels?: {
    dimension: string;
    rawValue: string;
    source: string;
    recordId: string;
  }[];
  overrides?: Record<string, string[]>;
};
export type Citation = { blockId: string; quote: string };
export type ReportedNumber = {
  rawText: string;
  normalizedValue: number | null;
  unit: string | null;
  condition: string | null;
  evidenceBlockId: string;
};
export type AnalysisClaim = {
  state: 'reported' | 'unknown' | 'not_reported' | 'not_applicable';
  nature: 'reported_fact' | 'author_interpretation' | 'model_inference';
  text: string | null;
  evidence: Citation[];
  missingEvidenceReason: string | null;
  numbers: ReportedNumber[];
};
export type AnalysisSection = { kind: SectionKind; claims: AnalysisClaim[] };
export type AnalysisLabel = {
  dimension:
    'venueType' | 'articleForm' | 'researchTypes' | 'disciplines' | 'topics';
  rawValue: string;
  normalizedValue: string;
  evidenceBlockIds: string[];
  missingEvidenceReason: string | null;
};
export type AnalysisCandidate = {
  schemaVersion: 1;
  documentVersionId: string;
  parseArtifactId: string;
  pdfSha256: string;
  sections: AnalysisSection[];
  classification: AnalysisLabel[];
  confidence?: number;
};
export type AnalysisContext = {
  source: AnalysisSource;
  scope: AnalysisScope;
  cacheKey: string;
  sourceSha256: string;
  harnessVersion: string;
  harnessSha256: string;
  schemaSha256: string;
  modelConfig: ModelConfig;
  prompt: string;
  candidateSchema: Record<string, unknown>;
  selectedBlocks: EvidenceBlock[];
  index: { id: string; pageIndex: number; preview: string }[];
  indexTotal: number;
  truncated: boolean;
};
export type Validation = {
  ok: boolean;
  codes: string[];
  candidate: AnalysisCandidate | null;
  usableSections: AnalysisSection[];
  missingEvidence: boolean;
};
export type AnalysisModel = {
  analyzeCandidate(
    input: {
      config: ModelConfig;
      credentialMode: 'memory' | 'system';
      limits: ModelLimits;
      scope: { paperId: string; documentVersionId: string };
      analysis: {
        prompt: string;
        parseArtifactId: string;
        candidateSchema: Record<string, unknown>;
      };
    },
    options?: {
      signal?: AbortSignal;
      deadlineAtMs?: number;
      /** Host-issued identity for the explicit local fixture observer only. */
      fixtureAttempt?: Readonly<{
        attemptId: string;
        attemptIndex: number;
        grantId: string;
        /** Host owns actual dispatch, callbacks and closure for local W2. */
        returnGate?: Readonly<{
          fullWindow: boolean;
          open(): boolean;
          rejectObservation(): void;
          observeEvent(value: unknown): void;
          observePhase(value: unknown): void;
          observeReceipt(value: unknown): void;
          invoke(
            start: () => Promise<unknown>,
            returnedEventCount: () => number | null,
          ): Promise<{
            candidate: unknown;
            receipt: ModelReceipt;
          }>;
        }>;
      }>;
      onReceipt?: (receipt: ModelReceipt) => void;
      onDiagnostic?: (event: ModelPhaseDiagnostic) => unknown;
    },
  ): Promise<{ candidate: unknown; receipt: ModelReceipt }>;
};
export type AnalysisBudgetConfig = {
  maxToolCalls?: number;
  maxAttempts?: number;
  maxRequests?: number;
  maxOutputTokens?: number;
  maxTotalTokens?: number;
  maxCostUsd?: number;
  timeoutMs?: number;
};
export class AnalysisError extends Error {
  constructor(public readonly code: string) {
    super(code);
  }
}
