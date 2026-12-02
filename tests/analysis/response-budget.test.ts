import { createAnalysisSubmissionTool } from '../../services/agent-worker/src/tools.js';
import { ModelResponseBudget } from '../../services/agent-worker/src/response-budget.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as security from '@pdf-of-view/contracts/model-security';
import { runModelSession } from '../../services/agent-worker/src/pi-adapter.js';
import {
  buildAnalysisContext,
  analysisCanonical,
  analysisHash,
} from '../../services/host/src/analysis/context-builder.js';
import { validateAnalysisCandidate } from '../../services/host/src/analysis/validator.js';
import { source, candidate } from './fixtures.js';

// D1 was explicitly approved. These are synthetic SDK transports, never provider
// receipts or persistence evidence. No production limit is supplied by the test.
const policy = Object.freeze({
  version: 'pov-sse-budget-2',
  responseBytes: 2097152,
  frameBytes: 65536,
  frames: 8192,
  toolArgumentBytes: 65536,
  textBytes: 32768,
  thinkingBytes: 32768,
});
type Api = 'openai-completions' | 'anthropic-messages';
const apis: Api[] = ['openai-completions', 'anthropic-messages'];
const owned: string[] = [];
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  while (owned.length) rmSync(owned.pop()!, { recursive: true, force: true });
});
const configFor = (api: Api) => ({
  provider: 'owned-d1-budget',
  model: 'fixture-model',
  api,
  baseUrl: 'http://127.0.0.1:9/v1',
  allowInsecureLocal: true,
  contextWindow: 32768,
});
function fixture(api: Api) {
  const s = source();
  s.blocks[1]!.text += '  合成🙂\nA  B';
  const v = candidate(s),
    context = buildAnalysisContext(s, configFor(api));
  expect(validateAnalysisCandidate(v, context).ok).toBe(true);
  return { s, v, context, args: JSON.stringify({ candidate: v }) };
}
type StreamOptions = {
  args?: string | null;
  fragment?: number;
  text?: string;
  thinking?: string;
  length?: boolean;
  noEnd?: boolean;
  noUsage?: boolean;
};
function frames(api: Api, options: StreamOptions = {}) {
  const out: string[] = [],
    args = options.args ?? null;
  const data = (value: object, event?: string) =>
    out.push(
      (event ? 'event: ' + event + '\n' : '') +
        'data: ' +
        JSON.stringify(value) +
        '\n\n',
    );
  if (api === 'openai-completions') {
    const add = (x: object) =>
      data({
        id: 'r'.repeat(240),
        object: 'chat.completion.chunk',
        created: 1,
        model: 'fixture-model',
        ...x,
      });
    if (options.thinking !== undefined)
      add({
        choices: [
          {
            index: 0,
            delta: { reasoning_content: options.thinking },
            finish_reason: null,
          },
        ],
      });
    if (args !== null) {
      add({
        choices: [
          {
            index: 0,
            delta: {
              role: 'assistant',
              tool_calls: [
                {
                  index: 0,
                  id: 'owned-submit',
                  type: 'function',
                  function: { name: 'submit_analysis', arguments: '' },
                },
              ],
            },
            finish_reason: null,
          },
        ],
      });
      for (let i = 0; i < args.length; i += options.fragment ?? 128)
        add({
          choices: [
            {
              index: 0,
              delta: {
                tool_calls: [
                  {
                    index: 0,
                    function: {
                      arguments: args.slice(i, i + (options.fragment ?? 128)),
                    },
                  },
                ],
              },
              finish_reason: null,
            },
          ],
        });
    } else
      add({
        choices: [
          {
            index: 0,
            delta: { role: 'assistant', content: options.text ?? 'connected' },
            finish_reason: null,
          },
        ],
      });
    add({
      choices: [
        {
          index: 0,
          delta: {},
          finish_reason: options.length
            ? 'length'
            : args === null
              ? 'stop'
              : 'tool_calls',
        },
      ],
    });
    if (!options.noUsage)
      add({
        choices: [],
        usage: {
          prompt_tokens: 100,
          completion_tokens: options.length ? 2048 : 100,
          total_tokens: options.length ? 2148 : 200,
        },
      });
    if (!options.noEnd) out.push('data: [DONE]\n\n');
  } else {
    const add = (x: Record<string, unknown>) => data(x, x.type as string);
    add({
      type: 'message_start',
      message: {
        id: 'owned-anthropic',
        type: 'message',
        role: 'assistant',
        model: 'fixture-model',
        content: [],
        usage: options.noUsage ? {} : { input_tokens: 100, output_tokens: 0 },
      },
    });
    let index = 0;
    if (options.thinking !== undefined) {
      add({
        type: 'content_block_start',
        index,
        content_block: { type: 'thinking', thinking: '' },
      });
      add({
        type: 'content_block_delta',
        index,
        delta: { type: 'thinking_delta', thinking: options.thinking },
      });
      add({ type: 'content_block_stop', index });
      index++;
    }
    add({
      type: 'content_block_start',
      index,
      content_block:
        args === null
          ? { type: 'text', text: '' }
          : {
              type: 'tool_use',
              id: 'owned-submit',
              name: 'submit_analysis',
              input: {},
            },
    });
    if (args === null)
      add({
        type: 'content_block_delta',
        index,
        delta: { type: 'text_delta', text: options.text ?? 'connected' },
      });
    else
      for (let i = 0; i < args.length; i += options.fragment ?? 128)
        add({
          type: 'content_block_delta',
          index,
          delta: {
            type: 'input_json_delta',
            partial_json: args.slice(i, i + (options.fragment ?? 128)),
          },
        });
    add({ type: 'content_block_stop', index });
    add({
      type: 'message_delta',
      delta: {
        stop_reason: options.length
          ? 'max_tokens'
          : args === null
            ? 'end_turn'
            : 'tool_use',
      },
      usage: options.noUsage
        ? {}
        : { output_tokens: options.length ? 2048 : 100 },
    });
    if (!options.noEnd) add({ type: 'message_stop' });
  }
  return out;
}
const bytes = (parts: string[]) => Buffer.byteLength(parts.join(''));
function padding(size: number) {
  const parts: string[] = [];
  while (size > 0) {
    const n = Math.min(size, 65536);
    parts.push(n < 3 ? '\n'.repeat(n) : ':' + 'x'.repeat(n - 3) + '\n\n');
    size -= n;
  }
  return parts;
}
async function execute(
  api: Api,
  responses: string[][],
  options: {
    chunk?: number;
    cancelAtByte?: boolean;
    expireAtByte?: boolean;
    status?: number;
  } = {},
) {
  const item = fixture(api),
    directory = mkdtempSync(join(tmpdir(), 'pov-owned-d1 '));
  owned.push(directory);
  const controller = new AbortController(),
    now = Date.now(),
    deadlineAtMs = now + 60000;
  const key = 'owned-d1-fake-secret-not-system',
    events: any[] = [],
    phases: any[] = [];
  let calls = 0,
    gatewayCalls = 0,
    cancelledReaders = 0;
  vi.stubGlobal(
    'fetch',
    async (resource: RequestInfo | URL, init?: RequestInit) => {
      const request = new Request(resource, init),
        body = JSON.parse(await request.text());
      expect(new URL(request.url).hostname).toBe('127.0.0.1');
      expect(body.max_tokens ?? body.max_completion_tokens).toBe(2048);
      expect(JSON.stringify(body)).not.toContain(key);
      expect(calls).toBeLessThan(responses.length);
      const value = Buffer.from(responses[calls++]!.join(''));
      let offset = 0;
      return new Response(
        new ReadableStream<Uint8Array>({
          pull(c) {
            if (offset === value.length) {
              c.close();
              return;
            }
            const end = Math.min(
              offset + (options.chunk ?? 4096),
              value.length,
            );
            c.enqueue(value.subarray(offset, end));
            offset = end;
          },
          cancel() {
            cancelledReaders++;
          },
        }),
        {
          status: options.status ?? 200,
          headers: {
            'content-type':
              (options.status ?? 200) >= 400
                ? 'application/json'
                : 'text/event-stream',
          },
        },
      );
    },
  );
  let receipt: any, error: any;
  try {
    receipt = await runModelSession(
      {
        config: configFor(api),
        apiKey: key,
        limits: {
          maxRequests: 2,
          maxOutputTokens: 2048,
          maxTotalTokens: 65536,
          timeoutMs: 15000,
        },
        scope: {
          paperId: item.s.paperId,
          documentVersionId: item.s.documentVersionId,
          parseArtifactId: item.s.artifact.id,
          pdfSha256: item.s.pdfSha256,
        },
        analysis: {
          prompt: item.context.prompt,
          candidateSchema: item.context.candidateSchema,
        },
      },
      {
        cwd: directory,
        signal: controller.signal,
        deadlineAtMs,
        onEvent: (e) => events.push(e),
        onDiagnostic: (e) => {
          phases.push(e);
          if (e.phase === 'response-first-byte') {
            if (options.cancelAtByte) controller.abort();
            if (options.expireAtByte)
              vi.spyOn(Date, 'now').mockReturnValue(deadlineAtMs);
          }
        },
        gateway: async (call) => {
          gatewayCalls++;
          expect(call.name).toBe('submit_analysis');
          expect(call.args.candidate).toEqual(item.v);
          expect(
            validateAnalysisCandidate(call.args.candidate, item.context).ok,
          ).toBe(true);
          return { hostValidationPending: true, persisted: false };
        },
      },
    );
  } catch (e) {
    error = e;
  }
  expect(
    JSON.stringify({ phases, diagnostic: error?.diagnostic }),
  ).not.toContain(key);
  return {
    receipt,
    error,
    calls,
    gatewayCalls,
    cancelledReaders,
    events,
    phases,
  };
}
function rejected(
  r: Awaited<ReturnType<typeof execute>>,
  boundary?: string,
  limit?: number,
) {
  expect(r.receipt).toBeUndefined();
  expect(r.error).toBeDefined();
  if (boundary) {
    expect(r.error.code).toBe('MODEL_OUTPUT_LIMIT');
    expect(r.error.diagnostic).toMatchObject({ boundary, limit, usage: null });
    expect(r.error.diagnostic.observed).toBeGreaterThan(limit!);
  }
}
describe.each(apis)(
  'D1 bounded actual SDK transport: %s (fake fetch, no native worker or publication)',
  (api) => {
    it('accepts the approved fine-grained valid candidate above the former 512KiB cap without losing any field/evidence/string whitespace', async () => {
      const f = fixture(api),
        first = frames(api, { args: f.args, fragment: 1 }),
        last = frames(api);
      if (api === 'openai-completions')
        expect(bytes(first)).toBeGreaterThan(524288);
      expect(bytes([...first, ...last])).toBeLessThan(policy.responseBytes);
      const r = await execute(api, [first, last], { chunk: 137 });
      expect(r.error).toBeUndefined();
      expect(r.receipt).toMatchObject({
        status: 'completed',
        modelRequests: 2,
        toolCalls: 1,
      });
      expect(r.gatewayCalls).toBe(1);
    });
    it.each([-1, 0, 1])(
      'applies the 2MiB run-wide receive boundary at %+i across two individually smaller responses',
      async (offset) => {
        const f = fixture(api),
          first = frames(api, { args: f.args }),
          last = frames(api),
          target = policy.responseBytes + offset;
        last.unshift(...padding(target - bytes(first) - bytes(last)));
        expect(bytes(first)).toBeLessThan(policy.responseBytes);
        expect(bytes(last)).toBeLessThan(policy.responseBytes);
        const r = await execute(api, [first, last]);
        if (offset > 0) rejected(r, 'response_bytes', policy.responseBytes);
        else {
          expect(r.error).toBeUndefined();
          expect(r.receipt.status).toBe('completed');
        }
        expect(r.gatewayCalls).toBe(1);
        expect(r.calls).toBe(2);
      },
    );
    it.each([-1, 0, 1])(
      'bounds a single comment frame including terminators at 64KiB%+i',
      async (offset) => {
        const size = policy.frameBytes + offset,
          first = [':' + 'x'.repeat(size - 3) + '\n\n', ...frames(api)];
        const r = await execute(api, [first], { chunk: 137 });
        if (offset > 0) rejected(r, 'sse_frame_bytes', policy.frameBytes);
        else expect(r.error).toBeUndefined();
      },
    );
    it('bounds an unfinished frame before EOF and before a terminator is allocated', async () => {
      const r = await execute(api, [[':' + 'x'.repeat(policy.frameBytes)]], {
        chunk: 137,
      });
      rejected(r, 'sse_frame_bytes', policy.frameBytes);
      expect(r.gatewayCalls).toBe(0);
    });
    it.each([-1, 0, 1])(
      'counts all comment frames across HTTP responses at 8192%+i',
      async (offset) => {
        const first = frames(api, { args: fixture(api).args }),
          last = frames(api);
        const missing = policy.frames + offset - first.length - last.length;
        first.unshift(...Array(Math.floor(missing / 2)).fill(':keepalive\n\n'));
        last.unshift(
          ...Array(missing - Math.floor(missing / 2)).fill(':keepalive\n\n'),
        );
        const r = await execute(api, [first, last]);
        if (offset > 0) rejected(r, 'sse_frames', policy.frames);
        else expect(r.error).toBeUndefined();
        expect(r.calls).toBe(2);
        expect(r.gatewayCalls).toBe(1);
      },
    );
    it('counts empty delimiters rather than ignoring a blank-frame flood', async () => {
      const r = await execute(api, [
        ['\n'.repeat(policy.frames + 1), ...frames(api)],
      ]);
      rejected(r, 'sse_frames', policy.frames);
    });
    it.each([-1, 0, 1])(
      'bounds raw tool JSON whitespace increments at 64KiB%+i while keeping canonical submit bytes unchanged',
      async (offset) => {
        const f = fixture(api),
          args =
            f.args +
            ' '.repeat(
              policy.toolArgumentBytes + offset - Buffer.byteLength(f.args),
            );
        const r = await execute(api, [
          frames(api, { args, fragment: 256 }),
          frames(api),
        ]);
        if (offset > 0) {
          rejected(r, 'tool_argument_bytes', policy.toolArgumentBytes);
          expect(r.gatewayCalls).toBe(0);
        } else {
          expect(r.error).toBeUndefined();
          expect(r.gatewayCalls).toBe(1);
        }
      },
    );
    for (const kind of ['text', 'thinking'] as const) {
      it.each([-1, 0, 1])(
        `bounds ${kind} UTF-8 at 32KiB%+i independently of synthetic usage tokens`,
        async (offset) => {
          const text = 'x'.repeat(policy.textBytes + offset),
            r = await execute(api, [frames(api, { [kind]: text })]);
          if (offset > 0) rejected(r, kind + '_bytes', policy.textBytes);
          else expect(r.error).toBeUndefined();
        },
      );
    }
    it('preserves UTF-8 split at every body byte without changing argument text', async () => {
      const f = fixture(api),
        r = await execute(api, [frames(api, { args: f.args }), frames(api)], {
          chunk: 1,
        });
      expect(r.error).toBeUndefined();
      expect(r.gatewayCalls).toBe(1);
    });
    it('rejects a missing protocol completion marker even after otherwise valid usage/finish data', async () => {
      const r = await execute(api, [
        frames(api, { args: fixture(api).args, noEnd: true }),
        frames(api),
      ]);
      rejected(r);
      expect(r.error.code).toBe('MODEL_INVALID_RESPONSE');
      expect(r.gatewayCalls).toBe(0);
      expect(r.calls).toBe(1);
    });
    it('rejects a syntactically cut candidate JSON that the incremental SDK parser might repair', async () => {
      const r = await execute(api, [
        frames(api, { args: fixture(api).args.slice(0, -1) }),
        frames(api),
      ]);
      rejected(r);
      expect(r.error.code).toBe('MODEL_INVALID_RESPONSE');
      expect(r.gatewayCalls).toBe(0);
      expect(r.calls).toBe(1);
    });
    it('rejects trailing garbage after a complete candidate rather than accepting a parsed prefix', async () => {
      const r = await execute(api, [
        frames(api, { args: fixture(api).args + 'garbage' }),
        frames(api),
      ]);
      rejected(r);
      expect(r.gatewayCalls).toBe(0);
      expect(r.calls).toBe(1);
    });
    it('still refuses malformed SSE JSON and never publishes or dispatches a continuation', async () => {
      const r = await execute(api, [['data: {bad}\n\n', ...frames(api)]]);
      rejected(r);
      expect(r.calls).toBe(1);
      expect(r.gatewayCalls).toBe(0);
    });
    it('keeps per-response finish length ahead of incomplete-tool JSON classification', async () => {
      const r = await execute(api, [
        frames(api, { args: fixture(api).args.slice(0, -1), length: true }),
        frames(api),
      ]);
      expect(r.error?.code).toBe('MODEL_OUTPUT_LIMIT');
      expect(r.error?.diagnostic?.boundary).toBe('finish_length');
      expect(r.calls).toBe(1);
      expect(r.gatewayCalls).toBe(0);
    });
    it.each(['cancel', 'expire'])(
      'keeps %s priority when first-byte observation invalidates an overlimit stream',
      async (action) => {
        const r = await execute(
          api,
          [[':' + 'x'.repeat(65536), ...frames(api)]],
          {
            cancelAtByte: action === 'cancel',
            expireAtByte: action === 'expire',
          },
        );
        expect(r.error?.code).toBe(
          action === 'cancel' ? 'MODEL_CANCELLED' : 'MODEL_DEADLINE_EXCEEDED',
        );
        expect(r.receipt).toBeUndefined();
        expect(r.gatewayCalls).toBe(0);
        expect(r.calls).toBe(1);
      },
    );
    it.each([
      [400, 'MODEL_FAILED'],
      [401, 'MODEL_AUTH_FAILED'],
      [403, 'MODEL_AUTH_FAILED'],
      [429, 'MODEL_RATE_LIMITED'],
      [500, 'MODEL_PROVIDER_UNAVAILABLE'],
    ] as const)(
      'keeps HTTP %i error classification without interpreting error JSON as an SSE frame',
      async (status, code) => {
        const r = await execute(
          api,
          [
            [
              JSON.stringify({
                error: { message: 'owned HTTP error fixture' },
              }),
            ],
          ],
          { status },
        );
        expect(r.receipt).toBeUndefined();
        expect(r.error?.code).toBe(code);
        expect(r.calls).toBe(1);
        expect(r.gatewayCalls).toBe(0);
      },
    );
    it('does not fabricate usage from complete framing or treat it as a billing receipt', async () => {
      const r = await execute(api, [frames(api, { noUsage: true })]);
      expect(r.error).toBeUndefined();
      expect(r.receipt.usage).toBeNull();
      expect(r.receipt.estimatedCostUsd).toBeNull();
    });
  },
);
describe('D1 immutable internal policy, cache and bounded diagnostic identity', () => {
  it('binds all approved values in one frozen policy, not user model configuration', () => {
    const actual = (security as any).MODEL_RESPONSE_POLICY;
    expect(actual).toEqual(policy);
    expect(Object.isFrozen(actual)).toBe(true);
  });
  it('separates the new response policy in the real analysis cache key without a prompt salt or deleted old run', () => {
    const f = fixture('openai-completions'),
      c = f.context;
    const legacy = {
      pdfSha256: f.s.pdfSha256,
      documentVersionId: f.s.documentVersionId,
      parse: f.s.artifact,
      sourceSha256: c.sourceSha256,
      harnessSha256: c.harnessSha256,
      schemaSha256: c.schemaSha256,
      candidateSchemaSha256: analysisHash(analysisCanonical(c.candidateSchema)),
      modelConfig: c.modelConfig,
      scope: 'overview',
      generation: {},
      contextLimit: 16384,
      cacheNamespace: '',
    };
    expect(c.cacheKey).not.toBe(analysisHash(analysisCanonical(legacy)));
    expect(c.cacheKey).toBe(
      analysisHash(analysisCanonical({ ...legacy, responsePolicy: policy })),
    );
    expect(c.harnessVersion).toBe('b09-analysis-3');
  });
  it.each([
    ['response_bytes', 2097152],
    ['sse_frame_bytes', 65536],
    ['sse_frames', 8192],
    ['tool_argument_bytes', 65536],
    ['text_bytes', 32768],
    ['thinking_bytes', 32768],
  ] as const)(
    'normalizes only the fixed %s cap with unknown usage',
    (boundary, limit) => {
      const value = {
        schemaVersion: 1,
        boundary,
        observed: limit + 1,
        limit,
        httpRequests: 1,
        streamRequests: 1,
        responseBytes: boundary === 'response_bytes' ? limit + 1 : 200000,
        usage: null,
        textCharacters: 0,
        thinkingCharacters: 0,
        toolArgumentCharacters: 0,
        request: {
          stream: true,
          tokenLimitField: 'max_tokens',
          tokenLimit: 2048,
          thinking: 'disabled',
        },
      };
      expect(security.normalizeModelOutputLimitDiagnostic(value)).toEqual(
        value,
      );
      expect(
        security.normalizeModelOutputLimitDiagnostic({
          ...value,
          limit: limit + 1,
          observed: limit + 2,
        }),
      ).toBeNull();
      expect(
        security.normalizeModelOutputLimitDiagnostic({
          ...value,
          observed: limit,
        }),
      ).toBeNull();
      expect(
        security.normalizeModelOutputLimitDiagnostic({
          ...value,
          body: 'untrusted content',
        }),
      ).toBeNull();
      expect(
        security.normalizeModelOutputLimitDiagnostic({
          ...value,
          usage: {
            input: 0,
            output: 0,
            cacheRead: 0,
            cacheWrite: 0,
            totalTokens: 0,
          },
        }),
      ).toBeNull();
    },
  );
  it('does not relabel a legacy 512KiB diagnostic as current-policy evidence', () => {
    expect(
      security.normalizeModelOutputLimitDiagnostic({
        schemaVersion: 1,
        boundary: 'response_bytes',
        observed: 524289,
        limit: 524288,
        httpRequests: 1,
        streamRequests: 1,
        responseBytes: 524289,
        usage: null,
        textCharacters: 0,
        thinkingCharacters: 0,
        toolArgumentCharacters: 0,
        request: {
          stream: true,
          tokenLimitField: 'max_tokens',
          tokenLimit: 2048,
          thinking: 'disabled',
        },
      }),
    ).toBeNull();
  });
});

