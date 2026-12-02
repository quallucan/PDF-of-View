import { MODEL_RESPONSE_POLICY } from '@pdf-of-view/contracts/model-security';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { runModelSession } from '../../services/agent-worker/src/pi-adapter.js';
import { ToolPolicyError } from '../../services/agent-worker/src/tools.js';
import { buildAnalysisContext } from '../../services/host/src/analysis/context-builder.js';
import { validateAnalysisCandidate } from '../../services/host/src/analysis/validator.js';
import type { AnalysisCandidate } from '../../services/host/src/analysis/types.js';
import { candidate, source, sha } from './fixtures.js';

// These are full synthetic candidates, not captured provider replies or financial
// receipts. Explicit mock usage/finish reasons are inputs, never token estimates.
const dimensions = [
  'venueType',
  'articleForm',
  'researchTypes',
  'disciplines',
  'topics',
] as const;
type Annotation = {
  id: string;
  paragraphs: [string, string][];
  expected: Record<(typeof dimensions)[number], string[]> & {
    dataStatementState: AnalysisCandidate['sections'][number]['claims'][number]['state'];
    number: { rawText: string; unit: string; condition: string };
  };
};
const annotations = JSON.parse(
  readFileSync(
    new URL('../fixtures/analysis/annotations.json', import.meta.url),
    'utf8',
  ),
) as { cases: Annotation[] };
const manifest = JSON.parse(
  readFileSync(
    new URL('../fixtures/analysis/source-manifest.json', import.meta.url),
    'utf8',
  ),
) as { files: Record<string, { sha256: string }> };
const config = {
  provider: 'owned-failfast-fixture',
  model: 'deepseek-flash',
  api: 'openai-completions' as const,
  baseUrl: 'https://api.deepseek.com',
  contextWindow: 32768,
  pricing: { input: 0.3, output: 1.2, cacheRead: 0.006, cacheWrite: 0.3 },
};
const secret = 'owned-failfast-fake-key-not-system-credentials';
const directories: string[] = [];
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  for (const directory of directories.splice(0))
    rmSync(directory, { recursive: true, force: true });
});
function fixture(id: string) {
  const annotation = annotations.cases.find((x) => x.id === id)!;
  const s = source();
  s.paperId = sha('owned-failfast-paper-' + id);
  s.documentVersionId = sha('owned-failfast-document-' + id);
  s.pdfSha256 = manifest.files[id + '.pdf']!.sha256;
  s.artifact = {
    ...s.artifact,
    id: sha('owned-failfast-parse-' + id),
    documentVersionId: s.documentVersionId,
    pdfSha256: s.pdfSha256,
  };
  s.blocks = s.blocks.map((block, i) => ({
    ...block,
    id: sha('owned-failfast-block-' + id + i),
    documentVersionId: s.documentVersionId,
    parseArtifactId: s.artifact.id,
    pdfSha256: s.pdfSha256,
    pageIndex: 0,
    text: annotation.paragraphs[i]![1],
  }));
  const value = candidate(s);
  value.sections.find((x) => x.kind === 'D0')!.claims[0]!.state =
    annotation.expected.dataStatementState;
  Object.assign(
    value.sections.find((x) => x.kind === 'D1')!.claims[0]!.numbers[0]!,
    {
      rawText: annotation.expected.number.rawText,
      unit: annotation.expected.number.unit,
      condition: annotation.expected.number.condition,
      normalizedValue: Number(annotation.expected.number.rawText),
      evidenceBlockId: s.blocks[6]!.id,
    },
  );
  value.classification = dimensions.flatMap((dimension) =>
    annotation.expected[dimension].map((label) => ({
      dimension,
      rawValue: label,
      normalizedValue: label,
      evidenceBlockIds: [s.blocks[0]!.id],
      missingEvidenceReason: null,
    })),
  );
  const context = buildAnalysisContext(s, config);
  expect(validateAnalysisCandidate(value, context)).toMatchObject({ ok: true });
  return { source: s, candidate: value, context };
}
type Mode = {
  name: string;
  first: 'valid' | 'cut' | 'wrapper-missing' | 'enum' | 'none';
  finish: 'tool_calls' | 'length';
  second: 'stop' | 'length' | 'cap';
  fragment?: number;
  gatewayReject?: boolean;
  maxRequests?: number;
  action?: 'cancel' | 'expire';
  code: string | null;
  boundary?: 'finish_length' | 'response_bytes';
  calls: number;
  gateway: number;
};
const modes: Mode[] = [
  {
    name: 'valid submission still allows normal completion turn',
    first: 'valid',
    finish: 'tool_calls',
    second: 'stop',
    code: null,
    calls: 2,
    gateway: 1,
  },
  {
    name: 'first length rejects even complete JSON before SDK tool dispatch',
    first: 'valid',
    finish: 'length',
    second: 'stop',
    code: 'MODEL_OUTPUT_LIMIT',
    boundary: 'finish_length',
    calls: 1,
    gateway: 0,
  },
  {
    name: 'first length rejects cut JSON without a repair request',
    first: 'cut',
    finish: 'length',
    second: 'stop',
    code: 'MODEL_OUTPUT_LIMIT',
    boundary: 'finish_length',
    calls: 1,
    gateway: 0,
  },
  {
    name: 'missing candidate wrapper is terminal before another dispatch',
    first: 'wrapper-missing',
    finish: 'tool_calls',
    second: 'stop',
    code: 'MODEL_TOOL_FAILED',
    calls: 1,
    gateway: 0,
  },
  {
    name: 'invalid section enum is terminal before another dispatch',
    first: 'enum',
    finish: 'tool_calls',
    second: 'stop',
    code: 'MODEL_TOOL_FAILED',
    calls: 1,
    gateway: 0,
  },
  {
    name: 'gateway error cannot trigger a doomed completion turn',
    first: 'valid',
    finish: 'tool_calls',
    second: 'stop',
    gatewayReject: true,
    code: 'MODEL_TOOL_FAILED',
    calls: 1,
    gateway: 1,
  },
  {
    name: 'second cumulative cap cannot replace first length reason',
    first: 'valid',
    finish: 'length',
    second: 'cap',
    fragment: 3,
    code: 'MODEL_OUTPUT_LIMIT',
    boundary: 'finish_length',
    calls: 1,
    gateway: 0,
  },
  {
    name: 'second cumulative cap cannot replace first tool error',
    first: 'wrapper-missing',
    finish: 'tool_calls',
    second: 'cap',
    fragment: 3,
    code: 'MODEL_TOOL_FAILED',
    calls: 1,
    gateway: 0,
  },
  {
    name: 'valid submission followed by final length remains rejected',
    first: 'valid',
    finish: 'tool_calls',
    second: 'length',
    code: 'MODEL_OUTPUT_LIMIT',
    boundary: 'finish_length',
    calls: 2,
    gateway: 1,
  },
  {
    name: 'text-only final length remains rejected',
    first: 'none',
    finish: 'length',
    second: 'stop',
    code: 'MODEL_OUTPUT_LIMIT',
    boundary: 'finish_length',
    calls: 1,
    gateway: 0,
  },
  {
    name: 'parent cancellation still outranks recorded tool failure',
    first: 'wrapper-missing',
    finish: 'tool_calls',
    second: 'stop',
    action: 'cancel',
    code: 'MODEL_CANCELLED',
    calls: 1,
    gateway: 0,
  },
  {
    name: 'absolute expiry still outranks recorded tool failure',
    first: 'wrapper-missing',
    finish: 'tool_calls',
    second: 'stop',
    action: 'expire',
    code: 'MODEL_DEADLINE_EXCEEDED',
    calls: 1,
    gateway: 0,
  },
  {
    name: 'next request limit cannot mask an already fatal tool error',
    first: 'wrapper-missing',
    finish: 'tool_calls',
    second: 'stop',
    maxRequests: 1,
    code: 'MODEL_TOOL_FAILED',
    calls: 1,
    gateway: 0,
  },
  {
    name: 'first response cumulative byte guard is not weakened',
    first: 'valid',
    finish: 'tool_calls',
    second: 'stop',
    fragment: 1,
    code: 'MODEL_OUTPUT_LIMIT',
    boundary: 'response_bytes',
    calls: 1,
    gateway: 0,
  },
];
function frames(
  model: string,
  args: string | null,
  finish: 'tool_calls' | 'length' | 'stop',
  fragment: number,
  transportPadding = 0,
) {
  const base = {
    ...(transportPadding
      ? { transportPadding: 'x'.repeat(transportPadding) }
      : {}),
    id: 'chatcmpl-owned-failfast',
    object: 'chat.completion.chunk',
    created: 1,
    model,
  };
  const chunks: string[] = [];
  const add = (v: object) =>
    chunks.push('data: ' + JSON.stringify({ ...base, ...v }) + '\n\n');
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
                id: 'owned-submit-call',
                type: 'function',
                function: { name: 'submit_analysis', arguments: '' },
              },
            ],
          },
          finish_reason: null,
        },
      ],
    });
    for (let i = 0; i < args.length; i += fragment)
      add({
        choices: [
          {
            index: 0,
            delta: {
              tool_calls: [
                {
                  index: 0,
                  function: { arguments: args.slice(i, i + fragment) },
                },
              ],
            },
            logprobs: null,
            finish_reason: null,
          },
        ],
      });
  } else
    add({
      choices: [
        {
          index: 0,
          delta: {
            role: 'assistant',
            content: finish === 'length' ? 'cut' : 'submitted',
          },
          finish_reason: null,
        },
      ],
    });
  add({ choices: [{ index: 0, delta: {}, finish_reason: finish }] });
  const output = finish === 'length' ? 2048 : args === null ? 8 : 1500;
  add({
    choices: [],
    usage: {
      prompt_tokens: 100,
      completion_tokens: output,
      total_tokens: 100 + output,
      prompt_tokens_details: { cached_tokens: 0 },
    },
  });
  chunks.push('data: [DONE]\n\n');
  return chunks;
}
describe.each(['conference-review', 'letter-experiment'])(
  'B09 current SDK fail-fast with owned %s (mock transport, not live evidence)',
  (id) => {
    it.each(modes)('$name', async (mode) => {
      const item = fixture(id),
        c = new AbortController();
      const now = Date.now(),
        deadlineAtMs = now + 60000;
      const cwd = mkdtempSync(join(tmpdir(), 'pov-owned-failfast '));
      directories.push(cwd);
      const value = structuredClone(item.candidate);
      if (mode.first === 'enum')
        (value.sections[0] as { kind: string }).kind = 'not-a-real-section';
      let firstArgs =
        mode.first === 'none'
          ? null
          : JSON.stringify(
              mode.first === 'wrapper-missing' ? value : { candidate: value },
            );
      if (mode.first === 'cut') firstArgs = firstArgs!.slice(0, -15);
      const requests: {
        bytes: number;
        maxTokens: number;
        thinking: unknown;
      }[] = [];
      let gatewayCalls = 0;
      const encoder = new TextEncoder();
      vi.stubGlobal(
        'fetch',
        async (resource: RequestInfo | URL, init?: RequestInit) => {
          const req = new Request(resource, init),
            body = JSON.parse(await req.text());
          expect(new URL(req.url).hostname).toBe('api.deepseek.com');
          expect(req.url.startsWith('https://')).toBe(true);
          expect(JSON.stringify(body)).not.toContain(secret);
          expect(body.max_tokens).toBe(2048);
          expect(body.thinking).toEqual({ type: 'disabled' });
          const n = requests.length + 1;
          expect(n).toBeLessThanOrEqual(2);
          const args =
            n === 1
              ? firstArgs
              : mode.second === 'cap'
                ? JSON.stringify({ candidate: item.candidate })
                : null;
          const finish =
            n === 1
              ? mode.finish
              : mode.second === 'length'
                ? 'length'
                : mode.second === 'cap'
                  ? 'tool_calls'
                  : 'stop';
          const chunks = frames(
            body.model,
            args,
            finish,
            mode.fragment ?? 24,
            mode.boundary === 'response_bytes' ? 512 : 0,
          );
          requests.push({
            bytes: chunks.reduce((sum, x) => sum + Buffer.byteLength(x), 0),
            maxTokens: body.max_tokens,
            thinking: body.thinking,
          });
          let i = 0;
          return new Response(
            new ReadableStream<Uint8Array>({
              pull(controller) {
                if (i === chunks.length) controller.close();
                else controller.enqueue(encoder.encode(chunks[i++]!));
              },
            }),
            { status: 200, headers: { 'content-type': 'text/event-stream' } },
          );
        },
      );
      let receipt: Awaited<ReturnType<typeof runModelSession>> | undefined;
      let error:
        | {
            code?: string;
            diagnostic?: {
              boundary: string;
              observed: number | null;
              limit: number;
              httpRequests: number;
              streamRequests: number;
              request: { tokenLimit: number };
            };
            workerExited?: boolean;
          }
        | undefined;
      try {
        receipt = await runModelSession(
          {
            config,
            apiKey: secret,
            limits: {
              maxRequests: mode.maxRequests ?? 2,
              maxOutputTokens: 2048,
              maxTotalTokens: 65536,
              maxCostUsd: 0.1,
              timeoutMs: 15000,
            },
            scope: {
              paperId: item.source.paperId,
              documentVersionId: item.source.documentVersionId,
              parseArtifactId: item.source.artifact.id,
              pdfSha256: item.source.pdfSha256,
            },
            analysis: {
              prompt: item.context.prompt,
              candidateSchema: item.context.candidateSchema,
            },
          },
          {
            cwd,
            signal: c.signal,
            deadlineAtMs,
            gateway: async (call) => {
              gatewayCalls++;
              expect(call.name).toBe('submit_analysis');
              expect(
                validateAnalysisCandidate(call.args.candidate, item.context),
              ).toMatchObject({ ok: true });
              if (mode.gatewayReject)
                throw new ToolPolicyError('TOOL_HOST_FAILED');
              return {
                received: true,
                hostValidationPending: true,
                persisted: false,
              };
            },
            onEvent: (event) => {
              if (event.type !== 'tool-end' || !event.isError) return;
              if (mode.action === 'cancel') c.abort();
              // Only this deterministic unit clock changes; real SDK/test timers and
              // product deadlines are not extended, warmed or retried.
              if (mode.action === 'expire')
                vi.spyOn(Date, 'now').mockReturnValue(deadlineAtMs + 1);
            },
          },
        );
      } catch (e) {
        error = e as typeof error;
      }
      expect(error?.code ?? null).toBe(mode.code);
      expect(requests).toHaveLength(mode.calls);
      expect(gatewayCalls).toBe(mode.gateway);
      if (mode.code === null)
        expect(receipt).toMatchObject({
          status: 'completed',
          settled: true,
          finishReason: 'stop',
          modelRequests: 2,
          toolCalls: 1,
        });
      else expect(receipt).toBeUndefined();
      if (mode.boundary) {
        expect(error?.diagnostic).toMatchObject({
          boundary: mode.boundary,
          limit:
            mode.boundary === 'response_bytes'
              ? MODEL_RESPONSE_POLICY.responseBytes
              : 2048,
          httpRequests: mode.calls,
          streamRequests: mode.calls,
          request: { tokenLimit: 2048 },
        });
        if (mode.boundary === 'finish_length')
          expect(error?.diagnostic?.observed).toBe(2048);
      }
      if (mode.second === 'cap')
        expect(requests[0]!.bytes).toBeLessThan(
          MODEL_RESPONSE_POLICY.responseBytes,
        );
      // In-process SDK tests do not claim actual managed worker-exit evidence.
      expect(error?.workerExited).not.toBe(true);
    });
  },
);
