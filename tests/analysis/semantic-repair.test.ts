import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { collectorWrapper } from './collector-wrapper.js';
import {
  source,
  candidate,
  receipt,
  modelConfig,
} from './accounted-model-fixtures.js';
import { AnalysisOrchestrator } from '../../services/host/src/analysis/orchestrator.js';
import { validateAnalysisCandidate } from '../../services/host/src/analysis/validator.js';
import { buildAnalysisContext } from '../../services/host/src/analysis/context-builder.js';

const clean: string[] = [];
afterEach(async () => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  while (clean.length)
    await rm(clean.pop()!, { recursive: true, force: true, maxRetries: 0 });
});
const dir = () => {
  const p = mkdtempSync(join(tmpdir(), 'pov-attempt-wx-'));
  clean.push(p);
  return p;
};
const prefix = (i: number) => `cases/owned/attempts/${i}`;
const artifact = (i: number, n: string) => `${prefix(i)}/${n}.json`;
const phase = (sequence = 1, origin = 'host') => ({
  schemaVersion: 1,
  origin,
  sequence,
  elapsedMs: sequence - 1,
  phase:
    sequence === 64
      ? 'trace-truncated'
      : origin === 'host'
        ? 'host-start'
        : 'run-start',
  requestIndex: 0,
});
const phases = (n: number) =>
  Array.from({ length: n }, (_, i) =>
    phase((i % 64) + 1, i < 64 ? 'host' : 'worker'),
  );
