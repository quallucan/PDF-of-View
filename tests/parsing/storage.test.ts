import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ParseCandidate } from '@pdf-of-view/contracts/parsing-types';
import {
  openLibrary,
  type LibraryDatabase,
} from '../../services/host/src/storage/database.js';
import type {
  Paper,
  DocumentVersion,
  Job,
} from '../../services/host/src/storage/contracts.js';
import { paper, version } from '../storage/fixtures.js';
import { fixture, requestFor, runWorker } from './fixtures.js';
let templatePromise: Promise<ParseCandidate> | undefined;
function parseTemplate(): Promise<ParseCandidate> {
  return (templatePromise ??= (async () => {
    const q = requestFor('single-column'),
      r = await runWorker(q.bytes, q.request);
    if (r.response.kind !== 'result')
      throw new Error(
        'Existing real B05 worker prerequisite failed: ' + r.response.code,
      );
    return r.response.candidate;
  })());
}
const opened: { library: LibraryDatabase; root: string }[] = [];
afterEach(() => {
  vi.restoreAllMocks();
  const all = opened.splice(0);
  for (const x of all) x.library.close();
  for (const root of new Set(all.map((x) => x.root)))
    rmSync(root, { recursive: true, force: true });
});
async function setup() {
  const template = await parseTemplate();
  const root = mkdtempSync(join(tmpdir(), 'pov-b05-库 中文 & ')),
    library = await openLibrary(root);
  opened.push({ library, root });
  const { bytes } = fixture('single-column'),
    p = paper() as Paper,
    v = { ...version(p.id, bytes), pageCount: 1 } as DocumentVersion;
  await library.importDocument({
    paper: p,
    version: v,
    content: bytes,
    selectVersion: true,
  });
  const candidate = structuredClone(template);
  candidate.documentVersionId = v.id;
  return { root, library, p: library.getPaper(p.id)!, v, candidate };
}
const time = '2026-11-04T00:00:00.000Z';
const terminalJob = (paperId: string): Job => ({
  id: randomUUID(),
  paperId,
  status: 'completed',
  idempotencyKey: 'b05:' + randomUUID(),
  checkpoint: { formatVersion: 1, phase: 'parse' },
  cancelRequested: false,
  failureCode: null,
  retryCount: 0,
});
describe('B05.c host-only immutable objects and atomic parse/evidence publication', () => {
  it('publishes actual candidate/object/evidence references in one host commit and reopens exact saved bytes', async () => {
    const x = await setup(),
      job = terminalJob(x.p.id),
      saved = await x.library.publishParse({
        candidate: x.candidate,
        createdAt: time,
        job,
      });
    expect(saved.duplicate).toBe(false);
    expect(saved.blocks).toHaveLength(3);
    expect(x.library.getParseArtifact(saved.artifact.id)).toEqual(
      saved.artifact,
    );
    expect(x.library.listEvidenceBlocks(saved.artifact.id)).toEqual(
      saved.blocks,
    );
    for (const b of saved.blocks) {
      expect(x.library.getEvidenceBlock(b.id)).toEqual(b);
      expect(b).toMatchObject({
        documentVersionId: x.v.id,
        pdfSha256: x.v.pdfSha256,
        parseArtifactId: saved.artifact.id,
      });
    }
    const bytes = await x.library.blobs.read(saved.artifact.objectRef);
    expect(JSON.parse(Buffer.from(bytes).toString()).artifactId).toBe(
      saved.artifact.id,
    );
    expect(x.library.getJob(job.id)).toEqual(job);
    expect(x.library.getDocumentVersion(x.v.id)).toEqual(x.v);
    expect(x.library.getPaper(x.p.id)).toEqual(x.p);
    expect(x.library.integrityCheck()).toBe(true);
    x.library.close();
    const reopened = await openLibrary(x.root);
    opened.push({ library: reopened, root: x.root });
    expect(reopened.getParseArtifact(saved.artifact.id)).toEqual(
      saved.artifact,
    );
    expect(reopened.listEvidenceBlocks(saved.artifact.id)).toEqual(
      saved.blocks,
    );
  });
  it('deduplicates the exact recipe after rerun without rewriting original timestamps or evidence IDs', async () => {
    const x = await setup(),
      a = await x.library.publishParse({
        candidate: x.candidate,
        createdAt: time,
      }),
      b = await x.library.publishParse({
        candidate: structuredClone(x.candidate),
        createdAt: '2026-11-05T00:00:00.000Z',
      });
    expect(b.duplicate).toBe(true);
    expect(b.artifact).toEqual(a.artifact);
    expect(b.blocks).toEqual(a.blocks);
    expect(x.library.listParseArtifacts(x.v.id)).toEqual([a.artifact]);
  });
  it('preserves older parsing versions/config recipes instead of overwriting their saved evidence', async () => {
    const x = await setup(),
      a = await x.library.publishParse({
        candidate: x.candidate,
        createdAt: time,
      }),
      changed = structuredClone(x.candidate);
    changed.configSha256 = 'c'.repeat(64);
    const b = await x.library.publishParse({
      candidate: changed,
      createdAt: time,
    });
    expect(b.artifact.id).not.toBe(a.artifact.id);
    expect(b.blocks[0]!.id).not.toBe(a.blocks[0]!.id);
    expect(x.library.listParseArtifacts(x.v.id)).toHaveLength(2);
    expect(x.library.getParseArtifact(a.artifact.id)).toEqual(a.artifact);
  });
  it.each(['invalid', 'source', 'missing', 'job-owner'] as const)(
    'rejects %s binding before any staging',
    async (kind) => {
      const x = await setup(),
        candidate = structuredClone(x.candidate),
        job = terminalJob(x.p.id);
      if (kind === 'invalid') candidate.pages[0]!.pageIndex = 3;
      if (kind === 'source') candidate.pdfSha256 = 'f'.repeat(64);
      if (kind === 'missing') candidate.documentVersionId = randomUUID();
      if (kind === 'job-owner') job.paperId = randomUUID();
      const spy = vi.spyOn(x.library.blobs, 'stage');
      await expect(
        x.library.publishParse({ candidate, createdAt: time, job }),
      ).rejects.toMatchObject({
        code: {
          invalid: 'INVALID_PARSE_RESULT',
          source: 'PARSE_SOURCE_MISMATCH',
          missing: 'DOCUMENT_VERSION_NOT_FOUND',
          'job-owner': 'RECORD_OWNER_MISMATCH',
        }[kind],
      });
      expect(spy).not.toHaveBeenCalled();
      expect(x.library.listParseArtifacts(x.v.id)).toEqual([]);
    },
  );
  it('clones the candidate before its first await so caller edits cannot change staged evidence', async () => {
    const x = await setup(),
      candidate = structuredClone(x.candidate),
      promise = x.library.publishParse({ candidate, createdAt: time });
    candidate.pages[0]!.blocks[0]!.text = 'caller raced after ingress';
    const saved = await promise;
    expect(saved.blocks[0]!.text).toBe('Single column title');
  });
  it.each(['staged', 'committed'] as const)(
    'cancellation after %s object never publishes references or alters existing records',
    async (phase) => {
      const x = await setup(),
        controller = new AbortController();
      if (phase === 'staged') {
        const original = x.library.blobs.stage.bind(x.library.blobs);
        vi.spyOn(x.library.blobs, 'stage').mockImplementation(
          async (...args) => {
            const s = await original(...args);
            controller.abort();
            return s;
          },
        );
      } else {
        const original = x.library.blobs.commit.bind(x.library.blobs);
        vi.spyOn(x.library.blobs, 'commit').mockImplementation(
          async (...args) => {
            const s = await original(...args);
            controller.abort();
            return s;
          },
        );
      }
      await expect(
        x.library.publishParse({
          candidate: x.candidate,
          createdAt: time,
          signal: controller.signal,
        }),
      ).rejects.toMatchObject({ code: 'PARSE_CANCELLED' });
      expect(x.library.listParseArtifacts(x.v.id)).toEqual([]);
      expect(x.library.getPaper(x.p.id)).toEqual(x.p);
      expect(x.library.integrityCheck()).toBe(true);
    },
  );
  it('rolls back artifact/evidence/attachment references if a terminal Job fails inside the same transaction', async () => {
    const x = await setup(),
      old = terminalJob(x.p.id);
    old.status = 'running';
    x.library.transaction((w) => w.putJob(old));
    const job = { ...terminalJob(x.p.id), idempotencyKey: old.idempotencyKey };
    await expect(
      x.library.publishParse({ candidate: x.candidate, createdAt: time, job }),
    ).rejects.toMatchObject({ code: 'STORAGE_TRANSACTION_FAILED' });
    expect(x.library.getJob(old.id)).toEqual(old);
    expect(x.library.getJob(job.id)).toBeNull();
    expect(x.library.listParseArtifacts(x.v.id)).toEqual([]);
    expect(x.library.integrityCheck()).toBe(true);
  });
  it('cannot escape a synchronous rollback with returned/unreturned asynchronous publication', async () => {
    const x = await setup();
    let promise: Promise<unknown> | undefined;
    const spy = vi.spyOn(x.library.blobs, 'stage');
    expect(() =>
      x.library.transaction(() => {
        promise = x.library.publishParse({
          candidate: x.candidate,
          createdAt: time,
        });
        promise.catch(() => {});
        return promise;
      }),
    ).toThrow('ASYNC_TRANSACTION');
    await expect(promise).rejects.toMatchObject({ code: 'NESTED_TRANSACTION' });
    expect(spy).not.toHaveBeenCalled();
    expect(x.library.listParseArtifacts(x.v.id)).toEqual([]);
  });
  it('keeps close blocked for the entire owned asynchronous operation, not only during its SQL commit', async () => {
    const x = await setup();
    let release!: () => void;
    const promise = x.library.withOperation(async () => {
      await new Promise<void>((r) => {
        release = r;
      });
      return 1;
    });
    promise.catch(() => {});
    expect(() => x.library.close()).toThrow('LIBRARY_BUSY');
    release();
    expect(await promise).toBe(1);
    expect(() => x.library.close()).not.toThrow();
  });
});
