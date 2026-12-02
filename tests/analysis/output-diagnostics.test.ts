import { MODEL_RESPONSE_POLICY } from '@pdf-of-view/contracts/model-security';
import { afterEach, describe, expect, it } from 'vitest';
import { createServer } from 'node:http';
import { listenForFetch } from '../agent/fetch-server.js';
import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { collectorWrapper } from './collector-wrapper.js';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createManagedFailureEvidence } from './managed-failure-evidence.js';
import { ModelBoundaryError } from '@pdf-of-view/contracts/model-security';
import { ModelService } from '../../services/host/src/models/model-service.js';
import { setup } from '../library/fixtures.js';
const sample = () => ({
  schemaVersion: 1,
  boundary: 'finish_length',
  observed: 16,
  limit: 16,
  httpRequests: 1,
  streamRequests: 1,
  responseBytes: 1024,
  usage: {
    input: 32,
    output: 16,
    cacheRead: 0,
    cacheWrite: 0,
    totalTokens: 48,
  },
  textCharacters: 7,
  thinkingCharacters: 0,
  toolArgumentCharacters: 0,
  request: {
    stream: true,
    tokenLimitField: 'max_tokens',
    tokenLimit: 16,
    thinking: 'absent',
  },
});
describe('B09 bounded non-content output-limit failure diagnostics', () => {
  it('retains a cloned finite diagnostic without promoting an error to a successful receipt', () => {
    const d = sample(),
      e = new ModelBoundaryError('MODEL_OUTPUT_LIMIT', d);
    expect(e.code).toBe('MODEL_OUTPUT_LIMIT');
    expect(e.diagnostic).toEqual(d);
    expect(e.diagnostic).not.toBe(d);
    d.usage.input = 999;
    expect(e.diagnostic?.usage?.input).toBe(32);
    expect((e as any).status).toBeUndefined();
  });
  it.each(['response_bytes', 'output_tokens', 'finish_length'])(
    'keeps the unambiguous %s reason under the original public error',
    (boundary) => {
      const d = sample();
      Object.assign(d, {
        boundary,
        ...(boundary === 'response_bytes'
          ? {
              limit: MODEL_RESPONSE_POLICY.responseBytes,
              observed: MODEL_RESPONSE_POLICY.responseBytes + 1,
              responseBytes: MODEL_RESPONSE_POLICY.responseBytes + 1,
              usage: null,
            }
          : boundary === 'output_tokens'
            ? { observed: 17 }
            : {}),
      });
      const e = new ModelBoundaryError('MODEL_OUTPUT_LIMIT', d);
      expect(e.diagnostic?.boundary).toBe(boundary);
      expect(e.code).toBe('MODEL_OUTPUT_LIMIT');
    },
  );
  it.each([
    { body: 'untrusted paper' },
    { apiKey: 'not-a-key' },
    { boundary: 'raw secret' },
    { schemaVersion: 2 },
    { observed: Infinity },
    { limit: -1 },
    { httpRequests: 34 },
    { streamRequests: 0 },
    { responseBytes: NaN },
    { textCharacters: -1 },
    { thinkingCharacters: 'raw thinking' },
    {
      request: {
        stream: true,
        tokenLimitField: 'max_tokens',
        tokenLimit: 16,
        thinking: 'absent',
        prompt: 'forbidden',
      },
    },
    {
      usage: {
        input: 0,
        output: 1,
        cacheRead: 0,
        cacheWrite: 0,
        totalTokens: -1,
      },
    },
  ])(
    'drops malformed or content-bearing diagnostic %j, preserving the safe primary failure',
    (patch) => {
      const e = new ModelBoundaryError('MODEL_OUTPUT_LIMIT', {
        ...sample(),
        ...patch,
      });
      expect(e.code).toBe('MODEL_OUTPUT_LIMIT');
      expect(e.diagnostic).toBeUndefined();
    },
  );
  it('never invokes diagnostic getters or accepts nonplain prototypes', () => {
    const d = Object.defineProperty(sample(), 'observed', {
      get() {
        throw Error('GETTER');
      },
    });
    expect(() => new ModelBoundaryError('MODEL_OUTPUT_LIMIT', d)).not.toThrow();
    expect(
      new ModelBoundaryError('MODEL_OUTPUT_LIMIT', d).diagnostic,
    ).toBeUndefined();
    expect(
      new ModelBoundaryError('MODEL_OUTPUT_LIMIT', Object.create(sample()))
        .diagnostic,
    ).toBeUndefined();
  });
  it('does not attach an output-limit diagnostic to unrelated credentials/cancellation errors', () => {
    expect(
      new ModelBoundaryError('MODEL_AUTH_FAILED', sample()).diagnostic,
    ).toBeUndefined();
    expect(
      new ModelBoundaryError('MODEL_CANCELLED', sample()).diagnostic,
    ).toBeUndefined();
  });
  it('collector saves failure evidence independently of a successful receipt and without content deltas', async () => {
    const content = 'PRIVATE_SYNTHETIC_CONTENT_NOT_FOR_DIAGNOSTICS';
    const error = new ModelBoundaryError('MODEL_OUTPUT_LIMIT', sample());
    const w = collectorWrapper({
      analyzeCandidate: async (_input: unknown, options: any) => {
        options.onEvent({ sequence: 1, type: 'text-delta', text: content });
        throw error;
      },
    });
    await expect(w.wrapped.analyzeCandidate({}, {})).rejects.toBe(error);
    expect(w.receipts).toEqual([]);
    const diagnostic = w.saved.get(
      'cases/owned/attempts/1/attempt-diagnostics.json',
    );
    expect(diagnostic[0]).toMatchObject({
      code: 'MODEL_OUTPUT_LIMIT',
      events: [
        { sequence: 1, type: 'text-delta', textCharacters: content.length },
      ],
      notSuccessfulAnalysisOrFinancialReceipt: true,
    });
    expect(JSON.stringify(diagnostic)).not.toContain(content);
  });
});
const cleanup: (() => unknown | Promise<unknown>)[] = [];
afterEach(async () => {
  while (cleanup.length) await cleanup.pop()!();
});
const receiveCaps = {
  response_bytes: MODEL_RESPONSE_POLICY.responseBytes,
  sse_frame_bytes: MODEL_RESPONSE_POLICY.frameBytes,
  sse_frames: MODEL_RESPONSE_POLICY.frames,
  tool_argument_bytes: MODEL_RESPONSE_POLICY.toolArgumentBytes,
  text_bytes: MODEL_RESPONSE_POLICY.textBytes,
  thinking_bytes: MODEL_RESPONSE_POLICY.thinkingBytes,
};
type FixtureMode = keyof typeof receiveCaps | 'output_tokens' | 'finish_length';
async function fixture(mode: FixtureMode) {
  const key = 'pov-diagnostic-' + randomUUID();
  let requests = 0;
  const flags: { auth: boolean; bodySecretFree: boolean }[] = [];
  const server = createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const b of req) chunks.push(b);
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    requests++;
    flags.push({
      auth: req.headers.authorization === 'Bearer ' + key,
      bodySecretFree: !JSON.stringify(body).includes(key),
    });
    res.writeHead(200, {
      'content-type': 'text/event-stream',
      connection: 'close',
    });
    const base = {
      id: 'diag-response',
      object: 'chat.completion.chunk',
      created: 1,
      model: body.model,
    };
    const emit = (o: unknown) =>
      res.write('data: ' + JSON.stringify({ ...base, ...(o as any) }) + '\n\n');
    if (mode === 'sse_frame_bytes') {
      res.end(':' + 'x'.repeat(65536) + '\n\n');
      return;
    }
    if (mode === 'sse_frames') {
      res.end(':keepalive\n\n'.repeat(8193));
      return;
    }
    if (mode === 'text_bytes' || mode === 'thinking_bytes') {
      emit({
        choices: [
          {
            index: 0,
            delta: {
              [mode === 'text_bytes' ? 'content' : 'reasoning_content']:
                'x'.repeat(32769),
            },
            finish_reason: null,
          },
        ],
      });
      res.end('data: [DONE]\n\n');
      return;
    }
    if (mode === 'tool_argument_bytes') {
      emit({
        choices: [
          {
            index: 0,
            delta: {
              tool_calls: [
                {
                  index: 0,
                  id: 'owned-unused-call',
                  type: 'function',
                  function: { name: 'read_metadata', arguments: '' },
                },
              ],
            },
            finish_reason: null,
          },
        ],
      });
      for (const argumentsPart of ['{}' + ' '.repeat(32767), ' '.repeat(32768)])
        emit({
          choices: [
            {
              index: 0,
              delta: {
                tool_calls: [
                  { index: 0, function: { arguments: argumentsPart } },
                ],
              },
              finish_reason: null,
            },
          ],
        });
      res.end('data: [DONE]\n\n');
      return;
    }
    if (mode === 'response_bytes') {
      emit({
        choices: [
          {
            index: 0,
            delta: { role: 'assistant', content: 'bounded' },
            finish_reason: null,
          },
        ],
      });
      for (let i = 0; i < 4000; i++)
        emit({
          transportPadding: 'x'.repeat(512),
          choices: [{ index: 0, delta: {}, finish_reason: null }],
        });
      emit({ choices: [{ index: 0, delta: {}, finish_reason: 'stop' }] });
      res.end('data: [DONE]\n\n');
      return;
    }
    emit({
      choices: [
        {
          index: 0,
          delta: { role: 'assistant', content: 'bounded' },
          finish_reason: null,
        },
      ],
    });
    emit({
      choices: [
        {
          index: 0,
          delta: {},
          finish_reason: mode === 'finish_length' ? 'length' : 'stop',
        },
      ],
    });
    const output = mode === 'output_tokens' ? 17 : 16;
    emit({
      choices: [],
      usage: {
        prompt_tokens: 32,
        completion_tokens: output,
        total_tokens: 32 + output,
      },
    });
    res.end('data: [DONE]\n\n');
  });
  const address = await listenForFetch(server);
  cleanup.push(
    () =>
      new Promise<void>((r) => {
        server.closeAllConnections();
        server.close(() => r());
      }),
  );
  return {
    key,
    baseUrl: 'http://127.0.0.1:' + address.port + '/v1',
    requests: () => requests,
    flags,
  };
}
describe('B09 actual pinned managed SDK limit failures, local fixtures only', () => {
  it.each<FixtureMode>([
    ...(Object.keys(receiveCaps) as (keyof typeof receiveCaps)[]),
    'output_tokens',
    'finish_length',
  ])(
    'preserves %s diagnosis through actual worker exit without credentials/content leakage',
    async (mode) => {
      const f = await setup();
      cleanup.push(() => f.close());
      const models = new ModelService(f.db);
      cleanup.push(() => models.close());
      const s = await fixture(mode);
      await models.setCredential('diag-owned', s.key, 'memory');
      let error: any;
      const evidence = createManagedFailureEvidence();
      try {
        await models.connectionTest(
          {
            config: {
              provider: 'diag-owned',
              model: 'diag-model',
              api: 'openai-completions',
              baseUrl: s.baseUrl,
              allowInsecureLocal: true,
            },
            credentialMode: 'memory',
            limits: {
              maxRequests: 1,
              maxOutputTokens: 16,
              maxTotalTokens: 16384,
              timeoutMs: 10000,
            },
          },
          { onDiagnostic: evidence.onDiagnostic },
        );
      } catch (e) {
        error = e;
      }
      const diagnostic = evidence.capture(error, s.requests());
      let evidenceRef: string | null = null;
      try {
        const root = fileURLToPath(new URL('../../', import.meta.url));
        const name = 'managed-' + Date.now() + '-' + randomUUID() + '.json';
        const dir = join(root, 'artifacts', 'B09', 'managed-limits-native');
        mkdirSync(dir, { recursive: true });
        writeFileSync(
          join(dir, name),
          JSON.stringify({ mode, ...diagnostic }, null, 2) + '\n',
          { flag: 'wx' },
        );
        evidenceRef = 'artifacts/B09/managed-limits-native/' + name;
      } catch {
        // Evidence IO cannot replace or bypass any original assertion.
      }
      const detail =
        'MANAGED_LIMIT_DIAGNOSTIC ' +
        JSON.stringify({ evidenceRef, diagnostic });
      console.log(detail);
      expect(error?.code, detail).toBe('MODEL_OUTPUT_LIMIT');
      expect(error?.workerExited).toBe(true);
      expect(error?.diagnostic?.boundary).toBe(mode);
      expect(error?.diagnostic?.httpRequests).toBe(1);
      expect(error?.diagnostic?.streamRequests).toBe(1);
      expect(s.requests()).toBe(1);
      expect(s.flags).toEqual([{ auth: true, bodySecretFree: true }]);
      expect(JSON.stringify(error)).not.toContain(s.key);
      if (mode in receiveCaps) {
        const limit = receiveCaps[mode as keyof typeof receiveCaps];
        expect(error.diagnostic.observed).toBeGreaterThan(limit);
        expect(error.diagnostic.limit).toBe(limit);
        expect(error.diagnostic.usage).toBeNull();
      } else {
        expect(error.diagnostic.limit).toBe(16);
        expect(error.diagnostic.request.tokenLimit).toBe(16);
        expect(error.diagnostic.usage.output).toBe(
          mode === 'output_tokens' ? 17 : 16,
        );
      }
    },
  );
});

