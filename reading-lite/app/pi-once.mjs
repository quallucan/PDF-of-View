// Copyright (c) 2026 quallucan · MIT
// One Pi API operation, not AgentSession.prompt() or a coding-agent subprocess.
import { stream } from '@earendil-works/pi-ai/api/openai-completions';
import { normalizeContext } from '@earendil-works/pi-ai/utils/transcript';
import {
  checkedPiInput,
  checkWire,
  fixtureRoute,
  piFailure,
  piLimits,
  piModel,
} from './pi-policy.mjs';
import { completeSse } from './pi-sse.mjs';

export async function generateOnce(
  request,
  respond,
  { route = fixtureRoute, signal } = {},
) {
  checkedPiInput(request);
  const model = piModel(route);
  if (typeof respond !== 'function') throw Error('PI_PROVIDER_DISABLED');
  const deadline = AbortSignal.timeout(piLimits.sdkMs);
  const active = signal ? AbortSignal.any([deadline, signal]) : deadline;
  const endpoint = model.baseUrl + '/chat/completions';
  let requests = 0,
    wireFault;
  const fetch = async (url, init) => {
    try {
      active.throwIfAborted();
      if (
        ++requests !== 1 ||
        String(url) !== endpoint ||
        init.method !== 'POST' ||
        typeof init.body !== 'string' ||
        Buffer.byteLength(init.body) > piLimits.wire
      )
        throw Error('PI_WIRE_REJECTED');
      const body = JSON.parse(init.body);
      checkWire(body, model, request);
      // Never pass SDK headers (including its placeholder key) to the exchange.
      const remote = await respond(body, { url: endpoint, signal: active });
      const text = await completeSse(remote, active);
      return new Response(text, {
        headers: { 'content-type': 'text/event-stream' },
      });
    } catch (error) {
      wireFault = piFailure(error);
      throw Error(wireFault);
    }
  };
  const result = await stream(
    model,
    normalizeContext({
      systemPrompt: request.system,
      tools: [],
      messages: request.messages,
    }),
    {
      apiKey: 'local-placeholder-not-a-credential',
      env: {},
      fetch,
      signal: active,
      toolChoice: 'none',
      cacheRetention: 'none',
      maxRetries: 0,
      maxTokens: piLimits.tokens,
      timeoutMs: piLimits.sdkMs,
    },
  ).result();
  if (active.aborted) throw Error('PI_TIMEOUT');
  if (wireFault) throw Error(wireFault);
  if (
    result.stopReason !== 'stop' ||
    !result.content.length ||
    result.content.some((x) => x.type !== 'text') ||
    requests !== 1
  )
    throw Error('PI_INCOMPLETE_OR_NON_TEXT');
  const text = result.content.map((x) => x.text).join('');
  if (!text.trim() || Buffer.byteLength(text) > piLimits.output)
    throw Error('PI_OUTPUT_SIZE');
  return { text, requests, tools: 0 };
}
