import { describe, it, expect } from 'vitest';
import {
  batchHost,
  command,
  temporary,
  HostClient,
  project,
} from './fixtures.js';
describe('B07 actual host command registry', () => {
  it('opens the explicit owned library and lists real persisted empty history', () => {
    const f = temporary();
    try {
      const r = batchHost(f.root, [
        command('hello', {}, 'hello'),
        command('history.list', {}, 'history'),
      ]);
      expect(r.process.error).toBeUndefined();
      expect(r.process.status).toBe(0);
      expect(
        r.rows.find((x) => x.requestId === 'hello').payload.capabilities,
      ).toContain('history.list');
      expect(r.rows.find((x) => x.requestId === 'history')).toMatchObject({
        type: 'result',
        method: 'history.list',
        payload: { items: [], nextCursor: null },
      });
    } finally {
      f.dispose();
    }
  });
  it('validates method payload before domain IO and preserves request association', () => {
    const f = temporary();
    try {
      const r = batchHost(f.root, [
        command('job.get', { jobId: '../outside' }, 'bad'),
        command('history.list', {}, 'good'),
      ]);
      expect(r.rows.find((x) => x.requestId === 'bad')).toMatchObject({
        type: 'error',
        error: { code: 'INVALID_PAYLOAD' },
      });
      expect(r.rows.find((x) => x.requestId === 'good').type).toBe('result');
    } finally {
      f.dispose();
    }
  });
  it('advertises B09 analysis only with strict validated payload; still denies unimplemented storage', () => {
    const f = temporary();
    try {
      const r = batchHost(f.root, [
        command('hello', {}, 'hello'),
        command('analysis.start', { idempotencyKey: 'no-paid' }, 'analysis'),
      ]);
      const caps = r.rows.find((x) => x.requestId === 'hello').payload
        .capabilities;
      expect(caps).toContain('analysis.start');
      expect(caps).toContain('analysis.get');
      expect(caps).toContain('credentials.set'); // B08 implemented, with strict explicit-mode payload.
      expect(caps).not.toContain('backup.create');
      expect(r.rows.find((x) => x.requestId === 'analysis').type).toBe('error');
    } finally {
      f.dispose();
    }
  });
  it('returns a correlated not-found state for jobs without inventing completion', async () => {
    const f = temporary(),
      client = new HostClient(f.root);
    try {
      const r = await client.request('job.get', {
        jobId: '11111111-1111-4111-8111-111111111111',
      });
      expect(r).toMatchObject({
        type: 'error',
        error: { code: 'JOB_NOT_FOUND' },
      });
    } finally {
      await client.stop();
      f.dispose();
    }
  });
});

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { fixture as pdf } from '../parsing/fixtures.js';
import { openLibrary } from '../../services/host/src/storage/database.js';
const digest = (bytes: Buffer) =>
  createHash('sha256').update(bytes).digest('hex');
async function local() {
  const f = temporary(),
    bytes = pdf('single-column').bytes,
    path = join(f.root, 'owned input 中文 & .pdf');
  writeFileSync(path, bytes);
  const client = new HostClient(f.root);
  await client.request('hello');
  return { ...f, bytes, path, client };
}
async function imported(
  f: Awaited<ReturnType<typeof local>>,
  key = 'import-one',
) {
  const a = await f.client.request('library.import', {
    path: f.path,
    sha256: digest(f.bytes),
    idempotencyKey: key,
  });
  expect(a.type).toBe('accepted');
  expect(a.payload).toMatchObject({ state: 'queued', duplicate: false });
  const event = await f.client.wait(
    (x) =>
      x.type === 'event' &&
      x.jobId === a.jobId &&
      ['completed', 'failed', 'partial', 'cancelled'].includes(x.state),
  );
  expect(event.state).toBe('completed');
  const job = await f.client.request('job.get', { jobId: a.jobId });
  expect(job.type).toBe('result');
  return { accepted: a, job: job.payload };
}
describe('B07 real accepted jobs and existing domain integration', () => {
  it('imports, parses and lists one durable history card through the actual host', async () => {
    const f = await local();
    try {
      const a = await imported(f);
      expect(a.job.result.documentVersionId).toBeTruthy();
      const parse = await f.client.request('document.parse', {
        documentVersionId: a.job.result.documentVersionId,
        idempotencyKey: 'parse-one',
      });
      expect(parse.type).toBe('accepted');
      const done = await f.client.wait(
        (x) =>
          x.type === 'event' &&
          x.jobId === parse.jobId &&
          ['completed', 'failed', 'partial'].includes(x.state),
      );
      expect(done.state).toBe('completed');
      const job = await f.client.request('job.get', { jobId: parse.jobId }),
        saved = await f.client.request('parse.get', {
          parseArtifactId: job.payload.result.parseArtifactId,
          limit: 2,
        });
      expect(saved.type).toBe('result');
      expect(saved.payload.artifact.documentVersionId).toBe(
        a.job.result.documentVersionId,
      );
      expect(saved.payload.blocks.length).toBeGreaterThan(0);
      const history = await f.client.request('history.list');
      expect(history.payload.items).toHaveLength(1);
      expect(history.payload.items[0].paperId).toBe(a.job.result.paperId);
      expect(history.payload.items[0].title.source.source).toBe('pdf');
      expect(history.payload.items[0].publicationDate).toHaveProperty(
        'precision',
      );
      expect(history.payload.items[0].firstAffiliation).toHaveProperty('state');
    } finally {
      await f.client.stop();
      f.dispose();
    }
  }, 20000);
  it('returns the same persisted Job for two identical idempotency requests', async () => {
    const f = await local();
    try {
      const value = {
          path: f.path,
          sha256: digest(f.bytes),
          idempotencyKey: 'same-key',
        },
        one = await f.client.request('library.import', value),
        two = await f.client.request('library.import', value);
      expect(one.type).toBe('accepted');
      expect(two).toMatchObject({
        type: 'accepted',
        jobId: one.jobId,
        payload: { duplicate: true },
      });
      await f.client.wait(
        (x) =>
          x.type === 'event' &&
          x.jobId === one.jobId &&
          x.state === 'completed',
      );
      const h = await f.client.request('history.list');
      expect(h.payload.items).toHaveLength(1);
      await f.client.stop();
      const db = await openLibrary(f.root);
      try {
        expect(db.getLatestJob(h.payload.items[0].paperId)?.id).toBe(one.jobId);
      } finally {
        db.close();
      }
    } finally {
      await f.client.stop();
      f.dispose();
    }
  });
  it('rejects reusing a key for changed input/version/semantics without a second operation', async () => {
    const f = await local();
    try {
      const one = await f.client.request('library.import', {
        path: f.path,
        sha256: digest(f.bytes),
        idempotencyKey: 'bound-key',
      });
      expect(one.type).toBe('accepted');
      const conflict = await f.client.request('library.import', {
        path: f.path,
        sha256: 'a'.repeat(64),
        idempotencyKey: 'bound-key',
      });
      expect(conflict).toMatchObject({
        type: 'error',
        error: { code: 'IDEMPOTENCY_CONFLICT' },
      });
      await f.client.wait(
        (x) =>
          x.type === 'event' &&
          x.jobId === one.jobId &&
          x.state === 'completed',
      );
      expect(
        (await f.client.request('history.list')).payload.items,
      ).toHaveLength(1);
    } finally {
      await f.client.stop();
      f.dispose();
    }
  });
  it('treats acceptance as queued, emits strictly increasing sequence and commits before terminal notification', async () => {
    const f = await local();
    try {
      const { accepted, job } = await imported(f);
      expect(job.status).toBe('completed');
      const events = f.client.rows.filter(
        (x) => x.type === 'event' && x.jobId === accepted.jobId,
      );
      expect(events.length).toBeGreaterThanOrEqual(4);
      expect(events.map((x) => x.sequence)).toEqual(
        [...new Set(events.map((x) => x.sequence))].sort(
          (a: number, b: number) => a - b,
        ),
      );
      expect(
        events.every(
          (x) => typeof x.at === 'string' && x.requestId === accepted.requestId,
        ),
      ).toBe(true);
      expect(events.at(-1).state).toBe('completed');
      const h = await f.client.request('history.list');
      expect(h.payload.items[0].paperId).toBe(job.result.paperId);
    } finally {
      await f.client.stop();
      f.dispose();
    }
  });
  it('fails an altered file identity without committing a paper, and preserves a typed failure', async () => {
    const f = await local();
    try {
      const a = await f.client.request('library.import', {
        path: f.path,
        sha256: 'b'.repeat(64),
        idempotencyKey: 'changed-source',
      });
      expect(a.type).toBe('accepted');
      await f.client.wait(
        (x) =>
          x.type === 'event' && x.jobId === a.jobId && x.state === 'failed',
      );
      const job = await f.client.request('job.get', { jobId: a.jobId });
      expect(job.payload.failureCode).toBe('SOURCE_CHANGED');
      expect((await f.client.request('history.list')).payload.items).toEqual(
        [],
      );
    } finally {
      await f.client.stop();
      f.dispose();
    }
  });
  it('persists checkpoints/results without the local source path and supports offline reopen', async () => {
    const f = await local();
    try {
      const { accepted, job } = await imported(f);
      await f.client.stop();
      const db = await openLibrary(f.root);
      try {
        const saved = db.getJob(accepted.jobId)!;
        expect(saved.status).toBe('completed');
        expect(JSON.stringify(saved)).not.toContain(f.root);
        expect(JSON.stringify(saved)).not.toContain(f.path);
        expect(saved.paperId).toBe(job.result.paperId);
      } finally {
        db.close();
      }
      const reopened = new HostClient(f.root);
      try {
        const same = await reopened.request('library.import', {
          path: f.path,
          sha256: digest(f.bytes),
          idempotencyKey: 'import-one',
        });
        expect(same).toMatchObject({
          type: 'accepted',
          jobId: accepted.jobId,
          payload: { duplicate: true },
        });
        expect(
          (await reopened.request('history.list')).payload.items,
        ).toHaveLength(1);
      } finally {
        await reopened.stop();
      }
    } finally {
      await f.client.stop();
      f.dispose();
    }
  });
});

