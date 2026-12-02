// Copyright (c) 2026 quallucan
import { createHash, randomUUID } from 'node:crypto';
import { types as nodeTypes } from 'node:util';
import {
  ModelBoundaryError,
  MODEL_BUDGET_POLICY,
  matchesConfiguredModelEstimate,
  normalizeModelPhaseDiagnostic,
  normalizeModelUsage,
  isRequestedModelProvider,
  isRequestedModelAlias,
  validateAnalysisBudget,
  validateModelConfig,
} from '@pdf-of-view/contracts/model-security';
import {
  analysisContractSnapshot,
  analysisContractDigest,
  analysisLedgerVersionFor,
  isExtendedAnalysisFailure,
  validateAnalysisAttemptLedger,
  validateFixtureAttemptLedger,
  createFixturePhaseFold,
  unsettledAttemptExecution,
  FIXTURE_PHASE_SLOT_LIMIT,
  type AnalysisAttemptLedger,
  type DomainAttempt,
} from '@pdf-of-view/contracts/analysis-attempt-ledger';
import type {
  ModelConfig,
  ModelLimits,
  ModelReceipt,
} from '@pdf-of-view/contracts/ipc-types';
import {
  ANALYSIS_EVIDENCE_TOOLS,
  isSuccessfulFixtureAttempt,
  isValidFixtureEventPrefix,
  projectAnalysisEvidenceEvent,
  type ProjectedAnalysisEvent,
} from '@pdf-of-view/contracts/analysis-contract';
import { analysisStableId } from './context-builder.js';
import {
  snapshotValidationReport,
  validationReportFirstFailure,
} from './validation-report.js';
import { AnalysisError, type AnalysisBudgetConfig } from './types.js';
import {
  fixtureDispatchDecision,
  fixtureRunningDecision,
  grantDeadlineFailureAt,
  isFixtureOperation,
  type FixtureOperation,
} from './fixture-operation.js';

export type AttemptUsage = {
  requests: number;
  toolCalls: number;
  tokens: number;
  costUsd: number | null;
};
export type AttemptBinding = {
  parentRunId: string;
  paperId: string;
  documentVersionId: string;
  parseArtifactId: string;
  pdfSha256: string;
  provider: string;
  model: string;
  api: 'openai-completions' | 'anthropic-messages';
  /** SHA-256 of JSON.stringify(validateModelConfig(config)), NOT result canonical hash. */
  receiptConfigSha256: string;
};
/** Host-only opt-in. Resource hashes are declarations, not file authentication. */
export type DomainLedgerOptions = {
  identity: AnalysisAttemptLedger['identity'];
  config: ModelConfig;
};
type DomainEvent =
  | 'started'
  | 'candidate_received'
  | 'receipt_observed'
  | 'execution_terminal'
  | 'validation_recorded';
type DomainMetadata = {
  candidate: 'absent' | 'received' | 'accepted' | 'rejected';
  candidateDigest: string | null;
  validationReportDigest: string | null;
  receipt: { text: string; sha256: string } | null;
  events: DomainEvent[];
};
type FixtureClose = [
  'uninvoked' | 'inner_return' | 'inner_throw' | 'forced',
  number,
  string | null,
];
type FixtureTerminal = {
  close: FixtureClose | null;
  phase: ReturnType<typeof createFixturePhaseFold>;
  events: ProjectedAnalysisEvent[];
  notice: ReturnType<typeof fixtureReceipt> | null;
  kind: number; // p: absent / safe explicit / safe returned / unsafe explicit / unsafe returned
  cut: [number, number];
  protocolFault: boolean;
  competing: number;
  tail: string | null;
  w: [number, number, number, number, number, number, number, number] | null;
};
type FixtureWindow = NonNullable<FixtureTerminal['w']>;

export function fixtureWindowFinanceConflict(w: FixtureWindow): boolean {
  return (w[6] & 24) !== 0 || (w[7] & 6) !== 0;
}

export function fixtureWindowProtocolFault(w: FixtureWindow): boolean {
  return (w[6] & 6) !== 0;
}

/** A guard wins the close, but an already bound window fault can win the cause. */
export function fixtureGuardCloseFailure(
  w: FixtureWindow,
  guard: string,
): string {
  return fixtureWindowFinanceConflict(w)
    ? 'ANALYSIS_USAGE_INVALID'
    : fixtureWindowProtocolFault(w)
      ? 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED'
      : guard;
}

/** A closed natural window can refuse settlement before examining usage. */
export function fixtureNaturalWindowRefusal(
  w: FixtureWindow,
): Extract<ReceiptDecision, { state: 'refused' }> | null {
  const [close, , , , , notice] = w;
  if (
    (close !== 1 && close !== 2) ||
    (!fixtureWindowFinanceConflict(w) && !(close === 1 && notice >= 3))
  )
    return null;
  return {
    state: 'refused',
    execution: 'failed',
    code: 'ANALYSIS_USAGE_INVALID',
  };
}

/** Host refusal that takes priority over a sealed natural throw, if any. */
export function fixtureNaturalThrowHostFailure(
  w: FixtureWindow,
  receiptFailure?: string,
): string | undefined {
  const refusal = fixtureNaturalWindowRefusal(w);
  if (refusal) return refusal.code;
  if (receiptFailure !== undefined) return receiptFailure;
  if (fixtureWindowProtocolFault(w))
    return 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED';
  return w[5] >= 3 ? 'ANALYSIS_USAGE_INVALID' : undefined;
}

/** Shared precedence for a natural throw after this window is sealed. */
export function fixtureNaturalThrowFailure(
  w: FixtureWindow,
  innerFailure: string,
  receiptFailure?: string,
): string {
  const hostFailure = fixtureNaturalThrowHostFailure(w, receiptFailure);
  return hostFailure === undefined ? innerFailure : hostFailure;
}

const fixtureCloseKinds = [
  'uninvoked',
  'inner_return',
  'inner_throw',
  'forced',
] as const;

export type AttemptAccount = {
  attemptId: string;
  attemptIndex: number;
  grantId: string;
  grant: ModelLimits;
  execution: 'running' | 'completed' | 'failed' | 'cancelled' | 'timed_out';
  /** Promise result delivered to orchestrator; NOT SDK submit/ACK state. */
  candidateReturnedToOrchestrator: boolean;
  settlement: 'known' | 'unknown';
  receiptFingerprint: string | null;
  knownUsage: AttemptUsage | null;
  reservation: AttemptUsage;
  firstFailure: string | null;
  cleanup: 'exited' | 'unknown';
  dispatchWitnesses: number;
  legacyValidation: 'not_reached' | 'accepted' | 'rejected';
  startedAtMs: number;
  endedAtMs: number | null;
};
export type AttemptAccounting = {
  schemaVersion: 1;
  kind: 'pov-analysis-attempt-accounting-1';
  /** Transitional finance projection, NOT the complete F02 v2-domain Ledger. */
  compatibility: 'candidate-1-finance-bridge';
  binding: AttemptBinding | null;
  deadlineAtMs: number;
  relativeDeadlineAtMs: number;
  policy: Required<Omit<AnalysisBudgetConfig, 'maxCostUsd'>> &
    Pick<AnalysisBudgetConfig, 'maxCostUsd'>;
  records: AttemptAccount[];
  totals: {
    known: boolean;
    complete: AttemptUsage | null;
    knownSubtotal: AttemptUsage;
    reservations: AttemptUsage;
    dispatchWitnesses: number;
  };
};
const zero = (): AttemptUsage => ({
  requests: 0,
  toolCalls: 0,
  tokens: 0,
  costUsd: 0,
});
const sum = (values: AttemptUsage[]): AttemptUsage =>
  values.reduce(
    (a, b) => ({
      requests: a.requests + b.requests,
      toolCalls: a.toolCalls + b.toolCalls,
      tokens: a.tokens + b.tokens,
      costUsd:
        a.costUsd === null || b.costUsd === null ? null : a.costUsd + b.costUsd,
    }),
    zero(),
  );
const id = (v: unknown) =>
  typeof v === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(v);
