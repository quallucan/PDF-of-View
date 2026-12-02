import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { setImmediate as turn } from 'node:timers/promises';
import { JobRunner } from '../../services/host/src/jobs/job-runner.js';
import { StorageError } from '../../services/host/src/storage/safety.js';
import {
  AnalysisService,
  snapshotAnalysisSource,
} from '../../services/host/src/analysis/service.js';
import {
  candidate,
  modelStub,
  modelConfig,
} from './accounted-model-fixtures.js';
import { analysisLibrary } from './storage-fixture.js';
let f: Awaited<ReturnType<typeof analysisLibrary>>, jobs: JobRunner;
beforeEach(async () => {
  f = await analysisLibrary();
  jobs = new JobRunner(f.db);
});
afterEach(async () => {
  await jobs.close('shutdown');
  f?.close();
});
async function terminal(id: string) {
  const stop = Date.now() + 5000;
  while (Date.now() < stop) {
    const v = jobs.view(id);
    if (
      ['completed', 'partial', 'failed', 'cancelled'].includes(String(v.status))
    )
      return v;
    await turn();
  }
  throw Error('OWNED_JOB_DID_NOT_SETTLE');
}
const input = () => ({
  documentVersionId: f.documentVersionId,
  config: modelConfig,
  credentialMode: 'memory' as const,
});
describe('B09 analysis jobs accepted/terminal, atomic persistence and cancellation', () => {
  it('publishes results and terminal receipt together with analyzing/verifying states and run ID', async () => {
    const s = snapshotAnalysisSource(f.db, f.documentVersionId),
      m = modelStub([candidate(s)], s),
      service = new AnalysisService(f.db, m.model),
      events: any[] = [];
    jobs.onEvent = (e) => events.push(e);
    const accepted = jobs.submit(
      'analysis.start',
      { idempotencyKey: 'owned-complete' },
      input(),
      'request-owned',
      (e) => service.run(input(), { execution: e }),
      'analyzing' as any,
      f.paperId,
    );
    const v: any = await terminal(accepted.jobId);
    expect(v.status, 'failureCode=' + v.failureCode).toBe('completed');
    expect(v.result.analysisRunId).toBeTruthy();
    expect(events.map((e) => e.state)).toContain('analyzing');
    expect(service.get(v.result.analysisRunId).status).toBe('completed');
  });
  it('partial unknown remains partial in persisted Job and checkpoint, never completed just because SDK settled', async () => {
    const s = snapshotAnalysisSource(f.db, f.documentVersionId),
      m = modelStub(['{bad', '{bad'], s),
      service = new AnalysisService(f.db, m.model);
    const accepted = jobs.submit(
      'analysis.start',
      { idempotencyKey: 'owned-partial' },
      input(),
      'request-owned',
      (e) => service.run(input(), { execution: e }),
      'analyzing' as any,
      f.paperId,
    );
    const v: any = await terminal(accepted.jobId);
    expect(v.status, 'failureCode=' + v.failureCode).toBe('partial');
    expect(v.state).toBe('partial');
    expect(v.result.status).toBe('partial');
  });
  it('terminal write failure rolls back cards/revisions and run as one transaction', async () => {
    const s = snapshotAnalysisSource(f.db, f.documentVersionId),
      m = modelStub([candidate(s)], s),
      service = new AnalysisService(f.db, m.model);
    const a = jobs.submit(
      'analysis.start',
      { idempotencyKey: 'owned-rollback' },
      input(),
      'request-owned',
      (e) =>
        service.run(input(), {
          execution: {
            ...e,
            completeInline: () => {
              throw new StorageError('OWNED_TERMINAL_WRITE_FAILURE');
            },
          },
        }),
      'analyzing' as any,
      f.paperId,
    );
    expect((await terminal(a.jobId)).status).toBe('failed');
    const raw = f.read();
    try {
      expect(raw.prepare('SELECT count(*) n FROM analysis_runs').get()?.n).toBe(
        0,
      );
      expect(
        raw.prepare('SELECT count(*) n FROM card_revisions').get()?.n,
      ).toBe(0);
    } finally {
      raw.close();
    }
  });
  it('same explicit request key returns the same Job/run rather than another paid analysis', async () => {
    const s = snapshotAnalysisSource(f.db, f.documentVersionId),
      m = modelStub([candidate(s)], s),
      service = new AnalysisService(f.db, m.model),
      action = (e: any) => service.run(input(), { execution: e }),
      a = jobs.submit(
        'analysis.start',
        { idempotencyKey: 'owned-idem' },
        input(),
        'request-one',
        action,
        'analyzing' as any,
        f.paperId,
      );
    await terminal(a.jobId);
    const b = jobs.submit(
      'analysis.start',
      { idempotencyKey: 'owned-idem' },
      input(),
      'request-two',
      action,
      'analyzing' as any,
      f.paperId,
    );
    expect(b.jobId).toBe(a.jobId);
    expect(b.duplicate).toBe(true);
    expect(m.calls).toHaveLength(1);
  });
});