import { spawnSync } from 'node:child_process';
function cli(root: string, method: string, payload: unknown) {
  const r = spawnSync(
    process.execPath,
    [
      join(project, 'tools/backend-cli.mjs'),
      '--library-root',
      root,
      method,
      JSON.stringify(payload),
    ],
    {
      cwd: project,
      encoding: 'utf8',
      timeout: 20000,
      killSignal: 'SIGKILL',
      shell: false,
    },
  );
  return {
    ...r,
    rows: (r.stdout ?? '')
      .trim()
      .split(/\r?\n/)
      .filter(Boolean)
      .map((s) => JSON.parse(s)),
  };
}
describe('B07 real backend CLI completion semantics', () => {
  it('waits for import/parse durable terminal results and supports history without Flutter', () => {
    const f = temporary(),
      bytes = pdf('single-column').bytes,
      path = join(f.root, 'cli owned.pdf');
    writeFileSync(path, bytes);
    try {
      const imported = cli(f.root, 'library.import', {
        path,
        sha256: digest(bytes),
        idempotencyKey: 'cli-import',
      });
      expect(imported.error).toBeUndefined();
      expect(imported.status).toBe(0);
      const final = imported.rows.at(-1);
      expect(final).toMatchObject({
        type: 'result',
        method: 'job.get',
        payload: { state: 'completed' },
      });
      expect(final.payload.result.documentVersionId).toBeTruthy();
      const parsed = cli(f.root, 'document.parse', {
        documentVersionId: final.payload.result.documentVersionId,
        idempotencyKey: 'cli-parse',
      });
      expect(parsed.status).toBe(0);
      expect(parsed.rows.at(-1)).toMatchObject({
        type: 'result',
        method: 'job.get',
        payload: { state: 'completed' },
      });
      const history = cli(f.root, 'history.list', {});
      expect(history.status).toBe(0);
      expect(history.rows.at(-1).payload.items).toHaveLength(1);
    } finally {
      f.dispose();
    }
  }, 30000);
  it('does not exit success merely because a failed import was accepted', () => {
    const f = temporary();
    try {
      const r = cli(f.root, 'library.import', {
        path: join(f.root, 'missing.pdf'),
        sha256: 'a'.repeat(64),
        idempotencyKey: 'cli-failure',
      });
      expect(r.error).toBeUndefined();
      expect(r.status).toBe(1);
      expect(r.rows.at(-1)).toMatchObject({
        type: 'result',
        method: 'job.get',
        payload: { state: 'failed' },
      });
    } finally {
      f.dispose();
    }
  });
  it('rejects unavailable paid analysis as failure, not success of the host process', () => {
    const f = temporary();
    try {
      const r = cli(f.root, 'analysis.start', { idempotencyKey: 'never-pay' });
      expect(r.status).toBe(1);
      expect(r.rows.at(-1).type).toBe('error');
    } finally {
      f.dispose();
    }
  });
  it('rejects malformed CLI payload without starting a worker', () => {
    const f = temporary();
    try {
      const r = spawnSync(
        process.execPath,
        [
          join(project, 'tools/backend-cli.mjs'),
          '--library-root',
          f.root,
          'history.list',
          '{',
        ],
        { cwd: project, encoding: 'utf8', timeout: 5000 },
      );
      expect(r.status).toBe(2);
      expect(r.stdout).toBe('');
      expect(r.stderr).toContain('CLI_INVALID_ARGUMENT');
    } finally {
      f.dispose();
    }
  });
});

import { validateEnvelope } from '../../services/host/src/main.js';
describe('B07 manual data and process-boundary invariants', () => {
  it('preserves manual metadata/classification/organization across parsing and does not duplicate a revision on retry', async () => {
    const f = await local();
    try {
      const a = await imported(f),
        id = a.job.result.paperId,
        payload = {
          paperId: id,
          patch: { title: 'Human retained title' },
          idempotencyKey: 'manual-title',
        },
        revision = await f.client.request('metadata.revise', payload);
      expect(revision.type).toBe('accepted');
      await f.client.wait(
        (x) =>
          x.type === 'event' &&
          x.jobId === revision.jobId &&
          x.state === 'completed',
      );
      const again = await f.client.request('metadata.revise', payload);
      expect(again).toMatchObject({
        jobId: revision.jobId,
        payload: { duplicate: true },
      });
      const classified = await f.client.request('classification.set', {
        paperId: id,
        patch: { subject: ['Owned subject'] },
        idempotencyKey: 'manual-subject',
      });
      expect(classified.type).toBe('accepted');
      await f.client.wait(
        (x) =>
          x.type === 'event' &&
          x.jobId === classified.jobId &&
          x.state === 'completed',
      );
      const organized = await f.client.request('paper.update', {
        paperId: id,
        patch: { tags: ['owned'], favorite: true, readingState: 'read' },
        idempotencyKey: 'manual-state',
      });
      await f.client.wait(
        (x) =>
          x.type === 'event' &&
          x.jobId === organized.jobId &&
          x.state === 'completed',
      );
      const parse = await f.client.request('document.parse', {
        documentVersionId: a.job.result.documentVersionId,
        idempotencyKey: 'after-manual',
      });
      await f.client.wait(
        (x) =>
          x.type === 'event' &&
          x.jobId === parse.jobId &&
          x.state === 'completed',
      );
      const opened = await f.client.request('paper.open', { paperId: id });
      expect(opened.payload.card.title.value).toBe('Human retained title');
      expect(opened.payload.card.classification.subject).toMatchObject({
        manual: true,
        values: ['Owned subject'],
      });
      expect(opened.payload.card).toMatchObject({
        tags: ['owned'],
        favorite: true,
        readingState: 'read',
      });
      expect(opened.payload.metadataRevisions).toHaveLength(1);
      expect(f.client.rows.every((x) => validateEnvelope(x))).toBe(true);
    } finally {
      await f.client.stop();
      f.dispose();
    }
  }, 30000);
  it('soft deletes and restores the same Paper ID through durable jobs', async () => {
    const f = await local();
    try {
      const a = await imported(f),
        id = a.job.result.paperId,
        deleted = await f.client.request('paper.delete', {
          paperId: id,
          idempotencyKey: 'delete-once',
        });
      await f.client.wait(
        (x) =>
          x.type === 'event' &&
          x.jobId === deleted.jobId &&
          x.state === 'completed',
      );
      expect(
        (await f.client.request('history.list')).payload.items,
      ).toHaveLength(0);
      expect(
        (await f.client.request('history.list', { deleted: 'only' })).payload
          .items[0].paperId,
      ).toBe(id);
      const restored = await f.client.request('paper.restore', {
        paperId: id,
        idempotencyKey: 'restore-once',
      });
      await f.client.wait(
        (x) =>
          x.type === 'event' &&
          x.jobId === restored.jobId &&
          x.state === 'completed',
      );
      expect(
        (await f.client.request('history.list')).payload.items[0].paperId,
      ).toBe(id);
    } finally {
      await f.client.stop();
      f.dispose();
    }
  });
  it('marks a persisted unfinished job interrupted and never replays it on the same idempotency retry', async () => {
    const f = await local();
    try {
      const a = await imported(f);
      await f.client.stop();
      const db = await openLibrary(f.root);
      try {
        const old = db.getJob(a.accepted.jobId)!;
        db.transaction((w) =>
          w.putJob({
            ...old,
            status: 'running',
            checkpoint: {
              ...(old.checkpoint as object),
              state: 'analyzing',
              sequence: 50,
            },
          }),
        );
      } finally {
        db.close();
      }
      const reopened = new HostClient(f.root);
      try {
        const again = await reopened.request('library.import', {
          path: f.path,
          sha256: digest(f.bytes),
          idempotencyKey: 'import-one',
        });
        expect(again).toMatchObject({
          type: 'accepted',
          jobId: a.accepted.jobId,
          payload: { state: 'interrupted', duplicate: true },
        });
        const saved = await reopened.request('job.get', { jobId: again.jobId });
        expect(saved.payload).toMatchObject({
          state: 'interrupted',
          failureCode: 'PROCESS_RESTARTED',
          sequence: 51,
        });
        expect(
          (await reopened.request('history.list')).payload.items,
        ).toHaveLength(1);
      } finally {
        await reopened.stop();
      }
    } finally {
      await f.client.stop();
      f.dispose();
    }
  });
});

