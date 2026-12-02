import { randomUUID } from 'node:crypto';
import { linuxSecretServiceEntry } from './linux-secret-service.js';
import { windowsCredentialEntry } from './windows-credential-manager.js';
export type CredentialMode = 'system' | 'memory';
export type NativeCredentialEntry = {
  getPassword(signal?: AbortSignal): Promise<string | null>;
  setPassword(value: string, signal?: AbortSignal): Promise<void>;
  deleteCredential(signal?: AbortSignal): Promise<boolean>;
};
export type CredentialOptions = {
  profileId: string;
  platform?: string;
  mode?: 'auto' | CredentialMode;
  allowMemoryFallback?: boolean;
  entryFactory?: (
    service: string,
    account: string,
    platform: string,
  ) => Promise<NativeCredentialEntry>;
};
// Internal host-side read capability; never supplied by model/IPC JSON.
export type CredentialReadContext = Readonly<{
  signal?: AbortSignal;
  assertActive?: () => void;
}>;
export type CredentialStore = {
  readonly mode: CredentialMode;
  readonly reason: string | null;
  readonly availability: 'unverified' | 'available' | 'unavailable';
  get(account: string, context?: CredentialReadContext): Promise<string | null>;
  set(account: string, value: string): Promise<void>;
  delete(account: string): Promise<boolean>;
  close(): void;
};
export class CredentialError extends Error {
  constructor(public readonly code: string) {
    super(code);
  }
}
async function nativeFactory(
  service: string,
  account: string,
  platform: string,
): Promise<NativeCredentialEntry> {
  // Linux uses the system libsecret client, avoiding vendored libdbus and any
  // implicit keyutils fallback in the prebuilt native package.
  if (platform === 'linux') return linuxSecretServiceEntry(service, account);
  if (platform === 'win32') return windowsCredentialEntry(service, account);
  const { AsyncEntry } = await import('@napi-rs/keyring');
  return new AsyncEntry(service, account);
}
function classify(error: unknown): 'unavailable' | 'denied' | 'other' {
  const item = error as { code?: unknown; message?: unknown };
  const code = typeof item?.code === 'string' ? item.code : '';
  const message = typeof item?.message === 'string' ? item.message : '';
  if (
    /access.?denied|permission|locked|user.?cancel/i.test(code + ' ' + message)
  )
    return 'denied';
  if (
    /SERVICE_UNAVAILABLE|DBUS_SESSION_BUS_NOT_FOUND|No secret service|Secret Service.*unavailable|org\.freedesktop\.DBus\.Error\.(?:ServiceUnknown|NoServer)|failed to connect.*(?:bus|D-Bus)|No such file.*(?:bus|D-Bus)/i.test(
      code + ' ' + message,
    )
  )
    return 'unavailable';
  return 'other';
}
export async function createCredentialStore(
  options: CredentialOptions,
): Promise<CredentialStore> {
  if (
    typeof options.profileId !== 'string' ||
    !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(options.profileId)
  )
    throw new CredentialError('INVALID_CREDENTIAL_NAMESPACE');
  const platform = options.platform ?? process.platform;
  if (!['win32', 'darwin', 'linux'].includes(platform))
    throw new CredentialError('UNSUPPORTED_CREDENTIAL_PLATFORM');
  if (
    !options.entryFactory &&
    options.mode !== 'memory' &&
    platform !== process.platform
  )
    throw new CredentialError('CREDENTIAL_PLATFORM_MISMATCH');
  if (
    options.mode !== undefined &&
    !['auto', 'system', 'memory'].includes(options.mode)
  )
    throw new CredentialError('INVALID_CREDENTIAL_MODE');
  const service = `PDF of View:${options.profileId}`;
  const factory = options.entryFactory ?? nativeFactory;
  const memory = new Map<string, string>();
  let mode: CredentialMode = options.mode === 'memory' ? 'memory' : 'system';
  let reason: string | null = mode === 'memory' ? 'EXPLICIT_MEMORY_MODE' : null;
  let availability: CredentialStore['availability'] =
    mode === 'memory' ? 'unavailable' : 'unverified';
  let closed = false;
  let ready: Promise<void> | undefined;
  const stoppedReadiness = new WeakSet<Promise<void>>();
  const valid = (account: string) => {
    if (closed) throw new CredentialError('CREDENTIAL_STORE_CLOSED');
    if (
      typeof account !== 'string' ||
      !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(account)
    )
      throw new CredentialError('INVALID_CREDENTIAL_ACCOUNT');
  };
  const active = (context?: CredentialReadContext) => {
    if (closed) throw new CredentialError('CREDENTIAL_STORE_CLOSED');
    context?.assertActive?.();
    if (context?.signal?.aborted)
      throw new CredentialError('CREDENTIAL_OPERATION_CANCELLED');
  };
  const readPassword = (
    entry: NativeCredentialEntry,
    context?: CredentialReadContext,
  ) => {
    const bounded = AbortSignal.timeout(3000),
      signal = context?.signal
        ? AbortSignal.any([context.signal, bounded])
        : bounded;
    // This synchronous check is immediately before native dispatch, including
    // adapters whose getPassword does not yield to an abort timer on Windows.
    active(context);
    return entry.getPassword(signal);
  };
  const ensure = async (
    context?: CredentialReadContext,
    mayOwnStoppedReadiness = true,
  ): Promise<void> => {
    active(context);
    if (mode === 'memory') return;
    if (!ready) {
      let scopeStopped = false;
      const attempt = (async () => {
        try {
          active(context);
          // Only a fresh random availability account in our own namespace.
          const probe = await factory(
            service,
            'availability-' + randomUUID(),
            platform,
          );
          active(context);
          await readPassword(probe, context);
          active(context);
          availability = 'available';
        } catch (error) {
          try {
            active(context);
          } catch (scopeError) {
            scopeStopped = true;
            throw scopeError;
          }
          availability = 'unavailable';
          const kind = classify(error);
          if (
            platform === 'linux' &&
            options.mode !== 'system' &&
            options.allowMemoryFallback === true &&
            kind === 'unavailable'
          ) {
            mode = 'memory';
            reason = 'LINUX_SECRET_SERVICE_UNAVAILABLE';
            return;
          }
          throw new CredentialError(
            kind === 'denied'
              ? 'CREDENTIAL_ACCESS_DENIED'
              : 'CREDENTIAL_STORE_UNAVAILABLE',
          );
        }
      })();
      ready = attempt;
      // Cancellation is not OS unavailability. Another still-authorized caller
      // may own fresh readiness once; never re-enter for an expired/cancelled
      // caller, native failure, or model request, and never silently fall back.
      void attempt.catch(() => {
        if (scopeStopped) {
          stoppedReadiness.add(attempt);
          if (ready === attempt) {
            ready = undefined;
            availability = 'unverified';
          }
        }
      });
    }
    const waiting = ready;
    try {
      await waiting;
    } catch (error) {
      active(context);
      if (mayOwnStoppedReadiness && stoppedReadiness.has(waiting)) {
        await ensure(context, false);
        return;
      }
      throw error;
    }
    active(context);
  };
  const operation = async <T>(
    account: string,
    call: (entry: NativeCredentialEntry) => Promise<T>,
    fallback: () => T,
    context?: CredentialReadContext,
  ): Promise<T> => {
    valid(account);
    active(context);
    await ensure(context);
    active(context);
    if (mode === 'memory') {
      const value = fallback();
      active(context);
      return value;
    }
    try {
      const entry = await factory(service, account, platform);
      active(context);
      const value = await call(entry);
      active(context);
      return value;
    } catch (error) {
      active(context);
      throw new CredentialError(
        classify(error) === 'denied'
          ? 'CREDENTIAL_ACCESS_DENIED'
          : 'CREDENTIAL_OPERATION_FAILED',
      );
    }
  };

  return {
    get mode() {
      return mode;
    },
    get reason() {
      return reason;
    },
    get availability() {
      return availability;
    },
    get: (account, context) =>
      operation(
        account,
        (entry) => readPassword(entry, context),
        () => memory.get(account) ?? null,
        context,
      ),
    async set(account, value) {
      valid(account);
      if (
        typeof value !== 'string' ||
        !value ||
        /[\u0000\r\n]/.test(value) ||
        Buffer.byteLength(value) > 1024
      )
        throw new CredentialError('INVALID_CREDENTIAL_VALUE');
      await operation(
        account,
        (entry) => entry.setPassword(value, AbortSignal.timeout(3000)),
        () => {
          memory.set(account, value);
        },
      );
    },
    delete: (account) =>
      operation(
        account,
        (entry) => entry.deleteCredential(AbortSignal.timeout(3000)),
        () => memory.delete(account),
      ),
    close() {
      closed = true;
      memory.clear();
    },
  };
}
