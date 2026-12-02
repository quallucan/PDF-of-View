import { createHash, randomUUID } from 'node:crypto';
import { open, lstat, link, unlink, readFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { libraryRoot, libraryPath, syncDirectory, fail } from './safety.js';
export type BlobReference = {
  sha256: string;
  byteLength: number;
  objectRef: string;
};
export type StagedBlob = Readonly<{ id: string }>;
export type BlobSource = Uint8Array | AsyncIterable<Uint8Array>;
const shaPattern = /^[a-f0-9]{64}$/;
export const objectReference = (sha: string): string => {
  if (!shaPattern.test(sha)) fail('INVALID_OBJECT_REFERENCE');
  return `blobs/${sha.slice(0, 2)}/${sha}`;
};
function hashFromReference(ref: string): string {
  const match =
    typeof ref === 'string'
      ? /^blobs\/([a-f0-9]{2})\/([a-f0-9]{64})$/.exec(ref)
      : null;
  if (!match || match[1] !== match[2]!.slice(0, 2))
    return fail('INVALID_OBJECT_REFERENCE');
  return match[2]!;
}
async function verify(
  path: string,
  sha: string,
  size?: number,
): Promise<number> {
  const stat = await lstat(path);
  if (!stat.isFile() || stat.isSymbolicLink()) fail('UNSAFE_LIBRARY_PATH');
  if (size !== undefined && stat.size !== size) fail('BLOB_SIZE_MISMATCH');
  const fd = await open(path, 'r');
  const hash = createHash('sha256');
  let count = 0;
  try {
    for await (const chunk of fd.createReadStream({ autoClose: false })) {
      hash.update(chunk);
      count += chunk.length;
    }
  } finally {
    await fd.close();
  }
  if (hash.digest('hex') !== sha) fail('BLOB_HASH_MISMATCH');
  if (size !== undefined && count !== size) fail('BLOB_SIZE_MISMATCH');
  return count;
}
export class BlobStore {
  readonly #root: string;
  readonly #stages = new Map<
    StagedBlob,
    { path: string; sha: string; size: number }
  >();
  constructor(root: string) {
    this.#root = libraryRoot(root);
    libraryPath(this.#root, 'staging', true);
    libraryPath(this.#root, 'blobs', true);
  }
  async stage(
    source: BlobSource,
    sha: string,
    size: number,
  ): Promise<StagedBlob> {
    if (!shaPattern.test(sha)) fail('INVALID_BLOB_HASH');
    if (!Number.isSafeInteger(size) || size < 0) fail('INVALID_BLOB_SIZE');
    const token = Object.freeze({ id: randomUUID() }),
      path = libraryPath(this.#root, `staging/${token.id}.part`),
      fd = await open(path, 'wx', 0o600),
      hash = createHash('sha256');
    let count = 0;
    try {
      const iterable =
        source instanceof Uint8Array
          ? (async function* () {
              yield source;
            })()
          : source;
      for await (const chunk of iterable) {
        if (!(chunk instanceof Uint8Array)) fail('INVALID_BLOB_SOURCE');
        count += chunk.byteLength;
        if (count > size) fail('BLOB_SIZE_MISMATCH');
        hash.update(chunk);
        let offset = 0;
        while (offset < chunk.length) {
          const n = await fd.write(chunk, offset, chunk.length - offset);
          if (!n.bytesWritten) fail('BLOB_WRITE_FAILED');
          offset += n.bytesWritten;
        }
      }
      if (count !== size) fail('BLOB_SIZE_MISMATCH');
      if (hash.digest('hex') !== sha) fail('BLOB_HASH_MISMATCH');
      await fd.sync();
      await fd.close();
      this.#stages.set(token, { path, sha, size });
      return token;
    } catch (error) {
      await fd.close().catch(() => {});
      await unlink(path).catch(() => {});
      throw error;
    }
  }
  async commit(token: StagedBlob): Promise<BlobReference> {
    const staged = this.#stages.get(token);
    if (!staged) return fail('INVALID_STAGING_CAPABILITY');
    this.#stages.delete(token);
    try {
      libraryPath(this.#root, `staging/${token.id}.part`);
      await verify(staged.path, staged.sha, staged.size);
      const objectRef = objectReference(staged.sha),
        target = libraryPath(this.#root, objectRef);
      try {
        await link(staged.path, target);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
      }
      // Never overwrite a prior object, even if its declared hash looks correct.
      await verify(libraryPath(this.#root, objectRef), staged.sha, staged.size);
      syncDirectory(dirname(target));
      return { sha256: staged.sha, byteLength: staged.size, objectRef };
    } finally {
      await unlink(staged.path).catch(() => {});
    }
  }
  async discard(token: StagedBlob): Promise<void> {
    const staged = this.#stages.get(token);
    if (!staged) return fail('INVALID_STAGING_CAPABILITY');
    this.#stages.delete(token);
    await unlink(staged.path);
  }
  async read(ref: string): Promise<Buffer> {
    const sha = hashFromReference(ref),
      path = libraryPath(this.#root, ref);
    await verify(path, sha);
    return readFile(path);
  }
  async verify(ref: string, size: number): Promise<void> {
    const sha = hashFromReference(ref);
    await verify(libraryPath(this.#root, ref), sha, size);
  }
}
