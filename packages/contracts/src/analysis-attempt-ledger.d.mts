// Copyright (c) 2026 quallucan
/** Read-only validation of declarations; not Host/dispatch/receipt authentication. */
export type LedgerUsage = {
  requests: number;
  toolCalls: number;
  tokens: number;
  costUsd: number | null;
};
export type DomainAttempt = {
  attemptId: string;
  attemptIndex: number;
  grantId: string;
  execution:
    | 'not_started'
    | 'running'
    | 'completed'
    | 'failed'
    | 'cancelled'
    | 'timed_out';
  candidate: 'absent' | 'received' | 'rejected' | 'accepted';
  candidateDigest: string | null;
  validationReportDigest: string | null;
  settlement: 'not_applicable' | 'known' | 'unknown';
  receiptDigest: string | null;
  knownUsage: LedgerUsage | null;
  reservation: LedgerUsage;
  dispatchWitness: {
    status: 'not_dispatched_proven' | 'started' | 'indeterminate';
    observedRequests: number;
  };
  firstFailure: string | null;
  cleanup: {
    status: 'not_started' | 'exited' | 'failed' | 'unknown';
    workerExited: boolean | null;
  };
  startedAtMs: number | null;
  endedAtMs: number | null;
};
export type AnalysisLedgerVersion =
  | { schemaVersion: 1; kind: 'pov-analysis-attempt-ledger-1' }
  | { schemaVersion: 2; kind: 'pov-analysis-attempt-ledger-2' };
export type AnalysisAttemptLedger = AnalysisLedgerVersion & {
  parentRunId: string;
  policyVersion: 'pov-analysis-attempt-policy-1';
  identity: {
    documentBinding: {
      paperId: string;
      documentVersionId: string;
      parseArtifactId: string;
      pdfSha256: string;
    };
    sourceSha256: string;
    harnessSha256: string;
    candidateSchemaSha256: string;
    rulesSha256: string;
    configSha256: string;
    datasetSha256: string | null;
    budgetSha256: string;
  };
  deadlineAtMs: number;
  attempts: DomainAttempt[];
  totals: {
    known: boolean;
    complete: LedgerUsage | null;
    knownSubtotal: LedgerUsage;
    reservations: LedgerUsage;
    dispatchWitnesses: number;
  };
};
export function analysisContractSnapshot(
  input: unknown,
  maxBytes?: 8192 | 24576 | 49152,
): unknown;
export function canonicalAnalysisJson(
  input: unknown,
  maxBytes?: 8192 | 24576 | 49152,
): string;
export function analysisContractDigest(
  input: unknown,
  maxBytes?: 8192 | 24576 | 49152,
): string;
export type FixtureAttemptLedger = Omit<
  AnalysisAttemptLedger,
  'schemaVersion' | 'kind' | 'policyVersion' | 'attempts'
> & {
  schemaVersion: 3;
  kind: 'pov-analysis-attempt-ledger-3';
  policyVersion: 'pov-analysis-attempt-policy-2';
  attempts: (Omit<DomainAttempt, 'dispatchWitness'> & {
    w: [number, number, number, number, number, number, number, number];
  })[];
};
export function analysisStableId(domain: string, value: string): string;
export const FIXTURE_PHASE_SLOT_LIMIT: 128;
export function createFixturePhaseFold(grantRequests: number): {
  observe(input: unknown, allocated?: boolean): boolean;
  facts(): {
    n: number;
    h: number;
    flags: number;
    count: number;
    hasWorkerPrior: boolean;
    workerTraceEnded: boolean;
  };
  acceptsWitnessSummary(n: number, h: number, flagsAtClose: number): boolean;
  snapshot(): import('./ipc-types.js').ModelPhaseDiagnostic[];
};
export function unsettledAttemptExecution(
  cause: string | null,
): 'cancelled' | 'timed_out' | 'failed';
export function validateFixtureAttemptLedger(
  input: unknown,
): FixtureAttemptLedger;
export function readFixtureAttemptLedger(text: unknown): {
  ledger: FixtureAttemptLedger;
  byteSha256: string;
};
export function analysisAttemptLedgerSchemas(): [any, any];
export function analysisFixtureAttemptLedgerSchema(): any;
export function isExtendedAnalysisFailure(code: string | null): boolean;
export function analysisLedgerVersionFor(
  totals: Pick<AnalysisAttemptLedger['totals'], 'knownSubtotal'>,
  attempts: readonly Pick<DomainAttempt, 'knownUsage' | 'firstFailure'>[],
): AnalysisLedgerVersion;
export function validateAnalysisAttemptLedger(
  input: unknown,
): AnalysisAttemptLedger;
/** Exact supplied UTF-8 JSON text, no file access; rejects duplicate keys. */
export function readAnalysisAttemptLedger(text: unknown): {
  ledger: AnalysisAttemptLedger;
  byteSha256: string;
};
