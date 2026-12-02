import { afterEach, describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as collector from '../../tools/b09-analysis-check.mjs';
import { validateAnalysisEvaluationReport } from '../../tools/verify-b09.mjs';
import { normalizeModelPhaseDiagnostic } from '../../packages/contracts/src/model-security.mjs';
import { portablePath } from '../../tools/runtime-common.mjs';
import {
  receipt,
  modelConfig,
  legacyTrace,
  legacyDelta,
} from './accounted-model-fixtures.js';
import { AnalysisBudget } from '../../services/host/src/analysis/budget.js';
import { validateModelConfig } from '../../packages/contracts/src/model-security.mjs';
import {
  validateAttemptAccounting,
  projectAttemptAccounting,
  attemptReceiptFingerprint,
} from '../../services/host/src/analysis/attempt-ledger.js';

// Call the complete imported PRODUCTION function, never AST-transform/eval it.
// Explicit unit I/O doubles remain FS/provenance/runtime/module loading and
// readback, not SDK/SQLite/provider/billing evidence. Injected execution is
// marked mock=true by the production entry and is rejected by live admission.
const hash = (v: string | Uint8Array) =>
  createHash('sha256').update(v).digest('hex');
const error = (code: string) =>
  Object.assign(Error('private-canary-do-not-log'), { code });
type Step = {
  error?: string;
  patch?: Record<string, unknown>;
  expire?: boolean;
  events?: ReturnType<typeof legacyTrace>;
};
type Plan = {
  steps: Step[];
  comparison?: boolean;
  status?: 'completed' | 'partial';
  modelCloseError?: unknown;
  libraryCloseError?: unknown;
};
const ids = ['conference-review', 'letter-experiment'];
const path = (caseIndex: number, attempt: number, file: string) =>
  `cases/${ids[caseIndex]}/attempts/${attempt}/${file}.json`;
async function evaluate(
  plans: Plan[],
  failWrite?: string,
  faults: { projectionError?: unknown } = {},
) {
  const root = resolve('unit-collector-root'),
    output = join(root, 'owned-output');
  const files = new Map<string, Buffer>(),
    results = new Map<string, any>();
  const calls: { caseId: string; step: number; options: any }[] = [];
  const caught: string[] = [],
    closed: string[] = [],
    imports: string[] = [];
  const writes: string[] = [],
    budgets: any[] = [];
  const parsed = (p: string) =>
    files.has(join(output, p))
      ? JSON.parse(files.get(join(output, p))!.toString())
      : undefined;
  const auth = {
    config: modelConfig,
    expiresAt: new Date(Date.now() + 1800000).toISOString(),
    limits: {
      timeoutMs: 60000,
      maxRequests: 8,
      maxOutputTokens: 2048,
      maxTotalTokens: 65536,
      maxCostUsd: 0.1,
    },
  };
  const dataset = {
    sha256: 'b'.repeat(64),
    annotation: {
      id: 'b09-synthetic-annotations-v2',
      cases: ids.map((id) => ({ id, expected: {}, publisherFixture: {} })),
    },
    manifest: {
      files: Object.fromEntries(
        ids.map((id) => [id + '.pdf', { sha256: 'c'.repeat(64) }]),
      ),
    },
  };
  const library = (name: string) => ({
    id: basename(name),
    listDocumentVersions: () => [
      { id: 'doc', paperId: 'paper', pdfSha256: 'c'.repeat(64) },
    ],
    transaction: (action: any) => action({ putBibliographicRecord: () => {} }),
    close: () => {
      closed.push('library:' + basename(name));
      const plan = plans[ids.indexOf(basename(name))]!;
      if (Object.hasOwn(plan, 'libraryCloseError'))
        throw plan.libraryCloseError;
    },
  });
  class FakeModel {
    index = 0;
    constructor(readonly lib: any) {}
    async analyzeCandidate(_input: any, options: any) {
      const plan = plans[ids.indexOf(this.lib.id)]!;
      const step = plan.steps[this.index]!;
      calls.push({ caseId: this.lib.id, step: ++this.index, options });
      for (const event of step.events ?? (step.error ? [] : legacyTrace()))
        options.onEvent?.(event);
      if (step.error) throw error(step.error);
      if (step.expire)
        vi.spyOn(Date, 'now').mockReturnValue(Date.parse(auth.expiresAt));
      return { candidate: {}, receipt: receipt(step.patch as any) };
    }
    async close() {
      closed.push('model:' + this.lib.id);
      const plan = plans[ids.indexOf(this.lib.id)]!;
      if (Object.hasOwn(plan, 'modelCloseError')) throw plan.modelCloseError;
    }
  }
  class FakeAnalysis {
    constructor(
      readonly lib: any,
      readonly wrapped: any,
    ) {}
    async run(input: any, options: any) {
      budgets.push(input.budget);
      const plan = plans[ids.indexOf(this.lib.id)]!;
      let failed = false;
      const budget = new AnalysisBudget(input.budget, options.signal);
      budget.bindAccounting(
        {
          parentRunId: this.lib.id + '-run',
          paperId: 'paper',
          documentVersionId: 'doc',
          parseArtifactId: 'parse',
          pdfSha256: 'c'.repeat(64),
          provider: input.config.provider,
          model: input.config.model,
          api: input.config.api,
          receiptConfigSha256: hash(
            JSON.stringify(validateModelConfig(input.config)),
          ),
        },
        options.deadlineAtMs,
      );
      for (const [index] of plan.steps.entries()) {
        let charged = false;
        try {
          // Deliberate unit-only third-call probe still exercises the production
          // wrapper guard; it never creates a third Host grant or model call.
          if (index >= input.budget.maxAttempts)
            await this.wrapped.analyzeCandidate({}, options);
          budget.begin();
          const response = await this.wrapped.analyzeCandidate(
            {},
            {
              ...options,
              onReceipt: (r: any) => {
                budget.finish(r);
                charged = true;
              },
              onDiagnostic: (e: unknown) => budget.observePhase(e),
            },
          );
          budget.receivedCandidate();
          if (!charged) budget.finish(response.receipt);
          if (!budget.usageKnown) break;
          budget.recordValidation(index === plan.steps.length - 1, [
            'ANALYSIS_CONDITION_MISMATCH',
          ]);
        } catch (e) {
          caught.push((e as any).code);
          if (!charged) budget.fail((e as any).code);
          budget.noteFailure((e as any).code);
          failed = true;
          break;
        } finally {
          options.onAttemptAccounting?.(budget.accountingSnapshot());
        }
      }
      const result = {
        analysisRunId: this.lib.id + '-run',
        parseArtifactId: 'parse',
        status: failed ? 'partial' : (plan.status ?? 'completed'),
        comparisonPassed: plan.comparison ?? !failed,
      };
      results.set(this.lib.id, result);
      return { result };
    }
  }
  const modules: Record<string, any> = {
    '/storage/database.js': {
      openLibrary: async (name: string) => library(name),
    },
    '/import/import-service.js': {
      ImportService: class {
        async importFile() {
          return { paperId: 'paper' };
        }
      },
    },
    '/parsing/parser-service.js': {
      ParserService: class {
        async parse() {}
      },
    },
    '/models/model-service.js': { ModelService: FakeModel },
    '/analysis/service.js': { AnalysisService: FakeAnalysis },
    '/analysis/attempt-ledger.js': {
      validateAttemptAccounting,
      projectAttemptAccounting: (values: unknown[]) => {
        if (Object.hasOwn(faults, 'projectionError'))
          throw faults.projectionError;
        return projectAttemptAccounting(values);
      },
      attemptReceiptFingerprint,
    },
    '/analysis/validator.js': {
      diagnoseAnalysisCandidateRules: () => null,
      diagnoseAnalysisCandidateNumbers: () => null,
    },
    '/analysis/classification.js': {
      normalizeAnalysisLabel: () => null,
      analysisClassificationRules: () => ({}),
    },
    'node:crypto': { randomUUID: () => 'unit-id' },
  };
  const deps: Record<string, any> = {
    loadModule: async (value: URL | string) => {
      const url = String(value);
      imports.push(url);
      const key = Object.keys(modules).find((k) => url.endsWith(k));
      if (!key) throw Error('UNIT_MODULE_NOT_ALLOWED');
      return modules[key];
    },
    projectRoot: root,
    resolve,
    join,
    dirname,
    pathToFileURL,
    portablePath,
    readFileSync: (p: string) => files.get(p) ?? Buffer.from('{}'),
    existsSync: (p: string) => files.has(p),
    mkdirSync: () => {},
    writeFileSync: (p: string, data: string | Uint8Array, options: any) => {
      expect(options.flag).toBe('wx');
      const rel = relative(output, p).split('\\').join('/');
      writes.push(rel);
      if (rel === failWrite) throw error('EACCES');
      if (files.has(p)) throw error('EEXIST');
      files.set(p, Buffer.from(data));
    },
    sourceFingerprint: async () => ({ fingerprint: 'a'.repeat(64) }),
    analysisDatasetIdentity: () => dataset,
    validateAnalysisAuthorization: () => auth,
    verifyBuildReceipt: async () => ({}),
    process: { version: 'v24.22.2', execPath: 'unit-node-not-an-executable' },
    shaFile: async (p: string) =>
      p === 'unit-node-not-an-executable'
        ? '1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9'
        : hash(files.get(p) ?? Buffer.from('unit')),
    filesBelow: () =>
      [...files.keys()]
        .map((p) => relative(output, p).split('\\').join('/'))
        .sort(),
    sha: hash,
    fail: (code: string) => {
      throw collector.analysisEvalError(code);
    },
    analysisEvalError: collector.analysisEvalError,
    captureModelFailureDiagnostic: collector.captureModelFailureDiagnostic,
    normalizeModelPhaseDiagnostic,
    diagnoseClassificationReasons: () => null,
    saveClassificationReasonDiagnostic:
      collector.saveClassificationReasonDiagnostic,
    compareAnalysisAnnotation: (r: any) => ({
      passed: r.comparisonPassed,
      codes: r.comparisonPassed ? [] : ['EXPECTED_CLASSIFICATION'],
    }),
    readbackCode: 'unit-readback-not-executed',
    spawnSync: (_exe: string, args: string[]) => {
      const r = results.get(basename(args[2]!));
      return {
        status: 0,
        stdout: JSON.stringify({
          analysisRunId: r.analysisRunId,
          resultSha256: hash(JSON.stringify(r)),
          integrity: 'ok',
          foreignKeyViolations: 0,
          allAI: true,
          revisionCount: 7,
        }),
        stderr: '',
      };
    },
  };
  let thrown: any;
  try {
    await collector.runAnalysisEvaluation(
      { root, authorizationPath: join(root, 'unit-auth'), output },
      deps,
    );
  } catch (e) {
    thrown = e;
  }
  return {
    report: parsed('report.json'),
    failure: parsed('failure.json'),
    thrown,
    parsed,
    files,
    calls,
    caught,
    closed,
    imports,
    writes,
    budgets,
  };
}
afterEach(() => vi.restoreAllMocks());
const good: Plan = { steps: [{}] };

describe('whole production collector accounting with explicit unit-only I/O boundaries', () => {
  it('cannot promote an injected unit execution into provider-live evidence', async () => {
    const x = await evaluate([good, good]);
    expect(x.thrown).toBeUndefined();
    expect(x.report.mock).toBe(true);
    expect(() => validateAnalysisEvaluationReport(x.report, {})).toThrowError(
      'B09_EVAL_REPORT_INVALID',
    );
  });
  it('allows complete single-attempt accounting without adding a completed-only gate', async () => {
    const x = await evaluate([{ steps: [{}], status: 'partial' }, good]);
    expect(x.thrown).toBeUndefined();
    expect(x.report.status).toBe('passed');
    expect(x.report.totalsKnown).toBe(true);
    expect(x.report.totals).toEqual({
      requests: 4,
      tokens: 200,
      costUsd: 0.0002,
    });
    expect(x.imports).toHaveLength(9);
    expect(x.closed).toEqual([
      'model:' + ids[0],
      'library:' + ids[0],
      'model:' + ids[1],
      'library:' + ids[1],
    ]);
    expect(x.budgets[0]).toMatchObject({
      maxAttempts: 2,
      maxRequests: 4,
      maxToolCalls: 16,
      maxOutputTokens: 2048,
      timeoutMs: expect.any(Number),
    });
    expect(x.budgets.every((b) => b.timeoutMs <= 45000)).toBe(true);
  });
  it.each([128, 129, 1024])(
    'R19-01: v1 keeps the %i event proof through model-settled with no content',
    async (length) => {
      const x = await evaluate([
        { steps: [{ events: legacyTrace(length) }] },
        good,
      ]);
      expect(x.thrown).toBeUndefined();
      expect(x.report.status).toBe('passed');
      const [trace] = x.parsed('cases/' + ids[0] + '/events.json');
      expect(trace).toHaveLength(length);
      expect(trace.at(-1)).toEqual({ type: 'model-settled', sequence: length });
      expect(JSON.stringify(trace)).not.toContain(legacyDelta);
    },
  );
  it.each([
    { mode: 'missing terminal', events: legacyTrace(129, false) },
    { mode: 'beyond host bound', events: legacyTrace(1025) },
  ])(
    'R19-01: $mode fails before another case and does not invalidate its known receipt',
    async ({ events }) => {
      const x = await evaluate([{ steps: [{ events }] }, good]);
      expect(x.thrown?.code).toBe('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
      expect(x.report).toMatchObject({
        status: 'failed',
        totalsKnown: true,
        totals: { requests: 2 },
      });
      expect(x.report.cases).toHaveLength(0);
      expect(x.calls).toHaveLength(1);
    },
  );
  it('R19-01: keeps the sampled failure evidence at 128 while retaining observed count', async () => {
    const x = await evaluate([
      {
        steps: [
          { events: legacyTrace(130, false), error: 'MODEL_NETWORK_ERROR' },
        ],
      },
      good,
    ]);
    const [d] = x.parsed(path(0, 1, 'attempt-diagnostics'));
    expect(d).toMatchObject({
      code: 'MODEL_NETWORK_ERROR',
      eventCount: 129,
      eventsTruncated: true,
    });
    expect(d.events).toHaveLength(128);
    expect(JSON.stringify(d)).not.toContain(legacyDelta);
  });
  it('sums both complete repair receipts, preserves their own snapshots and never overwrites', async () => {
    const x = await evaluate([{ steps: [{}, {}] }, good]);
    expect(x.thrown).toBeUndefined();
    expect(x.report.totalsKnown).toBe(true);
    expect(x.report.totals).toEqual({
      requests: 6,
      tokens: 300,
      costUsd: 0.00030000000000000003,
    });
    expect(x.parsed(path(0, 1, 'model-receipt'))).toEqual(receipt());
    expect(x.parsed(path(0, 2, 'model-receipt'))).toEqual(receipt());
    expect(
      x.writes.filter((f) => f === path(0, 1, 'model-receipt')),
    ).toHaveLength(1);
    for (const attempt of [1, 2]) {
      expect(x.writes.indexOf(path(0, attempt, 'model-receipt'))).toBeLessThan(
        x.writes.indexOf(path(0, attempt, 'attempt-diagnostics')),
      );
      expect(x.report.files[path(0, attempt, 'model-receipt')]).toBe(
        hash(
          x.files.get(
            join(
              resolve('unit-collector-root'),
              'owned-output',
              path(0, attempt, 'model-receipt'),
            ),
          )!,
        ),
      );
    }
  });
  for (const code of [
    'MODEL_TOOL_FAILED',
    'MODEL_NETWORK_ERROR',
    'MODEL_OUTPUT_LIMIT',
    'MODEL_CANCELLED',
    'MODEL_DEADLINE_EXCEEDED',
  ]) {
    for (const comparison of [false, true]) {
      it(`never certifies a known full total after repair ${code}, comparison=${comparison}`, async () => {
        const x = await evaluate([
          good,
          { steps: [{}, { error: code }], comparison },
        ]);
        expect(x.thrown?.code).toBe('B09_EVAL_RECEIPT_REQUIRED');
        expect(x.report.status).toBe('failed');
        expect(x.report.totalsKnown).toBe(false);
        expect(x.report.totals).toEqual({
          requests: null,
          tokens: null,
          costUsd: null,
        });
        expect(x.failure).toEqual({
          code: 'B09_EVAL_RECEIPT_REQUIRED',
          totalsKnown: false,
        });
        expect(x.report.cases).toHaveLength(1);
        expect(x.report.cases[0].usage).toEqual({
          requests: 2,
          tokens: 100,
          costUsd: 0.0001,
        });
        expect(x.caught).toContain(code);
        expect(x.calls).toHaveLength(3);
        expect(x.parsed(path(1, 1, 'model-receipt'))).toEqual(receipt());
        expect(x.parsed(path(1, 2, 'model-receipt'))).toBeUndefined();
        expect(x.parsed(path(1, 2, 'candidate-diagnostics'))).toBeNull();
        expect(
          x.parsed(path(1, 2, 'candidate-numeric-diagnostics')),
        ).toBeNull();
        expect(x.closed.slice(-2)).toEqual([
          'model:' + ids[1],
          'library:' + ids[1],
        ]);
        expect([...x.files.values()].join('')).not.toContain(
          'private-canary-do-not-log',
        );
      });
    }
  }
  it('stops before the second case when the first case repair has unknown usage', async () => {
    const x = await evaluate([
      { steps: [{}, { error: 'MODEL_TOOL_FAILED' }], comparison: true },
      good,
    ]);
    expect(x.thrown?.code).toBe('B09_EVAL_RECEIPT_REQUIRED');
    expect(x.report.totalsKnown).toBe(false);
    expect(x.report.cases).toEqual([]);
    expect(x.calls.map((c) => c.caseId)).toEqual([ids[0], ids[0]]);
    expect(x.parsed(path(0, 1, 'model-receipt'))).toEqual(receipt());
  });
  it('does not equate no returned receipt with zero model usage', async () => {
    const x = await evaluate([
      { steps: [{ error: 'MODEL_NETWORK_ERROR' }] },
      good,
    ]);
    expect(x.thrown?.code).toBe('B09_EVAL_RECEIPT_REQUIRED');
    expect(x.report.totalsKnown).toBe(false);
    expect(x.report.totals).toEqual({
      requests: null,
      tokens: null,
      costUsd: null,
    });
    expect(x.parsed(path(0, 1, 'model-receipt'))).toBeUndefined();
  });
  it.each([
    ['unsettled', { settled: false }],
    ['usage_unknown', { usage: null }],
    ['cost_unknown', { estimatedCostUsd: null }],
    ['worker_not_closed', { workerExited: false }],
  ])(
    'rejects an incomplete %s receipt even when every invocation returned',
    async (_name, patch) => {
      const x = await evaluate([
        good,
        { steps: [{}, { patch: patch as any }], comparison: true },
      ]);
      expect(x.thrown?.code).toBe('B09_EVAL_RECEIPT_REQUIRED');
      expect(x.report.totalsKnown).toBe(false);
      // A returned receipt is stored unchanged, never promoted into a complete one.
      expect(x.parsed(path(1, 2, 'model-receipt'))).toEqual(
        receipt(patch as any),
      );
    },
  );
  it('retains known totals when both attempts settled but host comparison failed', async () => {
    const x = await evaluate([
      good,
      { steps: [{}, {}], status: 'partial', comparison: false },
    ]);
    expect(x.thrown?.code).toBe('B09_EVAL_ANNOTATION_MISMATCH');
    expect(x.report.totalsKnown).toBe(true);
    expect(x.report.totals.tokens).toBe(300);
    expect(x.parsed(path(1, 2, 'model-receipt'))).toEqual(receipt());
  });
  it('retains the original activity error and drops a receipt returned after expiry', async () => {
    const x = await evaluate([good, { steps: [{}, { expire: true }] }]);
    expect(x.thrown?.code).toBe('B09_ANALYSIS_AUTH_EXPIRED');
    expect(x.report.totalsKnown).toBe(false);
    expect(x.parsed(path(1, 1, 'model-receipt'))).toEqual(receipt());
    expect(x.parsed(path(1, 2, 'model-receipt'))).toBeUndefined();
  });
  it('required receipt-save failure blocks repair but does not erase known returned usage', async () => {
    const x = await evaluate(
      [{ steps: [{}, {}] }, good],
      path(0, 1, 'model-receipt'),
    );
    expect(x.caught).toEqual(['EACCES']);
    expect(x.calls).toHaveLength(1);
    expect(x.thrown?.code).toBe('B09_EVAL_ANNOTATION_MISMATCH');
    expect(x.report.totalsKnown).toBe(true);
    expect(x.parsed('cases/' + ids[0] + '/receipts.json')).toEqual([receipt()]);
  });
  it('a required failure-diagnostic save cannot replace the earlier repair error', async () => {
    const x = await evaluate(
      [good, { steps: [{}, { error: 'MODEL_TOOL_FAILED' }] }],
      path(1, 2, 'phase-diagnostics'),
    );
    expect(x.caught).toEqual(['MODEL_TOOL_FAILED']);
    expect(x.thrown?.code).toBe('B09_EVAL_RECEIPT_REQUIRED');
    expect(x.report.totalsKnown).toBe(false);
    expect(x.parsed(path(1, 1, 'model-receipt'))).toEqual(receipt());
  });
  it('whole collector retains the known receipt and independent artifacts after a required diagnostic sink fails', async () => {
    const x = await evaluate(
      [{ steps: [{}, {}] }, good],
      path(0, 1, 'attempt-diagnostics'),
    );
    expect(x.caught).toEqual(['EACCES']);
    expect(x.calls).toHaveLength(1);
    expect(x.thrown?.code).toBe('B09_EVAL_ANNOTATION_MISMATCH');
    expect(x.report.status).toBe('failed');
    expect(x.report.totalsKnown).toBe(true);
    expect(x.report.totals.requests).toBe(2);
    expect(x.parsed(path(0, 1, 'model-receipt'))).toEqual(receipt());
    expect(x.parsed(path(0, 1, 'phase-diagnostics'))).toMatchObject({
      kind: 'pov-model-phase-trace-v1',
    });
    expect(x.parsed(path(0, 1, 'candidate-numeric-diagnostics'))).toBeNull();
    expect(
      x.parsed('cases/' + ids[0] + '/attempt-accounting.json').records[0],
    ).toMatchObject({ settlement: 'known', firstFailure: 'EACCES' });
    expect(
      x.writes.filter((p) => p === path(0, 1, 'model-receipt')),
    ).toHaveLength(1);
  });
  it('whole collector keeps the original unknown repair failure and earlier known receipt while sealing other diagnostics', async () => {
    const x = await evaluate(
      [{ steps: [{}, { error: 'MODEL_TOOL_FAILED' }] }, good],
      path(0, 2, 'attempt-diagnostics'),
    );
    expect(x.caught).toEqual(['MODEL_TOOL_FAILED']);
    expect(x.calls).toHaveLength(2);
    expect(x.thrown?.code).toBe('B09_EVAL_RECEIPT_REQUIRED');
    expect(x.report.totalsKnown).toBe(false);
    expect(x.report.totals.requests).toBeNull();
    expect(x.parsed(path(0, 1, 'model-receipt'))).toEqual(receipt());
    expect(x.parsed(path(0, 2, 'model-receipt'))).toBeUndefined();
    expect(x.parsed(path(0, 2, 'phase-diagnostics'))).toMatchObject({
      kind: 'pov-model-phase-trace-v1',
    });
    expect(x.parsed(path(0, 2, 'candidate-numeric-diagnostics'))).toBeNull();
    const book = x.parsed('cases/' + ids[0] + '/attempt-accounting.json');
    expect(book.totals.complete).toBeNull();
    expect(book.totals.knownSubtotal.requests).toBe(2);
    expect(book.records[1]).toMatchObject({
      settlement: 'unknown',
      firstFailure: 'MODEL_TOOL_FAILED',
    });
  });
  it('does not invoke or record a third model attempt', async () => {
    const x = await evaluate([{ steps: [{}, {}, {}] }, good]);
    expect(x.caught).toEqual(['B09_EVAL_ATTEMPT_LIMIT']);
    expect(x.calls).toHaveLength(2);
    expect(x.report.totalsKnown).toBe(true);
    expect(x.writes.some((f) => f.includes('/attempts/3/'))).toBe(false);
  });
});

describe('F03-C3 complete production collector terminal faults, unit I/O not provider evidence', () => {
  it('keeps the original unknown operation error when both terminal resource closes fail', async () => {
    const x = await evaluate([
      {
        steps: [{ error: 'MODEL_NETWORK_ERROR' }],
        modelCloseError: error('EACCES'),
        libraryCloseError: error('EPERM'),
      },
      good,
    ]);
    expect(x.thrown?.code).toBe('B09_EVAL_RECEIPT_REQUIRED');
    expect(x.report).toMatchObject({
      status: 'failed',
      mock: true,
      totalsKnown: false,
      permissionsClosedAfterOperation: false,
    });
    expect(x.failure.code).toBe('B09_EVAL_RECEIPT_REQUIRED');
    expect(x.closed).toEqual(['model:' + ids[0], 'library:' + ids[0]]);
    expect(x.calls).toHaveLength(1);
    expect(
      x.parsed('cases/' + ids[0] + '/attempt-accounting.json').totals.complete,
    ).toBeNull();
  });
  it.each(['modelCloseError', 'libraryCloseError'] as const)(
    'does not re-close the same case resource after a first %s failure',
    async (key) => {
      const x = await evaluate([{ steps: [{}], [key]: error('EACCES') }, good]);
      expect(x.thrown?.code).toBe('EACCES');
      expect(x.report).toMatchObject({
        status: 'failed',
        mock: true,
        totalsKnown: true,
        permissionsClosedAfterOperation: false,
      });
      expect(x.report.totals.requests).toBe(2);
      expect(x.closed).toEqual(['model:' + ids[0], 'library:' + ids[0]]);
      expect(x.calls).toHaveLength(1);
      expect(x.parsed(path(0, 1, 'model-receipt'))).toEqual(receipt());
    },
  );
  it('projection failure cannot escape the terminal path, replace the first cause, or turn missing receipts into zero', async () => {
    const x = await evaluate(
      [{ steps: [{ error: 'MODEL_NETWORK_ERROR' }] }, good],
      undefined,
      { projectionError: error('EACCES') },
    );
    expect(x.thrown?.code).toBe('B09_EVAL_RECEIPT_REQUIRED');
    expect(x.report).toMatchObject({
      status: 'failed',
      totalsKnown: false,
      mock: true,
    });
    expect(x.report.totals).toEqual({
      requests: null,
      tokens: null,
      costUsd: null,
    });
    expect(x.failure.code).toBe('B09_EVAL_RECEIPT_REQUIRED');
    expect(
      x.parsed('cases/' + ids[0] + '/attempt-accounting.json').records,
    ).toHaveLength(1);
  });
  it('a required failure-file save error does not suppress the final failed report', async () => {
    const x = await evaluate(
      [{ steps: [{ error: 'MODEL_NETWORK_ERROR' }] }, good],
      'failure.json',
    );
    expect(x.thrown?.code).toBe('B09_EVAL_RECEIPT_REQUIRED');
    expect(x.report).toMatchObject({ status: 'failed', totalsKnown: false });
    expect(x.writes.filter((p) => p === 'failure.json')).toHaveLength(1);
    expect(x.writes.filter((p) => p === 'report.json')).toHaveLength(1);
  });
  it('preserves a falsy close rejection as failure and does not retry the case close', async () => {
    const x = await evaluate([{ steps: [{}], modelCloseError: null }, good]);
    expect(x.thrown?.code).toBe('B09_EVAL_RESOURCE_CLEANUP_FAILED');
    expect(x.report).toMatchObject({
      status: 'failed',
      totalsKnown: true,
      permissionsClosedAfterOperation: false,
    });
    expect(x.closed).toEqual(['model:' + ids[0], 'library:' + ids[0]]);
  });
});
