import { createHash } from 'node:crypto';
import {
  createReadStream,
  readFileSync,
  readdirSync,
  writeFileSync,
  mkdirSync,
  existsSync,
} from 'node:fs';
import { stat, readFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
export const projectRoot = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '..',
);
export const jsonFile = (p) => JSON.parse(readFileSync(p, 'utf8'));
export const shaBytes = (b) => createHash('sha256').update(b).digest('hex');
export async function shaFile(p) {
  // Most npm payload files are tiny. Avoid allocating a stream/handle pipeline
  // for every 1KB module; retain streaming for large runtimes/native binaries.
  if ((await stat(p)).size <= 1024 * 1024) return shaBytes(await readFile(p));
  const h = createHash('sha256');
  for await (const b of createReadStream(p)) h.update(b);
  return h.digest('hex');
}
export function portablePath(p) {
  return (
    typeof p === 'string' &&
    p.length > 0 &&
    p
      .split('/')
      .every(
        (x) =>
          x &&
          x !== '.' &&
          x !== '..' &&
          !/[\\:\u0000-\u001f<>"|?*]/.test(x) &&
          !/[. ]$/.test(x),
      )
  );
}
export function filesBelow(root, source = false) {
  const found = [];
  function walk(dir) {
    for (const x of readdirSync(dir, { withFileTypes: true })) {
      if (source && ['dist', 'node_modules'].includes(x.name)) continue;
      const p = join(dir, x.name);
      if (x.isSymbolicLink()) throw new Error('SYMLINK_IN_PAYLOAD');
      if (x.isDirectory()) walk(p);
      else if (x.isFile()) found.push(relative(root, p).replaceAll('\\', '/'));
      else throw new Error('NONREGULAR_PAYLOAD_FILE');
    }
  }
  walk(root);
  return found.sort();
}
export async function payloadHashes(root) {
  const files = filesBelow(root).filter(
    (f) =>
      f !== 'bundle-manifest.json' &&
      !f.startsWith('evidence/') &&
      !f.startsWith('.pov-state/'),
  );
  const rows = [];
  // Bounded parallelism, deterministic ordering, and exactly one byte-hash pass.
  for (let i = 0; i < files.length; i += 8)
    rows.push(
      ...(await Promise.all(
        files
          .slice(i, i + 8)
          .map(async (f) => [f, await shaFile(join(root, f))]),
      )),
    );
  return Object.fromEntries(rows);
}
export async function sourceFingerprint(root = projectRoot) {
  const files = [];
  for (const dir of [
    'services',
    'packages',
    'tools',
    'platform',
    'tests',
    'docs/licenses/vendor',
  ]) {
    const base = join(root, dir);
    if (existsSync(base))
      for (const f of filesBelow(base, true)) files.push(dir + '/' + f);
  }
  for (const f of [
    'LICENSE',
    'package.json',
    'package-lock.json',
    'tsconfig.json',
    'tsconfig.base.json',
    'vitest.config.ts',
    'vitest.live.config.ts',
  ])
    files.push(f);
  const hashes = {};
  for (const f of files.sort()) hashes[f] = await shaFile(join(root, f));
  return { fingerprint: shaBytes(JSON.stringify(hashes)), files: hashes };
}
export function writeJson(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
}
export async function verifyBundle(root) {
  const manifest = jsonFile(join(root, 'bundle-manifest.json'));
  if (
    manifest.schemaVersion !== 1 ||
    !manifest.files ||
    typeof manifest.files !== 'object' ||
    Array.isArray(manifest.files)
  )
    throw new Error('INVALID_BUNDLE_MANIFEST');
  for (const [f, h] of Object.entries(manifest.files))
    if (!portablePath(f) || !/^[a-f0-9]{64}$/.test(h))
      throw new Error('INVALID_BUNDLE_FILE');
  // Directory traversal rejects every symlink/junction and nonregular file once,
  // rather than restatting every shared ancestor for thousands of modules.
  const actual = await payloadHashes(root);
  if (
    Object.keys(actual).length !== Object.keys(manifest.files).length ||
    Object.keys(actual).some((p) => !Object.hasOwn(manifest.files, p))
  )
    throw new Error('UNDECLARED_PAYLOAD_FILE');
  if (Object.entries(actual).some(([p, h]) => manifest.files[p] !== h))
    throw new Error('BUNDLE_HASH_MISMATCH');
  return manifest;
}
export function cliOptions(argv, allowed) {
  const out = {};
  for (let i = 0; i < argv.length; i += 2) {
    const key = argv[i]?.replace(/^--/, '');
    if (
      !argv[i]?.startsWith('--') ||
      !allowed.includes(key) ||
      out[key] !== undefined ||
      !argv[i + 1] ||
      argv[i + 1].startsWith('--')
    )
      throw new Error('INVALID_ARGUMENTS');
    out[key] = argv[i + 1];
  }
  return out;
}
