import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import {
  chmodSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolvePackageFile } from '../../services/host/src/platform/paths.js';
import {
  ProcessRunError,
  runBundledProcess,
  type ProcessSpec,
} from '../../services/host/src/platform/process-supervisor.js';

const digest = (bytes: string | Buffer) =>
  createHash('sha256').update(bytes).digest('hex');
let temporary: string;
let root: string;
let node: ProcessSpec['node'];
function fixture(name: string, source: string): ProcessSpec {
  const relativePath = `workers/${name}.mjs`;
  mkdirSync(join(root, 'workers'), { recursive: true });
  writeFileSync(join(root, relativePath), source);
  return { node, entry: { relativePath, sha256: digest(source) } };
}

beforeAll(() => {
  temporary = mkdtempSync(join(tmpdir(), 'pov-b02-fixture-'));
  root = join(temporary, '中文 空格 & fixture');
  node = {
    relativePath:
      process.platform === 'win32' ? 'runtime/node.exe' : 'runtime/node',
    sha256: digest(readFileSync(process.execPath)),
  };
  mkdirSync(dirname(join(root, node.relativePath)), { recursive: true });
  copyFileSync(process.execPath, join(root, node.relativePath));
  chmodSync(join(root, node.relativePath), 0o755);
});
// Await filesystem completion without blocking native close callbacks. Retain
// cleanup failures and the original hook deadline; do not add retry/backoff.
afterAll(() => rm(temporary, { recursive: true, force: true, maxRetries: 0 }));

describe('B02.a package path boundaries (not a distribution smoke)', () => {
  it('binds emitted platform modules in the build hash manifest', () => {
    const repository = fileURLToPath(new URL('../../', import.meta.url));
    const manifest = JSON.parse(
      readFileSync(
        join(repository, 'services/host/dist/build-manifest.json'),
        'utf8',
      ),
    );
    for (const name of [
      'paths.js',
      'paths.d.ts',
      'process-supervisor.js',
      'process-supervisor.d.ts',
    ]) {
      const file = `services/host/dist/platform/${name}`;
      expect(manifest.files[file]).toBe(
        digest(readFileSync(join(repository, file))),
      );
    }
  });
  it('resolves a hashed file in a Chinese/space-containing package path', async () => {
    const spec = fixture('hello 中文', 'export const x = 1;');
    await expect(
      resolvePackageFile(root, spec.entry.relativePath, spec.entry.sha256),
    ).resolves.toBe(realpathSync(join(root, spec.entry.relativePath)));
  });
  it.each([
    '../outside',
    '/absolute',
    'C:/outside',
    'C:relative',
    '\\\\host\\share',
    'workers\\entry.mjs',
    'a/../entry.mjs',
    './entry.mjs',
    'a//entry.mjs',
    '',
    'a/entry.mjs:stream',
    'a/trailing.',
    'a/trailing ',
    'CON',
    'a/NUL.txt',
    'a/line\nfeed',
    'a/less<',
    'a/greater>',
    'a/quote"',
    'a/pipe|',
    'a/question?',
    'a/star*',
  ])(
    'rejects nonportable or escaping package path %j before file access',
    async (name) => {
      await expect(
        resolvePackageFile(root, name, 'a'.repeat(64)),
      ).rejects.toMatchObject({
        code: 'INVALID_PACKAGE_PATH',
      });
    },
  );
  it('rejects malformed expected digests', async () => {
    await expect(
      resolvePackageFile(root, 'file.mjs', 'bad-digest'),
    ).rejects.toMatchObject({
      code: 'INVALID_PACKAGE_HASH',
    });
  });
  it('rejects a changed file instead of admitting matching paths', async () => {
    const spec = fixture('tamper', 'original');
    writeFileSync(join(root, spec.entry.relativePath), 'changed');
    await expect(
      resolvePackageFile(root, spec.entry.relativePath, spec.entry.sha256),
    ).rejects.toMatchObject({ code: 'PACKAGE_HASH_MISMATCH' });
  });
  it('rejects a missing file and a directory as an executable', async () => {
    await expect(
      resolvePackageFile(root, 'absent', 'a'.repeat(64)),
    ).rejects.toMatchObject({
      code: 'PACKAGE_FILE_MISSING',
    });
    await expect(
      resolvePackageFile(root, 'workers', 'a'.repeat(64)),
    ).rejects.toMatchObject({
      code: 'PACKAGE_FILE_NOT_REGULAR',
    });
  });
  it('rejects package-internal junction/symlink traversal even if the target hash matches', async () => {
    const outside = join(temporary, 'owned-outside');
    mkdirSync(outside);
    writeFileSync(join(outside, 'entry.mjs'), 'owned fixture');
    symlinkSync(
      outside,
      join(root, 'link'),
      process.platform === 'win32' ? 'junction' : 'dir',
    );
    await expect(
      resolvePackageFile(root, 'link/entry.mjs', digest('owned fixture')),
    ).rejects.toMatchObject({ code: 'PACKAGE_SYMLINK' });
  });
});