function parse(api: Api, streams: string[][], chunk = 16384) {
  const budget = new ModelResponseBudget(api);
  for (const frames of streams) {
    const response = budget.openResponse(),
      input = Buffer.from(frames.join(''));
    for (let i = 0; i < input.length; i += chunk)
      response.write(input.subarray(i, i + chunk));
    response.finish();
  }
  return budget;
}
function changeDelta(
  api: Api,
  original: string[],
  values: string[],
  thinking = false,
) {
  return original.flatMap((frame) => {
    if (!frame.startsWith('data: {') && !frame.includes('\ndata: {'))
      return [frame];
    const value = JSON.parse(frame.split('data: ')[1]!);
    const oa = value.choices?.[0]?.delta;
    const matches =
      api === 'openai-completions'
        ? oa &&
          typeof oa[thinking ? 'reasoning_content' : 'content'] === 'string'
        : value.type === 'content_block_delta' &&
          value.delta.type === (thinking ? 'thinking_delta' : 'text_delta');
    if (!matches) return [frame];
    return values.map((v) => {
      const copy = structuredClone(value);
      if (api === 'openai-completions')
        copy.choices[0].delta[thinking ? 'reasoning_content' : 'content'] = v;
      else copy.delta[thinking ? 'thinking' : 'text'] = v;
      return (
        (api === 'anthropic-messages' ? 'event: ' + copy.type + '\n' : '') +
        'data: ' +
        JSON.stringify(copy) +
        '\n\n'
      );
    });
  });
}
describe.each(apis)('D1 pure bounded parser: %s', (api) => {
  it.each(['\n', '\r\n', '\r'])(
    'preserves LF/CRLF/CR framing split at every byte (%j)',
    (ending) => {
      const body = frames(api).map((v) => v.replaceAll('\n', ending));
      const b = parse(api, [body], 1);
      expect(b.responseBytes).toBe(bytes(body));
      expect(b.frames).toBe(body.length);
    },
  );
  it('counts leading BOM bytes and handles comments before the data', () => {
    const b = parse(api, [['\uFEFF:owned\n\n', ...frames(api)]]);
    expect(b.frames).toBe(frames(api).length + 1);
  });
  it('counts a BOM-only leading blank line as an empty frame, including split UTF-8', () => {
    const body = ['\uFEFF\n', ...frames(api)];
    const budget = parse(api, [body], 1);
    expect(budget.responseBytes).toBe(bytes(body));
    expect(budget.frames).toBe(frames(api).length + 1);
  });
  it.each(['text', 'thinking'] as const)(
    'joins a surrogate pair across %s deltas without treating UTF-16 units as UTF-8',
    (kind) => {
      const body = changeDelta(
        api,
        frames(api, kind === 'thinking' ? { thinking: 'marker' } : {}),
        ['x'.repeat(32764) + '\ud83d', '\ude42'],
        kind === 'thinking',
      );
      const b = parse(api, [body], 1);
      expect(b[kind].value).toBe(32768);
      const over = changeDelta(
        api,
        frames(api, kind === 'thinking' ? { thinking: 'marker' } : {}),
        ['x'.repeat(32765) + '\ud83d', '\ude42'],
        kind === 'thinking',
      );
      expect(() => parse(api, [over], 7)).toThrow('MODEL_OUTPUT_LIMIT');
    },
  );
  it('does not join surrogate halves from separate HTTP responses', () => {
    const b = parse(api, [
      frames(api, { text: 'x'.repeat(32762) + '\ud83d' }),
      frames(api, { text: '\ude42' }),
    ]);
    expect(b.text.value).toBe(32768);
  });
  it('counts tool argument UTF-8 across escaped-surrogate delta boundaries', () => {
    const args = fixture(api).args,
      b = parse(api, [frames(api, { args, fragment: 1 })]);
    expect(b.arguments.value).toBe(Buffer.byteLength(args));
  });
  it('bounds decoded text independently of JSON escape spelling', () => {
    const body = changeDelta(
      api,
      frames(api),
      Array(3).fill('中'.repeat(3641)),
    ).map((v) => v.replaceAll('中', '\\u4e2d'));
    expect(() => parse(api, [body])).toThrowError(
      expect.objectContaining({
        boundary: 'text_bytes',
        observed: 32769,
        limit: 32768,
      }),
    );
  });
  it('rejects an invalid UTF-8 byte rather than silently replacing payload text', () => {
    const b = new ModelResponseBudget(api),
      stream = b.openResponse();
    expect(() => stream.write(new Uint8Array([58, 255, 10, 10]))).toThrow(
      'MODEL_INVALID_RESPONSE',
    );
  });
  it('rejects an unterminated final frame and a dangling CR that does not finish the frame', () => {
    const normal = frames(api);
    expect(() =>
      parse(api, [[...normal.slice(0, -1), normal.at(-1)!.slice(0, -2)]]),
    ).toThrow('MODEL_INVALID_RESPONSE');
    expect(() =>
      parse(api, [
        [...normal.slice(0, -1), normal.at(-1)!.slice(0, -2) + '\r'],
      ]),
    ).toThrow('MODEL_INVALID_RESPONSE');
  });
  it('accepts a legal multi-line data JSON value while counting the original bytes', () => {
    const body = frames(api).map((v) =>
      v.includes('data: {') ? v.replace('data: {', 'data: {\ndata: ') : v,
    );
    expect(parse(api, [body]).responseBytes).toBe(bytes(body));
  });
  it('counts unknown-field frames before rejecting anything else', () => {
    expect(() =>
      parse(api, [[...Array(8193).fill('id: heartbeat\n\n'), ...frames(api)]]),
    ).toThrow('MODEL_OUTPUT_LIMIT');
  });
  it('does not reset argument budget between HTTP responses', () => {
    const args =
      fixture(api).args +
      ' '.repeat(32769 - Buffer.byteLength(fixture(api).args));
    expect(() =>
      parse(api, [frames(api, { args }), frames(api, { args })]),
    ).toThrow('MODEL_OUTPUT_LIMIT');
  });
  it('does not accept data after the protocol terminal when already received in this chunk', () => {
    expect(() => parse(api, [[...frames(api), 'data: {}\n\n']])).toThrow(
      'MODEL_INVALID_RESPONSE',
    );
  });
});
it('allows header-only OpenAI tool deltas before the function/arguments arrive', () => {
  const first = frames('openai-completions', {
    args: fixture('openai-completions').args,
  });
  const header =
    'data: ' +
    JSON.stringify({
      choices: [
        {
          index: 0,
          delta: {
            tool_calls: [{ index: 0, id: 'owned-submit', type: 'function' }],
          },
          finish_reason: null,
        },
      ],
    }) +
    '\n\n';
  expect(() => parse('openai-completions', [[header, ...first]])).not.toThrow();
});

