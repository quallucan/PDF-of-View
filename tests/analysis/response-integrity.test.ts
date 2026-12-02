import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ModelResponseBudget } from '../../services/agent-worker/src/response-budget.js';
import { runModelSession } from '../../services/agent-worker/src/pi-adapter.js';
import { buildAnalysisContext } from '../../services/host/src/analysis/context-builder.js';
import { validateAnalysisCandidate } from '../../services/host/src/analysis/validator.js';
import { source, candidate } from './fixtures.js';

type Api = 'openai-completions' | 'anthropic-messages';
type Form = 'initial-signature' | 'redacted' | 'signature-delta';
const owned: string[] = [];
const config = (api: Api) => ({
  provider: 'owned-r1-integrity',
  model: 'fixture-model',
  api,
  baseUrl: 'http://127.0.0.1:9/v1',
  allowInsecureLocal: true,
  contextWindow: 32768,
});
const data = (value: object, event?: string) =>
  (event ? 'event: ' + event + '\n' : '') +
  'data: ' +
  JSON.stringify(value) +
  '\n\n';
function openai(args?: string, length = false) {
  const frame = (value: object) =>
    data({
      id: 'owned-r1',
      model: 'fixture-model',
      object: 'chat.completion.chunk',
      ...value,
    });
  return (
    frame({
      choices: [
        {
          index: 0,
          delta:
            args === undefined
              ? { role: 'assistant', content: 'connected' }
              : {
                  role: 'assistant',
                  tool_calls: [
                    {
                      index: 0,
                      id: 'owned-call',
                      type: 'function',
                      function: { name: 'submit_analysis', arguments: args },
                    },
                  ],
                },
          finish_reason: null,
        },
      ],
    }) +
    frame({
      choices: [
        {
          index: 0,
          delta: {},
          finish_reason: length
            ? 'length'
            : args === undefined
              ? 'stop'
              : 'tool_calls',
        },
      ],
    }) +
    frame({
      choices: [],
      usage: {
        prompt_tokens: 100,
        completion_tokens: length ? 2048 : 100,
        total_tokens: length ? 2148 : 200,
      },
    }) +
    'data: [DONE]\n\n'
  );
}
type Thought = { form: Form; value: unknown; delta?: unknown; text?: string };
function anthropic(thoughts: Thought[], args?: string) {
  const frame = (v: Record<string, unknown>) => data(v, v.type as string);
  let out = frame({
    type: 'message_start',
    message: {
      id: 'owned-r1',
      type: 'message',
      role: 'assistant',
      model: 'fixture-model',
      content: [],
      usage: { input_tokens: 100, output_tokens: 0 },
    },
  });
  let index = 0;
  for (const t of thoughts) {
    out += frame({
      type: 'content_block_start',
      index,
      content_block:
        t.form === 'redacted'
          ? { type: 'redacted_thinking', data: t.value }
          : {
              type: 'thinking',
              thinking: t.text ?? '',
              ...(t.form === 'initial-signature' ? { signature: t.value } : {}),
            },
    });
    if (t.form === 'signature-delta' || t.delta !== undefined)
      out += frame({
        type: 'content_block_delta',
        index,
        delta: {
          type: 'signature_delta',
          signature: t.form === 'signature-delta' ? t.value : t.delta,
        },
      });
    out += frame({ type: 'content_block_stop', index });
    index++;
  }
  out += frame({
    type: 'content_block_start',
    index,
    content_block:
      args === undefined
        ? { type: 'text', text: '' }
        : {
            type: 'tool_use',
            id: 'owned-call',
            name: 'submit_analysis',
            input: {},
          },
  });
  out += frame({
    type: 'content_block_delta',
    index,
    delta:
      args === undefined
        ? { type: 'text_delta', text: 'connected' }
        : { type: 'input_json_delta', partial_json: args },
  });
  out += frame({ type: 'content_block_stop', index });
  out += frame({
    type: 'message_delta',
    delta: { stop_reason: args === undefined ? 'end_turn' : 'tool_use' },
    usage: { output_tokens: 100 },
  });
  return out + frame({ type: 'message_stop' });
}
function parse(budget: ModelResponseBudget, text: string, chunk = 137) {
  const guard = budget.openResponse(),
    bytes = Buffer.from(text);
  for (let i = 0; i < bytes.length; i += chunk)
    guard.write(bytes.subarray(i, i + chunk));
  guard.finish();
}
function item(api: Api) {
  const s = source(),
    v = candidate(s),
    context = buildAnalysisContext(s, config(api));
  return { s, v, context, args: JSON.stringify({ candidate: v }) };
}
type End = 'eof' | 'stall' | 'cancel-reject' | 'cancel-pending';
type Wire = { chunks: string[]; end?: End };
// Actual pinned SDK, actual WHATWG reader/cancel semantics, controlled fake fetch.
// No provider, native process, system credential or successful database publication.
async function execute(
  api: Api,
  responses: Wire[],
  onCancel?: 'cancel' | 'expire',
) {
  const dir = mkdtempSync(join(tmpdir(), 'pov-r1-integrity-'));
  owned.push(dir);
  const fixture = item(api),
    controller = new AbortController(),
    deadlineAtMs = Date.now() + 60000;
  const key = 'owned-r1-fake-memory-secret',
    events: any[] = [],
    phases: any[] = [];
  const transport: {
    delivered: number;
    reads: number;
    cancelled: number;
    eof: boolean;
  }[] = [];
  let calls = 0,
    gatewayCalls = 0,
    receipt: any,
    error: any;
  vi.stubGlobal(
    'fetch',
    async (resource: RequestInfo | URL, init?: RequestInit) => {
      const request = new Request(resource, init),
        body = JSON.parse(await request.text());
      expect(new URL(request.url).hostname).toBe('127.0.0.1');
      expect(body.max_tokens ?? body.max_completion_tokens).toBe(2048);
      expect(JSON.stringify(body)).not.toContain(key);
      const wire = responses[calls++] ?? {
        chunks: [api === 'openai-completions' ? openai() : anthropic([])],
      };
      const state = { delivered: 0, reads: 0, cancelled: 0, eof: false };
      transport.push(state);
      const stream = new ReadableStream<Uint8Array>(
        {
          pull(c) {
            state.reads++;
            if (state.delivered < wire.chunks.length) {
              c.enqueue(Buffer.from(wire.chunks[state.delivered++]!));
              return;
            }
            if ((wire.end ?? 'eof') === 'eof') {
              state.eof = true;
              c.close();
              return;
            }
            return new Promise<void>(() => {});
          },
          cancel() {
            state.cancelled++;
            if (onCancel === 'cancel') controller.abort();
            if (onCancel === 'expire')
              vi.spyOn(Date, 'now').mockReturnValue(deadlineAtMs);
            if (wire.end === 'cancel-reject')
              return Promise.reject(new Error('owned cleanup failure'));
            if (wire.end === 'cancel-pending')
              return new Promise<void>(() => {});
          },
        },
        { highWaterMark: 0 },
      );
      return new Response(stream, {
        headers: { 'content-type': 'text/event-stream' },
      });
    },
  );
  try {
    receipt = await runModelSession(
      {
        config: config(api),
        apiKey: key,
        limits: {
          maxRequests: 2,
          maxOutputTokens: 2048,
          maxTotalTokens: 65536,
          timeoutMs: 15000,
        },
        scope: {
          paperId: fixture.s.paperId,
          documentVersionId: fixture.s.documentVersionId,
          parseArtifactId: fixture.s.artifact.id,
          pdfSha256: fixture.s.pdfSha256,
        },
        analysis: {
          prompt: fixture.context.prompt,
          candidateSchema: fixture.context.candidateSchema,
        },
      },
      {
        cwd: dir,
        signal: controller.signal,
        deadlineAtMs,
        onEvent: (e) => events.push(e),
        onDiagnostic: (e) => phases.push(e),
        gateway: async (call) => {
          gatewayCalls++;
          expect(call.name).toBe('submit_analysis');
          expect(call.args.candidate).toEqual(fixture.v);
          expect(
            validateAnalysisCandidate(call.args.candidate, fixture.context).ok,
          ).toBe(true);
          return { hostValidationPending: true, persisted: false };
        },
      },
    );
  } catch (e) {
    error = e;
  }
  expect(
    JSON.stringify({ events, phases, diagnostic: error?.diagnostic }),
  ).not.toContain(key);
  return { receipt, error, calls, gatewayCalls, transport, events, phases };
}
function denied(
  r: Awaited<ReturnType<typeof execute>>,
  code = 'MODEL_INVALID_RESPONSE',
) {
  expect(r.receipt).toBeUndefined();
  expect(r.error?.code).toBe(code);
  expect(r.calls).toBe(1);
  expect(r.gatewayCalls).toBe(0);
  expect(
    r.events.some((e) => e.type === 'model-settled' || e.type === 'tool-start'),
  ).toBe(false);
}
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  while (owned.length) rmSync(owned.pop()!, { recursive: true, force: true });
});