const hex = (v: unknown) => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
const failureCodes = new Set([
  'ANALYSIS_SCHEMA_INVALID',
  'ANALYSIS_VERSION_MISMATCH',
  'ANALYSIS_SCOPE_MISMATCH',
  'ANALYSIS_RESULT_LIMIT',
  'ANALYSIS_TIMEOUT',
  'ANALYSIS_CANCELLED',
  'ANALYSIS_QUOTE_MISMATCH',
  'ANALYSIS_NOT_REPORTED_UNSUPPORTED',
  'ANALYSIS_D1_NUMBERS_REQUIRED',
  'ANALYSIS_MISSING_EVIDENCE_REASON',
  'ANALYSIS_EVIDENCE_UNKNOWN',
  'ANALYSIS_NUMBER_MISMATCH',
  'ANALYSIS_UNIT_MISMATCH',
  'ANALYSIS_CONDITION_MISMATCH',
  'ANALYSIS_CLASSIFICATION_INVALID',
  'ANALYSIS_INPUT_CHANGED',
  'ANALYSIS_BUDGET_EXHAUSTED',
  'ANALYSIS_USAGE_INVALID',
  'ANALYSIS_MODEL_FAILED',
  'MODEL_TOOL_FAILED',
  'MODEL_NETWORK_ERROR',
  'MODEL_INVALID_RESPONSE',
  'MODEL_OUTPUT_LIMIT',
  'MODEL_REQUEST_LIMIT',
  'MODEL_CANCELLED',
  'MODEL_DEADLINE_EXCEEDED',
  'MODEL_AUTH_REQUIRED',
  'MODEL_AUTH_FAILED',
  'MODEL_RATE_LIMITED',
  'MODEL_CONTEXT_LIMIT',
  'MODEL_TIMEOUT',
  'MODEL_DEADLINE_INVALID',
  'MODEL_PROVIDER_UNAVAILABLE',
  'MODEL_ENDPOINT_DENIED',
  'MODEL_RESOURCE_DENIED',
  'MODEL_BUDGET_LIMIT',
  'MODEL_SCOPE_INVALID',
  'MODEL_PRICE_UNKNOWN',
  'MODEL_BUSY',
  'MODEL_WORKER_FAILED',
  'MODEL_SESSION_POLICY_FAILED',
  'MODEL_FAILED',
  'CREDENTIAL_CHANGED',
  'B09_ANALYSIS_AUTH_EXPIRED',
  'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
  'B09_EVAL_ATTEMPT_LIMIT',
  'EACCES',
  'EEXIST',
  'ENOSPC',
  'EPERM',
]);
const failure = (code: unknown) =>
  typeof code === 'string' && failureCodes.has(code)
    ? code
    : 'ANALYSIS_MODEL_FAILED';

const ownFailureCode = (error: unknown): unknown =>
  error && typeof error === 'object' && !nodeTypes.isProxy(error)
    ? Object.getOwnPropertyDescriptor(error, 'code')?.value
    : undefined;

/** Preserve only codes from the same finite directory as attempt first causes. */
export function readAnalysisAttemptFailure(error: unknown): string {
  return failure(ownFailureCode(error));
}

const fixtureOperationOnlyFailures = new Set([
  'ANALYSIS_NO_ACCEPTED_ITEMS',
  'ANALYSIS_RESULT_INVALID',
  'STORAGE_TRANSACTION_FAILED',
  'ANALYSIS_PRICE_UNKNOWN',
  'B09_EVAL_W2_RESULT_NOT_READY',
  'PAPER_DELETED', // W2 operation only, with a bound Service recheck refusal
]);

/** Code vocabulary only. The bound stage must still allow the cause. */
export function isFixtureOperationFailure(code: unknown): code is string {
  return (
    typeof code === 'string' &&
    (failureCodes.has(code) || fixtureOperationOnlyFailures.has(code))
  );
}

export function isFixtureStorageResultRefusal(error: unknown): boolean {
  const code = ownFailureCode(error);
  return (
    code === 'INVALID_ANALYSIS_RESULT' || code === 'INVALID_STORED_ANALYSIS'
  );
}

export function readFixtureOperationFailure(
  error: unknown,
  storage: boolean,
): string {
  const code = ownFailureCode(error);
  if (storage && isFixtureStorageResultRefusal(error))
    return 'ANALYSIS_RESULT_INVALID';
  // Only the Service's observed second lookup can supply this case reason.
  return code !== 'PAPER_DELETED' && isFixtureOperationFailure(code)
    ? code
    : 'ANALYSIS_MODEL_FAILED';
}

// A previous snapshot may survive only an identified ordinary model failure;
// unrecognised codes are not presumed to be ordinary transport failures.
const ordinaryModelFailures = new Set([
  'MODEL_NETWORK_ERROR',
  'MODEL_TOOL_FAILED',
  'MODEL_INVALID_RESPONSE',
  'MODEL_RATE_LIMITED',
  'MODEL_PROVIDER_UNAVAILABLE',
  'MODEL_OUTPUT_LIMIT',
  'MODEL_REQUEST_LIMIT',
  'MODEL_BUDGET_LIMIT',
  'MODEL_CONTEXT_LIMIT',
]);
export function permitsPreviousAnalysisSnapshot(code: string | null): boolean {
  return code !== null && ordinaryModelFailures.has(code);
}

/** Necessary tail condition to reach a later activity guard with a selected
 * prior snapshot. It does not by itself permit publishing that snapshot. */
export function fixtureCanContinueAfterThrow(
  w: FixtureWindow | undefined,
  cause: string | null,
): boolean {
  return (
    w !== undefined &&
    w[0] === 2 &&
    (w[6] & 30) === 0 &&
    w[7] === 0 &&
    permitsPreviousAnalysisSnapshot(cause)
  );
}

