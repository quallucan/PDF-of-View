import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  readdirSync,
  writeFileSync,
  readFileSync,
  mkdirSync,
  rmSync,
  symlinkSync,
} from 'node:fs';
import { join } from 'node:path';
import { BlobStore } from '../../services/host/src/storage/blob-store.js';
import { openLibrary } from '../../services/host/src/storage/database.js';
import { fixture, hash, paper, version } from './fixtures.js';
let f: ReturnType<typeof fixture>;
let lib: any;
beforeEach(() => {
  f = fixture();
});
afterEach(() => {
  lib?.close();
  lib = undefined;
  f.dispose();
});
const bytes = Buffer.from('%PDF-1.7 synthetic owned fixture');
describe('B03 immutable objects and reference publication', () => {
  it('stages, verifies and atomically publishes only portable content references', async () => {
    const store = new BlobStore(f.root),
      sha = hash(bytes),
      staged = await store.stage(bytes, sha, bytes.length);
    expect(readdirSync(join(f.root, 'staging')).length).toBe(1);
    const ref = await store.commit(staged);
    expect(ref).toEqual({
      sha256: sha,
      byteLength: bytes.length,
      objectRef: `blobs/${sha.slice(0, 2)}/${sha}`,
    });
    expect(await store.read(ref.objectRef)).toEqual(bytes);
    expect(readdirSync(join(f.root, 'staging'))).toEqual([]);
  });
  it('deduplicates concurrent equal writes without overwrite', async () => {
    const store = new BlobStore(f.root),
      sha = hash(bytes),
      stages = await Promise.all([
        store.stage(bytes, sha, bytes.length),
        store.stage(bytes, sha, bytes.length),
      ]);
    const refs = await Promise.all(stages.map((s) => store.commit(s)));
    expect(refs[0]).toEqual(refs[1]);
    expect(readdirSync(join(f.root, 'blobs', sha.slice(0, 2)))).toEqual([sha]);
  });
  it('rejects bad expected hash or size and cleans incomplete staging', async () => {
    const store = new BlobStore(f.root);
    await expect(
      store.stage(bytes, '0'.repeat(64), bytes.length),
    ).rejects.toThrow('BLOB_HASH_MISMATCH');
    await expect(
      store.stage(bytes, hash(bytes), bytes.length + 1),
    ).rejects.toThrow('BLOB_SIZE_MISMATCH');
    expect(readdirSync(join(f.root, 'staging'))).toEqual([]);
  });
  it('streams data and removes a failed stream without publishing', async () => {
    const store = new BlobStore(f.root);
    async function* broken() {
      yield bytes.subarray(0, 4);
      throw Error('input interrupted');
    }
    await expect(
      store.stage(broken(), hash(bytes), bytes.length),
    ).rejects.toThrow();
    expect(readdirSync(join(f.root, 'staging'))).toEqual([]);
    expect(readdirSync(join(f.root, 'blobs'))).toEqual([]);
  });
  it('rechecks a changed staging file immediately before publication', async () => {
    const store = new BlobStore(f.root),
      staged = await store.stage(bytes, hash(bytes), bytes.length);
    writeFileSync(
      join(f.root, 'staging', readdirSync(join(f.root, 'staging'))[0]!),
      Buffer.alloc(bytes.length),
    );
    await expect(store.commit(staged)).rejects.toThrow('BLOB_HASH_MISMATCH');
  });
  it('never replaces an existing corrupt object and never publishes a DB reference', async () => {
    const sha = hash(bytes),
      dir = join(f.root, 'blobs', sha.slice(0, 2));
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, sha), Buffer.from('broken'));
    lib = await openLibrary(f.root);
    const p = paper(),
      v = version(p.id, bytes);
    await expect(
      lib.importDocument({ paper: p, version: v, content: bytes }),
    ).rejects.toThrow();
    expect(lib.getPaper(p.id)).toBeNull();
    expect(readFileSync(join(dir, sha), 'utf8')).toBe('broken');
  });
  it.each([
    '../outside',
    '/tmp/outside',
    'C:\\private.pdf',
    'blobs/AA/' + 'a'.repeat(64),
    'blobs/bb/' + 'a'.repeat(64),
  ])('rejects unsafe object reference %s', async (ref) => {
    const store = new BlobStore(f.root);
    await expect(store.read(ref)).rejects.toThrow('INVALID_OBJECT_REFERENCE');
  });
  it('rejects forged or reused staging capabilities', async () => {
    const store = new BlobStore(f.root);
    await expect(store.commit({ id: '../outside' })).rejects.toThrow(
      'INVALID_STAGING_CAPABILITY',
    );
    const staged = await store.stage(bytes, hash(bytes), bytes.length);
    await store.commit(staged);
    await expect(store.commit(staged)).rejects.toThrow(
      'INVALID_STAGING_CAPABILITY',
    );
  });
  it('rejects a junction in the object path without touching outside data', async () => {
    const store = new BlobStore(f.root),
      sha = hash(bytes),
      outside = join(f.root, 'owned-outside');
    mkdirSync(outside);
    const junction = join(f.root, 'blobs', sha.slice(0, 2));
    symlinkSync(outside, junction, 'junction');
    try {
      const staged = await store.stage(bytes, sha, bytes.length);
      await expect(store.commit(staged)).rejects.toThrow('UNSAFE_LIBRARY_PATH');
      expect(readdirSync(outside)).toEqual([]);
    } finally {
      rmSync(junction);
    }
  });
  it('returns original stable IDs on repeated file import without overwriting metadata', async () => {
    lib = await openLibrary(f.root);
    const p = paper(),
      v = version(p.id, bytes);
    const first = await lib.importDocument({
      paper: p,
      version: v,
      content: bytes,
    });
    const another = paper();
    const second = await lib.importDocument({
      paper: another,
      version: version(another.id, bytes),
      content: bytes,
    });
    expect(second.duplicate).toBe(true);
    expect(second.paper.id).toBe(first.paper.id);
    expect(second.version.id).toBe(v.id);
    expect(lib.getPaper(another.id)).toBeNull();
  });
  it('keeps different manuscript objects/versions and never overwrites notes on reimport', async () => {
    lib = await openLibrary(f.root);
    const p = paper(),
      v = version(p.id, bytes),
      other = Buffer.from('%PDF-another manuscript');
    await lib.importDocument({ paper: p, version: v, content: bytes });
    const next = version(p.id, other);
    await lib.importDocument({ paper: p, version: next, content: other });
    expect(lib.getDocumentVersion(v.id)).toEqual(v);
    expect(lib.getDocumentVersion(next.id)).toEqual(next);
    expect(await lib.blobs.read(v.objectRef)).toEqual(bytes);
  });
  it('rolls back invalid reference publication while preserving any committed orphan for future GC', async () => {
    lib = await openLibrary(f.root);
    const p = paper(),
      v = version(p.id, bytes);
    await expect(
      lib.importDocument({
        paper: {
          ...p,
          selectedDocumentVersionId: '00000000-0000-4000-8000-000000000001',
        },
        version: v,
        content: bytes,
      }),
    ).rejects.toThrow();
    expect(lib.getPaper(p.id)).toBeNull();
    expect(lib.getDocumentVersion(v.id)).toBeNull();
    expect(lib.integrityCheck()).toBe(true);
  });
});
