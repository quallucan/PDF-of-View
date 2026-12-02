// Copyright (c) 2026 quallucan
export const ANALYSIS_CONTRACT_VERSION: 'pov-analysis-candidate-2';
export function matchesStoredAnalysisRevision(
  run: { analysisRunId: string; createdAt: string; validation: unknown },
  section: { revisionId: string; cardId: string },
  row: Record<string, unknown> | undefined,
): boolean;
export const ANALYSIS_EVIDENCE_TOOLS: readonly string[];
export const SYNTHETIC_DIRECT_SUBMIT_FINAL_PROFILE: Readonly<{
  version: 'synthetic-direct-submit-final-1';
  sdkVersion: '1.4.0';
  minModelRequests: 2;
  submitTool: 'submit_analysis';
}>;
export const W2_FIXTURE_PROFILE: 'synthetic-direct-submit-final-2';
export type ProjectedAnalysisEvent = Readonly<{
  type: string;
  sequence: number;
  tool?: string;
  isError?: boolean;
  textCharacters?: number;
}>;
export function projectAnalysisEvidenceEvent(
  input: unknown,
): ProjectedAnalysisEvent | null;
export function isValidFixtureEventPrefix(trace: unknown): boolean;
export function isSuccessfulFixtureAttempt(
  trace: unknown,
  receipt: unknown,
): boolean;
export type AnalysisRule = Readonly<{
  ruleId: string;
  stage: string;
  scope: string;
  repairability: 'domain' | 'never';
  legacyCode: string;
  constraint: string;
}>;
export const ANALYSIS_RULES: readonly AnalysisRule[];
export const ANALYSIS_RULES_SHA256: string;
export const analysisDimensions: readonly [
  'venueType',
  'articleForm',
  'researchTypes',
  'disciplines',
  'topics',
];
export function analysisClassificationRules(): Readonly<{
  normalize: readonly string[];
  canonical: Readonly<Record<string, readonly string[]>>;
  aliases: Readonly<Record<string, Readonly<Record<string, string>>>>;
  lookup: string;
  invalidLookup: readonly string[];
  freeText: Readonly<{ dimensions: readonly string[]; rule: string }>;
}>;
export function normalizeAnalysisLabel(dimension: string, raw: string): string;
export function normalizeRawLabel(
  dimension: string,
  raw: string,
): {
  normalizedValue: string;
  normalizationReason: 'canonical' | 'alias' | 'free_text' | 'unknown_mapping';
};
export function normalizeRawNumber(raw: string): {
  normalizedValue: number | null;
  normalizationReason:
    'parsed' | 'unsupported_syntax' | 'non_finite' | 'precision_loss';
};
export type ClaimStateRule =
  'unknown_text' | 'unknown_numbers' | 'reported_text_missing';
export function claimStateRules(claim: {
  state: string;
  text: string | null;
  numbers: readonly unknown[];
}): ClaimStateRule[];
export function hasExplicitNotReportedEvidence(
  evidence: readonly { quote: string }[],
): boolean;
export function requiresReportedNumbers(
  kind: string,
  claim: { state: string; nature: string },
): boolean;
export type NumberRule =
  | 'number_reference'
  | 'number_raw_span'
  | 'number_normalized_syntax'
  | 'number_normalized_value'
  | 'number_unit'
  | 'number_condition'
  | 'number_same_excerpt';
export function numberRules(
  number: {
    rawText: string;
    normalizedValue: number | null;
    unit: string | null;
    condition: string | null;
    evidenceBlockId: string;
  },
  evidence: readonly { blockId: string; quote: string }[],
): NumberRule[];
