import { describe, it, expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import { openLibrary } from '../../services/host/src/storage/database.js';
import type { Job } from '../../services/host/src/storage/contracts.js';
import { temporary, batchHost, command } from '../ipc/fixtures.js';
describe('B07 durable recovery without automatic paid replay', () => {
  it.each(['queued', 'running'] as const)(
    'marks leftover %s interrupted on actual host startup',
    async (status) => {
      const f = temporary(),
        id = randomUUID();
      try {
        const db = await openLibrary(f.root);
        const job: Job = {
          id,
          paperId: null,
          status,
          idempotencyKey: 'prior:' + id,
          checkpoint: {
            kind: 'analysis.start',
            phase: 'analyzing',
            billingAlreadySent: true,
          },
          cancelRequested: false,
          failureCode: null,
          retryCount: 0,
        };
        db.transaction((w) => w.putJob(job));
        db.close();
        const r = batchHost(f.root, [command('hello', {}, 'hello')]);
        expect(r.process.error).toBeUndefined();
        expect(r.process.status).toBe(0);
        const reopened = await openLibrary(f.root);
        try {
          expect(reopened.getJob(id)).toMatchObject({
            status: 'interrupted',
            failureCode: 'PROCESS_RESTARTED',
            retryCount: 0,
            checkpoint: { kind: 'analysis.start', billingAlreadySent: true },
          });
        } finally {
          reopened.close();
        }
      } finally {
        f.dispose();
      }
    },
  );
  it.each([
    'completed',
    'partial',
    'failed',
    'cancelled',
    'interrupted',
  ] as const)(
    'does not rewrite a terminal %s task or replay it',
    async (status) => {
      const f = temporary(),
        id = randomUUID();
      try {
        const db = await openLibrary(f.root),
          job: Job = {
            id,
            paperId: null,
            status,
            idempotencyKey: 'prior:' + id,
            checkpoint: { kind: 'paid-placeholder', outcome: 'saved' },
            cancelRequested: false,
            failureCode: null,
            retryCount: 0,
          };
        db.transaction((w) => w.putJob(job));
        db.close();
        const r = batchHost(f.root, [command('hello')]);
        expect(r.process.status).toBe(0);
        const reopened = await openLibrary(f.root);
        try {
          expect(reopened.getJob(id)).toEqual(job);
        } finally {
          reopened.close();
        }
      } finally {
        f.dispose();
      }
    },
  );
});