describe('B09-FIX-1 R1-01 received-tail finalization with the actual SDK', () => {
  for (const tool of [false, true])
    for (const end of ['eof', 'stall'] as const) {
      it(`rejects DONE plus an unfinished received frame in the same chunk, tool=${tool}, ${end}`, async () => {
        const wire =
          openai(tool ? item('openai-completions').args : undefined) +
          'data: {';
        const r = await execute('openai-completions', [
          { chunks: [wire], end },
        ]);
        denied(r);
        expect(r.transport[0]!.delivered).toBe(1);
        if (end === 'stall') expect(r.transport[0]!.cancelled).toBe(1);
        else
          expect(r.transport[0]!.eof || r.transport[0]!.cancelled === 1).toBe(
            true,
          );
      });
      it(`rejects an already-prefetched post-DONE data frame, tool=${tool}, ${end}`, async () => {
        const r = await execute('openai-completions', [
          {
            chunks: [
              openai(tool ? item('openai-completions').args : undefined),
              'data: {"bad":true}\n\n',
            ],
            end,
          },
        ]);
        denied(r);
        expect(r.transport[0]!.delivered).toBe(2);
        expect(r.transport[0]!.cancelled).toBe(1);
      });
    }
  it.each(['stall', 'cancel-reject', 'cancel-pending'] as const)(
    'valid DONE short-circuit is finalized without waiting for network EOF or %s cleanup',
    async (end) => {
      const r = await execute('openai-completions', [
        { chunks: [openai()], end },
      ]);
      expect(r.error).toBeUndefined();
      expect(r.receipt?.status).toBe('completed');
      expect(r.calls).toBe(1);
      expect(r.transport[0]!.delivered).toBe(1);
      expect(r.transport[0]!.cancelled).toBe(1);
      expect(r.transport[0]!.reads).toBeLessThanOrEqual(2);
    },
  );
  it('allows the ordinary valid submission and continuation after both response guards finalize', async () => {
    const r = await execute('openai-completions', [
      { chunks: [openai(item('openai-completions').args)], end: 'stall' },
      { chunks: [openai()], end: 'stall' },
    ]);
    expect(r.error).toBeUndefined();
    expect(r.receipt).toMatchObject({
      status: 'completed',
      modelRequests: 2,
      toolCalls: 1,
    });
    expect(r.gatewayCalls).toBe(1);
    expect(r.transport.every((s) => s.cancelled === 1)).toBe(true);
  });
  it('accepts complete trailing comments already received without rewriting or draining new bytes', async () => {
    const r = await execute('openai-completions', [
      { chunks: [openai() + ': complete comment\n\n'], end: 'stall' },
    ]);
    expect(r.error).toBeUndefined();
    expect(r.receipt?.status).toBe('completed');
    expect(r.transport[0]!.delivered).toBe(1);
    expect(r.transport[0]!.cancelled).toBe(1);
  });
  it.each(['cancel', 'expire'] as const)(
    'keeps %s precedence over a received-tail failure during reader cleanup',
    async (onCancel) => {
      const r = await execute(
        'openai-completions',
        [{ chunks: [openai() + 'data: {'], end: 'stall' }],
        onCancel,
      );
      denied(
        r,
        onCancel === 'cancel' ? 'MODEL_CANCELLED' : 'MODEL_DEADLINE_EXCEEDED',
      );
      expect(r.transport[0]!.cancelled).toBe(1);
    },
  );
  it('retains per-response length before tools, with valid protocol framing', async () => {
    const r = await execute('openai-completions', [
      {
        chunks: [openai(item('openai-completions').args.slice(0, -1), true)],
        end: 'stall',
      },
    ]);
    denied(r, 'MODEL_OUTPUT_LIMIT');
    expect(r.error?.diagnostic?.boundary).toBe('finish_length');
    expect(r.transport[0]!.cancelled).toBe(1);
  });
});

