// Copyright (c) 2026 quallucan · MIT
export const piLimits = Object.freeze({
  input: 28000,
  wire: 49152,
  response: 49152,
  output: 16384,
  resultFrame: 32768,
  tokens: 1200,
  sdkMs: 8000,
  wallMs: 12000,
});
export const fixtureRoute = Object.freeze({ kind: 'fixture' });
const api = 'openai-completions';
export function fields(value, keys) {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).length === keys.length &&
    keys.every((k) => Object.hasOwn(value, k))
  );
}
export function piModel(route) {
  const fixture = fields(route, ['kind']) && route.kind === 'fixture';
  if (
    !fixture &&
    !(
      fields(route, ['kind', 'provider', 'model']) &&
      route.kind === 'provider' &&
      route.provider === 'openai' &&
      typeof route.model === 'string' &&
      /^gpt-[A-Za-z0-9][A-Za-z0-9.-]{0,70}$/u.test(route.model)
    )
  )
    throw Error('PI_PROVIDER_CONFIG');
  return {
    id: fixture ? 'fixture-v1' : route.model,
    name: fixture ? '离线固定回答' : route.model,
    provider: fixture ? 'reading-lite-offline' : 'openai',
    api,
    baseUrl: fixture
      ? 'https://fixture.invalid/v1'
      : 'https://api.openai.com/v1',
    input: ['text'],
    reasoning: false,
    cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
    contextWindow: 32768,
    maxTokens: piLimits.tokens,
  };
}
export function checkedPiInput(input) {
  if (
    !fields(input, ['system', 'messages']) ||
    typeof input.system !== 'string' ||
    !input.system.trim() ||
    !Array.isArray(input.messages) ||
    input.messages.length !== 1
  )
    throw Error('PI_REQUEST_INVALID');
  const user = input.messages[0];
  if (
    !fields(user, ['role', 'timestamp', 'content']) ||
    user.role !== 'user' ||
    !Number.isSafeInteger(user.timestamp) ||
    user.timestamp < 0 ||
    typeof user.content !== 'string' ||
    !user.content.trim()
  )
    throw Error('PI_REQUEST_INVALID');
  if (Buffer.byteLength(JSON.stringify(input)) > piLimits.input)
    throw Error('SCOPE_TOO_LARGE');
}
export function checkWire(body, model, input) {
  // Permit the exact text-only shape emitted by the pinned Pi adapter. No
  // forced function choices, extension fields, routing or credentials cross.
  const keys = [
    'model',
    'messages',
    'stream',
    'stream_options',
    'store',
    'tool_choice',
    'max_completion_tokens',
  ];
  if (
    !fields(body, keys) ||
    body.model !== model.id ||
    body.stream !== true ||
    body.tool_choice !== 'none' ||
    body.store !== false ||
    body.max_completion_tokens !== piLimits.tokens ||
    !fields(body.stream_options, ['include_usage']) ||
    body.stream_options.include_usage !== true ||
    !Array.isArray(body.messages) ||
    body.messages.length !== 2 ||
    !body.messages.every(
      (m, i) =>
        fields(m, ['role', 'content']) &&
        m.role === (i ? 'user' : 'system') &&
        m.content === (i ? input.messages[0].content : input.system),
    ) ||
    Buffer.byteLength(JSON.stringify(body)) > piLimits.wire
  )
    throw Error('PI_WIRE_REJECTED');
}
const knownErrors = new Set([
  'PI_PERMISSIONS',
  'PI_PROVIDER_CONFIG',
  'PI_PROVIDER_DISABLED',
  'PI_REQUEST_INVALID',
  'PI_EXCHANGE_FAILED',
  'PI_WIRE_REJECTED',
  'PI_STREAM_HTTP',
  'PI_STREAM_LIMIT',
  'PI_STREAM_INVALID',
  'PI_STREAM_INCOMPLETE',
  'PI_INCOMPLETE_OR_NON_TEXT',
  'PI_OUTPUT_SIZE',
  'PI_WORKER_PROTOCOL',
  'PI_TIMEOUT',
  'SCOPE_TOO_LARGE',
]);
export const piFailure = (error) =>
  knownErrors.has(error?.message) ? error.message : 'PI_OFFLINE_FAILED';
