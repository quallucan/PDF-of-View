import { describe, expect, it } from 'vitest';
import {
  createCredentialStore,
  type NativeCredentialEntry,
} from '../../services/host/src/platform/credential-store.js';

// These are contract doubles, never native OS storage evidence.
function backend() {
  const saved = new Map<string, string>();
  const calls: Array<{ service: string; account: string; platform: string }> =
    [];
  return {
    calls,
    factory: async (
      service: string,
      account: string,
      platform: string,
    ): Promise<NativeCredentialEntry> => {
      calls.push({ service, account, platform });
      const key = service + '\0' + account;
      return {
        getPassword: async () => saved.get(key) ?? null,
        setPassword: async (value) => {
          saved.set(key, value);
        },
        deleteCredential: async () => saved.delete(key),
      };
    },
  };
}

describe('credential contracts (simulated backends, not native validation)', () => {
  it('requires an explicit namespace and refuses traversal-like identifiers', async () => {
    for (const profileId of ['', '../other', 'a/b', 'x'.repeat(65)])
      await expect(
        createCredentialStore({ profileId, mode: 'memory' }),
      ).rejects.toMatchObject({ code: 'INVALID_CREDENTIAL_NAMESPACE' });
  });
  it.each(['win32', 'darwin', 'linux'])(
    'uses a scoped real-adapter interface for %s without enumeration',
    async (platform) => {
      const b = backend();
      const first = await createCredentialStore({
        profileId: 'contract',
        platform,
        mode: 'system',
        entryFactory: b.factory,
      });
      expect(first.availability).toBe('unverified');
      await first.set('provider-one', 'synthetic-contract-value');
      expect(first.mode).toBe('system');
      expect(first.availability).toBe('available');
      first.close();
      const restarted = await createCredentialStore({
        profileId: 'contract',
        platform,
        mode: 'system',
        entryFactory: b.factory,
      });
      expect(await restarted.get('provider-one')).toBe(
        'synthetic-contract-value',
      );
      expect(await restarted.delete('provider-one')).toBe(true);
      expect(await restarted.delete('provider-one')).toBe(false);
      expect(
        b.calls.every(
          (x) =>
            x.service === 'PDF of View:contract' && x.platform === platform,
        ),
      ).toBe(true);
      restarted.close();
    },
  );
  it('is explicit and ephemeral in memory mode, with no native backend access', async () => {
    const entryFactory = async (): Promise<NativeCredentialEntry> => {
      throw Error('must not load native');
    };
    const store = await createCredentialStore({
      profileId: 'memory',
      mode: 'memory',
      entryFactory,
    });
    expect(store.mode).toBe('memory');
    expect(store.reason).toBe('EXPLICIT_MEMORY_MODE');
    await store.set('provider', 'ephemeral');
    expect(await store.get('provider')).toBe('ephemeral');
    store.close();
    const restarted = await createCredentialStore({
      profileId: 'memory',
      mode: 'memory',
      entryFactory,
    });
    expect(await restarted.get('provider')).toBeNull();
    await expect(store.get('provider')).rejects.toMatchObject({
      code: 'CREDENTIAL_STORE_CLOSED',
    });
  });
  it('performs Linux availability checking before any mutation and exposes memory fallback', async () => {
    const store = await createCredentialStore({
      profileId: 'linux',
      platform: 'linux',
      mode: 'auto',
      allowMemoryFallback: true,
      entryFactory: async () => {
        throw Object.assign(Error('private diagnostic'), {
          code: 'SERVICE_UNAVAILABLE',
        });
      },
    });
    await store.set('provider', 'memory-fixture');
    expect(store.mode).toBe('memory');
    expect(store.reason).toBe('LINUX_SECRET_SERVICE_UNAVAILABLE');
    expect(await store.get('provider')).toBe('memory-fixture');
  });
  it.each(['win32', 'darwin'])(
    'does not silently fall back after a system error on %s',
    async (platform) => {
      const store = await createCredentialStore({
        profileId: 'no-fallback',
        platform,
        allowMemoryFallback: true,
        entryFactory: async () => {
          throw Object.assign(Error('private diagnostic'), {
            code: 'SERVICE_UNAVAILABLE',
          });
        },
      });
      await expect(store.set('provider', 'fixture')).rejects.toMatchObject({
        code: 'CREDENTIAL_STORE_UNAVAILABLE',
        message: 'CREDENTIAL_STORE_UNAVAILABLE',
      });
      expect(store.mode).toBe('system');
    },
  );
  it('does not mask access denial as missing Secret Service', async () => {
    const store = await createCredentialStore({
      profileId: 'denied',
      platform: 'linux',
      allowMemoryFallback: true,
      entryFactory: async () => {
        throw Object.assign(Error('sensitive'), { code: 'AccessDenied' });
      },
    });
    await expect(store.get('provider')).rejects.toMatchObject({
      code: 'CREDENTIAL_ACCESS_DENIED',
      message: 'CREDENTIAL_ACCESS_DENIED',
    });
  });
  it('propagates deletion failure instead of reporting absent credentials', async () => {
    const b = backend();
    const factory = async (...args: Parameters<typeof b.factory>) => ({
      ...(await b.factory(...args)),
      deleteCredential: async () => {
        throw Error('secret diagnostic');
      },
    });
    const store = await createCredentialStore({
      profileId: 'delete',
      entryFactory: factory,
    });
    await store.set('provider', 'test-only');
    await expect(store.delete('provider')).rejects.toMatchObject({
      code: 'CREDENTIAL_OPERATION_FAILED',
      message: 'CREDENTIAL_OPERATION_FAILED',
    });
  });
  it('validates accounts and bounds secrets before touching a backend', async () => {
    const b = backend();
    const store = await createCredentialStore({
      profileId: 'validate',
      entryFactory: b.factory,
    });
    for (const account of ['', '../other', 'a/b', 'x'.repeat(129)])
      await expect(store.get(account)).rejects.toMatchObject({
        code: 'INVALID_CREDENTIAL_ACCOUNT',
      });
    for (const value of ['', 'x'.repeat(1025)])
      await expect(store.set('provider', value)).rejects.toMatchObject({
        code: 'INVALID_CREDENTIAL_VALUE',
      });
    expect(b.calls).toHaveLength(0);
  });
  it('refuses unsupported native platforms', async () => {
    await expect(
      createCredentialStore({ profileId: 'other', platform: 'unsupported' }),
    ).rejects.toMatchObject({ code: 'UNSUPPORTED_CREDENTIAL_PLATFORM' });
  });
});