function response(bad = false) {
  const c = candidate();
  if (bad) c.sections[0]!.claims[0]!.state = 'not_reported';
  return { candidate: c, receipt: receipt() };
}
function policy(w: any, extra: any = {}) {
  return {
    ...w.budget(
      { limits: { maxOutputTokens: 2048 } },
      {
        maxRequests: 8,
        maxTotalTokens: 65536,
        maxCostUsd: 0.1,
      },
      Date.now() + 60000,
    ),
    ...extra,
  };
}
function runtime(values: any[], options: any = {}) {
  const calls: any[] = [];
  const model = {
    async analyzeCandidate(input: any, opts: any) {
      calls.push({ input, opts });
      const value = values[calls.length - 1] ?? response();
      opts.onDiagnostic(phase());
      opts.onEvent({ type: 'model-start', sequence: 1 });
      options.onCall?.(calls.length, opts);
      if (value instanceof Error) throw value;
      return value;
    },
  };
  const w = collectorWrapper(model, options);
  return {
    ...w,
    calls,
    run: (extra: any = {}, execution: any = {}) =>
      new AnalysisOrchestrator(w.wrapped).run(
        {
          source: source(),
          config: modelConfig,
          credentialMode: 'memory',
          budget: policy(w, extra),
        },
        execution,
      ),
  };
}
describe('approved collector policy and immutable attempt attribution', () => {
  it('uses the actual collector budget with two attempts and unchanged remaining caps', () => {
    const w = collectorWrapper({});
    expect(policy(w)).toEqual({
      maxAttempts: 2,
      maxToolCalls: 16,
      maxRequests: 4,
      maxOutputTokens: 2048,
      maxTotalTokens: 65536,
      maxCostUsd: 0.1,
      timeoutMs: 45000,
    });
    const now = Date.now();
    vi.spyOn(Date, 'now').mockReturnValue(now);
    expect(
      w.budget(
        { limits: { maxOutputTokens: 128 } },
        { maxRequests: 3, maxTotalTokens: 100, maxCostUsd: 0.01 },
        now + 900,
      ),
    ).toEqual({
      maxAttempts: 2,
      maxToolCalls: 16,
      maxRequests: 3,
      maxOutputTokens: 128,
      maxTotalTokens: 100,
      maxCostUsd: 0.01,
      timeoutMs: 900,
    });
  });
  it('preserves two actual wx snapshots, responses and receipts without rewriting the first', async () => {
    const directory = dir(),
      first = response(true),
      second = response(),
      w = runtime([first, second], { directory });
    expect(await w.wrapped.analyzeCandidate({}, {})).toBe(first);
    const firstFile = join(directory, artifact(1, 'candidate-diagnostics'));
    expect(existsSync(firstFile)).toBe(true);
    const firstBytes = readFileSync(firstFile);
    const firstReceipt = join(directory, artifact(1, 'model-receipt'));
    const receiptBytes = readFileSync(firstReceipt);
    expect(JSON.parse(receiptBytes.toString())).toEqual(first.receipt);
    expect(await w.wrapped.analyzeCandidate({}, {})).toBe(second);
    expect(readFileSync(firstFile)).toEqual(firstBytes);
    expect(readFileSync(firstReceipt)).toEqual(receiptBytes);
    expect(w.receipts).toEqual([first.receipt, second.receipt]);
    expect(w.traces).toHaveLength(2);
    expect(w.saved.size).toBe(12);
    for (const i of [1, 2])
      for (const name of [
        'attempt-diagnostics',
        'phase-diagnostics',
        'candidate-diagnostics',
        'candidate-numeric-diagnostics',
        'candidate-classification-reasons',
        'model-receipt',
      ])
        expect(existsSync(join(directory, artifact(i, name)))).toBe(true);
    expect(
      [...w.saved.keys()].every(
        (p) => p.startsWith(prefix(1) + '/') || p.startsWith(prefix(2) + '/'),
      ),
    ).toBe(true);
  });
  it('refuses a third invocation before calling the model or writing another directory', async () => {
    const w = runtime([response(), response(), response()]);
    await w.wrapped.analyzeCandidate({ attempt: 77, path: '../escape' }, {});
    await w.wrapped.analyzeCandidate({}, {});
    await expect(w.wrapped.analyzeCandidate({}, {})).rejects.toMatchObject({
      code: 'B09_EVAL_ATTEMPT_LIMIT',
    });
    expect(w.calls).toHaveLength(2);
    expect(w.receipts).toHaveLength(2);
    expect(w.saved.size).toBe(12);
  });
  it('keeps original activity rejection ahead of the third-attempt guard', async () => {
    const error = Object.assign(Error('expired'), {
      code: 'B09_ANALYSIS_AUTH_EXPIRED',
    });
    let expired = false;
    const w = runtime([response(), response()], {
      active: () => {
        if (expired) throw error;
      },
    });
    await w.wrapped.analyzeCandidate({}, {});
    await w.wrapped.analyzeCandidate({}, {});
    expired = true;
    await expect(w.wrapped.analyzeCandidate({}, {})).rejects.toBe(error);
    expect(w.calls).toHaveLength(2);
  });
  it('keeps two independent host/worker phase sequences, not a merged monotonic origin', async () => {
    const w = runtime([response(), response()], {
      onCall: (_: number, o: any) => o.onDiagnostic(phase(1, 'worker')),
    });
    await w.wrapped.analyzeCandidate({}, {});
    await w.wrapped.analyzeCandidate({}, {});
    for (const i of [1, 2])
      expect(w.saved.get(artifact(i, 'phase-diagnostics'))).toMatchObject({
        phasesRejected: 0,
        phasesTruncated: false,
        phases: [phase(), phase(1, 'worker')],
        separateMonotonicOrigins: true,
      });
  });
  it('ignores callbacks retained after their owning attempt has closed', async () => {
    let old: any;
    const w = runtime([response(), response()], {
      onCall: (i: number, o: any) => {
        if (i === 1) old = o;
        else {
          old.onDiagnostic(phase(2));
          old.onEvent({
            type: 'text-delta',
            sequence: 2,
            text: 'PRIVATE_LATE_MARKER',
          });
        }
      },
    });
    await w.wrapped.analyzeCandidate({}, {});
    await w.wrapped.analyzeCandidate({}, {});
    expect(w.traces[0]).toHaveLength(1);
    expect(w.saved.get(artifact(2, 'phase-diagnostics')).phases).toEqual([
      phase(),
    ]);
    expect(JSON.stringify([...w.saved])).not.toContain('PRIVATE_LATE_MARKER');
  });
  it.each([
    'MODEL_NETWORK_ERROR',
    'MODEL_CANCELLED',
    'MODEL_OUTPUT_LIMIT',
    'MODEL_DEADLINE_EXCEEDED',
  ])(
    'clears every local observer on a second pre-candidate %s while retaining first files',
    async (code) => {
      const error = Object.assign(Error('PRIVATE_ERROR'), { code }),
        first = response();
      first.candidate.sections[0]!.claims[0]!.state = 'unknown';
      const w = runtime([first, error]);
      await w.wrapped.analyzeCandidate({}, {});
      const saved = JSON.stringify([...w.saved]);
      await expect(w.wrapped.analyzeCandidate({}, {})).rejects.toBe(error);
      for (const name of [
        'candidate-diagnostics',
        'candidate-numeric-diagnostics',
        'candidate-classification-reasons',
      ])
        expect(w.saved.get(artifact(2, name))).toBeNull();
      expect(w.saved.get(artifact(1, 'candidate-diagnostics')).issueCount).toBe(
        1,
      );
      expect(w.receipts).toEqual([first.receipt]);
      expect(
        JSON.stringify(
          [...w.saved].filter(([p]) => p.startsWith(prefix(1) + '/')),
        ),
      ).toBe(saved);
      expect(w.saved.get(artifact(2, 'attempt-diagnostics'))[0].code).toBe(
        code,
      );
      expect(JSON.stringify([...w.saved])).not.toContain('PRIVATE_ERROR');
    },
  );
  it('rejects post-response expiry before receipt capture or inspection on the second attempt', async () => {
    let n = 0;
    const error = Object.assign(Error('deadline'), {
      code: 'B09_ANALYSIS_AUTH_EXPIRED',
    });
    const w = runtime([response(), response()], {
      active: () => {
        if (++n === 4) throw error;
      },
    });
    await w.wrapped.analyzeCandidate({}, {});
    await expect(w.wrapped.analyzeCandidate({}, {})).rejects.toBe(error);
    expect(w.receipts).toHaveLength(1);
    expect(w.saved.get(artifact(2, 'candidate-diagnostics'))).toBeNull();
  });
});
describe('same case phase capture budget across both attempts', () => {
  it.each([0, 1, 63, 64, 100, 127, 128])(
    'first attempt %i events leaves only the original128 total slots',
    async (n) => {
      let i = 0;
      const a = response();
      const w = collectorWrapper({
        async analyzeCandidate(_: any, o: any) {
          for (const event of phases(++i === 1 ? n : 64)) o.onDiagnostic(event);
          return a;
        },
      });
      await w.wrapped.analyzeCandidate({}, {});
      await w.wrapped.analyzeCandidate({}, {});
      const x = w.saved.get(artifact(1, 'phase-diagnostics')),
        y = w.saved.get(artifact(2, 'phase-diagnostics'));
      expect(x.phases).toHaveLength(n);
      expect(y.phases).toHaveLength(Math.min(64, 128 - n));
      expect(x.phases.length + y.phases.length).toBeLessThanOrEqual(128);
      expect(x.phasesRejected + y.phasesRejected).toBe(0);
      expect(y.phasesTruncated).toBe(
        64 > 128 - n ||
          y.phases.some((p: any) => p.phase === 'trace-truncated'),
      );
    },
  );
  it('discloses truncation on both failure and phase artifacts after the case cap is exhausted', async () => {
    let i = 0;
    const error = Object.assign(Error('private'), {
      code: 'MODEL_NETWORK_ERROR',
    });
    const w = collectorWrapper({
      async analyzeCandidate(_: any, o: any) {
        if (++i === 1) {
          for (const e of phases(128)) o.onDiagnostic(e);
          return response();
        }
        o.onDiagnostic(phase());
        throw error;
      },
    });
    await w.wrapped.analyzeCandidate({}, {});
    await expect(w.wrapped.analyzeCandidate({}, {})).rejects.toBe(error);
    expect(w.saved.get(artifact(2, 'phase-diagnostics'))).toMatchObject({
      phases: [],
      phasesTruncated: true,
    });
    expect(w.saved.get(artifact(2, 'attempt-diagnostics'))[0]).toMatchObject({
      phases: [],
      phasesTruncated: true,
    });
  });
  it('continues rejecting getters, extra content and out-of-order phases without leaking text', async () => {
    let reads = 0;
    const bad = Object.defineProperty({}, 'origin', {
      get() {
        reads++;
        return 'PRIVATE_MARKER';
      },
    });
    const w = collectorWrapper({
      async analyzeCandidate(_: any, o: any) {
        o.onDiagnostic(bad);
        o.onDiagnostic({ ...phase(), raw: 'PRIVATE_MARKER' });
        o.onDiagnostic(phase(2));
        o.onDiagnostic(phase(1));
        return response();
      },
    });
    await w.wrapped.analyzeCandidate({}, {});
    expect(reads).toBe(0);
    expect(w.saved.get(artifact(1, 'phase-diagnostics'))).toMatchObject({
      phases: [phase(2)],
      phasesRejected: 3,
    });
    expect(JSON.stringify([...w.saved])).not.toContain('PRIVATE_MARKER');
  });
});
describe('first error and immutable required evidence', () => {
  for (const name of [
    'attempt-diagnostics',
    'phase-diagnostics',
    'candidate-diagnostics',
    'candidate-numeric-diagnostics',
  ])
    it(`preserves model cancellation if required ${name} write also fails`, async () => {
      const original = Object.assign(Error('PRIVATE_FIRST'), {
          code: 'MODEL_CANCELLED',
        }),
        io = Object.assign(Error('PRIVATE_IO'), { code: 'EACCES' });
      const w = runtime([original], {
        sink: (p: string) => {
          if (p.endsWith('/' + name + '.json')) throw io;
        },
      });
      await expect(w.wrapped.analyzeCandidate({}, {})).rejects.toBe(original);
      expect(w.calls).toHaveLength(1);
    });
  it('a required save failure after a response prevents repair, never overwrites or hides evidence failure', async () => {
    const io = Object.assign(Error('private IO'), { code: 'EEXIST' });
    const w = runtime([response(true), response()], {
      sink: (p: string) => {
        if (p === artifact(1, 'attempt-diagnostics')) throw io;
      },
    });
    const out = await w.run();
    expect(out.result.status).toBe('partial');
    expect(w.calls).toHaveLength(1);
    expect(out.result.failureCodes).toContain('EEXIST');
  });
  it.each([false, true])(
    'optional classification writer rejection still does not replace outcome: failed=%s',
    async (failed) => {
      const error = Object.assign(Error('original'), {
          code: 'MODEL_NETWORK_ERROR',
        }),
        r = response();
      const w = runtime([failed ? error : r], {
        sink: (p: string) => {
          if (p.endsWith('/candidate-classification-reasons.json'))
            throw Error('PRIVATE_IO');
        },
      });
      if (failed)
        await expect(w.wrapped.analyzeCandidate({}, {})).rejects.toBe(error);
      else expect(await w.wrapped.analyzeCandidate({}, {})).toBe(r);
      expect(w.calls).toHaveLength(1);
    },
  );
});
describe('actual collector wrapper through existing bounded Host orchestrator, only fake model responses', () => {
  it('repairs unsupported not_reported using the original known facts, with reduced balances and one deadline', async () => {
    const bad = response(true),
      good = response(),
      before = JSON.stringify([bad, good]),
      w = runtime([bad, good], { directory: dir() });
    expect(
      validateAnalysisCandidate(
        bad.candidate,
        buildAnalysisContext(source(), modelConfig),
      ).codes,
    ).toEqual(['ANALYSIS_NOT_REPORTED_UNSUPPORTED']);
    const out = await w.run();
    expect(out.result.status).toBe('completed');
    expect(w.calls).toHaveLength(2);
    expect(out.result.attempts.map((a: any) => a.accepted)).toEqual([
      false,
      true,
    ]);
    expect(out.result.sections[0].claims[0].state).toBe('reported');
    expect(w.calls[1].input.analysis.prompt).toContain(
      'ANALYSIS_NOT_REPORTED_UNSUPPORTED',
    );
    expect(w.calls[1].opts.deadlineAtMs).toBe(w.calls[0].opts.deadlineAtMs);
    expect(w.calls[1].input.limits).toMatchObject({
      maxRequests: 2,
      maxOutputTokens: 2048,
      maxTotalTokens: 65436,
      maxToolCalls: 15,
    });
    expect(w.calls[1].input.limits.maxCostUsd).toBeLessThan(
      w.calls[0].input.limits.maxCostUsd,
    );
    expect(w.receipts).toEqual([bad.receipt, good.receipt]);
    expect(JSON.stringify([bad, good])).toBe(before);
  });
  it('second invalid candidate stops as partial with both failed attempts intact', async () => {
    const w = runtime([response(true), response(true), response()]),
      out = await w.run();
    expect(out.result.status).toBe('partial');
    expect(w.calls).toHaveLength(2);
    expect(out.result.attempts.map((a: any) => a.accepted)).toEqual([
      false,
      false,
    ]);
    expect(out.result.failureCodes).toContain(
      'ANALYSIS_NOT_REPORTED_UNSUPPORTED',
    );
    expect(w.saved.size).toBe(12);
  });
  it('a first valid candidate finishes without gratuitous repair', async () => {
    const w = runtime([response(), response()]),
      out = await w.run();
    expect(out.result.status).toBe('completed');
    expect(w.calls).toHaveLength(1);
  });
  it('accepts a legal partial with a separate unknown field without hiding known facts or forcing repair', async () => {
    const r = response();
    r.candidate.sections[0]!.claims.push({
      state: 'unknown',
      nature: 'reported_fact',
      text: null,
      numbers: [],
      evidence: [],
      missingEvidenceReason: 'analysis_not_established',
    });
    expect(
      validateAnalysisCandidate(
        r.candidate,
        buildAnalysisContext(source(), modelConfig),
      ).ok,
    ).toBe(true);
    const w = runtime([r, response()]),
      out = await w.run();
    expect(out.result.status).toBe('partial');
    expect(out.result.attempts[0]!.accepted).toBe(true);
    expect(out.result.sections[0]!.claims.map((c: any) => c.state)).toEqual([
      'reported',
      'unknown',
    ]);
    expect(w.calls).toHaveLength(1);
    expect(out.result.failureCodes).toEqual([]);
  });
  it('keeps the first settled receipt and first rejection when the only repair call fails', async () => {
    const first = response(true),
      error = Object.assign(Error('private'), { code: 'MODEL_NETWORK_ERROR' });
    const w = runtime([first, error, response()]),
      out = await w.run();
    expect(out.result.status).toBe('partial');
    expect(out.result.attempts[0]!.accepted).toBe(false);
    expect(out.result.failureCodes).toContain('MODEL_NETWORK_ERROR');
    expect(w.calls).toHaveLength(2);
    expect(w.receipts).toEqual([first.receipt]);
    expect(w.saved.get(artifact(1, 'attempt-diagnostics'))).toEqual([]);
    expect(w.saved.get(artifact(2, 'attempt-diagnostics'))[0].code).toBe(
      'MODEL_NETWORK_ERROR',
    );
    expect(w.saved.get(artifact(2, 'candidate-diagnostics'))).toBeNull();
    expect(w.saved.get(artifact(1, 'model-receipt'))).toEqual(first.receipt);
    expect(w.saved.has(artifact(2, 'model-receipt'))).toBe(false);
  });
  it.each([
    'MODEL_NETWORK_ERROR',
    'MODEL_TOOL_FAILED',
    'MODEL_OUTPUT_LIMIT',
    'MODEL_BUDGET_LIMIT',
  ])('does not retry %s as semantic repair', async (code) => {
    const w = runtime([Object.assign(Error('private'), { code }), response()]),
      out = await w.run();
    expect(w.calls).toHaveLength(1);
    expect(out.result.status).toBe('partial');
    expect(out.result.failureCodes).toContain(code);
  });
  it.each([
    'usage',
    'cost',
    'unsettled',
    'requests',
    'tokens',
    'tools',
    'cost-cap',
  ])('no second attempt after unknown or exhausted %s', async (kind) => {
    const r: any = response(true);
    if (kind === 'usage') r.receipt.usage = null;
    if (kind === 'cost') r.receipt.estimatedCostUsd = null;
    if (kind === 'unsettled') r.receipt.settled = false;
    if (kind === 'requests') r.receipt.modelRequests = 4;
    if (kind === 'tokens')
      r.receipt.usage = {
        input: 65526,
        output: 10,
        cacheRead: 0,
        cacheWrite: 0,
        totalTokens: 65536,
      };
    if (kind === 'tools') r.receipt.toolCalls = 16;
    if (kind === 'cost-cap') r.receipt.estimatedCostUsd = 0.1;
    const w = runtime([r, response()]),
      out = await w.run();
    expect(out.result.status).toBe('partial');
    expect(w.calls).toHaveLength(1);
  });
  it('cancellation does not allow a repair call', async () => {
    const c = new AbortController(),
      w = runtime([response(true), response()], { onCall: () => c.abort() });
    await expect(w.run({}, { signal: c.signal })).rejects.toMatchObject({
      code: 'ANALYSIS_CANCELLED',
    });
    expect(w.calls).toHaveLength(1);
  });
  it.each(['relative', 'absolute'])(
    'equality at the %s deadline stops before a second call',
    async (kind) => {
      let now = Date.now();
      vi.spyOn(Date, 'now').mockImplementation(() => now);
      const deadline = now + 1000;
      const w = runtime([response(true), response()], {
        onCall: () => {
          now += kind === 'relative' ? 45000 : 1000;
        },
      });
      await expect(
        w.run({}, kind === 'absolute' ? { deadlineAtMs: deadline } : {}),
      ).rejects.toMatchObject({
        code:
          kind === 'relative' ? 'ANALYSIS_TIMEOUT' : 'MODEL_DEADLINE_EXCEEDED',
      });
      expect(w.calls).toHaveLength(1);
    },
  );
});
