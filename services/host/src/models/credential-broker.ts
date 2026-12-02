import {
  createModelDeadline,
  normalizeProviderError,
  normalizeModelOutputLimitDiagnostic,
  normalizeModelBudgetDiagnostic,
  redactValue,
} from '@pdf-of-view/contracts/model-security';
export {
  normalizeProviderError,
  redactText,
  redactValue,
  SecretTextFilter,
} from '@pdf-of-view/contracts/model-security';
import { createHash } from 'node:crypto';
import type {
  ModelOutputLimitDiagnostic,
  ModelBudgetDiagnostic,
} from '@pdf-of-view/contracts/model-security';
import type { CredentialStore } from '../platform/credential-store.js';
export type CredentialLease = { apiKey: string; signal: AbortSignal };
export class ModelCredentialError extends Error {
  readonly diagnostic?: ModelOutputLimitDiagnostic;
  readonly budgetDiagnostic?: ModelBudgetDiagnostic;
  readonly workerExited?: true;
  constructor(
    public readonly code: string,
    diagnostic?: unknown,
    workerExited?: boolean,
    budgetDiagnostic?: unknown,
  ) {
    super(code);
    if (code === 'MODEL_OUTPUT_LIMIT') {
      this.diagnostic =
        normalizeModelOutputLimitDiagnostic(diagnostic) ?? undefined;
      if (this.diagnostic && workerExited === true) this.workerExited = true;
    }
    this.budgetDiagnostic =
      normalizeModelBudgetDiagnostic(budgetDiagnostic, code) ?? undefined;
    if (this.budgetDiagnostic && workerExited === true)
      this.workerExited = true;
  }
}
const nativeCodes = new Set([
  'CREDENTIAL_ACCESS_DENIED',
  'CREDENTIAL_STORE_UNAVAILABLE',
  'CREDENTIAL_OPERATION_FAILED',
  'CREDENTIAL_STORE_CLOSED',
]);
export function validProvider(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z][a-z0-9-]{0,63}$/.test(value);
}
function validSecret(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    Buffer.byteLength(value) <= 1024 &&
    !/[\u0000\r\n]/.test(value) &&
    Buffer.from(value).toString('utf8') === value
  );
}
function storeError(error: unknown) {
  const code = (error as { code?: unknown })?.code;
  return new ModelCredentialError(
    typeof code === 'string' && nativeCodes.has(code)
      ? code
      : 'CREDENTIAL_OPERATION_FAILED',
  );
}
// The store is the existing platform adapter; no auth.json or file fallback.
export class CredentialBroker {
  #store: CredentialStore;
  #closed = false;
  #chains = new Map<string, Promise<void>>();
  #leases = new Map<string, Set<AbortController>>();
  #providers = new Set<string>();
  constructor(store: CredentialStore) {
    this.#store = store;
  }
  get status() {
    return {
      mode: this.#store.mode,
      reason: this.#store.reason,
      availability: this.#store.availability,
    };
  }
  toJSON() {
    return this.status;
  }
  #check(provider: string) {
    if (this.#closed)
      throw new ModelCredentialError('CREDENTIAL_BROKER_CLOSED');
    if (!validProvider(provider))
      throw new ModelCredentialError('INVALID_MODEL_PROVIDER');
  }
  #account(provider: string) {
    return 'model-' + createHash('sha256').update(provider).digest('hex');
  }
  #abort(provider: string) {
    for (const c of this.#leases.get(provider) ?? []) c.abort();
  }
  #change<T>(provider: string, fn: () => Promise<T>): Promise<T> {
    if (!this.#providers.has(provider) && this.#providers.size >= 64)
      throw new ModelCredentialError('CREDENTIAL_LIMIT');
    this.#providers.add(provider);
    const run = (this.#chains.get(provider) ?? Promise.resolve()).then(
      async () => {
        this.#check(provider);
        this.#abort(provider);
        const value = await fn();
        this.#check(provider);
        return value;
      },
    );
    const tail = run.then(
      () => {},
      () => {},
    );
    this.#chains.set(provider, tail);
    void tail.then(() => {
      if (this.#chains.get(provider) === tail) this.#chains.delete(provider);
    });
    return run;
  }
  async set(
    provider: string,
    secret: unknown,
  ): Promise<{ mode: string; configured: boolean }> {
    this.#check(provider);
    if (!validSecret(secret))
      throw new ModelCredentialError('INVALID_CREDENTIAL_VALUE');
    return this.#change(provider, async () => {
      try {
        await this.#store.set(this.#account(provider), secret);
      } catch (e) {
        throw storeError(e);
      }
      return { mode: this.#store.mode, configured: true };
    });
  }
  async remove(provider: string): Promise<{ mode: string; removed: boolean }> {
    this.#check(provider);
    return this.#change(provider, async () => {
      let removed: boolean;
      try {
        removed = await this.#store.delete(this.#account(provider));
      } catch (e) {
        throw storeError(e);
      }
      return { mode: this.#store.mode, removed };
    });
  }
  async withSecret<T>(
    provider: string,
    fn: (lease: CredentialLease) => Promise<T>,
    signal?: AbortSignal,
    deadlineAtMs?: number,
  ): Promise<T> {
    this.#check(provider);
    const window = createModelDeadline(deadlineAtMs, signal);
    try {
      window.check();
      await this.#chains.get(provider);
      this.#check(provider);
      window.check();
      const controller = new AbortController(),
        combined = AbortSignal.any([window.signal, controller.signal]);
      const leases = this.#leases.get(provider) ?? new Set<AbortController>();
      leases.add(controller);
      this.#leases.set(provider, leases);
      const active = () => {
        this.#check(provider);
        window.check();
        if (controller.signal.aborted)
          throw new ModelCredentialError('CREDENTIAL_CHANGED');
      };
      try {
        active();
        let apiKey: string | null;
        try {
          apiKey = await this.#store.get(this.#account(provider), {
            signal: combined,
            assertActive: active,
          });
        } catch (e) {
          active();
          throw storeError(e);
        }
        active();
        if (apiKey === null)
          throw new ModelCredentialError('MODEL_AUTH_REQUIRED');
        if (!validSecret(apiKey))
          throw new ModelCredentialError('INVALID_CREDENTIAL_VALUE');
        let value: T;
        try {
          value = await fn({ apiKey, signal: combined });
        } catch (e) {
          active();
          if (e instanceof ModelCredentialError) throw e;
          const descriptor =
            e && typeof e === 'object'
              ? Object.getOwnPropertyDescriptor(e, 'diagnostic')
              : undefined;
          const diagnostic = normalizeModelOutputLimitDiagnostic(
            redactValue(descriptor?.value, [apiKey]),
          );
          const exited =
            e !== null &&
            typeof e === 'object' &&
            Object.getOwnPropertyDescriptor(e, 'workerExited')?.value === true;
          throw new ModelCredentialError(
            normalizeProviderError(e).code,
            diagnostic,
            exited,
            normalizeModelBudgetDiagnostic(
              redactValue(
                normalizeModelBudgetDiagnostic(
                  e && typeof e === 'object'
                    ? Object.getOwnPropertyDescriptor(e, 'budgetDiagnostic')
                        ?.value
                    : undefined,
                  normalizeProviderError(e).code,
                ),
                [apiKey],
              ),
              normalizeProviderError(e).code,
            ),
          );
        }
        active();
        return value;
      } finally {
        leases.delete(controller);
        if (!leases.size) this.#leases.delete(provider);
      }
    } finally {
      window.dispose();
    }
  }

  close() {
    if (this.#closed) return;
    this.#closed = true;
    for (const s of this.#leases.values()) for (const c of s) c.abort();
    this.#leases.clear();
    this.#providers.clear();
    this.#store.close();
  }
}
