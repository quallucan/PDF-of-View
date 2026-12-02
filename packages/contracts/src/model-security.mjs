import { types as nodeTypes } from 'node:util';
// D1 approved immutable internal policy; never a model/user-supplied override.
export const MODEL_RESPONSE_POLICY = Object.freeze({
  version: 'pov-sse-budget-2',
  responseBytes: 2097152,
  frameBytes: 65536,
  frames: 8192,
  toolArgumentBytes: 65536,
  textBytes: 32768,
  thinkingBytes: 32768,
});
const responseLimits = Object.freeze({
  response_bytes: MODEL_RESPONSE_POLICY.responseBytes,
  sse_frame_bytes: MODEL_RESPONSE_POLICY.frameBytes,
  sse_frames: MODEL_RESPONSE_POLICY.frames,
  tool_argument_bytes: MODEL_RESPONSE_POLICY.toolArgumentBytes,
  text_bytes: MODEL_RESPONSE_POLICY.textBytes,
  thinking_bytes: MODEL_RESPONSE_POLICY.thinkingBytes,
});
export class ModelBoundaryError extends Error {
  code;
  diagnostic;
  budgetDiagnostic;
  constructor(code, diagnostic) {
    super(code);
    this.code = code;
    if (code === 'MODEL_OUTPUT_LIMIT')
      this.diagnostic =
        normalizeModelOutputLimitDiagnostic(diagnostic) ?? undefined;
    this.budgetDiagnostic =
      normalizeModelBudgetDiagnostic(diagnostic, code) ?? undefined;
  }
}
// Internal, finite non-content diagnostics. They never turn an error into a
// completed ModelReceipt and are not accepted as public IPC/config overrides.
export function normalizeModelOutputLimitDiagnostic(value) {
  const keys = (v, names) =>
    plain(v) &&
    Reflect.ownKeys(v).sort().join(',') === names.split(',').sort().join(',');
  const n = (v) => Number.isSafeInteger(v) && v >= 0;
  if (
    !keys(
      value,
      'schemaVersion,boundary,observed,limit,httpRequests,streamRequests,responseBytes,usage,textCharacters,thinkingCharacters,toolArgumentCharacters,request',
    ) ||
    value.schemaVersion !== 1 ||
    ![
      ...Object.keys(responseLimits),
      'output_tokens',
      'finish_length',
    ].includes(value.boundary) ||
    !(value.observed === null || n(value.observed)) ||
    !n(value.limit) ||
    value.limit < 1 ||
    !n(value.httpRequests) ||
    value.httpRequests < 1 ||
    value.httpRequests > 33 ||
    !n(value.streamRequests) ||
    value.streamRequests < 1 ||
    value.streamRequests > 33 ||
    ![
      'responseBytes',
      'textCharacters',
      'thinkingCharacters',
      'toolArgumentCharacters',
    ].every((k) => n(value[k]))
  )
    return null;
  const r = value.request;
  if (
    !keys(r, 'stream,tokenLimitField,tokenLimit,thinking') ||
    !(r.stream === null || typeof r.stream === 'boolean') ||
    ![null, 'max_tokens', 'max_completion_tokens'].includes(
      r.tokenLimitField,
    ) ||
    !(
      r.tokenLimit === null ||
      (n(r.tokenLimit) && r.tokenLimit > 0 && r.tokenLimit <= 8192)
    ) ||
    (r.tokenLimitField === null) !== (r.tokenLimit === null) ||
    !['absent', 'disabled', 'enabled', 'other'].includes(r.thinking)
  )
    return null;
  let usage = null;
  if (value.usage !== null) {
    if (
      !keys(value.usage, 'input,output,cacheRead,cacheWrite,totalTokens') ||
      !Object.values(value.usage).every(n)
    )
      return null;
    usage = Object.freeze({ ...value.usage });
  }
  if (Object.hasOwn(responseLimits, value.boundary)) {
    if (
      value.limit !== responseLimits[value.boundary] ||
      value.observed === null ||
      (value.boundary === 'response_bytes' &&
        value.observed !== value.responseBytes) ||
      value.observed <= value.limit ||
      usage !== null
    )
      return null;
  } else if (
    value.limit > 8192 ||
    (value.boundary === 'output_tokens' &&
      (value.observed === null || value.observed <= value.limit))
  )
    return null;
  return Object.freeze({
    schemaVersion: 1,
    boundary: value.boundary,
    observed: value.observed,
    limit: value.limit,
    httpRequests: value.httpRequests,
    streamRequests: value.streamRequests,
    responseBytes: value.responseBytes,
    usage,
    textCharacters: value.textCharacters,
    thinkingCharacters: value.thinkingCharacters,
    toolArgumentCharacters: value.toolArgumentCharacters,
    request: Object.freeze({ ...r }),
  });
}
function variants(secrets) {
  const values = [];
  for (const s of secrets) {
    if (!s) continue;
    values.push(
      s,
      JSON.stringify(s).slice(1, -1),
      Buffer.from(s).toString('base64'),
    );
    try {
      values.push(encodeURIComponent(s), encodeURI(s));
    } catch {}
  }
  return [...new Set(values)].sort((a, b) => b.length - a.length);
}
export function redactText(text, secrets) {
  let result = text;
  for (const s of variants(secrets))
    result = result.split(s).join('[REDACTED]');
  return result;
}
export function redactValue(value, secrets) {
  const seen = new WeakSet();
  let nodes = 0;
  const walk = (v, depth) => {
    if (++nodes > 4096 || depth > 16) return '[TRUNCATED]';
    if (typeof v === 'string') return redactText(v, secrets);
    if (v === null || typeof v !== 'object')
      return typeof v === 'number' && !Number.isFinite(v) ? null : v;
    if (v instanceof Error) return normalizeProviderError(v);
    if (seen.has(v)) return '[CIRCULAR]';
    seen.add(v);
    if (Array.isArray(v))
      return v.slice(0, 1024).map((x) => walk(x, depth + 1));
    const out = {};
    for (const [k, x] of Object.entries(v)) {
      const key = redactText(k, secrets);
      out[key] =
        /api[-_]?key|authorization|password|secret|(?:access|refresh)[-_]?token|^stack$|^cause$/i.test(
          k,
        )
          ? '[REDACTED]'
          : walk(x, depth + 1);
    }
    return out;
  };
  return walk(value, 0);
}
// Hold the longest possible secret prefix between chunks. This is also used for
// normalized SDK text deltas; per-delta replace() alone leaks split credentials.
export class SecretTextFilter {
  #variants;
  #pending = '';
  #ended = false;
  constructor(secrets) {
    this.#variants = variants(secrets);
  }
  push(text) {
    if (this.#ended) throw new ModelBoundaryError('MODEL_STREAM_CLOSED');
    if (text.length > 1024 * 1024)
      throw new ModelBoundaryError('MODEL_OUTPUT_LIMIT');
    this.#pending += text;
    let out = '';
    while (this.#pending) {
      const full = this.#variants.find((s) => this.#pending.startsWith(s));
      if (full) {
        out += '[REDACTED]';
        this.#pending = this.#pending.slice(full.length);
        continue;
      }
      if (this.#variants.some((s) => s.startsWith(this.#pending))) break;
      const n = this.#pending.codePointAt(0);
      if (n >= 0xd800 && n <= 0xdbff && this.#pending.length === 1) break;
      const length = n > 0xffff ? 2 : 1;
      out += this.#pending.slice(0, length);
      this.#pending = this.#pending.slice(length);
    }
    return out;
  }
  end() {
    if (this.#ended) return '';
    this.#ended = true;
    const out = this.#pending
      ? this.#variants.some((s) => s.startsWith(this.#pending))
        ? '[REDACTED]'
        : this.#pending
      : '';
    this.#pending = '';
    return out;
  }
}
const publicCodes = new Set([
  'MODEL_AUTH_REQUIRED',
  'MODEL_AUTH_FAILED',
  'MODEL_RATE_LIMITED',
  'MODEL_CONTEXT_LIMIT',
  'MODEL_OUTPUT_LIMIT',
  'MODEL_REQUEST_LIMIT',
  'MODEL_TIMEOUT',
  'MODEL_DEADLINE_EXCEEDED',
  'MODEL_DEADLINE_INVALID',
  'MODEL_CANCELLED',
  'MODEL_PROVIDER_UNAVAILABLE',
  'MODEL_NETWORK_ERROR',
  'MODEL_INVALID_RESPONSE',
  'MODEL_ENDPOINT_DENIED',
  'MODEL_RESOURCE_DENIED',
  'MODEL_TOOL_FAILED',
  'MODEL_BUDGET_LIMIT',
  'MODEL_SCOPE_INVALID',
  'MODEL_PRICE_UNKNOWN',
  'MODEL_BUSY',
  'MODEL_WORKER_FAILED',
  'MODEL_SESSION_POLICY_FAILED',
  'MODEL_FAILED',
  'CREDENTIAL_CHANGED',
]);
export function normalizeProviderError(error) {
  const e = error && typeof error === 'object' ? error : {},
    status = typeof e.status === 'number' ? e.status : 0;
  let code =
    typeof e.code === 'string' && publicCodes.has(e.code)
      ? e.code
      : 'MODEL_FAILED';
  if (status === 401 || status === 403) code = 'MODEL_AUTH_FAILED';
  else if (status === 429) code = 'MODEL_RATE_LIMITED';
  else if (status === 413 || e.code === 'context_length_exceeded')
    code = 'MODEL_CONTEXT_LIMIT';
  else if (status >= 500 && status <= 599) code = 'MODEL_PROVIDER_UNAVAILABLE';
  const retryAfterSeconds =
    typeof e.retryAfterSeconds === 'number' &&
    Number.isFinite(e.retryAfterSeconds) &&
    e.retryAfterSeconds >= 0
      ? Math.min(3600, Math.floor(e.retryAfterSeconds))
      : null;
  return {
    code,
    retryable: [
      'MODEL_RATE_LIMITED',
      'MODEL_PROVIDER_UNAVAILABLE',
      'MODEL_NETWORK_ERROR',
    ].includes(code),
    retryAfterSeconds,
  };
}

function plain(value) {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    !nodeTypes.isProxy(value) &&
    Object.getPrototypeOf(value) === Object.prototype &&
    Reflect.ownKeys(value).every(
      (k) =>
        typeof k === 'string' &&
        !['__proto__', 'constructor', 'prototype'].includes(k) &&
        Object.hasOwn(Object.getOwnPropertyDescriptor(value, k) ?? {}, 'value'),
    )
  );
}
export const isRequestedModelProvider = (value) =>
  typeof value === 'string' && /^[a-z][a-z0-9-]{0,63}$/.test(value);
export const isRequestedModelAlias = (value) =>
  typeof value === 'string' &&
  /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,255}$/.test(value);

export const MAX_MODEL_PRICE_PER_MILLION = 100000;
export function validateModelConfig(value) {
  const fail = () => {
    throw new ModelBoundaryError('MODEL_CONFIG_INVALID');
  };
  if (
    !plain(value) ||
    Object.keys(value).some(
      (k) =>
        ![
          'provider',
          'model',
          'api',
          'baseUrl',
          'allowInsecureLocal',
          'contextWindow',
          'pricing',
        ].includes(k),
    )
  )
    return fail();
  if (
    !isRequestedModelProvider(value.provider) ||
    !isRequestedModelAlias(value.model) ||
    !['openai-completions', 'anthropic-messages'].includes(value.api) ||
    typeof value.baseUrl !== 'string' ||
    value.baseUrl.length > 2048 ||
    /[!$\u0000-\u0020]/.test(value.baseUrl)
  )
    return fail();
  let url;
  try {
    url = new URL(value.baseUrl);
  } catch {
    return fail();
  }
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
  if (
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    !['https:', 'http:'].includes(url.protocol) ||
    (url.protocol === 'http:' &&
      (!local || value.allowInsecureLocal !== true)) ||
    (value.allowInsecureLocal !== undefined &&
      typeof value.allowInsecureLocal !== 'boolean')
  )
    return fail();
  const contextWindow = value.contextWindow ?? 32768;
  if (
    !Number.isSafeInteger(contextWindow) ||
    contextWindow < 1024 ||
    contextWindow > 2000000
  )
    return fail();
  let pricing;
  if (value.pricing !== undefined) {
    if (
      !plain(value.pricing) ||
      Object.keys(value.pricing).sort().join(',') !==
        'cacheRead,cacheWrite,input,output' ||
      !Object.values(value.pricing).every(
        (n) =>
          typeof n === 'number' &&
          Number.isFinite(n) &&
          n >= 0 &&
          n <= MAX_MODEL_PRICE_PER_MILLION,
      )
    )
      return fail();
    pricing = { ...value.pricing };
  }
  return {
    provider: value.provider,
    model: value.model,
    api: value.api,
    baseUrl: url.href.replace(/\/$/, ''),
    contextWindow,
    ...(value.allowInsecureLocal === true ? { allowInsecureLocal: true } : {}),
    ...(pricing ? { pricing } : {}),
  };
}
export function validateModelLimits(value = {}) {
  if (
    !plain(value) ||
    Object.keys(value).some(
      (k) =>
        ![
          'timeoutMs',
          'maxRequests',
          'maxToolCalls',
          'maxOutputTokens',
          'maxTotalTokens',
          'maxCostUsd',
        ].includes(k),
    )
  )
    throw new ModelBoundaryError('MODEL_LIMITS_INVALID');
  const result = {
    timeoutMs: value.timeoutMs ?? 45000,
    maxRequests: value.maxRequests ?? 3,
    maxToolCalls: value.maxToolCalls ?? 16,
    maxOutputTokens: value.maxOutputTokens ?? 256,
    maxTotalTokens: value.maxTotalTokens ?? 65536,
    ...(value.maxCostUsd !== undefined ? { maxCostUsd: value.maxCostUsd } : {}),
  };
  for (const [k, max] of [...Object.entries(MODEL_BUDGET_POLICY.maxima)])
    if (!Number.isSafeInteger(result[k]) || result[k] < 1 || result[k] > max)
      throw new ModelBoundaryError('MODEL_LIMITS_INVALID');
  if (
    result.maxCostUsd !== undefined &&
    (typeof result.maxCostUsd !== 'number' ||
      !Number.isFinite(result.maxCostUsd) ||
      result.maxCostUsd < 0 ||
      result.maxCostUsd > 100)
  )
    throw new ModelBoundaryError('MODEL_LIMITS_INVALID');
  return result;
}

// Internal absolute operation window, not a client-configurable permission.
// Timers cancel idle work; each async boundary must also call check(), because a
// queued timer cannot prevent emission after synchronous work advances time.
export function createModelDeadline(deadlineAtMs, parentSignal) {
  if (
    deadlineAtMs !== undefined &&
    (!Number.isSafeInteger(deadlineAtMs) ||
      deadlineAtMs <= 0 ||
      deadlineAtMs > 8640000000000000)
  )
    throw new ModelBoundaryError('MODEL_DEADLINE_INVALID');
  const controller = new AbortController();
  let timer,
    disposed = false;
  const expire = () =>
    controller.abort(new ModelBoundaryError('MODEL_DEADLINE_EXCEEDED'));
  const arm = () => {
    if (disposed || deadlineAtMs === undefined || controller.signal.aborted)
      return;
    const left = deadlineAtMs - Date.now();
    if (left <= 0) {
      expire();
      return;
    }
    timer = setTimeout(arm, Math.min(left, 2147483647));
    timer.unref?.();
  };
  arm();
  return {
    signal: parentSignal
      ? AbortSignal.any([parentSignal, controller.signal])
      : controller.signal,
    check() {
      if (
        controller.signal.aborted ||
        (deadlineAtMs !== undefined && Date.now() >= deadlineAtMs)
      ) {
        expire();
        throw new ModelBoundaryError('MODEL_DEADLINE_EXCEEDED');
      }
      if (parentSignal?.aborted)
        throw new ModelBoundaryError('MODEL_CANCELLED');
    },
    dispose() {
      disposed = true;
      clearTimeout(timer);
    },
  };
}

// Opt-in diagnostic side channel only. No provider/user strings or content.
const phaseNames = Object.freeze({
  host: [
    'host-start',
    'worker-spawn',
    'worker-boot',
    'run-sent',
    'watchdog-fired',
    'abort-sent',
    'absolute-deadline',
    'cancelled',
    'worker-close',
    'trace-truncated',
  ],
  worker: [
    'run-start',
    'runtime-start',
    'sdk-import-start',
    'sdk-import-ready',
    'model-runtime-start',
    'model-runtime-ready',
    'session-start',
    'summary-ready',
    'stdin-ended',
    'shutdown-wait',
    'dispose-start',
    'dispose-complete',
    'main-complete',
    'session-ready',
    'payload-ready',
    'fetch-start',
    'response-headers',
    'response-first-byte',
    'tool-start',
    'tool-end',
    'settled',
    'relative-deadline',
    'absolute-deadline',
    'cancelled',
    'abort-start',
    'abort-complete',
    'trace-truncated',
  ],
});
export function normalizeModelPhaseDiagnostic(value) {
  try {
    if (!plain(value)) return null;
    const keys = Reflect.ownKeys(value),
      base = [
        'schemaVersion',
        'origin',
        'sequence',
        'elapsedMs',
        'phase',
        'requestIndex',
      ];
    if (
      keys.some(
        (k) =>
          typeof k !== 'string' ||
          ![...base, 'exitCode', 'exitSignal'].includes(k),
      ) ||
      base.some((k) => !Object.hasOwn(value, k))
    )
      return null;
    if (
      value.schemaVersion !== 1 ||
      typeof value.origin !== 'string' ||
      typeof value.phase !== 'string' ||
      !Object.hasOwn(phaseNames, value.origin) ||
      !phaseNames[value.origin].includes(value.phase)
    )
      return null;
    if (
      !Number.isSafeInteger(value.sequence) ||
      value.sequence < 1 ||
      value.sequence > 64 ||
      !Number.isSafeInteger(value.elapsedMs) ||
      value.elapsedMs < 0 ||
      value.elapsedMs > 86400000 ||
      !Number.isSafeInteger(value.requestIndex) ||
      value.requestIndex < 0 ||
      value.requestIndex > 33
    )
      return null;
    if (value.sequence === 64 && value.phase !== 'trace-truncated') return null;
    const close = value.origin === 'host' && value.phase === 'worker-close';
    if (close) {
      if (
        !Object.hasOwn(value, 'exitCode') ||
        !Object.hasOwn(value, 'exitSignal') ||
        (value.exitCode !== null &&
          (!Number.isSafeInteger(value.exitCode) ||
            value.exitCode < -2147483648 ||
            value.exitCode > 4294967295)) ||
        ![null, 'SIGKILL', 'SIGTERM', 'SIGINT', 'other'].includes(
          value.exitSignal,
        )
      )
        return null;
    } else if (
      Object.hasOwn(value, 'exitCode') ||
      Object.hasOwn(value, 'exitSignal')
    )
      return null;
    return Object.freeze({
      schemaVersion: 1,
      origin: value.origin,
      sequence: value.sequence,
      elapsedMs: value.elapsedMs,
      phase: value.phase,
      requestIndex: value.requestIndex,
      ...(close
        ? { exitCode: value.exitCode, exitSignal: value.exitSignal }
        : {}),
    });
  } catch {
    return null;
  }
}
export function createModelPhaseEmitter(origin, sink) {
  const start = performance.now();
  let sequence = 0,
    elapsed = 0;
  return (phase, requestIndex = 0, close) => {
    if (typeof sink !== 'function' || sequence >= 64) return;
    const truncated = sequence === 63;
    const event = normalizeModelPhaseDiagnostic({
      schemaVersion: 1,
      origin,
      sequence: sequence + 1,
      elapsedMs: Math.min(
        86400000,
        Math.max(elapsed, Math.floor(performance.now() - start)),
      ),
      phase: truncated ? 'trace-truncated' : phase,
      requestIndex: truncated ? 0 : requestIndex,
      ...(!truncated && close ? close : {}),
    });
    if (!event) return;
    sequence = event.sequence;
    elapsed = event.elapsedMs;
    try {
      Promise.resolve(sink(event)).catch(() => {});
    } catch {
      /* Diagnostic sinks cannot change an outcome. */
    }
  };
}

// D3 policy is host-controlled, not a permission or a model override. Connection
// defaults stay small; analysis passes its own explicitly normalized policy.
export const MODEL_BUDGET_POLICY = Object.freeze({
  version: 'pov-model-budget-2',
  requestBytes: 262144,
  maxima: Object.freeze({
    timeoutMs: 300000,
    maxRequests: 32,
    maxOutputTokens: 8192,
    maxTotalTokens: 2097152,
    maxToolCalls: 64,
  }),
  analysisDefaults: Object.freeze({
    maxAttempts: 2,
    maxRequests: 8,
    maxOutputTokens: 4096,
    maxTotalTokens: 262144,
    maxToolCalls: 32,
    timeoutMs: 45000,
  }),
});
const budgetCodes = Object.freeze({
  request_body_bytes: 'MODEL_BUDGET_LIMIT',
  context_estimate: 'MODEL_CONTEXT_LIMIT',
  cumulative_reservation: 'MODEL_BUDGET_LIMIT',
  reserved_cost: 'MODEL_BUDGET_LIMIT',
  reported_usage: 'MODEL_BUDGET_LIMIT',
  reported_cost: 'MODEL_BUDGET_LIMIT',
  requests: 'MODEL_REQUEST_LIMIT',
  tool_calls: 'MODEL_TOOL_FAILED',
});
export function normalizeModelBudgetDiagnostic(value, code) {
  try {
    if (
      !plain(value) ||
      Reflect.ownKeys(value).sort().join(',') !==
        'schemaVersion,kind,boundary,requestIndex,observed,limit,reportedTokens,reservedTokens'
          .split(',')
          .sort()
          .join(',') ||
      value.schemaVersion !== 1 ||
      value.kind !== 'pov-model-budget-diagnostic-v1' ||
      typeof value.boundary !== 'string' ||
      !Object.hasOwn(budgetCodes, value.boundary) ||
      (code !== undefined && budgetCodes[value.boundary] !== code) ||
      !Number.isSafeInteger(value.requestIndex) ||
      value.requestIndex < 0 ||
      value.requestIndex > 33 ||
      ![value.observed, value.limit].every(
        (v) =>
          typeof v === 'number' &&
          Number.isFinite(v) &&
          v >= 0 &&
          v <= Number.MAX_SAFE_INTEGER,
      ) ||
      ![value.reportedTokens, value.reservedTokens].every(
        (v) => v === null || (Number.isSafeInteger(v) && v >= 0),
      )
    )
      return null;
    if (
      !['reserved_cost', 'reported_cost'].includes(value.boundary) &&
      ![value.observed, value.limit].every(Number.isSafeInteger)
    )
      return null;
    return Object.freeze({ ...value });
  } catch {
    return null;
  }
}
export function normalizeModelUsage(value) {
  if (
    !plain(value) ||
    Reflect.ownKeys(value).sort().join(',') !==
      'input,output,cacheRead,cacheWrite,totalTokens'
        .split(',')
        .sort()
        .join(',') ||
    !Object.values(value).every((v) => Number.isSafeInteger(v) && v >= 0)
  )
    return null;
  const total = value.input + value.output + value.cacheRead + value.cacheWrite;
  if (!Number.isSafeInteger(total) || total !== value.totalTokens) return null;
  return Object.freeze({ ...value });
}
export function validateAnalysisBudget(value = {}) {
  const defaults = MODEL_BUDGET_POLICY.analysisDefaults;
  const fail = () => {
    throw new ModelBoundaryError('ANALYSIS_BUDGET_INVALID');
  };
  if (
    !plain(value) ||
    Object.keys(value).some(
      (k) => !Object.hasOwn(defaults, k) && k !== 'maxCostUsd',
    )
  )
    return fail();
  const policy = { ...defaults, ...value };
  for (const [k, max] of Object.entries({
    ...MODEL_BUDGET_POLICY.maxima,
    maxAttempts: 3,
  }))
    if (!Number.isSafeInteger(policy[k]) || policy[k] < 1 || policy[k] > max)
      return fail();
  if (
    policy.maxCostUsd !== undefined &&
    (typeof policy.maxCostUsd !== 'number' ||
      !Number.isFinite(policy.maxCostUsd) ||
      policy.maxCostUsd < 0 ||
      policy.maxCostUsd > 100)
  )
    return fail();
  return Object.freeze(policy);
}
// Both Worker and receivers use the configured rates per million tokens.
const configuredCostUsd = (usage, pricing) =>
  (usage.input * pricing.input +
    usage.output * pricing.output +
    usage.cacheRead * pricing.cacheRead +
    usage.cacheWrite * pricing.cacheWrite) /
  1000000;

/** Inputs are the normalized usage and already validated bound pricing.
 * The Worker sums per-request estimates; the receipt has aggregated usage.
 * Allow only the relative roundoff of those bounded, nonnegative sums. */
export function matchesConfiguredModelEstimate(
  usage,
  pricing,
  estimate,
  requests,
) {
  if (
    !pricing ||
    !Number.isFinite(estimate) ||
    estimate < 0 ||
    !Number.isSafeInteger(requests) ||
    requests < 1 ||
    requests > MODEL_BUDGET_POLICY.maxima.maxRequests
  )
    return false;
  const expected = configuredCostUsd(usage, pricing);
  if (expected === 0 || estimate === 0) return estimate === expected;
  return (
    Math.abs(estimate - expected) <= expected * Number.EPSILON * (requests + 8)
  );
}

/** One sequential SDK run. Reservations are not bills. Unknown responses retain
 * their complete reservation; coherent completed usage replaces only its own.
 * The adapter calls settle only after response integrity and finish checks. */
export class ModelBudgetLedger {
  #config;
  #limits;
  #pending = null;
  #failure = null;
  #requests = 0;
  #tools = 0;
  #known = true;
  #tokens = 0;
  #cost = 0;
  #opaqueTokens = 0;
  #opaqueCost = 0;
  constructor(config, limits = {}) {
    this.#config = validateModelConfig(config);
    this.#limits = Object.freeze(validateModelLimits(limits));
    if (this.#limits.maxCostUsd !== undefined && !this.#config.pricing)
      throw new ModelBoundaryError('MODEL_PRICE_UNKNOWN');
  }
  #active() {
    if (this.#failure) throw this.#failure;
  }
  #state() {
    this.#failure ??= new ModelBoundaryError('MODEL_INVALID_RESPONSE');
    throw this.#failure;
  }
  #stop(boundary, observed, limit, index = this.#requests) {
    const snapshot = this.snapshot();
    this.#failure ??= new ModelBoundaryError(budgetCodes[boundary], {
      schemaVersion: 1,
      kind: 'pov-model-budget-diagnostic-v1',
      boundary,
      requestIndex: index,
      observed,
      limit,
      reportedTokens: snapshot.reportedTokens,
      reservedTokens: snapshot.reservedTokens,
    });
    throw this.#failure;
  }
  reserve(bytes) {
    this.#active();
    if (this.#pending) this.#state();
    if (!Number.isSafeInteger(bytes) || bytes < 0) this.#state();
    const index = this.#requests + 1,
      limits = this.#limits;
    if (index > limits.maxRequests)
      this.#stop('requests', index, limits.maxRequests, index);
    if (bytes > MODEL_BUDGET_POLICY.requestBytes)
      this.#stop(
        'request_body_bytes',
        bytes,
        MODEL_BUDGET_POLICY.requestBytes,
        index,
      );
    const tokens = bytes + limits.maxOutputTokens;
    if (tokens > this.#config.contextWindow)
      this.#stop('context_estimate', tokens, this.#config.contextWindow, index);
    const before = this.snapshot();
    if (before.reservedTokens + tokens > limits.maxTotalTokens)
      this.#stop(
        'cumulative_reservation',
        before.reservedTokens + tokens,
        limits.maxTotalTokens,
        index,
      );
    const cost = this.#config.pricing
      ? (tokens * Math.max(...Object.values(this.#config.pricing))) / 1000000
      : 0;
    const totalCost = this.#cost + this.#opaqueCost + cost;
    if (limits.maxCostUsd !== undefined && totalCost > limits.maxCostUsd)
      this.#stop('reserved_cost', totalCost, limits.maxCostUsd, index);
    this.#requests = index;
    this.#pending = { index, tokens, cost };
    return index;
  }
  settle(index, value) {
    this.#active();
    const pending = this.#pending;
    if (!pending || pending.index !== index) this.#state();
    const u = normalizeModelUsage(value);
    if (!u) {
      this.#known = false;
      this.#opaqueTokens += pending.tokens;
      this.#opaqueCost += pending.cost;
      this.#pending = null;
      return false;
    }
    if (u.output > this.#limits.maxOutputTokens) {
      this.#failure = new ModelBoundaryError('MODEL_OUTPUT_LIMIT');
      throw this.#failure;
    }
    const total = this.#tokens + this.#opaqueTokens + u.totalTokens;
    if (!Number.isSafeInteger(total) || total > this.#limits.maxTotalTokens)
      this.#stop(
        'reported_usage',
        Number.isSafeInteger(total) ? total : Number.MAX_SAFE_INTEGER,
        this.#limits.maxTotalTokens,
      );
    const p = this.#config.pricing;
    const cost = p ? configuredCostUsd(u, p) : 0;
    if (
      this.#limits.maxCostUsd !== undefined &&
      this.#cost + this.#opaqueCost + cost > this.#limits.maxCostUsd
    )
      this.#stop(
        'reported_cost',
        this.#cost + this.#opaqueCost + cost,
        this.#limits.maxCostUsd,
      );
    this.#tokens += u.totalTokens;
    this.#cost += cost;
    this.#pending = null;
    return true;
  }
  consumeTool() {
    this.#active();
    if (this.#tools >= this.#limits.maxToolCalls)
      this.#stop('tool_calls', this.#tools + 1, this.#limits.maxToolCalls);
    this.#tools++;
  }
  snapshot() {
    return Object.freeze({
      requests: this.#requests,
      toolCalls: this.#tools,
      usageKnown: this.#known,
      reportedTokens: this.#known ? this.#tokens : null,
      reservedTokens:
        this.#tokens + this.#opaqueTokens + (this.#pending?.tokens ?? 0),
      estimatedCostUsd: this.#known && this.#config.pricing ? this.#cost : null,
      reservedCostUsd: this.#config.pricing
        ? this.#cost + this.#opaqueCost + (this.#pending?.cost ?? 0)
        : null,
    });
  }
}
