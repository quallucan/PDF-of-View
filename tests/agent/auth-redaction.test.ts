import { afterEach, describe, expect, it, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import {
  createCredentialStore,
  CredentialError,
  type CredentialStore,
  type NativeCredentialEntry,
} from '../../services/host/src/platform/credential-store.js';
import {
  CredentialBroker,
  SecretTextFilter,
  redactText,
  redactValue,
  normalizeProviderError,
} from '../../services/host/src/models/credential-broker.js';
const provider = 'fixture-provider',
  secret = 'pov-fixture-' + randomUUID();
const codeOf = async (f: () => unknown) => {
  try {
    await f();
    return 'NO_REJECTION';
  } catch (e) {
    return (e as { code?: string }).code;
  }
};
async function memory() {
  return new CredentialBroker(
    await createCredentialStore({
      profileId: 'b08-' + randomUUID(),
      mode: 'memory',
    }),
  );
}
describe('B08 credentials explicit system/memory bridge', () => {
  it('injects an opaque temporary key only through scoped callback and never serializes it', async () => {
    const b = await memory();
    const set = await b.set(provider, secret);
    expect(set).toMatchObject({ mode: 'memory', configured: true });
    const r = await b.withSecret(provider, async (l) => ({
      same: l.apiKey === secret,
      aborted: l.signal.aborted,
    }));
    expect(r).toEqual({ same: true, aborted: false });
    expect(JSON.stringify(b)).not.toContain(secret);
    expect(JSON.stringify(b.status)).toContain('memory');
    b.close();
  });
  it('does not probe system storage on constructor/status/JSON serialization', () => {
    let calls = 0;
    const store: CredentialStore = {
      mode: 'system',
      reason: null,
      availability: 'unverified',
      get: async () => {
        calls++;
        return null;
      },
      set: async () => {
        calls++;
      },
      delete: async () => {
        calls++;
        return false;
      },
      close: () => {},
    };
    const b = new CredentialBroker(store);
    expect(b.status).toEqual({
      mode: 'system',
      reason: null,
      availability: 'unverified',
    });
    JSON.stringify(b);
    expect(calls).toBe(0);
    b.close();
  });
  it('routes explicit bridge operations to the existing store adapter, not a plaintext file', async () => {
    const values = new Map<string, string>(),
      calls: string[] = [];
    const store: CredentialStore = {
      mode: 'system',
      reason: null,
      availability: 'available',
      get: async (a) => {
        calls.push('get:' + a);
        return values.get(a) ?? null;
      },
      set: async (a, v) => {
        calls.push('set:' + a);
        values.set(a, v);
      },
      delete: async (a) => {
        calls.push('remove:' + a);
        return values.delete(a);
      },
      close: () => {
        calls.push('close');
      },
    };
    const b = new CredentialBroker(store);
    await b.set(provider, secret);
    expect(await b.withSecret(provider, async (l) => l.apiKey === secret)).toBe(
      true,
    );
    expect(await b.remove(provider)).toMatchObject({
      removed: true,
      mode: 'system',
    });
    expect([...values]).toHaveLength(0);
    expect(calls.every((x) => !x.includes(secret) && !x.includes('C:'))).toBe(
      true,
    );
    b.close();
    expect(calls.at(-1)).toBe('close');
  });
  it('reports missing authentication explicitly before any model callback', async () => {
    const b = await memory();
    let calls = 0;
    expect(
      await codeOf(() =>
        b.withSecret(provider, async () => {
          calls++;
        }),
      ),
    ).toBe('MODEL_AUTH_REQUIRED');
    expect(calls).toBe(0);
    b.close();
  });
  it.each([
    '!node injected',
    '${TOKEN}',
    'https://host',
    '../../outside',
    'UPPER',
    '',
    'x'.repeat(65),
  ])('rejects non-provider account selection %s', async (id) => {
    const b = await memory();
    expect(await codeOf(() => b.set(id, secret))).toBe(
      'INVALID_MODEL_PROVIDER',
    );
    expect(await codeOf(() => b.remove(id))).toBe('INVALID_MODEL_PROVIDER');
    b.close();
  });
  it.each(['', '\n', 'a\r\nb', 'x\u0000y', 'x'.repeat(1025), null, 7])(
    'rejects invalid secret %j without returning it',
    async (v) => {
      const b = await memory();
      expect(await codeOf(() => b.set(provider, v))).toBe(
        'INVALID_CREDENTIAL_VALUE',
      );
      b.close();
    },
  );
  it.each(['!node must-not-execute', '${HOST_SECRET}'])(
    'treats secret syntax as an opaque literal, never command/env interpolation %s',
    async (v) => {
      const b = await memory();
      await b.set(provider, v);
      expect(await b.withSecret(provider, async (l) => l.apiKey)).toBe(v);
      b.close();
    },
  );
  it('aborts active credential leases on removal and rejects their late result', async () => {
    const b = await memory();
    await b.set(provider, secret);
    let enter!: () => void, release!: () => void;
    const entered = new Promise<void>((r) => (enter = r)),
      gate = new Promise<void>((r) => (release = r));
    const result = b.withSecret(provider, async (l) => {
      enter();
      await gate;
      return l.signal.aborted;
    });
    result.catch(() => {});
    await Promise.race([entered, result]);
    await b.remove(provider);
    release();
    expect(await codeOf(() => result)).toBe('CREDENTIAL_CHANGED');
    b.close();
  });
  it('aborts active credential leases on replacement', async () => {
    const b = await memory();
    await b.set(provider, secret);
    let enter!: () => void, release!: () => void;
    const entered = new Promise<void>((r) => (enter = r)),
      gate = new Promise<void>((r) => (release = r));
    const result = b.withSecret(provider, async () => {
      enter();
      await gate;
      return true;
    });
    result.catch(() => {});
    await Promise.race([entered, result]);
    await b.set(provider, secret + '-rotated');
    release();
    expect(await codeOf(() => result)).toBe('CREDENTIAL_CHANGED');
    expect(
      await b.withSecret(provider, async (l) => l.apiKey.endsWith('-rotated')),
    ).toBe(true);
    b.close();
  });
  it('close only forgets memory, does not delete existing OS entries, and blocks reuse', async () => {
    const b = await memory();
    await b.set(provider, secret);
    b.close();
    b.close();
    expect(await codeOf(() => b.withSecret(provider, async () => true))).toBe(
      'CREDENTIAL_BROKER_CLOSED',
    );
    expect(await codeOf(() => b.set(provider, secret))).toBe(
      'CREDENTIAL_BROKER_CLOSED',
    );
  });
  it('cancellation before borrowing does not read credentials', async () => {
    let get = 0;
    const a = new AbortController();
    a.abort();
    const store: CredentialStore = {
      mode: 'memory',
      reason: 'EXPLICIT_MEMORY_MODE',
      availability: 'unavailable',
      get: async () => {
        get++;
        return secret;
      },
      set: async () => {},
      delete: async () => false,
      close: () => {},
    };
    const b = new CredentialBroker(store);
    expect(
      await codeOf(() => b.withSecret(provider, async () => true, a.signal)),
    ).toBe('MODEL_CANCELLED');
    expect(get).toBe(0);
    b.close();
  });
  it.each(['CREDENTIAL_ACCESS_DENIED', 'CREDENTIAL_STORE_UNAVAILABLE'])(
    'retains safe native-store code %s without raw cause',
    async (code) => {
      const store: CredentialStore = {
        mode: 'system',
        reason: null,
        availability: 'unverified',
        get: async () => {
          throw new CredentialError(code);
        },
        set: async () => {
          throw Object.assign(Error(secret), { code });
        },
        delete: async () => false,
        close: () => {},
      };
      const b = new CredentialBroker(store);
      expect(await codeOf(() => b.withSecret(provider, async () => true))).toBe(
        code,
      );
      try {
        await b.set(provider, secret);
      } catch (e) {
        expect(JSON.stringify(e)).not.toContain(secret);
        expect(String(e)).not.toContain(secret);
      }
      b.close();
    },
  );
});
describe('B08 credentials never cross normalized diagnostics/events', () => {
  it('redacts raw, escaped, url-encoded and base64 forms while preserving benign data', () => {
    const value = 'a/key?' + secret;
    const s =
      'prefix ' +
      value +
      ' ' +
      encodeURIComponent(value) +
      ' ' +
      Buffer.from(value).toString('base64') +
      ' suffix';
    const r = redactText(s, [value]);
    expect(r).toBe('prefix [REDACTED] [REDACTED] [REDACTED] suffix');
    expect(redactText('ordinary scholarly text', [value])).toBe(
      'ordinary scholarly text',
    );
  });
  it('redacts sensitive JSON properties as well as literal secret echoes', () => {
    const r = redactValue(
      {
        provider,
        authorization: 'Bearer not-known',
        apiKey: 'not-known',
        nested: { value: secret, 'x-api-key': 'other' },
      },
      [secret],
    );
    expect(JSON.stringify(r)).not.toContain(secret);
    expect(JSON.stringify(r)).not.toContain('not-known');
    expect(r).toMatchObject({ provider, nested: { value: '[REDACTED]' } });
  });
  it('stream filtering protects a secret split at every possible chunk boundary', () => {
    for (let i = 1; i < secret.length; i++) {
      const f = new SecretTextFilter([secret]);
      const out =
        f.push('ok ' + secret.slice(0, i)) +
        f.push(secret.slice(i) + ' end') +
        f.end();
      expect(out).toBe('ok [REDACTED] end');
    }
  });
  it('does not expose a final partial-secret prefix and retains Unicode code points', () => {
    const f = new SecretTextFilter([secret]);
    expect(f.push('科研😀 ' + secret.slice(0, 7)) + f.end()).toBe(
      '科研😀 [REDACTED]',
    );
  });
  it.each([
    [401, 'MODEL_AUTH_FAILED'],
    [403, 'MODEL_AUTH_FAILED'],
    [429, 'MODEL_RATE_LIMITED'],
    [413, 'MODEL_CONTEXT_LIMIT'],
    [500, 'MODEL_PROVIDER_UNAVAILABLE'],
    [0, 'MODEL_FAILED'],
  ] as const)(
    'normalizes provider HTTP%s without secret/raw stack',
    (status, expected) => {
      const r = normalizeProviderError({
        status,
        message: secret,
        stack: 'secret path ' + secret,
        cause: { headers: { Authorization: secret } },
      });
      expect(r.code).toBe(expected);
      expect(JSON.stringify(r)).not.toContain(secret);
      expect(JSON.stringify(r)).not.toContain('stack');
    },
  );
  it('clamps retry-after as advisory only, never enables automatic retry', () => {
    expect(
      normalizeProviderError({ status: 429, retryAfterSeconds: 999999 }),
    ).toMatchObject({
      code: 'MODEL_RATE_LIMITED',
      retryAfterSeconds: 3600,
      retryable: true,
    });
    expect(
      normalizeProviderError({ status: 429, retryAfterSeconds: 'bad' })
        .retryAfterSeconds,
    ).toBeNull();
  });
});

afterEach(() => vi.restoreAllMocks());
describe('B08-R1-01 absolute credential lease window; injected store only', () => {
  function injected(get: CredentialStore['get'], set?: CredentialStore['set']) {
    return new CredentialBroker({
      mode: 'memory',
      reason: 'EXPLICIT_MEMORY_MODE',
      availability: 'unavailable',
      get,
      set: set ?? (async () => {}),
      delete: async () => false,
      close: () => {},
    });
  }
  it.each([-1, 0])(
    'does not read a key when the absolute window is past/at its boundary (%s)',
    async (delta) => {
      let reads = 0,
        callbacks = 0;
      const now = Date.now(),
        b = injected(async () => {
          reads++;
          return secret;
        });
      vi.spyOn(Date, 'now').mockReturnValue(now);
      try {
        expect(
          await codeOf(() =>
            b.withSecret(
              provider,
              async () => {
                callbacks++;
              },
              undefined,
              now + delta,
            ),
          ),
        ).toBe('MODEL_DEADLINE_EXCEEDED');
        expect(reads).toBe(0);
        expect(callbacks).toBe(0);
      } finally {
        b.close();
      }
    },
  );
  it('drops a key returned across expiry before entering the model callback', async () => {
    const now = Date.now(),
      clock = vi.spyOn(Date, 'now').mockReturnValue(now);
    let callbacks = 0,
      reads = 0;
    const b = injected(async () => {
      reads++;
      clock.mockReturnValue(now + 100);
      return secret;
    });
    try {
      expect(
        await codeOf(() =>
          b.withSecret(
            provider,
            async () => {
              callbacks++;
            },
            undefined,
            now + 100,
          ),
        ),
      ).toBe('MODEL_DEADLINE_EXCEEDED');
      expect(reads).toBe(1);
      expect(callbacks).toBe(0);
    } finally {
      b.close();
    }
  });
  it('rechecks expiry after a serialized credential change, before get', async () => {
    let entered!: () => void,
      release!: () => void,
      reads = 0;
    const gate = new Promise<void>((r) => (release = r)),
      start = new Promise<void>((r) => (entered = r)),
      now = Date.now(),
      clock = vi.spyOn(Date, 'now').mockReturnValue(now);
    const b = injected(
      async () => {
        reads++;
        return secret;
      },
      async () => {
        entered();
        await gate;
      },
    );
    try {
      const change = b.set(provider, secret);
      await start;
      const run = b.withSecret(
        provider,
        async () => true,
        undefined,
        now + 100,
      );
      run.catch(() => {});
      clock.mockReturnValue(now + 100);
      release();
      await change;
      expect(await codeOf(() => run)).toBe('MODEL_DEADLINE_EXCEEDED');
      expect(reads).toBe(0);
    } finally {
      release();
      b.close();
    }
  });
  it('rejects a successful but late callback even before a timer turn runs', async () => {
    const now = Date.now(),
      clock = vi.spyOn(Date, 'now').mockReturnValue(now),
      b = injected(async () => secret);
    try {
      expect(
        await codeOf(() =>
          b.withSecret(
            provider,
            async () => {
              clock.mockReturnValue(now + 100);
              return true;
            },
            undefined,
            now + 100,
          ),
        ),
      ).toBe('MODEL_DEADLINE_EXCEEDED');
    } finally {
      b.close();
    }
  });
  it('actively aborts an idle borrowed lease at the absolute deadline', async () => {
    const b = injected(async () => secret);
    let aborted = false;
    try {
      expect(
        await codeOf(() =>
          b.withSecret(
            provider,
            async (l) => {
              await new Promise<void>((resolve) => {
                const timer = setTimeout(resolve, 200);
                l.signal.addEventListener(
                  'abort',
                  () => {
                    aborted = true;
                    clearTimeout(timer);
                    resolve();
                  },
                  { once: true },
                );
              });
              return true;
            },
            undefined,
            Date.now() + 40,
          ),
        ),
      ).toBe('MODEL_DEADLINE_EXCEEDED');
      expect(aborted).toBe(true);
    } finally {
      b.close();
    }
  });
  it('retains a normally completed lease within its window', async () => {
    const b = injected(async () => secret);
    try {
      expect(
        await b.withSecret(
          provider,
          async (l) => l.apiKey === secret && !l.signal.aborted,
          undefined,
          Date.now() + 60000,
        ),
      ).toBe(true);
    } finally {
      b.close();
    }
  });
  it.each([NaN, 0, -1, '2026-11-06'])(
    'refuses an invalid internal absolute cutoff before any key read (%j)',
    async (value) => {
      let reads = 0;
      const b = injected(async () => {
        reads++;
        return secret;
      });
      try {
        expect(
          await codeOf(() =>
            b.withSecret(
              provider,
              async () => true,
              undefined,
              value as number,
            ),
          ),
        ).toBe('MODEL_DEADLINE_INVALID');
        expect(reads).toBe(0);
      } finally {
        b.close();
      }
    },
  );
});

describe('B08-R2 actual system store stages; only native entry factory is an in-memory fixture', () => {
  const platforms = ['win32', 'darwin', 'linux'] as const;
  type Phase = 'probeFactory' | 'probeGet' | 'targetFactory' | 'targetGet';
  async function actual(
    platform: string,
    hooks: Partial<Record<Phase, (signal?: AbortSignal) => Promise<void>>> = {},
    mode: 'system' | 'auto' = 'system',
  ) {
    const counts = {
        probeFactory: 0,
        probeGet: 0,
        targetFactory: 0,
        targetGet: 0,
        nativeSet: 0,
      },
      signals: { probe?: AbortSignal; target?: AbortSignal } = {};
    const store = await createCredentialStore({
      profileId: 'b08-r2-' + randomUUID(),
      platform,
      mode,
      allowMemoryFallback: true,
      entryFactory: async (
        service,
        account,
        requestedPlatform,
      ): Promise<NativeCredentialEntry> => {
        expect(service).toMatch(/^PDF of View:b08-r2-/);
        expect(requestedPlatform).toBe(platform);
        const probe = account.startsWith('availability-'),
          phase = probe ? 'probeFactory' : 'targetFactory';
        if (!probe) expect(account).toMatch(/^model-[a-f0-9]{64}$/);
        counts[phase]++;
        await hooks[phase]?.();
        return {
          getPassword: async (signal) => {
            const key = probe ? 'probeGet' : 'targetGet';
            counts[key]++;
            signals[probe ? 'probe' : 'target'] = signal;
            await hooks[key]?.(signal);
            return probe ? null : secret;
          },
          setPassword: async () => {
            counts.nativeSet++;
          },
          deleteCredential: async () => false,
        };
      },
    });
    return { store, b: new CredentialBroker(store), counts, signals };
  }
  for (const platform of platforms) {
    it.each(['probeFactory', 'probeGet', 'targetFactory'] as const)(
      platform +
        ' stops before a new native read when %s crosses the absolute cutoff',
      async (phase) => {
        const now = Date.now(),
          D = now + 100,
          clock = vi.spyOn(Date, 'now').mockReturnValue(now),
          f = await actual(platform, {
            [phase]: async () => {
              clock.mockReturnValue(D);
            },
          });
        let callbacks = 0;
        try {
          expect(
            await codeOf(() =>
              f.b.withSecret(
                provider,
                async () => {
                  callbacks++;
                },
                undefined,
                D,
              ),
            ),
          ).toBe('MODEL_DEADLINE_EXCEEDED');
          expect(f.counts.targetGet).toBe(0);
          expect(callbacks).toBe(0);
          if (phase === 'probeFactory') expect(f.counts.probeGet).toBe(0);
          if (phase === 'probeGet') expect(f.counts.targetFactory).toBe(0);
          expect(f.store.mode).toBe('system');
          expect(f.store.availability).toBe(
            phase === 'targetFactory' ? 'available' : 'unverified',
          );
        } finally {
          f.b.close();
        }
      },
    );
    it.each(['probeGet', 'targetFactory'] as const)(
      platform +
        ' checks caller cancellation after %s before the target native read',
      async (phase) => {
        const a = new AbortController(),
          f = await actual(platform, { [phase]: async () => a.abort() });
        let callbacks = 0;
        try {
          expect(
            await codeOf(() =>
              f.b.withSecret(
                provider,
                async () => {
                  callbacks++;
                },
                a.signal,
                Date.now() + 60000,
              ),
            ),
          ).toBe('MODEL_CANCELLED');
          expect(f.counts.targetGet).toBe(0);
          expect(callbacks).toBe(0);
          expect(f.store.mode).toBe('system');
        } finally {
          f.b.close();
        }
      },
    );
    it(
      platform +
        ' passes cancellation into the active native target read, retaining its existing bound',
      async () => {
        const a = new AbortController();
        let observed = false;
        const f = await actual(platform, {
          targetGet: async (signal) => {
            await new Promise<void>((resolve) => {
              const timer = setTimeout(resolve, 150);
              signal?.addEventListener(
                'abort',
                () => {
                  observed = true;
                  clearTimeout(timer);
                  resolve();
                },
                { once: true },
              );
              setTimeout(() => a.abort(), 10);
            });
          },
        });
        try {
          expect(
            await codeOf(() =>
              f.b.withSecret(
                provider,
                async () => true,
                a.signal,
                Date.now() + 60000,
              ),
            ),
          ).toBe('MODEL_CANCELLED');
          expect(f.counts.probeGet).toBe(1);
          expect(f.counts.targetGet).toBe(1);
          expect(observed).toBe(true);
          expect(f.signals.target?.aborted).toBe(true);
        } finally {
          f.b.close();
        }
      },
    );
    it(
      platform +
        ' drops an already-started late native return and does not claim it was never started',
      async () => {
        const now = Date.now(),
          D = now + 100,
          clock = vi.spyOn(Date, 'now').mockReturnValue(now),
          f = await actual(platform, {
            targetGet: async () => {
              clock.mockReturnValue(D);
            },
          });
        let callbacks = 0;
        try {
          expect(
            await codeOf(() =>
              f.b.withSecret(
                provider,
                async () => {
                  callbacks++;
                },
                undefined,
                D,
              ),
            ),
          ).toBe('MODEL_DEADLINE_EXCEEDED');
          expect(f.counts.targetGet).toBe(1);
          expect(callbacks).toBe(0);
          expect(f.signals.target?.aborted).toBe(true);
        } finally {
          f.b.close();
        }
      },
    );
    it(
      platform +
        ' cancels only the expired availability attempt, allowing a later explicitly new lease to initialize',
      async () => {
        const now = Date.now(),
          D = now + 100,
          clock = vi.spyOn(Date, 'now').mockReturnValue(now);
        let first = true;
        const f = await actual(platform, {
          probeGet: async () => {
            if (first) {
              first = false;
              clock.mockReturnValue(D);
            }
          },
        });
        try {
          expect(
            await codeOf(() =>
              f.b.withSecret(provider, async () => true, undefined, D),
            ),
          ).toBe('MODEL_DEADLINE_EXCEEDED');
          expect(f.counts.targetGet).toBe(0);
          expect(f.store.availability).toBe('unverified');
          clock.mockReturnValue(D + 1);
          expect(
            await f.b.withSecret(
              provider,
              async (l) => l.apiKey === secret,
              undefined,
              D + 1000,
            ),
          ).toBe(true);
          expect(f.counts.probeGet).toBe(2);
          expect(f.counts.targetGet).toBe(1);
          expect(f.store.availability).toBe('available');
        } finally {
          f.b.close();
        }
      },
    );
    it(
      platform +
        ' retains a completed actual-store lease, performs one scoped probe, then reuses only successful readiness',
      async () => {
        const f = await actual(platform);
        try {
          for (let i = 0; i < 2; i++)
            expect(
              await f.b.withSecret(
                provider,
                async (l) => l.apiKey === secret && !l.signal.aborted,
                undefined,
                Date.now() + 60000,
              ),
            ).toBe(true);
          expect(f.counts.probeGet).toBe(1);
          expect(f.counts.targetGet).toBe(2);
          expect(f.signals.probe).toBeInstanceOf(AbortSignal);
          expect(f.signals.target).toBeInstanceOf(AbortSignal);
          expect(f.store.mode).toBe('system');
        } finally {
          f.b.close();
        }
      },
    );
  }
  it('does not mistake a caller-cancelled Linux probe for permission to fall back to memory', async () => {
    const a = new AbortController(),
      f = await actual(
        'linux',
        {
          probeGet: async () => {
            a.abort();
            throw Object.assign(Error('fixture unavailable'), {
              code: 'SERVICE_UNAVAILABLE',
            });
          },
        },
        'auto',
      );
    try {
      expect(
        await codeOf(() =>
          f.b.withSecret(
            provider,
            async () => true,
            a.signal,
            Date.now() + 60000,
          ),
        ),
      ).toBe('MODEL_CANCELLED');
      expect(f.store.mode).toBe('system');
      expect(f.store.availability).toBe('unverified');
      expect(f.counts.targetGet).toBe(0);
    } finally {
      f.b.close();
    }
  });
  it('actively cancels a pending availability get at the absolute deadline rather than waiting to start another read', async () => {
    let probeAborted = false;
    const f = await actual('win32', {
      probeGet: async (signal) => {
        await new Promise<void>((resolve) => {
          const timer = setTimeout(resolve, 150);
          signal?.addEventListener(
            'abort',
            () => {
              probeAborted = true;
              clearTimeout(timer);
              resolve();
            },
            { once: true },
          );
        });
      },
    });
    try {
      expect(
        await codeOf(() =>
          f.b.withSecret(
            provider,
            async () => true,
            undefined,
            Date.now() + 40,
          ),
        ),
      ).toBe('MODEL_DEADLINE_EXCEEDED');
      expect(probeAborted).toBe(true);
      expect(f.counts.targetGet).toBe(0);
      expect(f.store.availability).toBe('unverified');
    } finally {
      f.b.close();
    }
  });
  for (const platform of platforms) {
    it(
      platform +
        ' allows an explicit key replacement to own fresh readiness after cancelling an old probe lease',
      async () => {
        let enter!: () => void,
          release!: () => void,
          first = true;
        const entered = new Promise<void>((r) => (enter = r)),
          gate = new Promise<void>((r) => (release = r)),
          f = await actual(platform, {
            probeGet: async () => {
              if (first) {
                first = false;
                enter();
                await gate;
              }
            },
          });
        try {
          const old = f.b.withSecret(
            provider,
            async () => true,
            undefined,
            Date.now() + 60000,
          );
          old.catch(() => {});
          await entered;
          const change = f.b.set(provider, secret + '-replacement');
          change.catch(() => {});
          release();
          expect(await codeOf(() => change)).toBe('NO_REJECTION');
          expect(await codeOf(() => old)).toBe('CREDENTIAL_CHANGED');
          expect(f.counts.targetGet).toBe(0);
          expect(f.counts.nativeSet).toBe(1);
          expect(f.counts.probeGet).toBe(2);
        } finally {
          release();
          f.b.close();
        }
      },
    );
    it(
      platform +
        ' does not poison an independently active sibling lease when a shared probe owner is cancelled',
      async () => {
        let enter!: () => void,
          release!: () => void,
          first = true;
        const entered = new Promise<void>((r) => (enter = r)),
          gate = new Promise<void>((r) => (release = r)),
          a = new AbortController(),
          f = await actual(platform, {
            probeGet: async () => {
              if (first) {
                first = false;
                enter();
                await gate;
              }
            },
          });
        try {
          const old = f.b.withSecret(
            'first-provider',
            async () => true,
            a.signal,
            Date.now() + 60000,
          );
          old.catch(() => {});
          await entered;
          const sibling = f.b.withSecret(
            'second-provider',
            async (l) => l.apiKey === secret,
            undefined,
            Date.now() + 60000,
          );
          sibling.catch(() => {});
          a.abort();
          release();
          expect(await codeOf(() => old)).toBe('MODEL_CANCELLED');
          expect(await sibling).toBe(true);
          expect(f.counts.targetGet).toBe(1);
          expect(f.counts.probeGet).toBe(2);
        } finally {
          release();
          f.b.close();
        }
      },
    );
  }
});