describe('B02.a bounded direct worker (control fixture, no SDK or OS credentials)', () => {
  it('uses only the hashed copied Node and entry, not PATH or inherited model settings', async () => {
    const spec = fixture(
      'echo entry',
      `let input='';process.stdin.setEncoding('utf8');
process.stdin.on('data',v=>input+=v);process.stdin.on('end',()=>console.log(JSON.stringify({
  input,execPath:process.execPath,cwd:process.cwd(),envNames:Object.keys(process.env),path:process.env.PATH
})));`,
    );
    const result = await runBundledProcess(root, spec, {
      input: '中文 & ; input',
      timeoutMs: 3000,
    });
    expect(result.exitCode).toBe(0);
    const body = JSON.parse(result.stdout);
    expect(body.input).toBe('中文 & ; input');
    expect(body.execPath).toBe(realpathSync(join(root, node.relativePath)));
    expect(body.cwd).toBe(realpathSync(root));
    expect(body.path).toBe('');
    for (const name of [
      'NODE_OPTIONS',
      'NODE_PATH',
      'OPENAI_API_KEY',
      'ANTHROPIC_API_KEY',
      'PI_CONFIG_DIR',
      'LD_PRELOAD',
      'DYLD_INSERT_LIBRARIES',
    ])
      expect(body.envNames).not.toContain(name);
  });
  it('force-terminates an owned worker at the deadline and confirms its PID is reclaimed', async () => {
    const spec = fixture(
      'wait',
      `process.on('SIGTERM',()=>{});setInterval(()=>{},1000);`,
    );
    const error = await runBundledProcess(root, spec, { timeoutMs: 500 }).catch(
      (e) => e,
    );
    expect(error).toBeInstanceOf(ProcessRunError);
    expect(error.code).toBe('PROCESS_TIMEOUT');
    expect(error.signal).toBe('SIGKILL');
    expect(typeof error.pid).toBe('number');
    expect(() => process.kill(error.pid, 0)).toThrowError(
      expect.objectContaining({ code: 'ESRCH' }),
    );
  });
  it('kills an output-flooding worker without retaining its output or stderr text', async () => {
    const spec = fixture(
      'flood',
      `process.stdout.write('x'.repeat(65536));setInterval(()=>{},1000);`,
    );
    const error = await runBundledProcess(root, spec, {
      timeoutMs: 3000,
      maxOutputBytes: 1024,
    }).catch((e) => e);
    expect(error.code).toBe('PROCESS_OUTPUT_LIMIT');
    expect(error.stdout).toBeUndefined();
    expect(error.stderr).toBeUndefined();
    expect(() => process.kill(error.pid, 0)).toThrowError(
      expect.objectContaining({ code: 'ESRCH' }),
    );
  });
  it('rejects nonzero exits without leaking child diagnostics', async () => {
    const spec = fixture(
      'fail',
      `process.stderr.write('synthetic sensitive diagnostic');process.exitCode=7;`,
    );
    await expect(
      runBundledProcess(root, spec, { timeoutMs: 3000 }),
    ).rejects.toMatchObject({
      code: 'PROCESS_FAILED',
      message: 'PROCESS_FAILED',
    });
  });
  it.each([0, -1, 30001, Number.POSITIVE_INFINITY])(
    'rejects invalid deadlines %j without spawning',
    async (timeoutMs) => {
      const spec = fixture('unused', '');
      await expect(
        runBundledProcess(root, spec, { timeoutMs }),
      ).rejects.toMatchObject({ code: 'INVALID_PROCESS_OPTIONS' });
    },
  );
});
