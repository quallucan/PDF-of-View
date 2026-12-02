import {
  existsSync,
  lstatSync,
  mkdirSync,
  openSync,
  closeSync,
  fsyncSync,
} from 'node:fs';
import { isAbsolute, parse, resolve, join } from 'node:path';
export class StorageError extends Error {
  constructor(public readonly code: string) {
    super(code);
    this.name = 'StorageError';
  }
}
export const fail = (code: string): never => {
  throw new StorageError(code);
};
export function libraryRoot(input: string): string {
  if (
    typeof input !== 'string' ||
    !isAbsolute(input) ||
    /[\x00-\x1f]/.test(input)
  )
    fail('INVALID_LIBRARY_ROOT');
  const root = resolve(input),
    anchor = parse(root).root;
  let current = anchor;
  for (const part of root.slice(anchor.length).split(/[\\/]/).filter(Boolean)) {
    current = join(current, part);
    if (!existsSync(current)) mkdirSync(current, { mode: 0o700 });
    const stat = lstatSync(current);
    if (stat.isSymbolicLink() || !stat.isDirectory())
      fail('UNSAFE_LIBRARY_PATH');
  }
  return root;
}
// All callers supply a restricted portable relative identifier, never a source path.
export function libraryPath(
  root: string,
  relative: string,
  directory = false,
): string {
  if (
    !relative ||
    relative.includes('\\') ||
    relative.startsWith('/') ||
    relative
      .split('/')
      .some(
        (x) => !x || x === '.' || x === '..' || !/^[A-Za-z0-9._-]+$/.test(x),
      )
  )
    fail('UNSAFE_LIBRARY_PATH');
  const parts = relative.split('/');
  let path = root;
  const rootStat = lstatSync(root);
  if (rootStat.isSymbolicLink() || !rootStat.isDirectory())
    fail('UNSAFE_LIBRARY_PATH');
  for (let i = 0; i < parts.length; i++) {
    path = join(path, parts[i]!);
    const dir = i < parts.length - 1 || directory;
    try {
      const stat = lstatSync(path);
      if (stat.isSymbolicLink() || (dir ? !stat.isDirectory() : !stat.isFile()))
        fail('UNSAFE_LIBRARY_PATH');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      if (dir) mkdirSync(path, { mode: 0o700 });
    }
  }
  return path;
}
export function syncDirectory(path: string): void {
  // Node cannot fsync directory handles on Windows. File data is fsynced;
  // atomic no-clobber linking is not a claim of power-loss-proof directory flush there.
  if (process.platform === 'win32') return;
  const fd = openSync(path, 'r');
  try {
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
}
