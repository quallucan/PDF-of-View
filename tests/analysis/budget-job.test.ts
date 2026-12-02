import { describe, it, expect, vi } from 'vitest';
import { setImmediate as turn } from 'node:timers/promises';
import { JobRunner } from '../../services/host/src/jobs/job-runner.js';
import { openLibrary } from '../../services/host/src/storage/database.js';
import { fixture } from '../storage/fixtures.js';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import {
  AnalysisService,
  snapshotAnalysisSource,
} from '../../services/host/src/analysis/service.js';
import { analysisLibrary } from './storage-fixture.js';
import {
  candidate,
  modelStub,
  modelConfig,
} from './accounted-model-fixtures.js';
async function exercise(
  timeout: number | undefined,
  hostCap?: number,
  mode = 'normal',
) {
  const f = fixture(),
    db = await openLibrary(f.root),
    jobs = new JobRunner(
      db,
      hostCap === undefined ? {} : { timeoutMs: hostCap },
    );
  const base = Date.now();
  let now = base;
  const clock = vi.spyOn(Date, 'now').mockImplementation(() => now);
  let ready!: () => void, release!: () => void;
  const started = new Promise<void>((r) => (ready = r)),
    gate = new Promise<void>((r) => (release = r));
  try {
    const accepted = (jobs.submit as any)(
      'analysis.start',
      { idempotencyKey: 'd3-clock' },
      { budget: { timeoutMs: timeout } },
      'request-d3',
      async (e: any) => {
        ready();
        await gate;
        e.assertActive();
        return { bounded: true };
      },
      'analyzing',
      null,
      timeout,
    );
    await started;
    const cp: any = db.getJob(accepted.jobId)!.checkpoint;
    const duration = Date.parse(cp.deadlineAt) - base;
    if (mode === 'cancel') jobs.cancel(accepted.jobId);
    else now = base + (mode === 'equal' ? duration : 45001);
    release();
    await turn();
    await turn();
    return {
      duration,
      status: jobs.view(accepted.jobId).status,
      code: jobs.view(accepted.jobId).failureCode,
    };
  } finally {
    release?.();
    clock.mockRestore();
    await jobs.close('shutdown');
    db.close();
    f.dispose();
  }
}
describe('D3 explicit analysis job deadline on owned empty SQLite, no real model', () => {
  it('allows explicit five minutes past the legacy45s while retaining a transaction deadline', async () => {
    const r = await exercise(300000);
    expect(r.duration).toBe(300000);
    expect(r.status).toBe('completed');
  });
  it('preserves the omitted45s default', async () => {
    const r = await exercise(undefined);
    expect(r.duration).toBe(45000);
    expect(r.status).not.toBe('completed');
  });
  it('retains an explicitly shorter host cap', async () => {
    const r = await exercise(300000, 12000);
    expect(r.duration).toBe(12000);
    expect(r.status).not.toBe('completed');
  });
  it.each(['equal', 'cancel'])('rejects %s before completion', async (mode) => {
    const r = await exercise(300000, undefined, mode);
    expect(r.duration).toBe(300000);
    expect(r.status).not.toBe('completed');
  });
  it.each([0, -1, 300001, NaN, 1.5])(
    'rejects invalid per-analysis deadline %s',
    async (value) => {
      await expect(exercise(value)).rejects.toMatchObject({
        code: 'INVALID_JOB_OPTIONS',
      });
    },
  );
  it('IPC freezes the normalized policy and passes its timeout to the runner', () => {
    const text = readFileSync(
      new URL('../../services/host/src/ipc/methods.ts', import.meta.url),
      'utf8',
    );
    const ast = ts.createSourceFile(
      'methods.ts',
      text,
      ts.ScriptTarget.Latest,
      true,
    );
    let handler: ts.Node | undefined;
    function visit(n: ts.Node) {
      if (
        ts.isCallExpression(n) &&
        n.arguments[0] &&
        ts.isStringLiteral(n.arguments[0]) &&
        n.arguments[0].text === 'analysis.start' &&
        n.arguments[1] &&
        ts.isArrowFunction(n.arguments[1])
      )
        handler = n.arguments[1];
      ts.forEachChild(n, visit);
    }
    visit(ast);
    expect(handler).toBeDefined();
    const code = handler!.getText(ast);
    expect(code).toMatch(/budget:\s*plan\.policy/);
    let submits: ts.CallExpression[] = [];
    function calls(n: ts.Node) {
      if (
        ts.isCallExpression(n) &&
        ts.isPropertyAccessExpression(n.expression) &&
        n.expression.name.text === 'submit'
      )
        submits.push(n);
      ts.forEachChild(n, calls);
    }
    calls(handler!);
    expect(submits).toHaveLength(1);
    expect(submits[0]!.arguments[7]?.getText(ast)).toBe(
      'plan.policy.timeoutMs',
    );
  });
});

it('D3 forwards the earlier persisted job deadline into model dispatch, not just a cancellation timer', async () => {
  const f = await analysisLibrary(),
    jobs = new JobRunner(f.db, { timeoutMs: 12000 });
  const base = Date.now(),
    clock = vi.spyOn(Date, 'now').mockReturnValue(base);
  const source = snapshotAnalysisSource(f.db, f.documentVersionId),
    stub = modelStub([candidate(source)], source),
    original = stub.model.analyzeCandidate;
  let seen: number | undefined;
  stub.model.analyzeCandidate = async (input: any, options: any) => {
    seen = options?.deadlineAtMs;
    return original(input, options);
  };
  const service = new AnalysisService(f.db, stub.model),
    input = {
      documentVersionId: f.documentVersionId,
      config: modelConfig,
      credentialMode: 'memory' as const,
      budget: { timeoutMs: 300000 },
    };
  try {
    const a = (jobs.submit as any)(
      'analysis.start',
      { idempotencyKey: 'd3-earlier-job' },
      input,
      'request-d3-earlier',
      (e: any) => service.run(input, { execution: e }),
      'analyzing',
      f.paperId,
      300000,
    );
    for (
      let i = 0;
      i < 100 &&
      !['completed', 'partial', 'failed', 'cancelled'].includes(
        String(jobs.view(a.jobId).status),
      );
      i++
    )
      await turn();
    expect(jobs.view(a.jobId).status).toBe('completed');
    expect(seen).toBe(base + 12000);
  } finally {
    clock.mockRestore();
    await jobs.close('shutdown');
    f.close();
  }
});