import { protocolClient } from './fixtures.js';
import { MethodRegistry } from '../../services/host/src/ipc/methods.js';
import { blankPdf, fixtureHttp } from '../import/fixtures.js';
describe('B07 DOI mock transport with real SQLite and existing confirmation rules', () => {
  it('finishes metadata-only import as partial and preserves publication precision/source', async () => {
    const f = temporary(),
      db = await openLibrary(f.root),
      http = fixtureHttp(await blankPdf()),
      client = protocolClient(new MethodRegistry(db, { http }));
    try {
      const a = await client.request('doi.resolve', {
        doi: '10.5555/pov.001',
        downloadOpenAccess: false,
        idempotencyKey: 'metadata-only',
      });
      expect(a.type).toBe('accepted');
      await client.wait(
        (x) =>
          x.type === 'event' && x.jobId === a.jobId && x.state === 'partial',
      );
      const job = await client.request('job.get', { jobId: a.jobId });
      expect(job.payload).toMatchObject({
        state: 'partial',
        result: {
          status: 'metadata_only',
          documentVersionId: null,
          fulltextStatus: 'not_requested',
        },
      });
      const h = await client.request('history.list');
      expect(h.payload.items[0].publicationDate).toMatchObject({
        value: '2024',
        precision: 'year',
        source: { source: 'crossref' },
      });
      expect(h.payload.items[0].authors.values).toHaveLength(2);
      expect(http.bytes).not.toHaveBeenCalled();
    } finally {
      await client.stop();
      db.close();
      f.dispose();
    }
  });
  it('waits for explicit identity/version confirmation and keeps one Job/idempotent operation', async () => {
    const f = temporary(),
      db = await openLibrary(f.root),
      http = fixtureHttp(await blankPdf()),
      client = protocolClient(new MethodRegistry(db, { http }));
    try {
      const a = await client.request('doi.resolve', {
        doi: '10.5555/pov.001',
        idempotencyKey: 'doi-candidate',
      });
      expect(a.type).toBe('accepted');
      await client.wait(
        (x) =>
          x.type === 'event' &&
          x.jobId === a.jobId &&
          x.state === 'waiting_user',
      );
      const candidate = await client.request('import.candidate', {
        jobId: a.jobId,
      });
      expect(candidate.payload.status).toBe('confirmation_required');
      expect(db.listDocumentVersions(candidate.payload.paperId)).toHaveLength(
        0,
      );
      const payload = {
          jobId: a.jobId,
          doi: '10.5555/pov.001',
          sha256: candidate.payload.candidate.sha256,
          manuscript: 'published',
          identityConfirmed: true,
          idempotencyKey: 'confirm-once',
        },
        confirmed = await client.request('library.confirm', payload);
      expect(confirmed).toMatchObject({
        type: 'accepted',
        jobId: a.jobId,
        payload: { duplicate: false },
      });
      await client.wait(
        (x) =>
          x.type === 'event' && x.jobId === a.jobId && x.state === 'completed',
      );
      const again = await client.request('library.confirm', payload);
      expect(again).toMatchObject({
        type: 'accepted',
        jobId: a.jobId,
        payload: { duplicate: true },
      });
      expect(db.listDocumentVersions(candidate.payload.paperId)).toHaveLength(
        1,
      );
      const calls = http.json.mock.calls.length;
      const originalRetry = await client.request('doi.resolve', {
        doi: '10.5555/pov.001',
        idempotencyKey: 'doi-candidate',
      });
      expect(originalRetry).toMatchObject({
        jobId: a.jobId,
        payload: { duplicate: true },
      });
      expect(http.json.mock.calls).toHaveLength(calls);
    } finally {
      await client.stop();
      db.close();
      f.dispose();
    }
  }, 20000);
  it('requires a refreshed confirmation after intervening manual metadata and never silently overwrites it', async () => {
    const f = temporary(),
      db = await openLibrary(f.root),
      http = fixtureHttp(await blankPdf()),
      client = protocolClient(new MethodRegistry(db, { http }));
    try {
      const a = await client.request('doi.resolve', {
        doi: '10.5555/pov.001',
        idempotencyKey: 'doi-before-human',
      });
      await client.wait(
        (x) =>
          x.type === 'event' &&
          x.jobId === a.jobId &&
          x.state === 'waiting_user',
      );
      const candidate = await client.request('import.get', { jobId: a.jobId }),
        id = candidate.payload.paperId,
        revise = await client.request('metadata.revise', {
          paperId: id,
          patch: { title: 'Keep human title' },
          idempotencyKey: 'human-intervene',
        });
      await client.wait(
        (x) =>
          x.type === 'event' &&
          x.jobId === revise.jobId &&
          x.state === 'completed',
      );
      const value = {
          jobId: a.jobId,
          doi: '10.5555/pov.001',
          sha256: candidate.payload.candidate.sha256,
          manuscript: 'published',
          identityConfirmed: true,
        },
        first = await client.request('library.confirm', {
          ...value,
          idempotencyKey: 'stale-confirm',
        });
      expect(first.type).toBe('accepted');
      await client.wait(
        (x) =>
          x.type === 'event' && x.jobId === a.jobId && x.state === 'failed',
      );
      expect(
        (await client.request('job.get', { jobId: a.jobId })).payload
          .failureCode,
      ).toBe('METADATA_CHANGED_RECONFIRM');
      expect(db.listDocumentVersions(id)).toHaveLength(0);
      const refreshed = await client.request('library.refreshConfirmation', {
        jobId: a.jobId,
        idempotencyKey: 'refresh-after-human',
      });
      expect(refreshed.type).toBe('accepted');
      await client.wait(
        (x) =>
          x.type === 'event' &&
          x.jobId === a.jobId &&
          x.sequence > 0 &&
          x.state === 'waiting_user' &&
          x.requestId === refreshed.requestId,
      );
      const last = await client.request('library.confirm', {
        ...value,
        idempotencyKey: 'fresh-confirm',
      });
      expect(last.type).toBe('accepted');
      await client.wait(
        (x) =>
          x.type === 'event' && x.jobId === a.jobId && x.state === 'completed',
      );
      expect(
        (await client.request('paper.open', { paperId: id })).payload.card.title
          .value,
      ).toBe('Keep human title');
    } finally {
      await client.stop();
      db.close();
      f.dispose();
    }
  }, 20000);
});

