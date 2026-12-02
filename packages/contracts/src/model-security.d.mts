export const MODEL_RESPONSE_POLICY: Readonly<{
  version: 'pov-sse-budget-2';
  responseBytes: 2097152;
  frameBytes: 65536;
  frames: 8192;
  toolArgumentBytes: 65536;
  textBytes: 32768;
  thinkingBytes: 32768;
}>;
export type ModelOutputLimitDiagnostic = Readonly<{
  schemaVersion: 1;
  boundary:
    | 'response_bytes'
    | 'sse_frame_bytes'
    | 'sse_frames'
    | 'tool_argument_bytes'
    | 'text_bytes'
    | 'thinking_bytes'
    | 'output_tokens'
    | 'finish_length';
  observed: number | null;
  limit: number;
  httpRequests: number;
  streamRequests: number;
  responseBytes: number;
  usage: Readonly<{
    input: number;
    output: number;
    cacheRead: number;
    cacheWrite: number;
    totalTokens: number;
  }> | null;
  textCharacters: number;
  thinkingCharacters: number;
  toolArgumentCharacters: number;
  request: Readonly<{
    stream: boolean | null;
    tokenLimitField: 'max_tokens' | 'max_completion_tokens' | null;
    tokenLimit: number | null;
    thinking: 'absent' | 'disabled' | 'enabled' | 'other';
  }>;
}>;
export function normalizeModelOutputLimitDiagnostic(
  value: unknown,
): ModelOutputLimitDiagnostic | null;
export class ModelBoundaryError extends Error {
  readonly code: string;
  readonly diagnostic?: ModelOutputLimitDiagnostic;
  readonly budgetDiagnostic?: ModelBudgetDiagnostic;
  workerExited?: true;
  constructor(code: string, diagnostic?: unknown);
}
export function redactText(text: string, secrets: readonly string[]): string;
export function redactValue(
  value: unknown,
  secrets: readonly string[],
): unknown;
export class SecretTextFilter {
  constructor(secrets: readonly string[]);
  push(text: string): string;
  end(): string;
}
export function normalizeProviderError(error: unknown): {
  code: string;
  retryable: boolean;
  retryAfterSeconds: number | null;
};
import type { ModelConfig, ModelLimits, ModelReceipt } from './ipc.d.ts';
export function matchesConfiguredModelEstimate(
  usage: Readonly<NonNullable<ModelReceipt['usage']>>,
  pricing: ModelConfig['pricing'],
  estimate: number,
  requests: number,
): boolean;
export const MAX_MODEL_PRICE_PER_MILLION: 100000;
export function isRequestedModelProvider(value: unknown): value is string;
export function isRequestedModelAlias(value: unknown): value is string;
export function validateModelConfig(value: unknown): ModelConfig;
export function validateModelLimits(
  value?: unknown,
): Required<Omit<ModelLimits, 'maxCostUsd'>> & { maxCostUsd?: number };

export function createModelDeadline(
  deadlineAtMs: number | undefined,
  parentSignal?: AbortSignal,
): {
  readonly signal: AbortSignal;
  check(): void;
  dispose(): void;
};

/** Internal, opt-in side channel. Each origin has its own monotonic time origin. */
export type ModelPhaseDiagnostic = Readonly<{
  schemaVersion: 1;
  origin: 'host' | 'worker';
  sequence: number;
  elapsedMs: number;
  phase:
    | 'host-start'
    | 'worker-spawn'
    | 'worker-boot'
    | 'run-sent'
    | 'watchdog-fired'
    | 'abort-sent'
    | 'worker-close'
    | 'run-start'
    | 'runtime-start'
    | 'sdk-import-start'
    | 'sdk-import-ready'
    | 'model-runtime-start'
    | 'model-runtime-ready'
    | 'session-start'
    | 'summary-ready'
    | 'stdin-ended'
    | 'shutdown-wait'
    | 'dispose-start'
    | 'dispose-complete'
    | 'main-complete'
    | 'session-ready'
    | 'payload-ready'
    | 'fetch-start'
    | 'response-headers'
    | 'response-first-byte'
    | 'tool-start'
    | 'tool-end'
    | 'settled'
    | 'relative-deadline'
    | 'absolute-deadline'
    | 'cancelled'
    | 'abort-start'
    | 'abort-complete'
    | 'trace-truncated';
  requestIndex: number;
  exitCode?: number | null;
  exitSignal?: 'SIGKILL' | 'SIGTERM' | 'SIGINT' | 'other' | null;
}>;
export function normalizeModelPhaseDiagnostic(
  value: unknown,
): ModelPhaseDiagnostic | null;
export function createModelPhaseEmitter(
  origin: ModelPhaseDiagnostic['origin'],
  sink?: (event: ModelPhaseDiagnostic) => unknown,
): (
  phase: ModelPhaseDiagnostic['phase'],
  requestIndex?: number,
  close?: Pick<ModelPhaseDiagnostic, 'exitCode' | 'exitSignal'>,
) => void;

export type ModelBudgetDiagnostic = Readonly<{
  schemaVersion: 1;
  kind: 'pov-model-budget-diagnostic-v1';
  boundary:
    | 'request_body_bytes'
    | 'context_estimate'
    | 'cumulative_reservation'
    | 'reserved_cost'
    | 'reported_usage'
    | 'reported_cost'
    | 'requests'
    | 'tool_calls';
  requestIndex: number;
  observed: number;
  limit: number;
  reportedTokens: number | null;
  reservedTokens: number | null;
}>;
export const MODEL_BUDGET_POLICY: Readonly<{
  version: 'pov-model-budget-2';
  requestBytes: 262144;
  maxima: Readonly<{
    timeoutMs: 300000;
    maxRequests: 32;
    maxOutputTokens: 8192;
    maxTotalTokens: 2097152;
    maxToolCalls: 64;
  }>;
  analysisDefaults: Readonly<{
    maxAttempts: 2;
    maxRequests: 8;
    maxOutputTokens: 4096;
    maxTotalTokens: 262144;
    maxToolCalls: 32;
    timeoutMs: 45000;
  }>;
}>;
export function normalizeModelBudgetDiagnostic(
  value: unknown,
  code?: string,
): ModelBudgetDiagnostic | null;
export function normalizeModelUsage(
  value: unknown,
): Readonly<NonNullable<import('./ipc.d.ts').ModelReceipt['usage']>> | null;
export function validateAnalysisBudget(value?: unknown): Readonly<
  Required<Omit<ModelLimits, 'maxCostUsd'>> & {
    maxAttempts: number;
    maxCostUsd?: number;
  }
>;
export class ModelBudgetLedger {
  constructor(config: ModelConfig, limits?: ModelLimits);
  reserve(bytes: number): number;
  settle(index: number, usage: unknown): boolean;
  consumeTool(): void;
  snapshot(): Readonly<{
    requests: number;
    toolCalls: number;
    usageKnown: boolean;
    reportedTokens: number | null;
    reservedTokens: number;
    estimatedCostUsd: number | null;
    reservedCostUsd: number | null;
  }>;
}
