import { spawn } from 'node:child_process';
import { realpath } from 'node:fs/promises';
import { resolvePackageFile } from './paths.js';

export type PackageFile = { relativePath: string; sha256: string };
export type WorkerRole = 'isolated' | 'credential';
export type ProcessSpec = {
  node: PackageFile;
  entry: PackageFile;
  role?: WorkerRole;
};
export function workerEnvironment(
  cwd: string,
  role: WorkerRole = 'isolated',
  platform: string = process.platform,
  parent: NodeJS.ProcessEnv = process.env,
): NodeJS.ProcessEnv {
  if (!['isolated', 'credential'].includes(role))
    throw new ProcessRunError('INVALID_WORKER_ROLE');
  const env: NodeJS.ProcessEnv = { PATH: '', TEMP: cwd, TMP: cwd };
  for (const key of ['SystemRoot', 'WINDIR'])
    if (parent[key]) env[key] = parent[key];
  for (const key of [
    'HOME',
    'USERPROFILE',
    'APPDATA',
    'LOCALAPPDATA',
    'XDG_CONFIG_HOME',
    'XDG_CACHE_HOME',
  ])
    env[key] = cwd;
  // A trusted host descriptor may select this role, never model/user env maps.
  // Keep the current Linux Secret Service connection; SDK/default workers do
  // not receive these fields or real HOME, credentials, loaders or dev config.
  if (role === 'credential' && platform === 'linux')
    for (const key of [
      'DBUS_SESSION_BUS_ADDRESS',
      'XDG_RUNTIME_DIR',
      'DISPLAY',
    ]) {
      const value = parent[key];
      if (value && value.length <= 8192 && !value.includes('\u0000'))
        env[key] = value;
    }
  return env;
}
export type ProcessOptions = {
  input?: string;
  timeoutMs: number;
  maxOutputBytes?: number;
};
export type ProcessResult = {
  pid: number;
  exitCode: number;
  stdout: string;
  stderrBytes: number;
};
export class ProcessRunError extends Error {
  constructor(
    public readonly code: string,
    public readonly pid?: number,
    public readonly signal?: NodeJS.Signals | null,
    public readonly exitCode?: number | null,
  ) {
    super(code);
  }
}

// Controls only the owned direct child. SDK/resource and descendant-process
// restrictions need their own adapter; this is not a process-tree/OS sandbox.
export async function runBundledProcess(
  root: string,
  spec: ProcessSpec,
  options: ProcessOptions,
): Promise<ProcessResult> {
  const maximum = options.maxOutputBytes ?? 64 * 1024;
  const input = options.input ?? '';
  if (
    !Number.isInteger(options.timeoutMs) ||
    options.timeoutMs < 1 ||
    options.timeoutMs > 30000 ||
    !Number.isInteger(maximum) ||
    maximum < 1 ||
    maximum > 1024 * 1024 ||
    typeof input !== 'string' ||
    Buffer.byteLength(input) > 64 * 1024
  )
    throw new ProcessRunError('INVALID_PROCESS_OPTIONS');
  const node = await resolvePackageFile(
    root,
    spec.node.relativePath,
    spec.node.sha256,
  );
  const entry = await resolvePackageFile(
    root,
    spec.entry.relativePath,
    spec.entry.sha256,
  );
  const cwd = await realpath(root);
  // libuv on Windows fills an omitted PATH from the parent. Explicitly empty
  // it; only non-sensitive OS loader fields may be inherited, never credentials.
  const env = workerEnvironment(cwd, spec.role);
  return new Promise((resolve, reject) => {
    const child = spawn(node, [entry], {
      cwd,
      env,
      shell: false,
      windowsHide: true,
      stdio: 'pipe',
    });
    let reason: string | undefined;
    let stdout: Buffer[] = [];
    let outputBytes = 0;
    let stderrBytes = 0;
    const stop = (code: string) => {
      reason ??= code;
      stdout = [];
      child.kill('SIGKILL');
    };
    const timer = setTimeout(() => stop('PROCESS_TIMEOUT'), options.timeoutMs);
    child.once('error', () => {
      reason ??= 'PROCESS_START_FAILED';
    });
    child.stdout.on('data', (chunk: Buffer) => {
      outputBytes += chunk.length;
      if (outputBytes > maximum) stop('PROCESS_OUTPUT_LIMIT');
      else if (!reason) stdout.push(chunk);
    });
    child.stderr.on('data', (chunk: Buffer) => {
      stderrBytes += chunk.length;
      outputBytes += chunk.length;
      if (outputBytes > maximum) stop('PROCESS_OUTPUT_LIMIT');
    });
    child.stdin.on('error', () => {
      /* EPIPE after an exiting child is handled by close. */
    });
    child.once('close', (code, signal) => {
      clearTimeout(timer);
      if (reason || code !== 0 || !child.pid) {
        reject(
          new ProcessRunError(
            reason ?? 'PROCESS_FAILED',
            child.pid,
            signal,
            code,
          ),
        );
      } else {
        resolve({
          pid: child.pid,
          exitCode: 0,
          stdout: Buffer.concat(stdout).toString('utf8'),
          stderrBytes,
        });
      }
    });
    child.stdin.end(input);
  });
}