import { LibraryService as R1LibraryService } from '../../services/host/src/library/library-service.js';
import {
  addPaper as r1AddPaper,
  record as r1Record,
} from '../library/fixtures.js';
async function r1Read(
  client: ReturnType<typeof protocolClient>,
  ref: any,
  maxBytes = 24575,
): Promise<any> {
  const chunks: Buffer[] = [];
  let offset = 0;
  do {
    const response = await client.request('paper.read', {
      paperId: ref.paperId,
      section: ref.section,
      sha256: ref.sha256,
      offset,
      maxBytes,
    });
    expect(response.type).toBe('result');
    expect(
      Buffer.byteLength(JSON.stringify(response) + String.fromCharCode(10)),
    ).toBeLessThanOrEqual(65536);
    const p = response.payload,
      bytes = Buffer.from(p.data, 'base64');
    expect(p.encoding).toBe('base64');
    expect(p.sha256).toBe(ref.sha256);
    expect(p.byteLength).toBe(ref.byteLength);
    expect(p.offset).toBe(offset);
    expect(bytes.toString('base64')).toBe(p.data);
    expect(bytes.length).toBeLessThanOrEqual(maxBytes);
    chunks.push(bytes);
    offset += bytes.length;
    expect(p.nextOffset).toBe(offset < ref.byteLength ? offset : null);
    expect(p.eof).toBe(offset === ref.byteLength);
    if (offset < ref.byteLength) expect(bytes.length).toBeGreaterThan(0);
  } while (offset < ref.byteLength);
  const all = Buffer.concat(chunks);
  expect(all.length).toBe(ref.byteLength);
  expect(digest(all)).toBe(ref.sha256);
  return JSON.parse(all.toString('utf8'));
}
describe('B07 R1-02 lossless bounded paper opening', () => {
  it('opens seventy accepted legal revisions and reads all original sections before and after reopening', async () => {
    const f = temporary();
    let db = await openLibrary(f.root),
      client = protocolClient(new MethodRegistry(db));
    const paper = r1AddPaper(db),
      titles: string[] = [];
    try {
      for (let i = 0; i < 70; i++) {
        const title = 'Revision ' + i + ' ' + 'T'.repeat(1000);
        titles.push(title);
        const a = await client.request('metadata.revise', {
          paperId: paper.id,
          patch: { title },
          idempotencyKey: 'R1-history-' + i,
        });
        expect(a.type).toBe('accepted');
        await client.wait(
          (v) =>
            v.type === 'event' &&
            v.jobId === a.jobId &&
            v.state === 'completed',
        );
      }
      const opened = await client.request('paper.open', { paperId: paper.id });
      expect(opened.type).toBe('result');
      expect(opened.payload.dataMode).toBe('referenced');
      expect(opened.payload.card.title.value).toBe(titles.at(-1));
      expect(Buffer.byteLength(JSON.stringify(opened))).toBeLessThan(65536);
      const refs = opened.payload.references;
      expect(Object.keys(refs).sort()).toEqual(
        [
          'paper',
          'card',
          'bibliographicRecords',
          'metadataRevisions',
          'documentVersions',
          'latestJob',
        ].sort(),
      );
      const expected = {
        paper: db.getPaper(paper.id),
        card: opened.payload.card,
        bibliographicRecords: db.listBibliographicRecords(paper.id),
        metadataRevisions: db.listMetadataRevisions(paper.id),
        documentVersions: db.listDocumentVersions(paper.id),
        latestJob: db.getLatestJob(paper.id),
      };
      expect(expected.bibliographicRecords).toHaveLength(71);
      expect(expected.metadataRevisions).toHaveLength(70);
      for (const key of Object.keys(refs))
        expect(await r1Read(client, refs[key])).toEqual(
          expected[key as keyof typeof expected],
        );
      await client.stop();
      db.close();
      db = await openLibrary(f.root);
      client = protocolClient(new MethodRegistry(db));
      for (const key of Object.keys(refs))
        expect(await r1Read(client, refs[key])).toEqual(
          expected[key as keyof typeof expected],
        );
    } finally {
      await client.stop();
      db.close();
      f.dispose();
    }
  }, 30000);
  it('reads a single oversized legal Unicode record and full author/source data without truncation', async () => {
    const f = temporary(),
      db = await openLibrary(f.root),
      record = r1Record();
    record.title = 'Unicode ' + '📄'.repeat(6000);
    record.authors = Array.from({ length: 200 }, (_, i) => ({
      id: 'a' + i,
      name: ('作者📄e\u0301-' + i + ' ').repeat(30),
    }));
    const paper = r1AddPaper(db, record),
      client = protocolClient(new MethodRegistry(db));
    try {
      expect(Buffer.byteLength(JSON.stringify(record))).toBeGreaterThan(65536);
      const opened = await client.request('paper.open', { paperId: paper.id });
      expect(opened.type).toBe('result');
      expect(opened.payload.dataMode).toBe('referenced');
      expect(opened.payload.card).toBeNull();
      const refs = opened.payload.references,
        card = await r1Read(client, refs.card),
        records = await r1Read(client, refs.bibliographicRecords);
      expect(records).toEqual([record]);
      expect(card.title.value).toBe(record.title);
      expect(card.authors.values).toEqual(record.authors);
      expect(card.title.source.source).toBe('crossref');
      const again = await client.request('paper.read', {
        paperId: paper.id,
        section: 'bibliographicRecords',
        sha256: refs.bibliographicRecords.sha256,
        offset: refs.bibliographicRecords.byteLength,
        maxBytes: 1,
      });
      expect(again.payload).toMatchObject({
        data: '',
        eof: true,
        nextOffset: null,
      });
    } finally {
      await client.stop();
      db.close();
      f.dispose();
    }
  });
  it('keeps the complete existing inline shape for an ordinary sourced paper', async () => {
    const f = temporary(),
      db = await openLibrary(f.root),
      record = r1Record(),
      paper = r1AddPaper(db, record),
      client = protocolClient(new MethodRegistry(db));
    try {
      const r = await client.request('paper.open', { paperId: paper.id });
      expect(r.type).toBe('result');
      expect(r.payload.dataMode).toBe('inline');
      expect(r.payload.bibliographicRecords).toEqual([record]);
      expect(r.payload.metadataRevisions).toEqual([]);
      expect(r.payload.card.title.value).toBe(record.title);
      expect(r.payload.card.authors.values).toEqual(record.authors);
      expect(r.payload.card.firstAffiliation.value.name).toBe(
        record.affiliations[0]!.name,
      );
    } finally {
      await client.stop();
      db.close();
      f.dispose();
    }
  });
  it('binds reads to the current section hash and rejects mixed snapshots or out-of-range offsets', async () => {
    const f = temporary(),
      db = await openLibrary(f.root),
      paper = r1AddPaper(db),
      client = protocolClient(new MethodRegistry(db)),
      bytes = Buffer.from(
        JSON.stringify(db.listBibliographicRecords(paper.id)),
      ),
      ref = {
        paperId: paper.id,
        section: 'bibliographicRecords',
        sha256: digest(bytes),
        byteLength: bytes.length,
      };
    try {
      expect(await r1Read(client, ref)).toEqual(
        db.listBibliographicRecords(paper.id),
      );
      const range = await client.request('paper.read', {
        paperId: paper.id,
        section: ref.section,
        sha256: ref.sha256,
        offset: bytes.length + 1,
      });
      expect(range).toMatchObject({
        type: 'error',
        error: { code: 'PAPER_READ_RANGE' },
      });
      new R1LibraryService(db).reviseMetadata(paper.id, {
        title: 'A new immutable revision',
      });
      const stale = await client.request('paper.read', {
        paperId: paper.id,
        section: ref.section,
        sha256: ref.sha256,
        offset: 0,
      });
      expect(stale).toMatchObject({
        type: 'error',
        error: { code: 'PAPER_CONTENT_CHANGED' },
      });
      const forged = await client.request('paper.read', {
        paperId: paper.id,
        section: 'card',
        sha256: '0'.repeat(64),
        offset: 0,
      });
      expect(forged).toMatchObject({
        type: 'error',
        error: { code: 'PAPER_CONTENT_CHANGED' },
      });
    } finally {
      await client.stop();
      db.close();
      f.dispose();
    }
  });
  it.each([
    { section: '../outside' },
    { offset: -1 },
    { maxBytes: 24577 },
    { sha256: 'not-a-hash' },
    { path: 'arbitrary-file' },
  ])(
    'validates reference-only read payload %j before access',
    async (patch) => {
      const f = temporary(),
        db = await openLibrary(f.root),
        paper = r1AddPaper(db),
        client = protocolClient(new MethodRegistry(db));
      try {
        const r = await client.request('paper.read', {
          paperId: paper.id,
          section: 'paper',
          sha256: '0'.repeat(64),
          offset: 0,
          ...patch,
        });
        expect(r).toMatchObject({
          type: 'error',
          error: { code: 'INVALID_PAYLOAD' },
        });
      } finally {
        await client.stop();
        db.close();
        f.dispose();
      }
    },
  );
  it('does not read missing or soft-deleted papers through a reference', async () => {
    const f = temporary(),
      db = await openLibrary(f.root),
      paper = r1AddPaper(db),
      client = protocolClient(new MethodRegistry(db));
    try {
      const missing = await client.request('paper.read', {
        paperId: '11111111-1111-4111-8111-111111111111',
        section: 'paper',
        sha256: '0'.repeat(64),
        offset: 0,
      });
      expect(missing.error.code).toBe('PAPER_NOT_FOUND');
      new R1LibraryService(db).deletePaper(paper.id);
      const deleted = await client.request('paper.read', {
        paperId: paper.id,
        section: 'paper',
        sha256: '0'.repeat(64),
        offset: 0,
      });
      expect(deleted.error.code).toBe('PAPER_DELETED');
    } finally {
      await client.stop();
      db.close();
      f.dispose();
    }
  });
});
describe('B07 R1-03 runner-owned persistent continuation counts', () => {
  it('preserves successful confirmation count, duplicate action, and independent reopen', async () => {
    const f = temporary();
    let db = await openLibrary(f.root),
      client = protocolClient(
        new MethodRegistry(db, { http: fixtureHttp(await blankPdf()) }),
      );
    try {
      const a = await client.request('doi.resolve', {
        doi: '10.5555/pov.001',
        idempotencyKey: 'R1-count-start',
      });
      await client.wait(
        (v) =>
          v.type === 'event' &&
          v.jobId === a.jobId &&
          v.state === 'waiting_user',
      );
      expect(
        (await client.request('job.get', { jobId: a.jobId })).payload
          .retryCount,
      ).toBe(0);
      const c = await client.request('import.candidate', { jobId: a.jobId }),
        payload = {
          jobId: a.jobId,
          doi: '10.5555/pov.001',
          sha256: c.payload.candidate.sha256,
          manuscript: 'published',
          identityConfirmed: true,
          idempotencyKey: 'R1-count-confirm',
        };
      const yes = await client.request('library.confirm', payload);
      expect(yes.jobId).toBe(a.jobId);
      await client.wait(
        (v) =>
          v.type === 'event' && v.jobId === a.jobId && v.state === 'completed',
      );
      expect(
        (await client.request('job.get', { jobId: a.jobId })).payload
          .retryCount,
      ).toBe(1);
      expect(
        (await client.request('library.confirm', payload)).payload.duplicate,
      ).toBe(true);
      expect(db.getJob(a.jobId)?.retryCount).toBe(1);
      await client.stop();
      db.close();
      db = await openLibrary(f.root);
      client = protocolClient(new MethodRegistry(db));
      expect(
        (await client.request('job.get', { jobId: a.jobId })).payload
          .retryCount,
      ).toBe(1);
    } finally {
      await client.stop();
      db.close();
      f.dispose();
    }
  }, 20000);
  it('accumulates failed confirmation, refresh, and reconfirm without double-counting action retries', async () => {
    const f = temporary();
    let db = await openLibrary(f.root),
      client = protocolClient(
        new MethodRegistry(db, { http: fixtureHttp(await blankPdf()) }),
      );
    try {
      const a = await client.request('doi.resolve', {
        doi: '10.5555/pov.001',
        idempotencyKey: 'R1-count-refresh',
      });
      await client.wait(
        (v) =>
          v.type === 'event' &&
          v.jobId === a.jobId &&
          v.state === 'waiting_user',
      );
      const c = await client.request('import.candidate', { jobId: a.jobId }),
        value = {
          jobId: a.jobId,
          doi: '10.5555/pov.001',
          sha256: c.payload.candidate.sha256,
          manuscript: 'published',
          identityConfirmed: true,
        };
      new R1LibraryService(db).reviseMetadata(c.payload.paperId, {
        title: 'Keep human count test',
      });
      await client.request('library.confirm', {
        ...value,
        idempotencyKey: 'R1-stale-count',
      });
      await client.wait(
        (v) =>
          v.type === 'event' && v.jobId === a.jobId && v.state === 'failed',
      );
      expect(
        (await client.request('job.get', { jobId: a.jobId })).payload
          .retryCount,
      ).toBe(1);
      const refreshPayload = {
          jobId: a.jobId,
          idempotencyKey: 'R1-refresh-count',
        },
        refresh = await client.request(
          'library.refreshConfirmation',
          refreshPayload,
        );
      await client.wait(
        (v) =>
          v.type === 'event' &&
          v.jobId === a.jobId &&
          v.requestId === refresh.requestId &&
          v.state === 'waiting_user',
      );
      expect(
        (await client.request('job.get', { jobId: a.jobId })).payload
          .retryCount,
      ).toBe(2);
      expect(
        (await client.request('library.refreshConfirmation', refreshPayload))
          .payload.duplicate,
      ).toBe(true);
      expect(db.getJob(a.jobId)?.retryCount).toBe(2);
      const lastPayload = { ...value, idempotencyKey: 'R1-reconfirm-count' };
      await client.request('library.confirm', lastPayload);
      await client.wait(
        (v) =>
          v.type === 'event' && v.jobId === a.jobId && v.state === 'completed',
      );
      expect(
        (await client.request('job.get', { jobId: a.jobId })).payload
          .retryCount,
      ).toBe(3);
      expect(
        (await client.request('library.confirm', lastPayload)).payload
          .duplicate,
      ).toBe(true);
      expect(db.getJob(a.jobId)?.retryCount).toBe(3);
      await client.stop();
      db.close();
      db = await openLibrary(f.root);
      client = protocolClient(new MethodRegistry(db));
      expect(
        (await client.request('job.get', { jobId: a.jobId })).payload
          .retryCount,
      ).toBe(3);
    } finally {
      await client.stop();
      db.close();
      f.dispose();
    }
  }, 20000);
});

