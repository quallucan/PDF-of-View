import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { analysisCaseBudget } from '../../tools/analysis/collect-analysis-evidence.mjs';
import { validateModelLimits } from '../../packages/contracts/src/model-security.mjs';
import { receipt } from './fixtures.js';
import { AnalysisBudget } from '../../services/host/src/analysis/budget.js';
import { runModelSession } from '../../services/agent-worker/src/pi-adapter.js';
import type {
  ModelConfig,
  ModelLimits,
} from '@pdf-of-view/contracts/ipc-types';

const collector = readFileSync('tools/b09-analysis-check.mjs', 'utf8');

describe('D3 keeps the45-second default, configurable bounded ceiling and unchanged live outer budgets', () => {
  it('uses45 seconds as the model-session default without expanding other defaults', () => {
    expect(validateModelLimits({})).toEqual({
      timeoutMs: 45000,
      maxRequests: 3,
      maxToolCalls: 16,
      maxOutputTokens: 256,
      maxTotalTokens: 65536,
    });
  });
  it.each([1, 15000, 30000, 30001, 44999, 45000])(
    'accepts explicit bounded model timeout %s',
    (timeoutMs) => {
      expect(validateModelLimits({ timeoutMs }).timeoutMs).toBe(timeoutMs);
    },
  );
  it.each([
    ['zero', 0],
    ['negative', -1],
    ['aboveD3Maximum', 300001],
    ['fraction', 1.5],
    ['infinite', Number.POSITIVE_INFINITY],
    ['nan', Number.NaN],
    ['string', '45000'],
  ])('rejects invalid model timeout %s', (_label, timeoutMs) => {
    expect(() => validateModelLimits({ timeoutMs })).toThrow(
      'MODEL_LIMITS_INVALID',
    );
  });
  it.each([
    { maxRequests: 33 },
    { maxOutputTokens: 8193 },
    { maxTotalTokens: 2097153 },
    { retry: true },
  ])('rejects values beyond the approvedD3 model maxima %j', (limits) => {
    expect(() => validateModelLimits(limits)).toThrow('MODEL_LIMITS_INVALID');
  });
  it('sets the analysis default and its first model grant to45 seconds', () => {
    const b = new AnalysisBudget({}, undefined, () => 1000);
    expect(b.policy.timeoutMs).toBe(45000);
    expect(b.deadlineAtMs).toBe(46000);
    expect(b.begin().timeoutMs).toBe(45000);
  });
  it.each([
    [0, 45000],
    [15000, 30000],
    [30000, 15000],
    [44999, 1],
  ])(
    'never grants beyond remaining analysis deadline after %sms',
    (elapsed, expected) => {
      let now = 1000;
      const b = new AnalysisBudget({ timeoutMs: 45000 }, undefined, () => now);
      now += elapsed;
      expect(b.begin().timeoutMs).toBe(expected);
    },
  );
  it.each([45000, 45001])(
    'still rejects at/after the analysis deadline %sms',
    (elapsed) => {
      let now = 1000;
      const b = new AnalysisBudget({ timeoutMs: 45000 }, undefined, () => now);
      now += elapsed;
      expect(() => b.begin()).toThrow('ANALYSIS_TIMEOUT');
    },
  );
  it('does not replace a caller shorter10-second analysis budget', () => {
    expect(
      new AnalysisBudget({ timeoutMs: 10000 }).begin().timeoutMs,
    ).toBeLessThanOrEqual(10000);
  });
  it.each([45001, 60000])(
    'accepts an explicit longer bounded analysis timeout %sms',
    (timeoutMs) => {
      expect(new AnalysisBudget({ timeoutMs }).policy.timeoutMs).toBe(
        timeoutMs,
      );
    },
  );
  it.each([300001, 300002])(
    'retains the approvedD3 analysis hard maximum against %sms',
    (timeoutMs) => {
      expect(() => new AnalysisBudget({ timeoutMs })).toThrow(
        'ANALYSIS_BUDGET_INVALID',
      );
    },
  );
  it('does not renew the45-second case deadline on a second attempt', () => {
    let now = 1000;
    const b = new AnalysisBudget({ maxAttempts: 2 }, undefined, () => now);
    b.begin();
    now += 20000;
    b.finish(receipt());
    expect(b.begin().timeoutMs).toBe(25000);
  });
  it('cancellation remains earlier than a45-second grant', () => {
    const c = new AbortController();
    c.abort();
    expect(() => new AnalysisBudget({}, c.signal).begin()).toThrow(
      'ANALYSIS_CANCELLED',
    );
  });
  it.each([
    [60000, 45000],
    [45000, 45000],
    [44999, 44999],
    [20000, 20000],
    [1, 1],
  ])(
    'collector case grants at most45s and no more than %sms remaining',
    (remaining, expected) => {
      vi.spyOn(Date, 'now').mockReturnValue(1000);
      expect(
        analysisCaseBudget(
          { limits: { maxOutputTokens: 2048 } },
          { maxRequests: 8, maxTotalTokens: 65536, maxCostUsd: 0.1 },
          1000 + remaining,
        ).timeoutMs,
      ).toBe(expected);
    },
  );
  it('keeps the original whole-operation60s maximum and live90s wrapper', () => {
    expect(collector).toContain("['timeoutMs', 60000]");
    expect(readFileSync('vitest.live.config.ts', 'utf8')).toContain(
      'testTimeout: 90000',
    );
    // Actual production policy, not an extracted expression or source grep.
    expect(
      analysisCaseBudget(
        { limits: { maxOutputTokens: 2048 } },
        { maxRequests: 8, maxTotalTokens: 65536, maxCostUsd: 0.1 },
        Date.now() + 60000,
      ),
    ).toEqual({
      maxAttempts: 2,
      maxToolCalls: 16,
      maxRequests: 4,
      maxOutputTokens: 2048,
      maxTotalTokens: 65536,
      maxCostUsd: 0.1,
      timeoutMs: 45000,
    });
  });
  it('does not relax the no-request native SDK or catalog time limits', () => {
    const native = readFileSync('tests/platform/sdk-session.test.ts', 'utf8');
    expect(native).toContain('timeout: 15000');
    expect(native).toContain("killSignal: 'SIGKILL'");
    expect(
      readFileSync('services/host/src/models/model-service.ts', 'utf8'),
    ).toContain('{ timeoutMs: 15000 }');
    expect(
      readFileSync('services/host/src/models/model-service.ts', 'utf8'),
    ).toContain('timeoutMs: 15000 + limits.timeoutMs');
  });
});

