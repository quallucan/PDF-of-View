import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runModelSession } from '../../services/agent-worker/src/pi-adapter.js';
const dirs: string[] = [];
afterEach(() => {
  vi.unstubAllGlobals();
  while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true });
});
const scope = {
  paperId: 'paper-owned',
  documentVersionId: 'doc-owned',
  parseArtifactId: 'parse-owned',
  pdfSha256: 'a'.repeat(64),
};
const plan = [
  [
    { name: 'get_paper_metadata', arguments: { paperId: scope.paperId } },
    {
      name: 'list_sections',
      arguments: { documentVersionId: scope.documentVersionId },
    },
  ],
  [
    {
      name: 'read_evidence_blocks',
      arguments: {
        documentVersionId: scope.documentVersionId,
        blockIds: ['block-owned'],
      },
    },
  ],
  [{ name: 'submit_analysis', arguments: { candidate: {} } }],
];
function response(
  api: string,
  index: number,
  calls: any[],
  usageMode = 'known',
) {
  const input = usageMode === 'over-limit' ? 65537 : 100,
    output = 20;
  const usage =
    usageMode === 'unknown'
      ? undefined
      : {
          prompt_tokens: input,
          completion_tokens: output,
          total_tokens: input + output,
        };
  if (api === 'openai-completions') {
    const tool_calls = calls.map((c, j) => ({
      index: j,
      id: `tool_${index}_${j}`,
      type: 'function',
      function: { name: c.name, arguments: JSON.stringify(c.arguments) },
    }));
    const frame = {
      id: 'synthetic-response',
      object: 'chat.completion.chunk',
      model: 'fixture-model',
      choices: [
        {
          index: 0,
          delta: calls.length ? { tool_calls } : { content: 'completed' },
          finish_reason: calls.length ? 'tool_calls' : 'stop',
        },
      ],
      ...(usage ? { usage } : {}),
    };
    return new Response(
      'data: ' + JSON.stringify(frame) + '\n\ndata: [DONE]\n\n',
      { status: 200, headers: { 'content-type': 'text/event-stream' } },
    );
  }
  const event = (name: string, data: any) =>
    `event: ${name}\ndata: ${JSON.stringify({ type: name, ...data })}\n\n`;
  let s = event('message_start', {
    message: {
      id: 'synthetic-response',
      type: 'message',
      role: 'assistant',
      model: 'fixture-model',
      content: [],
      stop_reason: null,
      stop_sequence: null,
      usage: usage ? { input_tokens: input, output_tokens: 0 } : {},
    },
  });
  if (calls.length)
    for (const [j, c] of calls.entries()) {
      s += event('content_block_start', {
        index: j,
        content_block: {
          type: 'tool_use',
          id: `tool_${index}_${j}`,
          name: c.name,
          input: {},
        },
      });
      s += event('content_block_delta', {
        index: j,
        delta: {
          type: 'input_json_delta',
          partial_json: JSON.stringify(c.arguments),
        },
      });
      s += event('content_block_stop', { index: j });
    }
  else {
    s += event('content_block_start', {
      index: 0,
      content_block: { type: 'text', text: '' },
    });
    s += event('content_block_delta', {
      index: 0,
      delta: { type: 'text_delta', text: 'completed' },
    });
    s += event('content_block_stop', { index: 0 });
  }
  s += event('message_delta', {
    delta: {
      stop_reason: calls.length ? 'tool_use' : 'end_turn',
      stop_sequence: null,
    },
    usage: usage ? { output_tokens: output } : {},
  });
  s += event('message_stop', {});
  return new Response(s, {
    status: 200,
    headers: { 'content-type': 'text/event-stream' },
  });
}