function r2HistoryPaper(
  db: Awaited<ReturnType<typeof openLibrary>>,
  index = 0,
  large = true,
) {
  const record = r1Record();
  record.title =
    'R2 owned ' + index + ' ' + (large ? '📄'.repeat(6000) : 'small title');
  if (large)
    record.authors = Array.from({ length: 200 }, (_, i) => ({
      id: 'a' + i,
      name: ('作者📄é-' + i + ' ').repeat(30),
    }));
  return {
    record,
    paper: r1AddPaper(db, record, {
      importedAt: new Date(Date.UTC(2025, 0, 1, 0, 0, index)).toISOString(),
    }),
  };
}
async function r2HistoryRead(
  client: ReturnType<typeof protocolClient>,
  ref: any,
) {
  const buffers: Buffer[] = [];
  let offset = 0;
  do {
    const r = await client.request('history.read', {
      paperId: ref.paperId,
      sha256: ref.sha256,
      offset,
      maxBytes: 24575,
    });
    expect(r.type).toBe('result');
    expect(
      Buffer.byteLength(JSON.stringify(r) + String.fromCharCode(10)),
    ).toBeLessThanOrEqual(65536);
    const v = r.payload,
      b = Buffer.from(v.data, 'base64');
    expect(v.sha256).toBe(ref.sha256);
    expect(v.byteLength).toBe(ref.byteLength);
    expect(v.offset).toBe(offset);
    expect(b.toString('base64')).toBe(v.data);
    expect(b.length).toBeLessThanOrEqual(24575);
    buffers.push(b);
    offset += b.length;
    expect(v.nextOffset).toBe(offset < ref.byteLength ? offset : null);
    expect(v.eof).toBe(offset === ref.byteLength);
    if (offset < ref.byteLength) expect(b.length).toBeGreaterThan(0);
  } while (offset < ref.byteLength);
  const bytes = Buffer.concat(buffers);
  expect(digest(bytes)).toBe(ref.sha256);
  expect(bytes.length).toBe(ref.byteLength);
  return JSON.parse(bytes.toString('utf8'));
}
describe('B07 R2-01 discoverable bounded history cards and pages', () => {
  it('discovers an oversized pageSize1 card with explicit four-field preview and complete source reference', async () => {
    const f = temporary(),
      db = await openLibrary(f.root),
      { paper, record } = r2HistoryPaper(db),
      client = protocolClient(new MethodRegistry(db)),
      expected = new R1LibraryService(db).history.list({ pageSize: 1 })
        .items[0]!;
    try {
      expect(Buffer.byteLength(JSON.stringify(expected))).toBeGreaterThan(
        65536,
      );
      const row = await client.request('history.list', { pageSize: 1 });
      expect(row.type).toBe('result');
      expect(row.payload.items).toHaveLength(1);
      const item = row.payload.items[0];
      expect(item).toMatchObject({
        paperId: paper.id,
        dataMode: 'referenced',
        cardReference: {
          paperId: paper.id,
          section: 'card',
          readMethod: 'history.read',
        },
      });
      expect(item.summary.title.truncated).toBe(true);
      expect(record.title!.startsWith(item.summary.title.value)).toBe(true);
      expect(item.summary.title.source).toEqual(expected.title.source);
      expect(item.summary.authors).toMatchObject({
        totalCount: 200,
        truncated: true,
        state: 'known',
      });
      expect(item.summary.authors.names).toHaveLength(2);
      expect(item.summary.publicationDate).toMatchObject(
        expected.publicationDate,
      );
      expect(item.summary.firstAffiliation.value).toBe(
        record.affiliations[0]!.name,
      );
      expect(item.summary.firstAffiliation.source).toEqual(
        expected.firstAffiliation.source,
      );
      expect(await r2HistoryRead(client, item.cardReference)).toEqual(expected);
      expect(db.getPaper(paper.id)?.lastOpenedAt).toBeNull();
      expect(
        Buffer.byteLength(JSON.stringify(row) + String.fromCharCode(10)),
      ).toBeLessThanOrEqual(65536);
    } finally {
      await client.stop();
      db.close();
      f.dispose();
    }
  });
  it('keeps ordinary cards in a mixed page with the oversized newest card and the original order', async () => {
    const f = temporary(),
      db = await openLibrary(f.root);
    r2HistoryPaper(db, 0, false);
    r2HistoryPaper(db, 1, false);
    r2HistoryPaper(db, 2, true);
    const client = protocolClient(new MethodRegistry(db)),
      expected = new R1LibraryService(db).history.list({
        pageSize: 3,
        sort: 'imported',
      });
    try {
      const r = await client.request('history.list', {
        pageSize: 3,
        sort: 'imported',
      });
      expect(r.type).toBe('result');
      expect(r.payload.items.map((x: any) => x.paperId)).toEqual(
        expected.items.map((x) => x.paperId),
      );
      expect(r.payload.items[0].dataMode).toBe('referenced');
      expect(r.payload.items.slice(1)).toEqual(expected.items.slice(1));
      expect(r.payload.nextCursor).toBeNull();
      expect(r.payload.transport).toMatchObject({
        pageSizeLimit: 10,
        effectivePageSize: 3,
      });
    } finally {
      await client.stop();
      db.close();
      f.dispose();
    }
  });
  it('bounds a full requested200 mixed page and follows real keyset cursors without lost or duplicate papers', async () => {
    const f = temporary(),
      db = await openLibrary(f.root);
    for (let i = 0; i < 23; i++) r2HistoryPaper(db, i, i % 2 === 0);
    const client = protocolClient(new MethodRegistry(db)),
      expected = new R1LibraryService(db).history
        .list({ pageSize: 200, sort: 'imported' })
        .items.map((x) => x.paperId),
      seen: string[] = [];
    let cursor: string | undefined;
    try {
      do {
        const r = await client.request('history.list', {
          pageSize: 200,
          sort: 'imported',
          ...(cursor ? { cursor } : {}),
        });
        expect(r.type).toBe('result');
        expect(r.payload.transport).toMatchObject({
          pageSizeLimit: 10,
          effectivePageSize: 10,
        });
        expect(r.payload.items.length).toBeGreaterThan(0);
        expect(r.payload.items.length).toBeLessThanOrEqual(10);
        expect(
          Buffer.byteLength(JSON.stringify(r) + String.fromCharCode(10)),
        ).toBeLessThanOrEqual(65536);
        seen.push(...r.payload.items.map((x: any) => x.paperId));
        cursor = r.payload.nextCursor ?? undefined;
      } while (cursor);
      expect(seen).toEqual(expected);
      expect(new Set(seen).size).toBe(23);
    } finally {
      await client.stop();
      db.close();
      f.dispose();
    }
  }, 30000);
  it('preserves manual title and four-field/source data after reopening, without reading mutating lastOpenedAt', async () => {
    const f = temporary();
    let db = await openLibrary(f.root);
    const { paper } = r2HistoryPaper(db),
      service = new R1LibraryService(db);
    service.reviseMetadata(paper.id, {
      title: 'Manual R2 history ' + 'X'.repeat(1000),
    });
    service.organize(paper.id, {
      favorite: true,
      tags: ['R2'],
      readingState: 'read',
    });
    let client = protocolClient(new MethodRegistry(db));
    const q = {
        pageSize: 1,
        sort: 'published',
        search: 'Manual R2 history',
        tag: 'R2',
        favorite: true,
        readingState: 'read',
      },
      expected = service.history.list(q).items[0]!;
    try {
      const r = await client.request('history.list', q);
      expect(r.type).toBe('result');
      const ref = r.payload.items[0].cardReference;
      expect(r.payload.items[0].summary.title.source).toEqual({
        source: 'manual',
        verified: true,
      });
      expect(await r2HistoryRead(client, ref)).toEqual(expected);
      await client.stop();
      db.close();
      db = await openLibrary(f.root);
      client = protocolClient(new MethodRegistry(db));
      expect(await r2HistoryRead(client, ref)).toEqual(expected);
      const again = await client.request('history.list', q);
      expect(again.payload.items[0].paperId).toBe(paper.id);
      expect(again.payload.items[0].summary.title.source.source).toBe('manual');
      expect(db.getPaper(paper.id)?.lastOpenedAt).toBeNull();
    } finally {
      await client.stop();
      db.close();
      f.dispose();
    }
  });
  it.each([
    { sort: 'published' },
    { search: 'something' },
    { tag: 'other' },
    { favorite: true },
    { readingState: 'read' },
    { deleted: 'include' },
  ])('retains cursor query isolation when filters change %j', async (patch) => {
    const f = temporary(),
      db = await openLibrary(f.root);
    r2HistoryPaper(db, 0, false);
    r2HistoryPaper(db, 1, false);
    const client = protocolClient(new MethodRegistry(db));
    try {
      const first = await client.request('history.list', {
        pageSize: 1,
        sort: 'imported',
      });
      expect(first.payload.nextCursor).toBeTruthy();
      const r = await client.request('history.list', {
        pageSize: 1,
        sort: 'imported',
        cursor: first.payload.nextCursor,
        ...patch,
      });
      expect(r).toMatchObject({
        type: 'error',
        error: { code: 'INVALID_HISTORY_CURSOR' },
      });
    } finally {
      await client.stop();
      db.close();
      f.dispose();
    }
  });
  it('rejects a mutated cursor and a stale large-card reference rather than mixing versions', async () => {
    const f = temporary(),
      db = await openLibrary(f.root);
    r2HistoryPaper(db, 0);
    r2HistoryPaper(db, 1);
    const client = protocolClient(new MethodRegistry(db));
    try {
      const first = await client.request('history.list', {
        pageSize: 1,
        sort: 'imported',
      });
      expect(first.type).toBe('result');
      const item = first.payload.items[0];
      await r2HistoryRead(client, item.cardReference);
      new R1LibraryService(db).reviseMetadata(item.paperId, {
        title: 'Changed R2 cursor',
      });
      const next = await client.request('history.list', {
        pageSize: 1,
        sort: 'imported',
        cursor: first.payload.nextCursor,
      });
      expect(next.error.code).toBe('HISTORY_CHANGED');
      const stale = await client.request('history.read', {
        paperId: item.paperId,
        sha256: item.cardReference.sha256,
        offset: 0,
      });
      expect(stale.error.code).toBe('PAPER_CONTENT_CHANGED');
    } finally {
      await client.stop();
      db.close();
      f.dispose();
    }
  });
  it('expands an already-visible deleted history card while paper.open/read still require restore', async () => {
    const f = temporary(),
      db = await openLibrary(f.root),
      { paper } = r2HistoryPaper(db),
      service = new R1LibraryService(db);
    service.deletePaper(paper.id);
    const client = protocolClient(new MethodRegistry(db)),
      expected = service.history.list({ pageSize: 1, deleted: 'only' })
        .items[0]!;
    try {
      expect(
        (await client.request('history.list', {})).payload.items,
      ).toHaveLength(0);
      const r = await client.request('history.list', {
        pageSize: 1,
        deleted: 'only',
      });
      expect(r.type).toBe('result');
      const item = r.payload.items[0],
        full = await r2HistoryRead(client, item.cardReference);
      expect(full).toEqual(expected);
      expect(full.deletedAt).not.toBeNull();
      expect(
        (
          await client.request('paper.read', {
            paperId: paper.id,
            section: 'card',
            sha256: item.cardReference.sha256,
            offset: 0,
          })
        ).error.code,
      ).toBe('PAPER_DELETED');
      expect(
        (await client.request('paper.open', { paperId: paper.id })).error.code,
      ).toBe('PAPER_DELETED');
      service.restorePaper(paper.id);
      expect(
        (await client.request('history.list', { pageSize: 1 })).payload.items[0]
          .paperId,
      ).toBe(paper.id);
    } finally {
      await client.stop();
      db.close();
      f.dispose();
    }
  });
  it('makes escaping-heavy previews and large source URLs explicitly partial and leaves the exact values readable', async () => {
    const f = temporary(),
      db = await openLibrary(f.root),
      record = r1Record();
    record.title = 'Quote "\\\n'.repeat(900);
    record.authors = Array.from({ length: 200 }, (_, i) => ({
      id: 'a' + i,
      name: ('作者"\\' + i).repeat(30),
    }));
    record.fieldSources.title = {
      source: 'crossref',
      verified: false,
      url: 'https://example.invalid/' + 'u'.repeat(5000),
    };
    const paper = r1AddPaper(db, record),
      client = protocolClient(new MethodRegistry(db)),
      expected = new R1LibraryService(db).history.list({ pageSize: 1 })
        .items[0]!;
    try {
      const r = await client.request('history.list', { pageSize: 1 });
      expect(r.type).toBe('result');
      const item = r.payload.items[0];
      expect(item.summary.title.source).toEqual({
        source: 'crossref',
        verified: false,
      });
      expect(item.summary.title.sourceTruncated).toBe(true);
      expect(item.summary.title.truncated).toBe(true);
      expect(Buffer.byteLength(JSON.stringify(item))).toBeLessThanOrEqual(4096);
      expect(await r2HistoryRead(client, item.cardReference)).toEqual(expected);
      expect(
        (await r2HistoryRead(client, item.cardReference)).title.source.url,
      ).toBe((record.fieldSources.title as any).url);
    } finally {
      await client.stop();
      db.close();
      f.dispose();
    }
  });
  it.each([
    { path: '../outside' },
    { section: 'paper' },
    { offset: -1 },
    { maxBytes: 24577 },
    { sha256: 'bad' },
  ])('restricts fixed history.read payload before access %j', async (patch) => {
    const f = temporary(),
      db = await openLibrary(f.root),
      { paper } = r2HistoryPaper(db, 0, false),
      client = protocolClient(new MethodRegistry(db));
    try {
      const r = await client.request('history.read', {
        paperId: paper.id,
        sha256: '0'.repeat(64),
        offset: 0,
        ...patch,
      });
      expect(r).toMatchObject({
        type: 'error',
        error: { code: 'INVALID_PAYLOAD' },
      });
    } finally {
      await client.stop();
      db.close();
      f.dispose();
    }
  });
  it('rejects missing, wrong-hash and out-of-range history reads without arbitrary path access', async () => {
    const f = temporary(),
      db = await openLibrary(f.root),
      { paper } = r2HistoryPaper(db),
      client = protocolClient(new MethodRegistry(db));
    try {
      const missing = await client.request('history.read', {
        paperId: '11111111-1111-4111-8111-111111111111',
        sha256: '0'.repeat(64),
        offset: 0,
      });
      expect(missing.error.code).toBe('PAPER_NOT_FOUND');
      const page = await client.request('history.list', { pageSize: 1 }),
        ref = page.payload.items[0].cardReference;
      const bad = await client.request('history.read', {
        paperId: paper.id,
        sha256: '0'.repeat(64),
        offset: 0,
      });
      expect(bad.error.code).toBe('PAPER_CONTENT_CHANGED');
      const range = await client.request('history.read', {
        paperId: paper.id,
        sha256: ref.sha256,
        offset: ref.byteLength + 1,
      });
      expect(range.error.code).toBe('PAPER_READ_RANGE');
    } finally {
      await client.stop();
      db.close();
      f.dispose();
    }
  });
});