function sse(api: ModelConfig['api']) {
  if (api === 'openai-completions') {
    const frame = (value: object) =>
      'data: ' +
      JSON.stringify({
        id: 'timeout-fixture',
        object: 'chat.completion.chunk',
        created: 1,
        model: 'timeout-model',
        ...value,
      }) +
      '\n\n';
    return (
      frame({
        choices: [
          {
            index: 0,
            delta: { role: 'assistant', content: 'done' },
            finish_reason: null,
          },
        ],
      }) +
      frame({ choices: [{ index: 0, delta: {}, finish_reason: 'stop' }] }) +
      frame({
        choices: [],
        usage: { prompt_tokens: 16, completion_tokens: 2, total_tokens: 18 },
      }) +
      'data: [DONE]\n\n'
    );
  }
  const frame = (type: string, value: object) =>
    'event: ' + type + '\ndata: ' + JSON.stringify({ type, ...value }) + '\n\n';
  return (
    frame('message_start', {
      message: {
        id: 'timeout-fixture',
        type: 'message',
        role: 'assistant',
        model: 'timeout-model',
        content: [],
        stop_reason: null,
        stop_sequence: null,
        usage: { input_tokens: 16, output_tokens: 0 },
      },
    }) +
    frame('content_block_start', {
      index: 0,
      content_block: { type: 'text', text: '' },
    }) +
    frame('content_block_delta', {
      index: 0,
      delta: { type: 'text_delta', text: 'done' },
    }) +
    frame('content_block_stop', { index: 0 }) +
    frame('message_delta', {
      delta: { stop_reason: 'end_turn', stop_sequence: null },
      usage: { output_tokens: 2 },
    }) +
    frame('message_stop', {})
  );
}
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});
describe('actual pinned SDK with fake fetch and virtual timer, not native timing or provider evidence', () => {
  async function execute(
    api: ModelConfig['api'],
    advance: number,
    timeoutMs?: number,
    cancel = false,
    absoluteAfterMs?: number,
  ) {
    const cwd = mkdtempSync(join(tmpdir(), 'pov-timeout45 '));
    const phases: string[] = [];
    let advanced = false;
    const controller = new AbortController();
    const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(
      async () =>
        new Response(sse(api), {
          status: 200,
          headers: { 'content-type': 'text/event-stream' },
        }),
    );
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    const limits: ModelLimits = {
      maxRequests: 1,
      maxOutputTokens: 16,
      maxTotalTokens: 4096,
      ...(timeoutMs === undefined ? {} : { timeoutMs }),
    };
    let result: Awaited<ReturnType<typeof runModelSession>> | undefined;
    let error: unknown;
    try {
      try {
        result = await runModelSession(
          {
            config: {
              provider: 'timeout-fixture',
              model: 'timeout-model',
              api,
              baseUrl: 'https://timeout.invalid',
              contextWindow: 32768,
            },
            apiKey: 'pov-synthetic-timeout45-only',
            limits,
          },
          {
            cwd,
            signal: controller.signal,
            ...(absoluteAfterMs === undefined
              ? {}
              : { deadlineAtMs: Date.now() + absoluteAfterMs }),
            onDiagnostic: (phase) => {
              phases.push(phase.phase);
              if (phase.phase === 'session-ready' && !advanced) {
                advanced = true;
                if (cancel) controller.abort();
                else vi.advanceTimersByTime(advance);
              }
            },
          },
        );
      } catch (e) {
        error = e;
      }
      return {
        result,
        error,
        phases,
        advanced,
        requests: fetch.mock.calls.length,
      };
    } finally {
      vi.useRealTimers();
      rmSync(cwd, { recursive: true, force: true });
    }
  }
  for (const api of ['openai-completions', 'anthropic-messages'] as const) {
    it.each([16000, 44999])(
      `${api} permits an active session at virtual %sms without firing the old15s deadline`,
      async (elapsed) => {
        const r = await execute(api, elapsed);
        expect(r.advanced).toBe(true);
        expect(r.error).toBeUndefined();
        expect(r.result?.status).toBe('completed');
        expect(r.requests).toBe(1);
        expect(r.phases).not.toContain('relative-deadline');
      },
    );
    it(`${api} aborts at45s before any fetch`, async () => {
      const r = await execute(api, 45000);
      expect(r.advanced).toBe(true);
      expect(r.error).toMatchObject({ code: 'MODEL_TIMEOUT' });
      expect(r.result).toBeUndefined();
      expect(r.requests).toBe(0);
      expect(r.phases).toContain('relative-deadline');
    });
    it(`${api} honors explicit shorter deadline instead of always waiting45s`, async () => {
      const r = await execute(api, 100, 100);
      expect(r.advanced).toBe(true);
      expect(r.error).toMatchObject({ code: 'MODEL_TIMEOUT' });
      expect(r.requests).toBe(0);
    });
    it(`${api} preserves the earlier absolute authorization deadline at equality`, async () => {
      const r = await execute(api, 100, undefined, false, 100);
      expect(r.advanced).toBe(true);
      expect(r.error).toMatchObject({ code: 'MODEL_DEADLINE_EXCEEDED' });
      expect(r.requests).toBe(0);
      expect(r.phases).toContain('absolute-deadline');
    });
    it(`${api} preserves cancellation before dispatch with45s default`, async () => {
      const r = await execute(api, 0, undefined, true);
      expect(r.advanced).toBe(true);
      expect(r.error).toMatchObject({ code: 'MODEL_CANCELLED' });
      expect(r.requests).toBe(0);
    });
  }
});