it.each([-1, 0, 1])(
  'retains the separate 24576-byte canonical submission executor cap (offset=%i)',
  async (offset) => {
    // Isolate the original byte guard, not host candidate/schema acceptance.
    const f = fixture('openai-completions'),
      gateway = vi.fn(async () => ({
        hostValidationPending: true,
        persisted: false,
      }));
    const tool = createAnalysisSubmissionTool(
      {
        paperId: f.s.paperId,
        documentVersionId: f.s.documentVersionId,
        parseArtifactId: f.s.artifact.id,
        pdfSha256: f.s.pdfSha256,
      },
      gateway,
      { type: 'object' },
    );
    const value = {
      candidate: 'x'.repeat(
        24576 + offset - Buffer.byteLength(JSON.stringify({ candidate: '' })),
      ),
    };
    const promise = tool.execute(
      'owned-submit',
      value,
      undefined,
      undefined,
      {} as any,
    );
    if (offset > 0) {
      await expect(promise).rejects.toMatchObject({
        code: 'TOOL_RESULT_LIMIT',
      });
      expect(gateway).not.toHaveBeenCalled();
    } else {
      await expect(promise).resolves.toMatchObject({
        details: { persisted: false },
      });
      expect(gateway).toHaveBeenCalledTimes(1);
    }
  },
);