import { spawn as b08Spawn } from 'node:child_process';
import { randomUUID as b08UUID } from 'node:crypto';
import { readFileSync as b08Read } from 'node:fs';
import { providerFixture as b08Provider } from '../agent/fixtures.js';
async function b08Cli(args: string[], input = '') {
  return await new Promise<{
    code: number | null;
    stdout: string;
    stderr: string;
  }>((done, reject) => {
    const child = b08Spawn(
      process.execPath,
      [join(project, 'tools/backend-cli.mjs'), ...args],
      { cwd: project, shell: false, stdio: ['pipe', 'pipe', 'pipe'] },
    );
    let stdout = '',
      stderr = '';
    const timer = setTimeout(() => child.kill('SIGKILL'), 20000);
    child.stdout.on('data', (b) => (stdout += b));
    child.stderr.on('data', (b) => (stderr += b));
    child.once('error', reject);
    child.once('close', (code) => {
      clearTimeout(timer);
      done({ code, stdout, stderr });
    });
    child.stdin.end(input);
  });
}
const b08Config = (baseUrl: string) => ({
  provider: 'fixture-provider',
  model: 'fixture-text-v1',
  api: 'openai-completions',
  baseUrl,
  allowInsecureLocal: true,
});
async function b08Terminal(c: HostClient, jobId: string) {
  await c.wait(
    (x) =>
      x.type === 'event' &&
      x.jobId === jobId &&
      ['completed', 'failed', 'cancelled', 'partial', 'interrupted'].includes(
        x.state,
      ),
    12000,
  );
  return (await c.request('job.get', { jobId })).payload;
}
describe('B08 actual host model/credential wiring, no live providers', () => {
  it('retains five B08 model/credential methods with B09 analysis and unimplemented backup denial', async () => {
    const f = temporary(),
      c = new HostClient(f.root);
    try {
      const r = await c.request('hello');
      for (const name of [
        'models.list',
        'credentials.set',
        'credentials.remove',
        'credentials.status',
        'connection.test',
      ])
        expect(r.payload.capabilities).toContain(name);
      expect(r.payload.capabilities).toContain('analysis.start');
      expect(r.payload.capabilities).toContain('analysis.get');
      expect(r.payload.capabilities).not.toContain('backup.create');
    } finally {
      await c.stop();
      f.dispose();
    }
  });
  it('lists actual SDK catalog through host method without reading credentials', async () => {
    const f = temporary(),
      c = new HostClient(f.root);
    try {
      const r = await c.request('models.list', {
        provider: 'anthropic',
        limit: 2,
      });
      expect(r).toMatchObject({
        type: 'result',
        payload: {
          source: 'bundled-sdk-catalog',
          sdkVersion: '1.4.0',
          networkRequests: 0,
        },
      });
      expect(r.payload.items).toHaveLength(2);
    } finally {
      await c.stop();
      f.dispose();
    }
  });
  it('sets/removes only an explicit memory credential and reports mode without echoing it', async () => {
    const f = temporary(),
      c = new HostClient(f.root),
      secret = 'pov-fixture-' + b08UUID();
    try {
      expect(
        await c.request('credentials.set', {
          provider: 'fixture-provider',
          mode: 'memory',
          value: secret,
        }),
      ).toMatchObject({
        type: 'result',
        payload: { configured: true, mode: 'memory' },
      });
      expect(
        await c.request('credentials.status', { mode: 'memory' }),
      ).toMatchObject({
        type: 'result',
        payload: { mode: 'memory', reason: 'EXPLICIT_MEMORY_MODE' },
      });
      expect(
        await c.request('credentials.remove', {
          provider: 'fixture-provider',
          mode: 'memory',
        }),
      ).toMatchObject({
        type: 'result',
        payload: { mode: 'memory', removed: true },
      });
      expect(
        JSON.stringify(c.rows).includes(secret) || c.stderr.includes(secret),
      ).toBe(false);
    } finally {
      await c.stop();
      expect(
        b08Read(join(f.root, 'library.sqlite')).includes(Buffer.from(secret)),
      ).toBe(false);
      f.dispose();
    }
  });
  it.each([
    ['credentials.set', { provider: 'fixture-provider', value: 'not-a-key' }],
    [
      'credentials.set',
      {
        provider: 'fixture-provider',
        mode: 'memory',
        value: 'not-a-key',
        path: '../outside',
      },
    ],
    [
      'credentials.set',
      { provider: '!command', mode: 'memory', value: 'not-a-key' },
    ],
    ['credentials.remove', { provider: 'fixture-provider', mode: 'auto' }],
    ['models.list', { limit: 21 }],
    ['models.list', { headers: { Authorization: 'not-a-key' } }],
    [
      'connection.test',
      {
        config: { provider: 'fixture-provider' },
        credentialMode: 'memory',
        idempotencyKey: 'b08-bad',
      },
    ],
    [
      'connection.test',
      {
        config: b08Config('http://127.0.0.1:1/v1'),
        credentialMode: 'memory',
        idempotencyKey: 'b08-bad',
        apiKey: 'not-a-key',
      },
    ],
  ] as const)(
    'rejects invalid public %s payload before I/O (%#)',
    async (method, payload) => {
      const f = temporary(),
        c = new HostClient(f.root);
      try {
        expect(await c.request(method, payload)).toMatchObject({
          type: 'error',
          error: { code: 'INVALID_PAYLOAD' },
        });
      } finally {
        await c.stop();
        f.dispose();
      }
    },
  );
  it('accepts separately from completion, persists safe SDK receipt and honors semantic idempotency', async () => {
    const f = temporary(),
      c = new HostClient(f.root),
      secret = 'pov-fixture-' + b08UUID(),
      server = await b08Provider('openai-completions', secret);
    let jobId = '';
    try {
      await c.request('credentials.set', {
        provider: 'fixture-provider',
        mode: 'memory',
        value: secret,
      });
      const payload = {
        config: b08Config(server.baseUrl),
        credentialMode: 'memory',
        idempotencyKey: 'b08-one',
      };
      const a = await c.request('connection.test', payload);
      expect(a.type).toBe('accepted');
      jobId = a.jobId;
      const r = await b08Terminal(c, jobId);
      expect(r).toMatchObject({
        state: 'completed',
        result: {
          modelProvider: 'fixture-provider',
          modelId: 'fixture-text-v1',
          modelApi: 'openai-completions',
          sdkVersion: '1.4.0',
          modelSettled: true,
          modelRequests: 1,
          toolCalls: 0,
          usageKnown: true,
          inputTokens: 11,
          outputTokens: 7,
          totalTokens: 18,
          estimatedCostUsd: null,
        },
      });
      const duplicate = await c.request('connection.test', payload);
      expect(duplicate).toMatchObject({
        type: 'accepted',
        jobId,
        payload: { duplicate: true },
      });
      expect(server.requests).toHaveLength(1);
      expect(
        JSON.stringify(c.rows).includes(secret) || c.stderr.includes(secret),
      ).toBe(false);
    } finally {
      await c.stop();
      await server.close();
    }
    try {
      const db = await openLibrary(f.root);
      const job = db.getJob(jobId)!;
      expect(job.status).toBe('completed');
      expect(JSON.stringify(job).includes(secret)).toBe(false);
      db.close();
    } finally {
      f.dispose();
    }
  });
  it('persists failed credential feedback without recording provider raw errors', async () => {
    const f = temporary(),
      c = new HostClient(f.root),
      secret = 'pov-fixture-' + b08UUID(),
      server = await b08Provider('openai-completions', secret, {
        mode: 'auth',
      });
    try {
      await c.request('credentials.set', {
        provider: 'fixture-provider',
        mode: 'memory',
        value: secret,
      });
      const a = await c.request('connection.test', {
        config: b08Config(server.baseUrl),
        credentialMode: 'memory',
        idempotencyKey: 'b08-auth',
      });
      expect(a.type).toBe('accepted');
      expect(await b08Terminal(c, a.jobId)).toMatchObject({
        state: 'failed',
        failureCode: 'MODEL_AUTH_FAILED',
      });
      expect(
        JSON.stringify(c.rows).includes(secret) || c.stderr.includes(secret),
      ).toBe(false);
    } finally {
      await c.stop();
      await server.close();
      f.dispose();
    }
  });
  it('cancels the real managed SDK via job.cancel, not an accepted-success placeholder', async () => {
    const f = temporary(),
      c = new HostClient(f.root),
      secret = 'pov-fixture-' + b08UUID(),
      server = await b08Provider('openai-completions', secret, {
        mode: 'wait',
      });
    try {
      await c.request('credentials.set', {
        provider: 'fixture-provider',
        mode: 'memory',
        value: secret,
      });
      const a = await c.request('connection.test', {
        config: b08Config(server.baseUrl),
        credentialMode: 'memory',
        idempotencyKey: 'b08-cancel',
      });
      expect(a.type).toBe('accepted');
      const until = Date.now() + 10000;
      while (!server.requests.length && Date.now() < until)
        await new Promise((r) => setTimeout(r, 10));
      expect(server.requests).toHaveLength(1);
      await c.request('job.cancel', { jobId: a.jobId });
      expect(await b08Terminal(c, a.jobId)).toMatchObject({
        state: 'cancelled',
        cancelRequested: true,
      });
    } finally {
      await c.stop();
      await server.close();
      f.dispose();
    }
  });
  it('CLI refuses credential value JSON arguments before spawning host', async () => {
    const f = temporary();
    try {
      const r = await b08Cli([
        '--library-root',
        f.root,
        'credentials.set',
        JSON.stringify({
          provider: 'fixture-provider',
          mode: 'memory',
          value: 'not-a-credential',
        }),
      ]);
      expect(r.code).toBe(2);
      expect(r.stderr).toContain('CLI_SECRET_REQUIRES_STDIN');
    } finally {
      f.dispose();
    }
  });
  it('CLI bounded stdin batch keeps temporary credentials in one host, completes and removes them', async () => {
    const f = temporary(),
      secret = 'pov-fixture-' + b08UUID(),
      server = await b08Provider('openai-completions', secret);
    try {
      const args = ['--library-root', f.root, '--batch-stdin'];
      const input = JSON.stringify([
        {
          method: 'credentials.set',
          payload: {
            provider: 'fixture-provider',
            mode: 'memory',
            value: secret,
          },
        },
        {
          method: 'connection.test',
          payload: {
            config: b08Config(server.baseUrl),
            credentialMode: 'memory',
            idempotencyKey: 'cli-b08',
          },
        },
        {
          method: 'credentials.remove',
          payload: { provider: 'fixture-provider', mode: 'memory' },
        },
      ]);
      expect(args.join(' ').includes(secret)).toBe(false);
      const r = await b08Cli(args, input);
      expect(r.code).toBe(0);
      const rows = r.stdout
        .trim()
        .split(/\r?\n/)
        .map((s) => JSON.parse(s));
      expect(
        rows.some(
          (x) => x.type === 'accepted' && x.method === 'connection.test',
        ),
      ).toBe(true);
      expect(
        rows.some(
          (x) =>
            x.method === 'job.get' &&
            x.payload.state === 'completed' &&
            x.payload.result.modelSettled === true,
        ),
      ).toBe(true);
      expect(
        rows.some(
          (x) =>
            x.method === 'credentials.remove' && x.payload.removed === true,
        ),
      ).toBe(true);
      expect(r.stdout.includes(secret) || r.stderr.includes(secret)).toBe(
        false,
      );
      expect(server.requests).toHaveLength(1);
    } finally {
      await server.close();
      f.dispose();
    }
  });
});

