import { spawnSync } from 'node:child_process';
import type { NativeCredentialEntry } from './credential-store.js';
export type SecretToolRunner = (
  args: string[],
  input?: string,
) => { status: number | null; stdout: string; stderr: string; error?: Error };
export function secretToolEnvironment(parent: NodeJS.ProcessEnv = process.env) {
  const env: NodeJS.ProcessEnv = { PATH: '' };
  for (const key of [
    'DBUS_SESSION_BUS_ADDRESS',
    'XDG_RUNTIME_DIR',
    'DISPLAY',
    'HOME',
    'USER',
    'LANG',
    'LC_ALL',
  ])
    if (parent[key]) env[key] = parent[key];
  return env;
}
function run(args: string[], input?: string) {
  const r = spawnSync('/usr/bin/secret-tool', args, {
    input,
    env: secretToolEnvironment(),
    encoding: 'utf8',
    timeout: 3000,
    killSignal: 'SIGKILL',
    maxBuffer: 32 * 1024,
    shell: false,
    windowsHide: true,
  });
  return {
    status: r.status,
    stdout: r.stdout ?? '',
    stderr: r.stderr ?? '',
    ...(r.error ? { error: r.error } : {}),
  };
}
// libsecret-tools is an OS dependency, not vendored libdbus/native Rust code.
// Only attributes are in argv. A stored secret travels exclusively over stdin.
export function linuxSecretServiceEntry(
  service: string,
  account: string,
  runner: SecretToolRunner = run,
): NativeCredentialEntry {
  const attributes = ['application', service, 'account', account];
  const check = (r: ReturnType<SecretToolRunner>, missingAllowed: boolean) => {
    if (r.error)
      throw Object.assign(new Error('Secret Service unavailable'), {
        code: 'SERVICE_UNAVAILABLE',
      });
    if (r.status === 0) return true;
    if (r.status === 1 && !r.stderr && missingAllowed) return false;
    if (/denied|locked|cancel/i.test(r.stderr))
      throw Object.assign(new Error('Credential access denied'), {
        code: 'AccessDenied',
      });
    if (
      /dbus|d-bus|cannot autolaunch|no such file|serviceunknown|no secret service/i.test(
        r.stderr,
      )
    )
      throw Object.assign(new Error('Secret Service unavailable'), {
        code: 'SERVICE_UNAVAILABLE',
      });
    throw new Error('CREDENTIAL_OPERATION_FAILED');
  };
  return {
    async getPassword() {
      const r = runner(['lookup', ...attributes]);
      return check(r, true) ? r.stdout.replace(/\r?\n$/, '') : null;
    },
    async setPassword(value) {
      check(
        runner(['store', '--label=PDF of View', ...attributes], value),
        false,
      );
    },
    async deleteCredential() {
      return check(runner(['clear', ...attributes]), true);
    },
  };
}
