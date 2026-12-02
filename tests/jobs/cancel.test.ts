import { describe, it, expect, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import { openLibrary } from '../../services/host/src/storage/database.js';
import type {
  Paper,
  DocumentVersion,
  Job,
} from '../../services/host/src/storage/contracts.js';
import { paper, version, fixture } from '../storage/fixtures.js';
async function setup() {
  const f = fixture(),
    db = await openLibrary(f.root),
    p = paper() as Paper,
    token = randomUUID(),
    job: Job = {
      id: randomUUID(),
      paperId: p.id,
      status: 'running',
      idempotencyKey: 'ipc:' + randomUUID(),
      checkpoint: {
        formatVersion: 2,
        kind: 'ipc',
        attemptToken: token,
        state: 'importing',
        sequence: 1,
      },
      cancelRequested: false,
      failureCode: null,
      retryCount: 0,
    };
  db.transaction((w) => {
    w.putPaper(p);
    w.putJob(job);
  });
  return { ...f, db, p, job, token };
}
describe('B07 transaction-time job lease and cancellation guards', () => {
  it('checks persisted cancellation after object IO before any document/result commit', async () => {
    const f = await setup();
    try {
      const bytes = Buffer.from('%PDF-B07-owned'),
        v = version(f.p.id, bytes) as DocumentVersion,
        commit = f.db.blobs.commit.bind(f.db.blobs);
      vi.spyOn(f.db.blobs, 'commit').mockImplementation(async (value) => {
        const ref = await commit(value);
        f.db.transaction((w) =>
          w.putJob({ ...f.job, status: 'cancelled', cancelRequested: true }),
        );
        return ref;
      });
      await expect(
        f.db.importDocument({
          paper: f.p,
          version: v,
          content: bytes,
          job: { ...f.job, status: 'completed' },
          jobLease: { jobId: f.job.id, attemptToken: f.token },
        } as any),
      ).rejects.toMatchObject({ code: 'JOB_CANCELLED' });
      expect(f.db.getDocumentVersion(v.id)).toBeNull();
      expect(f.db.getJob(f.job.id)?.status).toBe('cancelled');
    } finally {
      vi.restoreAllMocks();
      f.db.close();
      f.dispose();
    }
  });
  it('rejects an earlier attempt even if its worker ignores cancellation', async () => {
    const f = await setup();
    try {
      f.db.transaction((w) =>
        w.putJob({
          ...f.job,
          checkpoint: {
            ...(f.job.checkpoint as object),
            attemptToken: randomUUID(),
          },
        }),
      );
      const bytes = Buffer.from('%PDF-stale-B07'),
        v = version(f.p.id, bytes) as DocumentVersion;
      await expect(
        f.db.importDocument({
          paper: f.p,
          version: v,
          content: bytes,
          job: { ...f.job, status: 'completed' },
          jobLease: { jobId: f.job.id, attemptToken: f.token },
        } as any),
      ).rejects.toMatchObject({ code: 'JOB_LEASE_LOST' });
      expect(f.db.getDocumentVersion(v.id)).toBeNull();
    } finally {
      f.db.close();
      f.dispose();
    }
  });
});

import {
  assertTransition,
  assertJobLease,
} from '../../services/host/src/jobs/state-machine.js';
describe('B07 legal task completion states', () => {
  it.each([
    'completed',
    'partial',
    'failed',
    'cancelled',
    'interrupted',
  ] as const)('never restarts terminal %s automatically', (state) =>
    expect(() => assertTransition(state, 'validating')).toThrow(),
  );
  it('does not jump from queued to completed', () =>
    expect(() => assertTransition('queued', 'completed')).toThrow());
  it('can mark cancellation cleanup failure or a crash honestly', () => {
    expect(() => assertTransition('cancelling', 'failed')).not.toThrow();
    expect(() => assertTransition('cancelling', 'interrupted')).not.toThrow();
  });
  it('rejects a terminal checkpoint even if a stale caller still presents running status', () => {
    const id = randomUUID(),
      token = randomUUID(),
      job: Job = {
        id,
        paperId: null,
        status: 'running',
        idempotencyKey: 'inconsistent',
        checkpoint: {
          formatVersion: 2,
          kind: 'ipc',
          state: 'completed',
          attemptToken: token,
        },
        cancelRequested: false,
        failureCode: null,
        retryCount: 0,
      };
    expect(() =>
      assertJobLease(job, { jobId: id, attemptToken: token }),
    ).toThrow();
  });
});

import { inspectPdf } from '../../services/host/src/import/pdf-inspect.js';
import { PublicHttpClient } from '../../services/host/src/import/download.js';
import { fixture as digitalPdf } from '../parsing/fixtures.js';
describe('B07 cancellation propagation to existing bounded IO', () => {
  it('does not launch PDF preinspection for an already-aborted job', async () => {
    const c = new AbortController();
    c.abort();
    await expect(
      inspectPdf(digitalPdf('single-column').bytes, {
        signal: c.signal,
      } as any),
    ).rejects.toMatchObject({ code: 'PDF_INSPECTION_CANCELLED' });
  });
  it('does not resolve or connect a DOI target for an already-aborted job', async () => {
    const c = new AbortController();
    c.abort();
    let resolved = 0,
      connected = 0;
    const client = new PublicHttpClient({
      signal: c.signal,
      resolve: async () => {
        resolved++;
        return [{ address: '93.184.216.34', family: 4 }];
      },
      transport: async () => {
        connected++;
        throw Error('fixture-no-network');
      },
    } as any);
    await expect(
      client.bytes('https://example.org/file.pdf'),
    ).rejects.toMatchObject({ code: 'DOWNLOAD_CANCELLED' });
    expect(resolved).toBe(0);
    expect(connected).toBe(0);
  });
});

import { JobRunner } from '../../services/host/src/jobs/job-runner.js';
describe('B07 managed cancellation versus real SQLite commits', () => {
  it('rejects a late result from an executor that ignores AbortSignal', async () => {
    const f = await setup(),
      runner = new JobRunner(f.db);
    let started!: () => void, release!: () => void;
    const ready = new Promise<void>((r) => (started = r)),
      hold = new Promise<void>((r) => (release = r)),
      bytes = Buffer.from('%PDF late owned'),
      v = version(f.p.id, bytes) as DocumentVersion;
    try {
      const a = runner.submit(
        'owned-test',
        { idempotencyKey: 'late-executor' },
        { sha256: v.pdfSha256 },
        'req',
        async (e) => {
          started();
          await hold;
          await f.db.importDocument({
            paper: f.p,
            version: v,
            content: bytes,
            job: { ...f.db.getJob(e.jobId)!, status: 'completed' },
            jobLease: e.lease,
            mapJob: (j) => e.mapJob(j, true),
          });
        },
        'importing',
        f.p.id,
      );
      await ready;
      expect(runner.cancel(a.jobId).state).toBe('cancelling');
      release();
      await runner.close('eof');
      expect(runner.view(a.jobId)).toMatchObject({
        state: 'cancelled',
        cancelRequested: true,
      });
      expect(f.db.getDocumentVersion(v.id)).toBeNull();
    } finally {
      release?.();
      await runner.close('shutdown');
      f.db.close();
      f.dispose();
    }
  });
  it('preserves a committed result when commit wins the cancellation race', async () => {
    const f = await setup(),
      runner = new JobRunner(f.db);
    let published!: () => void, release!: () => void;
    const ready = new Promise<void>((r) => (published = r)),
      hold = new Promise<void>((r) => (release = r)),
      bytes = Buffer.from('%PDF committed owned'),
      v = version(f.p.id, bytes) as DocumentVersion;
    try {
      const a = runner.submit(
        'owned-test',
        { idempotencyKey: 'commit-wins' },
        { sha256: v.pdfSha256 },
        'req',
        async (e) => {
          e.prepareCommit();
          await f.db.importDocument({
            paper: f.p,
            version: v,
            content: bytes,
            job: { ...f.db.getJob(e.jobId)!, status: 'completed' },
            jobLease: e.lease,
            mapJob: (j) => e.mapJob(j, true),
          });
          published();
          await hold;
        },
        'importing',
        f.p.id,
      );
      await ready;
      expect(runner.cancel(a.jobId)).toMatchObject({
        state: 'completed',
        cancelRequested: false,
      });
      release();
      await runner.close('eof');
      expect(f.db.getDocumentVersion(v.id)).not.toBeNull();
      expect(runner.view(a.jobId).state).toBe('completed');
    } finally {
      release?.();
      await runner.close('shutdown');
      f.db.close();
      f.dispose();
    }
  });
  it('cancels queued work without invoking it', async () => {
    const f = await setup(),
      runner = new JobRunner(f.db);
    let invoked = 0;
    try {
      const a = runner.submit(
        'owned-test',
        { idempotencyKey: 'queued-cancel' },
        null,
        'req',
        () => {
          invoked++;
        },
        'verifying',
      );
      runner.cancel(a.jobId);
      await runner.close('eof');
      expect(invoked).toBe(0);
      expect(runner.view(a.jobId).state).toBe('cancelled');
    } finally {
      await runner.close('shutdown');
      f.db.close();
      f.dispose();
    }
  });
  it('records timeout/cancel state rather than accepting a late stable return as completed', async () => {
    const f = await setup(),
      runner = new JobRunner(f.db, { timeoutMs: 10 });
    try {
      const a = runner.submit(
        'owned-test',
        { idempotencyKey: 'timed-out' },
        null,
        'req',
        (e) =>
          new Promise<void>((resolve) =>
            e.signal.addEventListener('abort', () => resolve(), { once: true }),
          ),
        'parsing',
      );
      await runner.close('eof');
      expect(runner.view(a.jobId)).toMatchObject({
        state: 'cancelled',
        failureCode: 'JOB_TIMEOUT',
      });
    } finally {
      await runner.close('shutdown');
      f.db.close();
      f.dispose();
    }
  });
  it('bounds durable queued operations instead of silently discarding or duplicating them', async () => {
    const f = await setup(),
      runner = new JobRunner(f.db, { maxQueued: 2 });
    try {
      const a = runner.submit(
          'owned-test',
          { idempotencyKey: 'one' },
          null,
          'r1',
          () => {},
          'verifying',
        ),
        b = runner.submit(
          'owned-test',
          { idempotencyKey: 'two' },
          null,
          'r2',
          () => {},
          'verifying',
        );
      expect(() =>
        runner.submit(
          'owned-test',
          { idempotencyKey: 'three' },
          null,
          'r3',
          () => {},
          'verifying',
        ),
      ).toThrow(/JOB_QUEUE_FULL/);
      await runner.close('shutdown');
      expect(runner.view(a.jobId).state).toBe('cancelled');
      expect(runner.view(b.jobId).state).toBe('cancelled');
    } finally {
      await runner.close('shutdown');
      f.db.close();
      f.dispose();
    }
  });
  it('does not persist raw untrusted error text in job state or events', async () => {
    const f = await setup(),
      runner = new JobRunner(f.db);
    const events: unknown[] = [];
    runner.onEvent = (e) => events.push(e);
    try {
      const a = runner.submit(
        'owned-test',
        { idempotencyKey: 'safe-failure' },
        null,
        'req',
        () => {
          throw Error('sensitive-fixture-error-text');
        },
        'verifying',
      );
      await runner.close('eof');
      expect(runner.view(a.jobId)).toMatchObject({
        state: 'failed',
        failureCode: 'JOB_FAILED',
      });
      expect(JSON.stringify(f.db.getJob(a.jobId))).not.toContain(
        'sensitive-fixture-error-text',
      );
      expect(JSON.stringify(events)).not.toContain(
        'sensitive-fixture-error-text',
      );
    } finally {
      await runner.close('shutdown');
      f.db.close();
      f.dispose();
    }
  });
  it('reclaims the actual PDF preinspection child before resolving cancellation', async () => {
    const c = new AbortController(),
      work = inspectPdf(digitalPdf('single-column').bytes, {
        signal: c.signal,
      });
    c.abort();
    await expect(work).rejects.toMatchObject({
      code: 'PDF_INSPECTION_CANCELLED',
    });
  });
  it('propagates abort to an in-flight HTTP transport without actual network', async () => {
    const c = new AbortController();
    let began!: () => void,
      sawAbort = false;
    const ready = new Promise<void>((r) => (began = r)),
      client = new PublicHttpClient({
        signal: c.signal,
        resolve: async () => [{ address: '93.184.216.34', family: 4 }],
        transport: async (_url, _addresses, options) => {
          began();
          return new Promise((_r, reject) =>
            options.signal.addEventListener(
              'abort',
              () => {
                sawAbort = true;
                reject(Error('fixture-aborted'));
              },
              { once: true },
            ),
          );
        },
      });
    const work = client.bytes('https://example.org/a.pdf');
    const assertion = expect(work).rejects.toMatchObject({
      code: 'DOWNLOAD_CANCELLED',
    });
    await ready;
    c.abort();
    await assertion;
    expect(sawAbort).toBe(true);
  });
});

import { MethodRegistry } from '../../services/host/src/ipc/methods.js';
import { protocolClient } from '../ipc/fixtures.js';
describe('B07 disconnect and late deadline safety', () => {
  it('does not wait for a job timeout when its command input disconnects', async () => {
    const f = await setup(),
      registry = new MethodRegistry(f.db, { jobTimeoutMs: 100 }),
      client = protocolClient(registry);
    let started!: () => void;
    const ready = new Promise<void>((r) => (started = r));
    try {
      const a = registry.jobs!.submit(
        'owned-test',
        { idempotencyKey: 'input-disconnect' },
        null,
        'req',
        (e) => {
          started();
          return new Promise<void>((r) =>
            e.signal.addEventListener('abort', () => r(), { once: true }),
          );
        },
        'parsing',
      );
      await ready;
      await client.stop();
      expect(registry.jobs!.view(a.jobId)).toMatchObject({
        state: 'cancelled',
        failureCode: 'JOB_CANCELLED',
      });
    } finally {
      await client.stop();
      await registry.close('shutdown');
      f.db.close();
      f.dispose();
    }
  });
  it('rechecks an expired persisted deadline even if the event loop has not delivered its timer', async () => {
    const f = await setup();
    try {
      const job = {
        ...f.job,
        checkpoint: {
          ...(f.job.checkpoint as object),
          deadlineAt: '2020-01-01T00:00:00.000Z',
        },
      };
      f.db.transaction((w) => w.putJob(job));
      expect(() =>
        assertJobLease(f.db.getJob(job.id), {
          jobId: job.id,
          attemptToken: f.token,
        }),
      ).toThrow(/JOB_TIMEOUT/);
    } finally {
      f.db.close();
      f.dispose();
    }
  });
});