// Never invoke getters/toJSON/proxy traps while hashing untrusted receipt data.
function data(value: unknown, maxBytes: number): any {
  let nodes = 0,
    encodedBytes = 0;
  const add = (n: number) => {
    encodedBytes += n;
    if (encodedBytes > maxBytes)
      throw new AnalysisError('ANALYSIS_RESULT_LIMIT');
  };
  const textBytes = (v: string) => {
    if (Buffer.byteLength(v) > maxBytes)
      throw new AnalysisError('ANALYSIS_RESULT_LIMIT');
    return Buffer.byteLength(JSON.stringify(v));
  };
  const seen = new Set<object>();
  const walk = (v: unknown, depth: number): any => {
    if (++nodes > 8192 || depth > 16)
      throw new AnalysisError('ANALYSIS_USAGE_INVALID');
    if (v === null || typeof v === 'boolean') {
      add(v === null ? 4 : v ? 4 : 5);
      return v;
    }
    if (typeof v === 'string') {
      add(textBytes(v));
      return v;
    }
    if (typeof v === 'number' && Number.isFinite(v)) {
      add(Buffer.byteLength(JSON.stringify(v)));
      return v;
    }
    if (!v || typeof v !== 'object' || nodeTypes.isProxy(v) || seen.has(v))
      throw new AnalysisError('ANALYSIS_USAGE_INVALID');
    const array = Array.isArray(v),
      proto = Object.getPrototypeOf(v);
    if (
      array
        ? proto !== Array.prototype
        : proto !== Object.prototype && proto !== null
    )
      throw new AnalysisError('ANALYSIS_USAGE_INVALID');
    seen.add(v);
    const keys = Reflect.ownKeys(v);
    if (keys.length > 8192) throw new AnalysisError('ANALYSIS_RESULT_LIMIT');
    const descriptors = Object.getOwnPropertyDescriptors(v);
    if (
      keys.some(
        (k) =>
          typeof k !== 'string' ||
          ['__proto__', 'constructor', 'prototype'].includes(k),
      )
    )
      throw new AnalysisError('ANALYSIS_USAGE_INVALID');
    let result: any;
    if (array) {
      const length = descriptors.length?.value;
      if (
        !Number.isSafeInteger(length) ||
        length < 0 ||
        length > 1000 ||
        keys.length !== length + 1
      )
        throw new AnalysisError('ANALYSIS_USAGE_INVALID');
      add(2 + Math.max(0, length - 1));
      result = [];
      for (let i = 0; i < length; i++) {
        const d = descriptors[String(i)];
        if (!d || !d.enumerable || !Object.hasOwn(d, 'value'))
          throw new AnalysisError('ANALYSIS_USAGE_INVALID');
        result.push(walk(d.value, depth + 1));
      }
    } else {
      add(2 + Math.max(0, keys.length - 1));
      result = {};
      for (const key of (keys as string[]).sort()) {
        add(textBytes(key) + 1);
        const d = descriptors[key]!;
        if (!d.enumerable || !Object.hasOwn(d, 'value'))
          throw new AnalysisError('ANALYSIS_USAGE_INVALID');
        result[key] = walk(d.value, depth + 1);
      }
    }
    seen.delete(v);
    return result;
  };
  const result = walk(value, 0);
  if (Buffer.byteLength(JSON.stringify(result)) > maxBytes)
    throw new AnalysisError('ANALYSIS_RESULT_LIMIT');
  return result;
}
const receiptKeys = new Set([
  'status',
  'provider',
  'model',
  'api',
  'sdkVersion',
  'responseModel',
  'responseId',
  'configSha256',
  'resourceSha256',
  'settled',
  'finishReason',
  'textSha256',
  'textCharacters',
  'modelRequests',
  'toolCalls',
  'usage',
  'estimatedCostUsd',
  'priceSource',
  'sessionStored',
  'activeTools',
  'contextFileCount',
  'extensionCount',
  'workerPid',
  'workerExited',
]);
function receiptData(value: unknown): any {
  if (
    !value ||
    typeof value !== 'object' ||
    nodeTypes.isProxy(value) ||
    Array.isArray(value) ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(value)) ||
    Reflect.ownKeys(value).some(
      (k) => typeof k !== 'string' || !receiptKeys.has(k),
    )
  )
    throw new AnalysisError('ANALYSIS_USAGE_INVALID');
  return data(value, 24576);
}
const evidenceTools = new Set(ANALYSIS_EVIDENCE_TOOLS);
const isCount = (v: unknown): v is number =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
function isFixtureReceiptMetadata(key: string, value: unknown): boolean {
  switch (key) {
    case 'status':
      return value === 'completed';
    case 'provider':
      return isRequestedModelProvider(value);
    case 'model':
      return isRequestedModelAlias(value);
    case 'api':
      return value === 'openai-completions' || value === 'anthropic-messages';
    case 'sdkVersion':
      return (
        typeof value === 'string' &&
        /^[0-9]{1,10}\.[0-9]{1,10}\.[0-9]{1,10}$/.test(value)
      );
    case 'responseModel':
    case 'responseId':
      return (
        value === null ||
        (typeof value === 'string' &&
          value.length > 0 &&
          Array.from(value).length <= 256)
      );
    case 'configSha256':
    case 'resourceSha256':
    case 'textSha256':
      return hex(value);
    case 'settled':
    case 'workerExited':
    case 'sessionStored':
      return typeof value === 'boolean';
    case 'finishReason':
      return value === 'stop';
    case 'priceSource':
      return value === 'user-provided' || value === 'unknown';
    case 'textCharacters':
    case 'modelRequests':
    case 'toolCalls':
    case 'contextFileCount':
    case 'extensionCount':
      return isCount(value);
    case 'workerPid':
      return isCount(value) && value > 0;
    case 'estimatedCostUsd':
      return (
        value === null ||
        (typeof value === 'number' && Number.isFinite(value) && value >= 0)
      );
    case 'activeTools':
      return (
        Array.isArray(value) && value.every((tool) => evidenceTools.has(tool))
      );
    case 'usage':
      return (
        value === null ||
        (typeof value === 'object' &&
          !Array.isArray(value) &&
          Object.entries(value).every(
            ([k, n]) =>
              [
                'input',
                'output',
                'cacheRead',
                'cacheWrite',
                'totalTokens',
              ].includes(k) && isCount(n),
          ))
      );
    default:
      return false;
  }
}
function fixtureReceipt(value: unknown) {
  const receipt = receiptData(value);
  for (const [key, field] of Object.entries(receipt)) {
    if (!isFixtureReceiptMetadata(key, field))
      throw new AnalysisError('ANALYSIS_USAGE_INVALID');
  }
  const text = JSON.stringify(receipt) + '\n';
  if (Buffer.byteLength(text, 'utf8') > 24576)
    throw new AnalysisError('ANALYSIS_RESULT_LIMIT');
  return { receipt, text };
}
/** Shape-only snapshot for the explicit fixture; not a settlement. */
export function snapshotFixtureModelReceipt(value: unknown): string {
  return fixtureReceipt(value).text;
}
export function attemptReceiptFingerprint(value: unknown): string {
  return createHash('sha256')
    .update(JSON.stringify(receiptData(value)))
    .digest('hex');
}
function accounting(records: AttemptAccount[]): AttemptAccounting['totals'] {
  const known = records.every((r) => r.settlement === 'known');
  const knownSubtotal = sum(
    records.flatMap((r) => (r.knownUsage ? [r.knownUsage] : [])),
  );
  return {
    known,
    complete: known ? { ...knownSubtotal } : null,
    knownSubtotal,
    reservations: sum(records.map((r) => r.reservation)),
    dispatchWitnesses: records.reduce((a, r) => a + r.dispatchWitnesses, 0),
  };
}

type ReceiptBinding = Pick<
  AttemptBinding,
  'receiptConfigSha256' | 'provider' | 'model' | 'api'
>;
type ReceiptDecision =
  | { state: 'known'; execution: 'completed'; usage: AttemptUsage }
  | {
      state: 'unresolved';
      execution: 'completed';
      code: 'ANALYSIS_USAGE_INVALID';
    }
  | {
      state: 'refused';
      execution: 'failed';
      code: 'ANALYSIS_USAGE_INVALID' | 'ANALYSIS_BUDGET_EXHAUSTED';
    };

/** Accounting decision for a safe receipt; does not mutate any attempt or clock. */
function decideReceiptSettlement(
  r: ModelReceipt,
  g: ModelLimits,
  binding: ReceiptBinding | null,
  witnesses: number,
  invalidWitness: boolean,
  domainPricing: Readonly<ModelConfig['pricing']> | null,
  hasCostCap: boolean,
): ReceiptDecision {
  if (
    r.status !== 'completed' ||
    r.settled !== true ||
    r.finishReason !== 'stop' ||
    r.workerExited !== true ||
    !Number.isSafeInteger(r.modelRequests) ||
    r.modelRequests < 1 ||
    r.modelRequests > g.maxRequests! ||
    invalidWitness ||
    r.modelRequests < witnesses ||
    !Number.isSafeInteger(r.toolCalls) ||
    r.toolCalls < 0 ||
    r.toolCalls > g.maxToolCalls! ||
    !['user-provided', 'unknown'].includes(r.priceSource) ||
    (r.estimatedCostUsd !== null &&
      (typeof r.estimatedCostUsd !== 'number' ||
        !Number.isFinite(r.estimatedCostUsd) ||
        r.estimatedCostUsd < 0 ||
        r.priceSource !== 'user-provided')) ||
    (binding &&
      (r.configSha256 !== binding.receiptConfigSha256 ||
        r.provider !== binding.provider ||
        r.model !== binding.model ||
        r.api !== binding.api))
  )
    return {
      state: 'refused',
      execution: 'failed',
      code: 'ANALYSIS_USAGE_INVALID',
    };
  const usage = normalizeModelUsage(r.usage);
  if (usage && usage.output > g.maxOutputTokens! * r.modelRequests)
    return {
      state: 'refused',
      execution: 'failed',
      code: 'ANALYSIS_USAGE_INVALID',
    };
  const cost = r.estimatedCostUsd;
  // A legacy non-domain receipt does not have a bound price schedule.
  const trustedPricing =
    domainPricing === null ||
    (usage &&
      (domainPricing
        ? r.priceSource === 'user-provided' &&
          cost !== null &&
          matchesConfiguredModelEstimate(
            usage,
            domainPricing,
            cost,
            r.modelRequests,
          )
        : r.priceSource === 'unknown' && cost === null));
  if (
    (usage && usage.totalTokens > g.maxTotalTokens!) ||
    (trustedPricing &&
      g.maxCostUsd !== undefined &&
      cost !== null &&
      cost > g.maxCostUsd)
  )
    return {
      state: 'refused',
      execution: 'failed',
      code: 'ANALYSIS_BUDGET_EXHAUSTED',
    };
  if (!usage || !trustedPricing || (hasCostCap && cost === null))
    return {
      state: 'unresolved',
      execution: 'completed',
      code: 'ANALYSIS_USAGE_INVALID',
    };
  return {
    state: 'known',
    execution: 'completed',
    usage: {
      requests: r.modelRequests,
      toolCalls: r.toolCalls,
      tokens: usage.totalTokens,
      costUsd: cost,
    },
  };
}