async function probe(api: any, opt: any = {}) {
  const cwd = mkdtempSync(join(tmpdir(), 'pov-d3-owned-'));
  dirs.push(cwd);
  let fetches = 0;
  const requestBytes: number[] = [];
  const tools: string[] = [],
    phases: any[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (request: Request) => {
      expect(new URL(request.url).hostname).toBe('d3.invalid');
      requestBytes.push(Buffer.byteLength(await request.clone().text()));
      fetches++;
      expect(fetches).toBeLessThanOrEqual(32);
      const calls = opt.rounds
        ? fetches < opt.rounds
          ? [
              {
                name: 'get_paper_metadata',
                arguments: { paperId: scope.paperId },
              },
            ]
          : []
        : (plan[fetches - 1] ?? []);
      return response(api, fetches, calls, opt.unknown ? 'unknown' : 'known');
    }),
  );
  let result: any = null,
    error: any = null;
  try {
    result = await runModelSession(
      {
        config: {
          provider: 'd3-fixture',
          api,
          model: 'fixture-model',
          baseUrl: 'https://d3.invalid/v1',
          contextWindow: opt.contextWindow ?? 32768,
          pricing: {
            input: 0.3,
            output: 1.2,
            cacheRead: 0.006,
            cacheWrite: 0.3,
          },
        },
        limits: {
          timeoutMs: 45000,
          maxRequests: opt.rounds ?? 4,
          maxOutputTokens: opt.output ?? 2048,
          maxTotalTokens: opt.total ?? 65536,
          ...(opt.maxToolCalls ? { maxToolCalls: opt.maxToolCalls } : {}),
        },
        apiKey: 'offline-d3-dummy',
        scope,
        analysis: {
          prompt: opt.rounds ? 'bounded' : 'A'.repeat(12000),
          candidateSchema: {
            type: 'object',
            properties: {},
            additionalProperties: false,
          },
        },
      } as any,
      {
        cwd,
        onDiagnostic: (e) => phases.push(e),
        gateway: async (call) => {
          tools.push(call.name);
          return call.name === 'submit_analysis'
            ? { received: true, notPersisted: true }
            : { synthetic: true, padding: 'x'.repeat(opt.padding ?? 500) };
        },
      },
    );
  } catch (e) {
    error = e;
  }
  return { result, error, fetches, tools, phases, requestBytes };
}
describe.each(['openai-completions', 'anthropic-messages'])(
  'D3 actual locked SDK with synthetic in-memory %s, not real analysis',
  (api) => {
    it('completes the fourth closing request under original65536/2048 by settling known usage', async () => {
      const x = await probe(api);
      expect(x.error).toBeNull();
      expect(x.fetches).toBe(4);
      expect(x.tools).toHaveLength(4);
      expect(x.result.usage.totalTokens).toBe(480);
      expect(x.result.estimatedCostUsd).toBeCloseTo(0.000216, 12);
    });
    it('keeps unknown usage reserved and attaches the precise budget branch', async () => {
      const x = await probe(api, { unknown: true });
      expect(x.error?.code).toBe('MODEL_BUDGET_LIMIT');
      expect(x.fetches).toBe(3);
      expect(x.error?.budgetDiagnostic).toMatchObject({
        boundary: 'cumulative_reservation',
        requestIndex: 4,
        limit: 65536,
        reportedTokens: null,
      });
    });
    it('supports eight rounds and4096 output allowance without hidden4/2048 ceilings', async () => {
      const x = await probe(api, {
        rounds: 8,
        output: 4096,
        total: 262144,
        maxToolCalls: 32,
      });
      expect(x.error).toBeNull();
      expect(x.fetches).toBe(8);
      expect(x.result.modelRequests).toBe(8);
      expect(x.result.toolCalls).toBe(7);
      expect(
        x.phases.some((p) => p.phase === 'fetch-start' && p.requestIndex > 4),
      ).toBe(true);
    });
    it('allows a bounded multi-tool history over64KiB without confusing bytes with reported tokens', async () => {
      const x = await probe(api, {
        rounds: 6,
        padding: 14000,
        contextWindow: 200000,
        output: 4096,
        total: 262144,
        maxToolCalls: 32,
      });
      expect(x.error).toBeNull();
      expect(Math.max(...x.requestBytes)).toBeGreaterThan(65536);
      expect(x.requestBytes.every((n) => n <= 262144)).toBe(true);
      expect(x.result.usage.totalTokens).toBe(720);
    });
    it('refuses a history over256KiB before calling fetch even when context and token allowances are larger', async () => {
      const x = await probe(api, {
        rounds: 22,
        padding: 14000,
        contextWindow: 1000000,
        output: 4096,
        total: 2097152,
        maxToolCalls: 64,
      });
      expect(x.error?.code).toBe('MODEL_BUDGET_LIMIT');
      expect(x.error?.budgetDiagnostic).toMatchObject({
        boundary: 'request_body_bytes',
        limit: 262144,
      });
      expect(x.error.budgetDiagnostic.observed).toBeGreaterThan(262144);
      expect(x.fetches).toBeLessThan(22);
      expect(x.requestBytes.every((n) => n <= 262144)).toBe(true);
    });
    it('enforces a shared tool limit before the third gateway and stops further model dispatch', async () => {
      const x = await probe(api, { maxToolCalls: 2 });
      expect(x.error?.code).toBe('MODEL_TOOL_FAILED');
      expect(x.tools).toHaveLength(2);
      expect(x.fetches).toBe(2);
      expect(x.error?.budgetDiagnostic).toMatchObject({
        boundary: 'tool_calls',
        observed: 3,
        limit: 2,
      });
    });
  },
);
