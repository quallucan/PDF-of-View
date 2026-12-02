import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, realpath } from 'node:fs/promises';
import { isAbsolute, join, relative, sep } from 'node:path';

export class PackagePathError extends Error {
  constructor(public readonly code: string) {
    super(code);
  }
}

// Trusted package descriptors only: this is point-in-time integrity checking,
// not a signature, an immutable directory, or protection against a same-user writer.
export async function resolvePackageFile(
  root: string,
  relativePath: string,
  expectedSha256: string,
): Promise<string> {
  const segments =
    typeof relativePath === 'string' ? relativePath.split('/') : [];
  if (
    !segments.length ||
    segments.some(
      (part) =>
        !part ||
        part === '.' ||
        part === '..' ||
        /[\\:<>"|?*\u0000-\u001f\u007f]/.test(part) ||
        /[. ]$/.test(part) ||
        /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part),
    )
  )
    throw new PackagePathError('INVALID_PACKAGE_PATH');
  if (!/^[a-f0-9]{64}$/.test(expectedSha256))
    throw new PackagePathError('INVALID_PACKAGE_HASH');
  if (typeof root !== 'string' || !isAbsolute(root))
    throw new PackagePathError('UNSAFE_PACKAGE_ROOT');
  try {
    const info = await lstat(root);
    if (info.isSymbolicLink() || !info.isDirectory())
      throw new PackagePathError('UNSAFE_PACKAGE_ROOT');
    const realRoot = await realpath(root);
    let current = realRoot;
    for (const [index, part] of segments.entries()) {
      current = join(current, part);
      const item = await lstat(current);
      if (item.isSymbolicLink()) throw new PackagePathError('PACKAGE_SYMLINK');
      if (index === segments.length - 1 && !item.isFile())
        throw new PackagePathError('PACKAGE_FILE_NOT_REGULAR');
      if (index < segments.length - 1 && !item.isDirectory())
        throw new PackagePathError('PACKAGE_FILE_MISSING');
    }
    const file = await realpath(current);
    const within = relative(realRoot, file);
    if (!within || isAbsolute(within) || within.startsWith(`..${sep}`))
      throw new PackagePathError('INVALID_PACKAGE_PATH');
    const digest = createHash('sha256');
    for await (const chunk of createReadStream(file)) digest.update(chunk);
    if (digest.digest('hex') !== expectedSha256)
      throw new PackagePathError('PACKAGE_HASH_MISMATCH');
    return file;
  } catch (error) {
    if (error instanceof PackagePathError) throw error;
    // Do not return raw filesystem diagnostics or absolute user paths.
    throw new PackagePathError('PACKAGE_FILE_MISSING');
  }
}