describe('B08 input authorization and bounded secret CLI regressions', () => {
  it('rejects missing paper/document scope before persisting a queued job', async () => {
    const f = temporary(),
      c = new HostClient(f.root);
    try {
      const r = await c.request('connection.test', {
        config: b08Config('http://127.0.0.1:1/v1'),
        credentialMode: 'memory',
        scope: {
          paperId: '11111111-1111-4111-8111-111111111111',
          documentVersionId: '22222222-2222-4222-8222-222222222222',
        },
        idempotencyKey: 'bad-scope-no-job',
      });
      expect(r).toMatchObject({
        type: 'error',
        error: { code: 'MODEL_SCOPE_INVALID' },
      });
    } finally {
      await c.stop();
      f.dispose();
    }
  });
  it('single-command stdin mode is supported without argv JSON', async () => {
    const f = temporary();
    try {
      const r = await b08Cli(
        ['--library-root', f.root, '--input-stdin', 'credentials.status'],
        JSON.stringify({ mode: 'memory' }),
      );
      expect(r.code).toBe(0);
      expect(JSON.parse(r.stdout.trim())).toMatchObject({
        method: 'credentials.status',
        payload: { mode: 'memory' },
      });
    } finally {
      f.dispose();
    }
  });
  it('refuses more than sixteen batch commands without starting host', async () => {
    const f = temporary();
    try {
      const r = await b08Cli(
        ['--library-root', f.root, '--batch-stdin'],
        JSON.stringify(
          Array.from({ length: 17 }, () => ({ method: 'ping', payload: {} })),
        ),
      );
      expect(r.code).toBe(2);
      expect(r.stdout).toBe('');
    } finally {
      f.dispose();
    }
  });
});