// Security controls for the recorder itself; success is not a provider receipt.
import { captureModelFailureDiagnostic } from '../../tools/b09-analysis-check.mjs';
describe('B09 failure recorder privacy and truncation controls', () => {
  it('preserves finite boundary evidence, not raw error/stack/cause/text/tool input', () => {
    const key = 'pov-fixture-private-value',
      e = Object.assign(
        new ModelBoundaryError('MODEL_OUTPUT_LIMIT', sample()),
        { workerExited: true, stack: key, cause: key, apiKey: key },
      );
    const r = captureModelFailureDiagnostic(e, [
      { type: 'text-delta', sequence: 1, text: key },
      { type: 'tool-start', sequence: 2, tool: key },
    ]);
    expect(r.code).toBe('MODEL_OUTPUT_LIMIT');
    expect(r.workerExited).toBe(true);
    expect(r.diagnostic?.boundary).toBe('finish_length');
    expect(r.events[0]).toEqual({
      type: 'text-delta',
      sequence: 1,
      textCharacters: key.length,
    });
    expect(r.events[1]?.tool).toBe('unknown-tool');
    expect(JSON.stringify(r)).not.toContain(key);
    expect(r.notSuccessfulAnalysisOrFinancialReceipt).toBe(true);
  });
  it('does not invoke raw error getters', () => {
    const e = Object.defineProperty({}, 'diagnostic', {
      get() {
        throw Error('UNTRUSTED');
      },
    });
    expect(() => captureModelFailureDiagnostic(e, [])).not.toThrow();
    expect(captureModelFailureDiagnostic(e, []).diagnostic).toBeNull();
  });
  it('caps recorded event shapes while preserving the count and truncation flag', () => {
    const events = Array.from({ length: 1024 }, (_, i) => ({
      type: 'text-delta',
      sequence: i + 1,
      text: 'not-recorded',
    }));
    const r = captureModelFailureDiagnostic(
      new ModelBoundaryError('MODEL_OUTPUT_LIMIT', sample()),
      events,
    );
    expect(r.eventCount).toBe(1024);
    expect(r.events).toHaveLength(128);
    expect(r.eventsTruncated).toBe(true);
    expect(JSON.stringify(r)).not.toContain('not-recorded');
  });
});