describe('B09-FIX-1 R1-02 initial opaque thinking and signature accounting', () => {
  for (const form of [
    'initial-signature',
    'redacted',
    'signature-delta',
  ] as const) {
    it.each([-1, 0, 1])(`${form}: enforces 32768%+i UTF-8 bytes`, (offset) => {
      const budget = new ModelResponseBudget('anthropic-messages'),
        wire = anthropic([{ form, value: 'x'.repeat(32768 + offset) }]);
      if (offset > 0)
        expect(() => parse(budget, wire)).toThrowError('MODEL_OUTPUT_LIMIT');
      else {
        expect(() => parse(budget, wire)).not.toThrow();
        expect(budget.thinking.value).toBe(32768 + offset);
      }
    });
    it.each([-1, 0, 1])(`${form}: sums across blocks at 32768%+i`, (offset) => {
      const budget = new ModelResponseBudget('anthropic-messages');
      const wire = anthropic([
        { form, value: 'x'.repeat(16000) },
        { form, value: 'x'.repeat(16768 + offset) },
      ]);
      if (offset > 0)
        expect(() => parse(budget, wire)).toThrowError('MODEL_OUTPUT_LIMIT');
      else {
        parse(budget, wire);
        expect(budget.thinking.value).toBe(32768 + offset);
      }
    });
    it.each([-1, 0, 1])(
      `${form}: sums across HTTP responses at 32768%+i`,
      (offset) => {
        const budget = new ModelResponseBudget('anthropic-messages');
        parse(budget, anthropic([{ form, value: 'x'.repeat(16000) }]));
        if (offset > 0)
          expect(() =>
            parse(
              budget,
              anthropic([{ form, value: 'x'.repeat(16768 + offset) }]),
            ),
          ).toThrowError('MODEL_OUTPUT_LIMIT');
        else {
          parse(
            budget,
            anthropic([{ form, value: 'x'.repeat(16768 + offset) }]),
          );
          expect(budget.thinking.value).toBe(32768 + offset);
        }
      },
    );
    it.each([null, 7, true, [], {}])(
      `${form}: rejects non-string value %#`,
      (value) => {
        expect(() =>
          parse(
            new ModelResponseBudget('anthropic-messages'),
            anthropic([{ form, value }]),
          ),
        ).toThrowError('MODEL_INVALID_RESPONSE');
      },
    );
    it(`${form}: counts UTF-8 rather than UTF-16, even with byte-split transport`, () => {
      const b = new ModelResponseBudget('anthropic-messages');
      parse(b, anthropic([{ form, value: '中🙂' }]), 1);
      expect(b.thinking.value).toBe(7);
    });
    it(`${form}: rejects overflow through the actual pinned SDK before submit or continuation`, async () => {
      const value =
        'owned-private-signature-' +
        'x'.repeat(32769 - 'owned-private-signature-'.length);
      const r = await execute('anthropic-messages', [
        {
          chunks: [
            anthropic([{ form, value }], item('anthropic-messages').args),
          ],
        },
      ]);
      denied(r, 'MODEL_OUTPUT_LIMIT');
      expect(r.error?.diagnostic).toMatchObject({
        boundary: 'thinking_bytes',
        observed: 32769,
        limit: 32768,
        usage: null,
      });
      expect(JSON.stringify(r.error?.diagnostic)).not.toContain(
        'owned-private-signature-',
      );
      expect(r.transport[0]!.cancelled).toBe(1);
    });
    it(`${form}: accepts the exact limit through the actual pinned SDK without publishing a DB result`, async () => {
      const r = await execute('anthropic-messages', [
        { chunks: [anthropic([{ form, value: 'x'.repeat(32768) }])] },
      ]);
      expect(r.error).toBeUndefined();
      expect(r.receipt).toMatchObject({
        status: 'completed',
        modelRequests: 1,
      });
      expect(r.gatewayCalls).toBe(0);
    });
  }
  it('requires string data for redacted thinking instead of silently accepting a missing value', () => {
    expect(() =>
      parse(
        new ModelResponseBudget('anthropic-messages'),
        anthropic([{ form: 'redacted', value: undefined }]),
      ),
    ).toThrowError('MODEL_INVALID_RESPONSE');
  });
  it('allows absent initial signature followed by normal signature_delta', () => {
    const b = new ModelResponseBudget('anthropic-messages');
    parse(b, anthropic([{ form: 'signature-delta', value: 'abc' }]));
    expect(b.thinking.value).toBe(3);
  });
  it('joins a high/low surrogate only within the same initial-signature/delta stream', () => {
    const b = new ModelResponseBudget('anthropic-messages');
    parse(
      b,
      anthropic([
        { form: 'initial-signature', value: '\ud83d', delta: '\ude42' },
      ]),
    );
    expect(b.thinking.value).toBe(4);
  });
  it('does not join text and signature surrogates across distinct fields in one thinking block', () => {
    const b = new ModelResponseBudget('anthropic-messages');
    parse(
      b,
      anthropic([
        { form: 'initial-signature', text: '\ud83d', value: '\ude42' },
      ]),
    );
    expect(b.thinking.value).toBe(6);
  });
  it.each(['initial-signature', 'redacted', 'signature-delta'] as const)(
    '%s: does not join surrogates across block or response boundaries',
    (form) => {
      const b = new ModelResponseBudget('anthropic-messages');
      parse(
        b,
        anthropic([
          { form, value: '\ud83d' },
          { form, value: '\ude42' },
        ]),
      );
      expect(b.thinking.value).toBe(6);
      const c = new ModelResponseBudget('anthropic-messages');
      parse(c, anthropic([{ form, value: '\ud83d' }]));
      parse(c, anthropic([{ form, value: '\ude42' }]));
      expect(c.thinking.value).toBe(6);
    },
  );
  it('mixes initial signatures, redacted data, thinking text and signature deltas in one run budget', () => {
    const b = new ModelResponseBudget('anthropic-messages');
    parse(
      b,
      anthropic([
        {
          form: 'initial-signature',
          value: 'x'.repeat(8192),
          text: 't'.repeat(8192),
          delta: 'd'.repeat(8192),
        },
        { form: 'redacted', value: 'r'.repeat(8192) },
      ]),
    );
    expect(b.thinking.value).toBe(32768);
    expect(() =>
      parse(b, anthropic([{ form: 'initial-signature', value: 'x' }])),
    ).toThrowError('MODEL_OUTPUT_LIMIT');
  });
  it('retains the first valid gateway but refuses a success receipt when a later response crosses the thinking cap', async () => {
    const r = await execute('anthropic-messages', [
      {
        chunks: [
          anthropic(
            [{ form: 'initial-signature', value: 'x'.repeat(16384) }],
            item('anthropic-messages').args,
          ),
        ],
      },
      { chunks: [anthropic([{ form: 'redacted', value: 'x'.repeat(16385) }])] },
    ]);
    expect(r.receipt).toBeUndefined();
    expect(r.error?.code).toBe('MODEL_OUTPUT_LIMIT');
    expect(r.error?.diagnostic).toMatchObject({
      boundary: 'thinking_bytes',
      observed: 32769,
      limit: 32768,
      usage: null,
    });
    expect(r.calls).toBe(2);
    expect(r.gatewayCalls).toBe(1);
  });
});

describe('R1-02 actual SDK text-only receipt rejection', () => {
  it.each(['initial-signature', 'redacted'] as const)(
    '%s over budget cannot return a receipt even without a tool continuation',
    async (form) => {
      const r = await execute('anthropic-messages', [
        { chunks: [anthropic([{ form, value: 'x'.repeat(32769) }])] },
      ]);
      denied(r, 'MODEL_OUTPUT_LIMIT');
      expect(r.error.diagnostic).toMatchObject({
        boundary: 'thinking_bytes',
        observed: 32769,
        limit: 32768,
        usage: null,
      });
    },
  );
});
