import { describe, expect, it } from 'vitest';
import { linuxSecretServiceEntry } from '../../services/host/src/platform/linux-secret-service.js';
describe('Linux Secret Service CLI contracts, not Debian native execution', () => {
  it('keeps secrets in stdin and never argv; missing entries stay distinct from failures', async () => {
    const calls: Array<{ args: string[]; input: string | undefined }> = [];
    const entry = linuxSecretServiceEntry(
      'PDF of View:test',
      'account',
      (args, input) => {
        calls.push({ args, input });
        return {
          status: 0,
          stdout: args[0] === 'lookup' ? 'test-value\n' : '',
          stderr: '',
        };
      },
    );
    await entry.setPassword('test-value');
    expect(calls[0]?.args).not.toContain('test-value');
    expect(calls[0]?.input).toBe('test-value');
    expect(await entry.getPassword()).toBe('test-value');
    const missing = linuxSecretServiceEntry('owned', 'account', () => ({
      status: 1,
      stdout: '',
      stderr: '',
    }));
    expect(await missing.getPassword()).toBeNull();
    expect(await missing.deleteCredential()).toBe(false);
  });
  it('does not report failed deletion or denied service as absent credentials', async () => {
    const denied = linuxSecretServiceEntry('owned', 'account', () => ({
      status: 1,
      stdout: '',
      stderr: 'Access denied',
    }));
    await expect(denied.deleteCredential()).rejects.toMatchObject({
      code: 'AccessDenied',
    });
    const unavailable = linuxSecretServiceEntry('owned', 'account', () => ({
      status: null,
      stdout: '',
      stderr: '',
      error: new Error('unavailable'),
    }));
    await expect(unavailable.getPassword()).rejects.toMatchObject({
      code: 'SERVICE_UNAVAILABLE',
    });
  });
});