/** Only for a safe notice from a bound W2 natural close with no window
 * contradiction. `available` is the original grant, before this receipt. */
export function decideFixtureReceiptSettlement(
  receipt: ModelReceipt,
  config: ModelConfig,
  available: AttemptUsage,
  maxOutputTokens: number,
  witnesses: number,
): ReceiptDecision {
  return decideReceiptSettlement(
    receipt,
    {
      maxRequests: available.requests,
      maxToolCalls: available.toolCalls,
      maxTotalTokens: available.tokens,
      maxOutputTokens: Math.min(maxOutputTokens, available.tokens),
      ...(available.costUsd === null ? {} : { maxCostUsd: available.costUsd }),
    },
    {
      provider: config.provider,
      model: config.model,
      api: config.api,
      receiptConfigSha256: createHash('sha256')
        .update(JSON.stringify(config))
        .digest('hex'),
    },
    witnesses,
    false,
    config.pricing,
    available.costUsd !== null,
  );
}

export class AttemptLedger {
  readonly policy: Required<Omit<AnalysisBudgetConfig, 'maxCostUsd'>> &
    Pick<AnalysisBudgetConfig, 'maxCostUsd'>;
  #records: AttemptAccount[] = [];
  #pending: AttemptAccount | null = null;
  #fixtureManaged = new WeakMap<AttemptAccount, FixtureTerminal>();
  #fixturePhaseSlots = 0;
  #binding: AttemptBinding | null = null;
  #deadlineAtMs: number;
  #relativeDeadlineAtMs: number;
  #localId = randomUUID();
  #witnesses = new Set<number>();
  #invalidFetchWitness = false;
  #domainIdentity: AnalysisAttemptLedger['identity'] | null = null;
  #domainPricing: Readonly<ModelConfig['pricing']>;
  #domain = new Map<string, DomainMetadata>();
  #domainIssue: string | null = null;
  constructor(
    config: AnalysisBudgetConfig = {},
    readonly signal?: AbortSignal,
    readonly now: () => number = Date.now,
  ) {
    try {
      const policy = { ...validateAnalysisBudget(config) };
      if (policy.maxCostUsd === undefined) delete policy.maxCostUsd;
      this.policy = Object.freeze(policy);
    } catch {
      throw new AnalysisError('ANALYSIS_BUDGET_INVALID');
    }
    this.#deadlineAtMs = this.now() + this.policy.timeoutMs;
    this.#relativeDeadlineAtMs = this.#deadlineAtMs;
  }
  get deadlineAtMs() {
    return this.#deadlineAtMs;
  }
  get attempts() {
    return this.#records.length;
  }
  get pending() {
    return this.#pending !== null;
  }
  totals() {
    return accounting(this.#records);
  }
  bind(
    binding: AttemptBinding,
    deadlineAtMs = this.#deadlineAtMs,
    domain?: DomainLedgerOptions,
  ) {
    if (this.#binding || this.#records.length)
      throw new AnalysisError('ANALYSIS_BUDGET_STATE');
    const b = data(binding, 2048);
    if (
      Object.keys(b).sort().join(',') !==
        'api,documentVersionId,model,paperId,parentRunId,parseArtifactId,pdfSha256,provider,receiptConfigSha256' ||
      !['parentRunId', 'paperId', 'documentVersionId', 'parseArtifactId'].every(
        (k) => id(b[k]),
      ) ||
      !hex(b.pdfSha256) ||
      !hex(b.receiptConfigSha256) ||
      typeof b.provider !== 'string' ||
      b.provider.length < 1 ||
      b.provider.length > 128 ||
      typeof b.model !== 'string' ||
      b.model.length < 1 ||
      b.model.length > 256 ||
      !['openai-completions', 'anthropic-messages'].includes(b.api) ||
      !Number.isSafeInteger(deadlineAtMs) ||
      deadlineAtMs < 0
    )
      throw new AnalysisError('ANALYSIS_USAGE_INVALID');
    const deadline = Math.min(this.#deadlineAtMs, deadlineAtMs);
    let identity: AnalysisAttemptLedger['identity'] | null = null;
    let pricing: ModelConfig['pricing'];
    if (domain !== undefined) {
      try {
        const d = analysisContractSnapshot(domain, 8192) as DomainLedgerOptions;
        if (!d || Object.keys(d).sort().join(',') !== 'config,identity')
          throw Error();
        // Shared snapshots are null-prototype and sorted. ModelConfig requires
        // ordinary objects, and its OLD receipt digest preserves pricing order.
        // Copy verified data in the original order without invoking originals.
        const originalConfig = Object.getOwnPropertyDescriptor(
          domain,
          'config',
        )!.value;
        if (Object.getPrototypeOf(originalConfig) !== Object.prototype)
          throw Error();
        const safeConfig = d.config as unknown as Record<string, unknown>;
        const configInput = Object.fromEntries(
          Object.keys(originalConfig).map((k) => [k, safeConfig[k]]),
        );
        if (safeConfig.pricing !== undefined) {
          const originalPricing = Object.getOwnPropertyDescriptor(
            originalConfig,
            'pricing',
          )!.value;
          if (Object.getPrototypeOf(originalPricing) !== Object.prototype)
            throw Error();
          const pricing = safeConfig.pricing as Record<string, unknown>;
          configInput.pricing = Object.fromEntries(
            Object.keys(originalPricing).map((k) => [k, pricing[k]]),
          );
        }
        const config = validateModelConfig(configInput);
        const expectedDocument = {
          paperId: b.paperId,
          documentVersionId: b.documentVersionId,
          parseArtifactId: b.parseArtifactId,
          pdfSha256: b.pdfSha256,
        };
        if (
          analysisContractDigest(d.identity.documentBinding) !==
            analysisContractDigest(expectedDocument) ||
          d.identity.configSha256 !== analysisContractDigest(config) ||
          d.identity.budgetSha256 !== analysisContractDigest(this.policy) ||
          createHash('sha256').update(JSON.stringify(config)).digest('hex') !==
            b.receiptConfigSha256 ||
          config.provider !== b.provider ||
          config.model !== b.model ||
          config.api !== b.api
        )
          throw Error();
        identity = validateAnalysisAttemptLedger({
          schemaVersion: 1,
          kind: 'pov-analysis-attempt-ledger-1',
          parentRunId: b.parentRunId,
          policyVersion: 'pov-analysis-attempt-policy-1',
          identity: d.identity,
          deadlineAtMs: deadline,
          attempts: [],
          totals: this.totals(),
        }).identity;
        pricing = config.pricing
          ? Object.freeze({ ...config.pricing })
          : undefined;
      } catch {
        throw new AnalysisError('ANALYSIS_USAGE_INVALID');
      }
    }
    // Install only after all preflight checks; no half-bound finance authority.
    this.#binding = b;
    this.#deadlineAtMs = deadline;
    this.#domainIdentity = identity;
    this.#domainPricing = pricing;
  }
  check() {
    if (this.signal?.aborted) throw new AnalysisError('ANALYSIS_CANCELLED');
    this.#checkGrantDeadline(this.now());
  }
  #checkGrantDeadline(atMs: number) {
    const cause = grantDeadlineFailureAt(
      atMs,
      this.#relativeDeadlineAtMs,
      this.#deadlineAtMs,
    );
    if (cause === 'ANALYSIS_TIMEOUT') throw new AnalysisError(cause);
    if (cause !== null) throw new ModelBoundaryError(cause);
  }
  canBegin() {
    return this.#canBegin(false);
  }
  #canBegin(preserveActivityFailure: boolean) {
    // Only the explicit W2 grant uses the throwing form. The later activity
    // sample and the separate dispatch fence are still required.
    if (preserveActivityFailure) this.check();
    try {
      if (!preserveActivityFailure) this.check();
      // A new grant cannot depend on whether a consumer happened to read the
      // domain projection first. Keep this preflight inside the same authority.
      if (this.#domainIdentity) {
        this.domainSnapshot();
        // These terminal failures were previously unrepresentable. Making
        // them serializable does not reopen the grant or authorize repair.
        if (
          this.#records.some((a) => isExtendedAnalysisFailure(a.firstFailure))
        )
          return false;
      }
      const t = this.totals();
      return (
        !this.#pending &&
        !this.#domainIssue &&
        t.known &&
        this.attempts < this.policy.maxAttempts &&
        t.knownSubtotal.requests < this.policy.maxRequests &&
        t.knownSubtotal.toolCalls < this.policy.maxToolCalls &&
        t.knownSubtotal.tokens < this.policy.maxTotalTokens &&
        (this.policy.maxCostUsd === undefined ||
          (t.knownSubtotal.costUsd !== null &&
            t.knownSubtotal.costUsd < this.policy.maxCostUsd))
      );
    } catch {
      return false;
    }
  }
  begin(preserveActivityFailure = false): ModelLimits {
    this.check();
    if (!(preserveActivityFailure ? this.#canBegin(true) : this.canBegin()))
      throw new AnalysisError('ANALYSIS_BUDGET_EXHAUSTED');
    const startedAtMs = this.now();
    if (this.signal?.aborted) throw new AnalysisError('ANALYSIS_CANCELLED');
    this.#checkGrantDeadline(startedAtMs);
    const t = this.totals().knownSubtotal,
      maxTotalTokens = this.policy.maxTotalTokens - t.tokens;
    const grant: ModelLimits = {
      timeoutMs: Math.min(
        this.policy.timeoutMs,
        this.#relativeDeadlineAtMs - startedAtMs,
      ),
      maxRequests: this.policy.maxRequests - t.requests,
      maxToolCalls: this.policy.maxToolCalls - t.toolCalls,
      maxOutputTokens: Math.min(this.policy.maxOutputTokens, maxTotalTokens),
      maxTotalTokens,
      ...(this.policy.maxCostUsd === undefined
        ? {}
        : {
            maxCostUsd: Math.max(0, this.policy.maxCostUsd - (t.costUsd ?? 0)),
          }),
    };
    const index = this.attempts + 1,
      parent = this.#binding?.parentRunId ?? this.#localId;
    const record: AttemptAccount = {
      attemptId: analysisStableId('pov-attempt-1', parent + ':' + index),
      attemptIndex: index,
      grantId: analysisStableId('pov-attempt-grant-1', parent + ':' + index),
      grant: { ...grant },
      execution: 'running',
      candidateReturnedToOrchestrator: false,
      settlement: 'unknown',
      receiptFingerprint: null,
      knownUsage: null,
      reservation: {
        requests: grant.maxRequests!,
        toolCalls: grant.maxToolCalls!,
        tokens: grant.maxTotalTokens!,
        costUsd: grant.maxCostUsd ?? null,
      },
      firstFailure: null,
      cleanup: 'unknown',
      dispatchWitnesses: 0,
      legacyValidation: 'not_reached',
      startedAtMs,
      endedAtMs: null,
    };
    this.#records.push(record);
    if (this.#domainIdentity)
      this.#domain.set(record.attemptId, {
        candidate: 'absent',
        candidateDigest: null,
        validationReportDigest: null,
        receipt: null,
        events: [],
      });
    this.#domainEvent(record, 'started');
    this.#pending = record;
    this.#witnesses = new Set();
    this.#invalidFetchWitness = false;
    return { ...grant };
  }
  /** One Host handle for the actual W2 invocation. Notification is only an
   * observation. The winning close owns all settlement and evidence. */
  fixtureReturnGate(
    operation: FixtureOperation,
    deadlineSignal: AbortSignal,
    fullWindow = false,
  ) {
    const a = this.#pending;
    if (
      !a ||
      !this.#domainIdentity ||
      this.#fixtureManaged.has(a) ||
      !isFixtureOperation(operation) ||
      this.now !== operation.now ||
      this.#deadlineAtMs !==
        Math.min(operation.deadlineAtMs, this.#relativeDeadlineAtMs)
    )
      throw new AnalysisError('ANALYSIS_BUDGET_STATE');
    const terminal: FixtureTerminal = {
      close: null,
      phase: createFixturePhaseFold(a.grant.maxRequests!),
      events: [],
      notice: null,
      kind: 0,
      cut: [0, 0],
      protocolFault: false,
      competing: 0,
      tail: null,
      w: null,
    };
    const notice = (value: unknown, explicit: boolean) => {
      let safe: FixtureTerminal['notice'] = null;
      try {
        safe = fixtureReceipt(value);
      } catch {
        /* no unsafe bytes retained */
      }
      if (terminal.kind === 0) {
        terminal.notice = safe;
        terminal.kind = safe ? (explicit ? 1 : 2) : explicit ? 3 : 4;
        terminal.cut = [terminal.phase.facts().count, terminal.events.length];
        if (!safe || !isSuccessfulFixtureAttempt(terminal.events, safe.receipt))
          terminal.protocolFault = true;
      } else {
        terminal.competing |=
          !safe || !terminal.notice
            ? 4
            : safe.text !== terminal.notice.text
              ? 2
              : explicit
                ? 1
                : 0;
        terminal.protocolFault ||= terminal.competing !== 0;
      }
    };
    const freezeWindow = (close: FixtureClose) => {
      terminal.close = close;
      if (!fullWindow) return;
      const { n, h, flags } = terminal.phase.facts();
      const q = terminal.notice?.receipt.modelRequests;
      const f =
        flags |
        (terminal.protocolFault ? 4 : 0) |
        (h > a.grant.maxRequests! ? 8 : 0) |
        (isCount(q) && h > q ? 16 : 0);
      terminal.w = [
        fixtureCloseKinds.indexOf(close[0]),
        n,
        h,
        ...terminal.cut,
        terminal.kind,
        f,
        terminal.competing,
      ];
      a.dispatchWitnesses = n;
    };
    const protocolFault = () =>
      terminal.w !== null && fixtureWindowProtocolFault(terminal.w);
    const settleSafe = (value: NonNullable<FixtureTerminal['notice']>) => {
      a.receiptFingerprint = createHash('sha256')
        .update(value.text.slice(0, -1))
        .digest('hex');
      if (this.#settleReceipt(a, value.receipt) !== 'known')
        throw new AnalysisError('ANALYSIS_USAGE_INVALID');
    };
    this.#fixtureManaged.set(a, terminal);
    let started = false,
      entered = false,
      sealed = false,
      rejectWait: (error: AnalysisError) => void;
    const seal = () => {
      if (sealed) return false;
      sealed = true;
      deadlineSignal.removeEventListener('abort', onAbort);
      return true;
    };
    const rejectClosed = (cause: string) => {
      const first = a.firstFailure ?? cause;
      try {
        if (this.#pending === a) this.fail(first);
      } catch {
        // An invalid operation clock can prevent a terminal timestamp. It
        // must not strand the caller or authorize a settlement.
      }
      rejectWait(new AnalysisError(first));
    };
    const closeUnknown = (cause: string, close: FixtureClose | null = null) => {
      if (!seal()) return;
      if (close) freezeWindow(close);
      rejectClosed(
        terminal.w === null
          ? cause
          : fixtureGuardCloseFailure(terminal.w, cause),
      );
    };
    const openAt = () => {
      if (!entered || sealed || this.#pending !== a) return null;
      try {
        const { atMs, cause } = fixtureRunningDecision(
          operation,
          this.#relativeDeadlineAtMs,
          this.signal,
        );
        if (cause === null) return atMs;
        closeUnknown(cause, ['forced', atMs, cause]);
      } catch (error) {
        closeUnknown(readAnalysisAttemptFailure(error));
      }
      return null;
    };
    const onAbort = () => {
      openAt();
    };
    return Object.freeze({
      fullWindow,
      open: () => openAt() !== null,
      rejectObservation() {
        if (openAt() !== null) {
          // Full-window refusal must be in the existing protocol evidence;
          // the clock-only diagnostic keeps its original latch.
          if (fullWindow) terminal.protocolFault = true;
          else a.firstFailure ??= 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED';
        }
      },
      observeEvent(value: unknown) {
        if (!fullWindow || openAt() === null) return;
        const event = projectAnalysisEvidenceEvent(value);
        if (terminal.kind !== 0) terminal.protocolFault = true;
        if (
          !event ||
          terminal.events.length >= 128 ||
          !isValidFixtureEventPrefix([...terminal.events, event])
        ) {
          terminal.protocolFault = true;
          return;
        }
        terminal.events.push(Object.freeze(event));
      },
      observePhase: (value: unknown) => {
        if (!fullWindow || openAt() === null) return;
        const slot = this.#fixturePhaseSlots < FIXTURE_PHASE_SLOT_LIMIT;
        if (slot) this.#fixturePhaseSlots++;
        terminal.phase.observe(value, slot);
      },
      observeReceipt(value: unknown) {
        if (fullWindow && openAt() !== null) notice(value, true);
      },
      invoke: (
        start: () => Promise<unknown>,
        returnedEventCount: () => number | null,
      ) => {
        if (started || this.#pending !== a)
          throw new AnalysisError('ANALYSIS_BUDGET_STATE');
        started = true;
        return new Promise<{ candidate: unknown; receipt: ModelReceipt }>(
          (resolve, reject) => {
            rejectWait = reject;
            deadlineSignal.addEventListener('abort', onAbort, { once: true });
            const innerThrow = (error: unknown) => {
              const atMs = openAt();
              if (atMs === null || !seal()) return;
              terminal.tail = readAnalysisAttemptFailure(error);
              freezeWindow(['inner_throw', atMs, null]);
              try {
                if (
                  terminal.w !== null &&
                  terminal.notice &&
                  !fixtureNaturalWindowRefusal(terminal.w)
                )
                  settleSafe(terminal.notice);
                rejectClosed(
                  terminal.w === null
                    ? terminal.tail
                    : fixtureNaturalThrowFailure(terminal.w, terminal.tail),
                );
              } catch (failure) {
                rejectClosed(readAnalysisAttemptFailure(failure));
              }
            };
            try {
              const { atMs, cause } = fixtureDispatchDecision(
                operation,
                this.#deadlineAtMs,
                this.signal,
              );
              if (cause) return closeUnknown(cause, ['uninvoked', atMs, cause]);
              entered = true;
              void Promise.resolve(start()).then((value) => {
                const atReturn = openAt();
                if (atReturn === null || !seal()) return;
                const close: FixtureClose = ['inner_return', atReturn, null];
                try {
                  const safeEnvelope =
                    value &&
                    typeof value === 'object' &&
                    !nodeTypes.isProxy(value) &&
                    [Object.prototype, null].includes(
                      Object.getPrototypeOf(value),
                    ) &&
                    !Reflect.ownKeys(value).some(
                      (k) => k !== 'candidate' && k !== 'receipt',
                    );
                  const ownValue = (key: string) => {
                    const d = safeEnvelope
                      ? Object.getOwnPropertyDescriptor(value, key)
                      : undefined;
                    return d?.enumerable && Object.hasOwn(d, 'value')
                      ? d.value
                      : undefined;
                  };
                  if (fullWindow) {
                    notice(ownValue('receipt'), false);
                    freezeWindow(close);
                    if (!terminal.notice || terminal.w === null)
                      throw new AnalysisError('ANALYSIS_USAGE_INVALID');
                    const refusal = fixtureNaturalWindowRefusal(terminal.w);
                    if (refusal) throw new AnalysisError(refusal.code);
                  } else {
                    terminal.close = close;
                    if (a.firstFailure) throw new AnalysisError(a.firstFailure);
                    // The clock-only diagnostic retains its previous failure boundary.
                    returnedEventCount();
                  }
                  const winningReceipt = fullWindow
                    ? terminal.notice!
                    : fixtureReceipt(ownValue('receipt'));
                  // Keep only bounded private values for later validation.
                  // The original string-vs-object limits must not change.
                  const rawCandidate = ownValue('candidate');
                  const oversizedText =
                    typeof rawCandidate === 'string' &&
                    Buffer.byteLength(rawCandidate) > 24576;
                  let candidate: unknown = null;
                  try {
                    if (!oversizedText)
                      candidate =
                        typeof rawCandidate === 'string'
                          ? rawCandidate
                          : analysisContractSnapshot(rawCandidate, 24576);
                  } catch {
                    /* Unsafe candidate cannot participate in a repair. */
                  }
                  settleSafe(winningReceipt);
                  if (protocolFault())
                    throw new AnalysisError(
                      'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
                    );
                  if (oversizedText)
                    throw new AnalysisError('ANALYSIS_RESULT_LIMIT');
                  resolve({ candidate, receipt: winningReceipt.receipt });
                } catch (error) {
                  rejectClosed(readAnalysisAttemptFailure(error));
                }
              }, innerThrow);
            } catch (error) {
              if (entered) innerThrow(error);
              else closeUnknown(readAnalysisAttemptFailure(error));
            }
          },
        );
      },
    });
  }
  observePhase(value: unknown) {
    if (!this.#pending || this.#fixtureManaged.has(this.#pending)) return;
    const e = normalizeModelPhaseDiagnostic(value);
    if (
      e?.origin === 'worker' &&
      e.phase === 'fetch-start' &&
      e.requestIndex > 0
    ) {
      // Diagnostics can describe a rejected ordinal above the global
      // request maximum. It cannot be a fetch-start. Keep compliant
      // witnesses intact and disqualify settlement rather than overrun the
      // shared witness representation or silently accept the conflict.
      if (e.requestIndex > MODEL_BUDGET_POLICY.maxima.maxRequests) {
        this.#invalidFetchWitness = true;
        return;
      }
      this.#witnesses.add(e.requestIndex);
      this.#pending.dispatchWitnesses = this.#witnesses.size;
    }
  }
  receivedCandidate() {
    const a = this.#pending ?? this.#records.at(-1);
    if (a) a.candidateReturnedToOrchestrator = true;
  }
  finish(receipt: ModelReceipt): 'known' | 'unknown' {
    const a = this.#pending;
    if (!a || this.#fixtureManaged.has(a))
      throw new AnalysisError('ANALYSIS_BUDGET_STATE');
    let r: any;
    try {
      r = receiptData(receipt);
      a.receiptFingerprint = attemptReceiptFingerprint(r);
    } catch {
      this.fail('ANALYSIS_USAGE_INVALID');
      throw new AnalysisError('ANALYSIS_USAGE_INVALID');
    }
    return this.#settleReceipt(a, r);
  }
  #settleReceipt(a: AttemptAccount, r: ModelReceipt): 'known' | 'unknown' {
    if (this.#domainIdentity) this.#domainEvent(a, 'receipt_observed');
    if (r.workerExited === true) a.cleanup = 'exited';
    const decision = decideReceiptSettlement(
      r,
      a.grant,
      this.#binding,
      a.dispatchWitnesses,
      this.#invalidFetchWitness,
      this.#domainIdentity ? this.#domainPricing : null,
      this.policy.maxCostUsd !== undefined,
    );
    if (decision.state === 'refused') {
      this.fail(decision.code);
      throw new AnalysisError(decision.code);
    }
    a.execution = decision.execution;
    a.endedAtMs = this.now();
    this.#pending = null;
    this.#domainEvent(a, 'execution_terminal');
    if (decision.state === 'unresolved') {
      a.firstFailure ??= decision.code;
      return 'unknown';
    }
    const previousCost = this.totals().knownSubtotal.costUsd,
      cost = decision.usage.costUsd;
    if (
      cost !== null &&
      previousCost !== null &&
      !Number.isFinite(previousCost + cost)
    ) {
      a.firstFailure ??= 'ANALYSIS_USAGE_INVALID';
      return 'unknown';
    }
    a.knownUsage = decision.usage;
    a.reservation = zero();
    a.settlement = 'known';
    if (this.#domainIdentity) {
      // Only a settled Host receipt is domain evidence. Shape-safe but
      // untrusted metadata may still be kept by the diagnostic boundary.
      const text = JSON.stringify(r) + '\n';
      if (Buffer.byteLength(text, 'utf8') > 24576)
        this.#domainIssue ??= 'ANALYSIS_RESULT_LIMIT';
      else
        this.#domain.get(a.attemptId)!.receipt = {
          text,
          sha256: createHash('sha256').update(text).digest('hex'),
        };
    }
    return 'known';
  }
  fail(code: unknown = 'ANALYSIS_MODEL_FAILED', workerExited = false) {
    const a = this.#pending;
    if (!a) return;
    const c = failure(code);
    a.firstFailure ??= c;
    a.execution = unsettledAttemptExecution(c);
    a.endedAtMs = this.now();
    if (workerExited) a.cleanup = 'exited';
    this.#pending = null;
    this.#domainEvent(a, 'execution_terminal');
  }
  validation(ok: boolean, codes: string[]) {
    const a = this.#records.at(-1);
    if (!a || a.settlement !== 'known') return;
    if (a.legacyValidation !== 'not_reached')
      throw new AnalysisError('ANALYSIS_BUDGET_STATE');
    const safeCodes = data(codes, 8192);
    if (!Array.isArray(safeCodes) || safeCodes.length > 32)
      throw new AnalysisError('ANALYSIS_USAGE_INVALID');
    a.legacyValidation = ok ? 'accepted' : 'rejected';
    if (!ok) a.firstFailure ??= failure(safeCodes[0]);
  }
  noteFailure(code: unknown) {
    const a = this.#records.at(-1);
    if (a) a.firstFailure ??= failure(code);
  }
  #domainEvent(a: AttemptAccount, event: DomainEvent) {
    if (!this.#domainIdentity) return;
    const meta = this.#domain.get(a.attemptId)!;
    const total = [...this.#domain.values()].reduce(
      (n, m) => n + m.events.length,
      0,
    );
    if (meta.events.length >= 8 || total >= 24) {
      this.#domainIssue ??= 'ANALYSIS_RESULT_LIMIT';
      return;
    }
    meta.events.push(event);
  }
  /** Explicit Host ingress observation, not the v1 promise/validation adapter. */
  observeDomainCandidateReceived(attemptId: string, digest: string | null) {
    const a = this.#pending,
      meta = a && this.#domain.get(a.attemptId);
    if (
      !this.#domainIdentity ||
      this.#domainIssue ||
      !a ||
      a.attemptId !== attemptId ||
      !meta ||
      meta.candidate !== 'absent'
    )
      throw new AnalysisError('ANALYSIS_BUDGET_STATE');
    if (digest !== null && !hex(digest))
      throw new AnalysisError('ANALYSIS_USAGE_INVALID');
    meta.candidate = 'received';
    meta.candidateDigest = digest;
    this.#domainEvent(a, 'candidate_received');
  }
  /** Host post-settlement domain result; never inferred from submit ACK. */
  recordDomainValidation(value: unknown) {
    const report = snapshotValidationReport(value),
      firstFailure = validationReportFirstFailure(report),
      a = this.#records.at(-1),
      meta = a && this.#domain.get(a.attemptId);
    if (
      !this.#domainIdentity ||
      !a ||
      !meta ||
      this.#domainIssue ||
      a.settlement !== 'known' ||
      a.execution !== 'completed' ||
      a.attemptId !== report.attemptId ||
      meta.validationReportDigest !== null ||
      firstFailure === undefined ||
      report.candidateDigest === null ||
      (meta.candidateDigest !== null &&
        meta.candidateDigest !== report.candidateDigest) ||
      analysisContractDigest(report.documentBinding) !==
        analysisContractDigest(this.#domainIdentity.documentBinding) ||
      report.rulesSha256 !== this.#domainIdentity.rulesSha256
    )
      throw new AnalysisError('ANALYSIS_BUDGET_STATE');
    meta.candidateDigest = report.candidateDigest;
    meta.validationReportDigest = analysisContractDigest(report);
    meta.candidate = report.outcome === 'accepted' ? 'accepted' : 'rejected';
    if (firstFailure !== null) a.firstFailure ??= failure(firstFailure);
    this.#domainEvent(a, 'validation_recorded');
  }
  domainReceiptEvidence(attemptIndex: number) {
    const a =
      Number.isSafeInteger(attemptIndex) && attemptIndex >= 1
        ? this.#records[attemptIndex - 1]
        : null;
    const receipt = a && this.#domain.get(a.attemptId)?.receipt;
    if (!this.#domainIdentity || !a || !receipt)
      throw new AnalysisError('ANALYSIS_BUDGET_STATE');
    return { attemptId: a.attemptId, ...receipt };
  }
  domainEvents() {
    if (!this.#domainIdentity) throw new AnalysisError('ANALYSIS_BUDGET_STATE');
    return [...this.#domain].map(([attemptId, m]) => ({
      attemptId,
      events: [...m.events],
    }));
  }
  #domainRecord(a: AttemptAccount): DomainAttempt {
    const meta = this.#domain.get(a.attemptId)!;
    return {
      attemptId: a.attemptId,
      attemptIndex: a.attemptIndex,
      grantId: a.grantId,
      execution: a.execution,
      candidate: meta.candidate,
      candidateDigest: meta.candidateDigest,
      validationReportDigest: meta.validationReportDigest,
      settlement: a.settlement,
      receiptDigest: meta.receipt?.sha256 ?? null,
      knownUsage: a.knownUsage,
      reservation: a.reservation,
      dispatchWitness: {
        status: a.dispatchWitnesses > 0 ? 'started' : 'indeterminate',
        observedRequests: a.dispatchWitnesses,
      },
      firstFailure: a.firstFailure,
      // A synthetic known exit declaration is not OS-exit proof.
      cleanup: {
        status: a.settlement === 'known' ? 'exited' : 'unknown',
        workerExited: a.settlement === 'known' ? true : null,
      },
      startedAtMs: a.startedAtMs,
      endedAtMs: a.endedAtMs,
    };
  }
  /** No reconstruction from a report or legacy ledger. Only facts frozen on
   * this binding and its actual W2 handles can be projected into Ledger3. */
  fixtureEvidence(operation: FixtureOperation) {
    if (
      this.#pending ||
      !this.#domainIdentity ||
      !this.#binding ||
      this.#domainIssue ||
      !isFixtureOperation(operation) ||
      operation.now !== this.now
    )
      return null;
    const attempts = [],
      closes: FixtureClose[] = [],
      windows = [];
    for (const a of this.#records) {
      const sealed = this.#fixtureManaged.get(a);
      if (!sealed?.close || !sealed.w) return null;
      const { dispatchWitness, ...record } = this.#domainRecord(a);
      attempts.push({ ...record, w: sealed.w });
      closes.push([...sealed.close]);
      windows.push({
        events: sealed.events.slice(),
        phases: sealed.phase.snapshot(),
        noticeText: sealed.notice?.text ?? null,
        innerFailure: sealed.tail,
      });
    }
    return {
      ledger: validateFixtureAttemptLedger({
        schemaVersion: 3,
        kind: 'pov-analysis-attempt-ledger-3',
        parentRunId: this.#binding.parentRunId,
        policyVersion: 'pov-analysis-attempt-policy-2',
        identity: this.#domainIdentity,
        deadlineAtMs: this.#deadlineAtMs,
        attempts,
        totals: this.totals(),
      }),
      hostStartedAtMs: this.#relativeDeadlineAtMs - this.policy.timeoutMs,
      closes,
      windows,
    };
  }
  domainSnapshot(): AnalysisAttemptLedger {
    if (!this.#domainIdentity || !this.#binding)
      throw new AnalysisError('ANALYSIS_BUDGET_STATE');
    if (this.#domainIssue) throw new AnalysisError(this.#domainIssue);
    try {
      // This is only a read projection of the SAME financial records/totals.
      // No legacy validation or promise-return flag can fabricate a domain report.
      const totals = this.totals();
      return validateAnalysisAttemptLedger({
        ...analysisLedgerVersionFor(totals, this.#records),
        parentRunId: this.#binding.parentRunId,
        policyVersion: 'pov-analysis-attempt-policy-1',
        identity: this.#domainIdentity,
        deadlineAtMs: this.#deadlineAtMs,
        attempts: this.#records.map((a) => this.#domainRecord(a)),
        totals,
      });
    } catch (error) {
      // Do not rewrite the original financial firstFailure or unknowns to fit.
      this.#domainIssue ??= 'ANALYSIS_USAGE_INVALID';
      throw error;
    }
  }
  snapshot(): AttemptAccounting {
    // Clone unconditionally: a consumer cannot mutate the single Host book.
    return data(
      {
        schemaVersion: 1,
        kind: 'pov-analysis-attempt-accounting-1',
        compatibility: 'candidate-1-finance-bridge',
        binding: this.#binding,
        deadlineAtMs: this.#deadlineAtMs,
        relativeDeadlineAtMs: this.#relativeDeadlineAtMs,
        policy: this.policy,
        records: this.#records,
        totals: this.totals(),
      },
      8192,
    );
  }
}

/** Read-only verification/projection, never creates or settles a second book. */
export function validateAttemptAccounting(value: unknown): AttemptAccounting {
  const s = data(value, 8192) as AttemptAccounting;
  const invalid = () => {
    throw new AnalysisError('ANALYSIS_USAGE_INVALID');
  };
  if (
    Object.keys(s).sort().join(',') !==
      'binding,compatibility,deadlineAtMs,kind,policy,records,relativeDeadlineAtMs,schemaVersion,totals' ||
    s.schemaVersion !== 1 ||
    s.kind !== 'pov-analysis-attempt-accounting-1' ||
    s.compatibility !== 'candidate-1-finance-bridge' ||
    !Array.isArray(s.records) ||
    s.records.length > 3 ||
    !Number.isSafeInteger(s.deadlineAtMs) ||
    s.deadlineAtMs < 0 ||
    !Number.isSafeInteger(s.relativeDeadlineAtMs) ||
    s.relativeDeadlineAtMs < s.deadlineAtMs
  )
    invalid();
  let normalized;
  try {
    normalized = validateAnalysisBudget(s.policy);
  } catch {
    return invalid();
  }
  if (
    JSON.stringify(data(normalized, 2048)) !==
    JSON.stringify(data(s.policy, 2048))
  )
    invalid();
  if (
    s.binding !== null &&
    (!s.binding ||
      Object.keys(s.binding).sort().join(',') !==
        'api,documentVersionId,model,paperId,parentRunId,parseArtifactId,pdfSha256,provider,receiptConfigSha256' ||
      !['parentRunId', 'paperId', 'documentVersionId', 'parseArtifactId'].every(
        (k) => id((s.binding as any)[k]),
      ) ||
      !hex(s.binding.pdfSha256) ||
      !hex(s.binding.receiptConfigSha256) ||
      typeof s.binding.provider !== 'string' ||
      s.binding.provider.length < 1 ||
      s.binding.provider.length > 128 ||
      typeof s.binding.model !== 'string' ||
      s.binding.model.length < 1 ||
      s.binding.model.length > 256 ||
      !['openai-completions', 'anthropic-messages'].includes(s.binding.api))
  )
    invalid();
  if (s.records.length > s.policy.maxAttempts) invalid();
  const ids = new Set<string>();
  let previous = zero();
  for (const [i, a] of s.records.entries()) {
    if (
      !a ||
      Object.keys(a).sort().join(',') !==
        'attemptId,attemptIndex,candidateReturnedToOrchestrator,cleanup,dispatchWitnesses,endedAtMs,execution,firstFailure,grant,grantId,knownUsage,legacyValidation,receiptFingerprint,reservation,settlement,startedAtMs' ||
      a.attemptIndex !== i + 1 ||
      !id(a.attemptId) ||
      ids.has(a.attemptId) ||
      !id(a.grantId) ||
      !['running', 'completed', 'failed', 'cancelled', 'timed_out'].includes(
        a.execution,
      ) ||
      !['known', 'unknown'].includes(a.settlement) ||
      typeof a.candidateReturnedToOrchestrator !== 'boolean' ||
      !['not_reached', 'accepted', 'rejected'].includes(a.legacyValidation) ||
      !Number.isSafeInteger(a.dispatchWitnesses) ||
      a.dispatchWitnesses < 0 ||
      a.dispatchWitnesses > 32 ||
      (a.firstFailure !== null && !failureCodes.has(a.firstFailure))
    )
      invalid();
    ids.add(a.attemptId);
    if (
      s.binding &&
      (a.attemptId !==
        analysisStableId(
          'pov-attempt-1',
          s.binding.parentRunId + ':' + (i + 1),
        ) ||
        a.grantId !==
          analysisStableId(
            'pov-attempt-grant-1',
            s.binding.parentRunId + ':' + (i + 1),
          ))
    )
      invalid();
    if (
      !['exited', 'unknown'].includes(a.cleanup) ||
      !Number.isSafeInteger(a.startedAtMs) ||
      a.startedAtMs < 0 ||
      a.startedAtMs >= s.deadlineAtMs ||
      (a.execution === 'running'
        ? a.endedAtMs !== null
        : !Number.isSafeInteger(a.endedAtMs) || a.endedAtMs! < a.startedAtMs) ||
      (a.receiptFingerprint !== null && !hex(a.receiptFingerprint)) ||
      (i < s.records.length - 1 && a.settlement !== 'known')
    )
      invalid();
    const g = a.grant;
    if (
      !g ||
      Object.keys(g).some(
        (k) =>
          ![
            'timeoutMs',
            'maxRequests',
            'maxToolCalls',
            'maxOutputTokens',
            'maxTotalTokens',
            'maxCostUsd',
          ].includes(k),
      ) ||
      ![
        'timeoutMs',
        'maxRequests',
        'maxToolCalls',
        'maxOutputTokens',
        'maxTotalTokens',
      ].every(
        (k) => Number.isSafeInteger((g as any)[k]) && (g as any)[k] >= 1,
      ) ||
      (g.maxCostUsd !== undefined &&
        (!Number.isFinite(g.maxCostUsd) || g.maxCostUsd <= 0)) ||
      g.maxRequests !== s.policy.maxRequests - previous.requests ||
      g.maxToolCalls !== s.policy.maxToolCalls - previous.toolCalls ||
      g.maxTotalTokens !== s.policy.maxTotalTokens - previous.tokens ||
      g.maxOutputTokens !==
        Math.min(
          s.policy.maxOutputTokens,
          s.policy.maxTotalTokens - previous.tokens,
        ) ||
      g.timeoutMs !==
        Math.min(s.policy.timeoutMs, s.relativeDeadlineAtMs - a.startedAtMs) ||
      (s.policy.maxCostUsd === undefined
        ? g.maxCostUsd !== undefined
        : previous.costUsd === null ||
          g.maxCostUsd !== Math.max(0, s.policy.maxCostUsd - previous.costUsd))
    )
      invalid();
    for (const u of [a.reservation, ...(a.knownUsage ? [a.knownUsage] : [])]) {
      if (
        !u ||
        Object.keys(u).sort().join(',') !==
          'costUsd,requests,tokens,toolCalls' ||
        !['requests', 'toolCalls', 'tokens'].every(
          (k) => Number.isSafeInteger((u as any)[k]) && (u as any)[k] >= 0,
        ) ||
        u.requests > 32 ||
        u.toolCalls > 64 ||
        u.tokens > 2097152 ||
        (u.costUsd !== null && (!Number.isFinite(u.costUsd) || u.costUsd < 0))
      )
        invalid();
    }
    if (a.settlement === 'known') {
      if (
        a.execution !== 'completed' ||
        a.cleanup !== 'exited' ||
        !hex(a.receiptFingerprint) ||
        !a.knownUsage ||
        a.knownUsage.requests < 1 ||
        a.knownUsage.requests > g.maxRequests! ||
        a.knownUsage.toolCalls > g.maxToolCalls! ||
        a.knownUsage.tokens > g.maxTotalTokens! ||
        (s.policy.maxCostUsd !== undefined &&
          (a.knownUsage.costUsd === null ||
            a.knownUsage.costUsd > g.maxCostUsd!)) ||
        JSON.stringify(data(a.reservation, 2048)) !==
          JSON.stringify(data(zero(), 2048))
      )
        invalid();
      previous = sum([previous, a.knownUsage!]);
    } else {
      const reserved = {
        requests: g.maxRequests,
        toolCalls: g.maxToolCalls,
        tokens: g.maxTotalTokens,
        costUsd: g.maxCostUsd ?? null,
      };
      if (
        a.knownUsage !== null ||
        a.legacyValidation !== 'not_reached' ||
        JSON.stringify(data(a.reservation, 2048)) !==
          JSON.stringify(data(reserved, 2048))
      )
        invalid();
    }
  }
  if (
    JSON.stringify(data(s.totals, 2048)) !==
    JSON.stringify(data(accounting(s.records), 2048))
  )
    invalid();
  return s;
}
export function projectAttemptAccounting(values: unknown[]) {
  const ledgers = values.map(validateAttemptAccounting);
  const known = ledgers.every((s) => s.totals.known);
  const knownSubtotal = sum(ledgers.map((s) => s.totals.knownSubtotal));
  return {
    known,
    complete: known ? knownSubtotal : null,
    knownSubtotal,
    reservations: sum(ledgers.map((s) => s.totals.reservations)),
    dispatchWitnesses: ledgers.reduce(
      (a, s) => a + s.totals.dispatchWitnesses,
      0,
    ),
  };
}
