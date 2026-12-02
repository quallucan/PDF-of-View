// Copyright (c) 2026 quallucan · MIT
import { piLimits } from './pi-policy.mjs';

function verifyEnd(text) {
  const invalid = () => {
    throw Error('PI_STREAM_INVALID');
  };
  if (!text.endsWith('\n') || text.includes('\r')) invalid();
  let data = [],
    stopped = false,
    done = false,
    usage = false;
  const choiceFields = new Set([
    'index',
    'delta',
    'finish_reason',
    'logprobs',
    'usage',
  ]);
  const textFields = new Set([
    'role',
    'content',
    'refusal',
    'function_call',
    'tool_calls',
  ]);
  for (const line of text.split('\n').slice(0, -1)) {
    if (line.startsWith(':')) continue; // SSE heartbeat
    if (line.startsWith('data:') && !done) {
      data.push(line.slice(5).replace(/^ /, ''));
      continue;
    }
    if (line !== '') invalid();
    if (!data.length) continue;
    const payload = data.join('\n');
    data = [];
    if (payload === '[DONE]') {
      if (!stopped) throw Error('PI_STREAM_INCOMPLETE');
      done = true;
      continue;
    }
    let chunk;
    try {
      chunk = JSON.parse(payload);
    } catch {
      invalid();
    }
    if (
      !chunk ||
      Object.hasOwn(chunk, 'error') ||
      !Array.isArray(chunk.choices)
    )
      invalid();
    if (stopped) {
      // One optional terminal usage packet is not a new choice or a new answer.
      if (
        usage ||
        chunk.choices.length ||
        !chunk.usage ||
        typeof chunk.usage !== 'object' ||
        Array.isArray(chunk.usage)
      )
        invalid();
      usage = true;
      continue;
    }
    const c = chunk.choices[0],
      d = c?.delta;
    if (
      chunk.choices.length !== 1 ||
      c?.index !== 0 ||
      Object.keys(c).some((key) => !choiceFields.has(key)) ||
      !d ||
      typeof d !== 'object' ||
      Array.isArray(d) ||
      Object.keys(d).some((name) => !textFields.has(name)) ||
      (d.role !== undefined && d.role !== 'assistant') ||
      (d.content != null && typeof d.content !== 'string') ||
      (d.tool_calls != null &&
        !(Array.isArray(d.tool_calls) && d.tool_calls.length === 0)) ||
      d.function_call != null ||
      d.refusal != null
    )
      invalid();
    if (c.finish_reason != null && c.finish_reason !== 'stop')
      throw Error('PI_STREAM_INCOMPLETE');
    if (c.finish_reason === 'stop') stopped = true;
  }
  if (data.length || !done) throw Error('PI_STREAM_INCOMPLETE');
}

export async function completeSse(response, signal) {
  if (
    !(response instanceof Response) ||
    response.status !== 200 ||
    response.redirected ||
    !response.body ||
    !/^text\/event-stream(?:\s*;|$)/i.test(
      response.headers.get('content-type') ?? '',
    )
  ) {
    if (response instanceof Response)
      void response.body?.cancel().catch(() => {});
    throw Error('PI_STREAM_HTTP');
  }
  const reader = response.body.getReader();
  const abort = () => {
    void reader.cancel().catch(() => {});
  };
  signal?.addEventListener('abort', abort, { once: true });
  const parts = [],
    decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0,
    ended = false;
  try {
    while (true) {
      signal?.throwIfAborted();
      const next = await reader.read();
      signal?.throwIfAborted();
      if (next.done) {
        ended = true;
        break;
      }
      if (!(next.value instanceof Uint8Array) || !next.value.byteLength)
        throw Error('PI_STREAM_INVALID');
      bytes += next.value.byteLength;
      if (bytes > piLimits.response) throw Error('PI_STREAM_LIMIT');
      parts.push(next.value);
    }
  } finally {
    signal?.removeEventListener('abort', abort);
    if (!ended) abort();
    reader.releaseLock();
  }
  let text;
  try {
    text = decoder.decode(Buffer.concat(parts, bytes)).replaceAll('\r\n', '\n');
  } catch {
    throw Error('PI_STREAM_INVALID');
  }
  verifyEnd(text);
  return text;
}
