import { MODEL_BUDGET_POLICY } from '@pdf-of-view/contracts/model-security';
import { createHash, randomUUID } from 'node:crypto';
import type { LibraryDatabase, LibraryWriter } from '../storage/database.js';
import type { Job } from '../storage/contracts.js';
import { StorageError } from '../storage/safety.js';
import {
  assertJobLease,
  assertTransition,
  jobCheckpoint,
  persistedStatus,
  terminalStates,
  type JobState,
  type JobExecution,
} from './state-machine.js';
export type JobEvent = {
  protocolVersion: '1';
  type: 'event';
  jobId: string;
  requestId: string | null;
  sequence: number;
  state: JobState;
  at: string;
  payload: Record<string, unknown>;
};
export type JobAction = (execution: JobExecution) => unknown | Promise<unknown>;
type Pending = {
  id: string;
  requestId: string;
  action: JobAction;
  timeoutMs?: number;
  phase: 'importing' | 'parsing' | 'analyzing' | 'verifying';
};
const hash = (s: string) => createHash('sha256').update(s).digest('hex');
function canonical(v: unknown): string {
  if (v === null || typeof v !== 'object') return JSON.stringify(v) ?? 'null';
  if (Array.isArray(v)) return '[' + v.map(canonical).join(',') + ']';
  return (
    '{' +
    Object.keys(v as object)
      .filter((k) => (v as Record<string, unknown>)[k] !== undefined)
      .sort()
      .map(
        (k) =>
          JSON.stringify(k) +
          ':' +
          canonical((v as Record<string, unknown>)[k]),
      )
      .join(',') +
    '}'
  );
}
function safeCode(error: unknown) {
  return error instanceof Error &&
    'code' in error &&
    typeof error.code === 'string' &&
    /^[A-Z0-9_]{1,128}$/.test(error.code)
    ? error.code
    : 'JOB_FAILED';
}
function summary(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value))
    return {};
  const v = value as Record<string, unknown>,
    out: Record<string, unknown> = {};
  for (const key of [
    'analysisRunId',
    'cacheKey',
    'cacheHit',
    'sectionCount',
    'analysisAttempts',
    'jobId',
    'paperId',
    'documentVersionId',
    'parseArtifactId',
    'status',
    'code',
    'metadataStatus',
    'fulltextStatus',
    'duplicate',
    'pageCount',
    'blockCount',
    'pdfSha256',
    'modelProvider',
    'modelId',
    'modelApi',
    'sdkVersion',
    'modelConfigSha256',
    'modelResourceSha256',
    'responseModel',
    'responseId',
    'modelSettled',
    'textOutputSha256',
    'textCharacters',
    'modelRequests',
    'toolCalls',
    'usageKnown',
    'inputTokens',
    'outputTokens',
    'cacheReadTokens',
    'cacheWriteTokens',
    'totalTokens',
    'estimatedCostUsd',
    'priceSource',
  ])
    if (
      Object.hasOwn(v, key) &&
      (v[key] === null ||
        ['string', 'boolean', 'number'].includes(typeof v[key]))
    )
      out[key] = v[key];
  if (v.candidate && typeof v.candidate === 'object') {
    const c = v.candidate as Record<string, unknown>;
    out.candidate = Object.fromEntries(
      ['sha256', 'byteLength', 'pageCount', 'manuscript']
        .filter((k) => Object.hasOwn(c, k))
        .map((k) => [k, c[k]]),
    );
  }
  return out;
}
export class JobRunner {
  #queue: Pending[] = [];
  #active = new Map<
    string,
    { controller: AbortController; promise: Promise<void> }
  >();
  #scheduled = false;
  #closed = false;
  #closing: Promise<void> | null = null;
  #requests = new Map<string, string>();
  #lastEmitted = new Map<string, number>();
  onEvent: (event: JobEvent) => void = () => {};
  constructor(
    readonly database: LibraryDatabase,
    readonly options: {
      timeoutMs?: number;
      maxQueued?: number;
      shutdownMs?: number;
    } = {},
  ) {
    for (const [value, max] of [
      [options.timeoutMs ?? 45000, 120000],
      [options.maxQueued ?? 64, 256],
      [options.shutdownMs ?? 30000, 120000],
    ])
      if (
        typeof value !== 'number' ||
        typeof max !== 'number' ||
        !Number.isSafeInteger(value) ||
        value < 1 ||
        value > max
      )
        throw new StorageError('INVALID_JOB_OPTIONS');
  }
  view(id: string): Record<string, unknown> {
    const job = this.database.getJob(id);
    if (!job) throw new StorageError('JOB_NOT_FOUND');
    const c = jobCheckpoint(job) ?? {},
      managed = c.kind === 'ipc';
    return {
      jobId: job.id,
      paperId: job.paperId,
      status: job.status,
      state: managed ? c.state : job.status,
      cancelRequested: job.cancelRequested,
      failureCode: job.failureCode,
      retryCount: job.retryCount,
      sequence: managed ? (c.sequence ?? 0) : 0,
      result: managed ? summary(c.result) : {},
      checkpoint: managed
        ? {
            formatVersion: c.formatVersion,
            method: c.method,
            inputHash: c.requestHash,
            state: c.state,
            updatedAt: c.updatedAt,
          }
        : null,
    };
  }
  submit(
    method: string,
    payload: Record<string, unknown>,
    semantic: unknown,
    requestId: string,
    action: JobAction,
    phase: Pending['phase'],
    paperId: string | null = null,
    analysisTimeoutMs?: number,
  ) {
    if (this.#closed) throw new StorageError('HOST_SHUTTING_DOWN');
    if (
      analysisTimeoutMs !== undefined &&
      (method !== 'analysis.start' ||
        phase !== 'analyzing' ||
        !Number.isSafeInteger(analysisTimeoutMs) ||
        analysisTimeoutMs < 1 ||
        analysisTimeoutMs > MODEL_BUDGET_POLICY.maxima.timeoutMs)
    )
      throw new StorageError('INVALID_JOB_OPTIONS');
    // Only explicit analysis policy extends the default. A supplied host cap
    // remains authoritative; unrelated jobs keep their original limits.
    const timeoutMs =
      this.options.timeoutMs === undefined
        ? (analysisTimeoutMs ?? 45000)
        : Math.min(
            analysisTimeoutMs ?? this.options.timeoutMs,
            this.options.timeoutMs,
          );
    const key = String(payload.idempotencyKey),
      keyHash = hash(key),
      idempotencyKey = 'ipc:' + keyHash,
      requestHash = hash(canonical({ method, input: semantic })),
      old = this.database.getJobByIdempotencyKey(idempotencyKey);
    if (old) {
      const c = jobCheckpoint(old),
        keys = Array.isArray(c?.actionKeys)
          ? (c.actionKeys as Record<string, unknown>[])
          : [];
      if (
        !keys.some(
          (x) =>
            x.keyHash === keyHash &&
            x.requestHash === requestHash &&
            x.method === method,
        )
      )
        throw new StorageError('IDEMPOTENCY_CONFLICT');
      return {
        jobId: old.id,
        state: String(c?.state ?? old.status),
        duplicate: true,
      };
    }
    if (
      this.#queue.length + this.#active.size >=
      (this.options.maxQueued ?? 64)
    )
      throw new StorageError('JOB_QUEUE_FULL');
    const id = randomUUID(),
      now = new Date().toISOString(),
      job: Job = {
        id,
        paperId,
        status: 'queued',
        idempotencyKey,
        checkpoint: {
          formatVersion: 2,
          kind: 'ipc',
          state: 'queued',
          attemptToken: randomUUID(),
          method,
          requestHash,
          actionKeys: [{ keyHash, requestHash, method }],
          requestId,
          sequence: 0,
          result: null,
          domain: null,
          createdAt: now,
          updatedAt: now,
        },
        cancelRequested: false,
        failureCode: null,
        retryCount: 0,
      };
    this.database.transaction((w) => w.putJob(job));
    this.#requests.set(id, requestId);
    this.#queue.push({ id, requestId, action, phase, timeoutMs });
    this.#schedule();
    return { jobId: id, state: 'queued', duplicate: false };
  }
  submitConfirmation(
    payload: Record<string, unknown>,
    requestId: string,
    action: JobAction,
    method = 'library.confirm',
  ) {
    if (this.#closed) throw new StorageError('HOST_SHUTTING_DOWN');
    const job = this.database.getJob(payload.jobId as string);
    if (!job) throw new StorageError('JOB_NOT_FOUND');
    const old = jobCheckpoint(job) ?? {},
      domain = old.kind === 'ipc' ? old.domain : old,
      keyHash = hash(String(payload.idempotencyKey)),
      requestHash = hash(
        canonical({
          method,
          input: Object.fromEntries(
            Object.entries(payload).filter(([k]) => k !== 'idempotencyKey'),
          ),
        }),
      ),
      keys = Array.isArray(old.actionKeys)
        ? (old.actionKeys as Record<string, unknown>[])
        : [];
    const prior = keys.find((x) => x.keyHash === keyHash);
    if (prior) {
      if (prior.requestHash !== requestHash)
        throw new StorageError('IDEMPOTENCY_CONFLICT');
      return {
        jobId: job.id,
        state: String(old.state ?? job.status),
        duplicate: true,
      };
    }
    if (
      !['partial', 'interrupted', 'failed'].includes(job.status) &&
      old.state !== 'waiting_user'
    )
      throw new StorageError('JOB_NOT_WAITING_USER');
    if (
      !domain ||
      typeof domain !== 'object' ||
      (domain as Record<string, unknown>).phase !== 'import'
    )
      throw new StorageError('INVALID_IMPORT_STATE');
    if (keys.length >= 16) throw new StorageError('JOB_ATTEMPT_LIMIT');
    if (
      this.#queue.length + this.#active.size >=
      (this.options.maxQueued ?? 64)
    )
      throw new StorageError('JOB_QUEUE_FULL');
    const now = new Date().toISOString(),
      updated: Job = {
        ...job,
        status: 'queued',
        cancelRequested: false,
        failureCode: null,
        retryCount: job.retryCount + 1,
        checkpoint: {
          ...old,
          formatVersion: 2,
          kind: 'ipc',
          domain,
          state: 'queued',
          method,
          requestHash,
          actionKeys: [...keys, { keyHash, requestHash, method }],
          attemptToken: randomUUID(),
          requestId,
          sequence: Number(old.sequence ?? 0) + 1,
          updatedAt: now,
          createdAt: old.createdAt ?? now,
        },
      };
    this.database.transaction((w) => w.putJob(updated));
    this.#requests.set(job.id, requestId);
    this.#queue.push({ id: job.id, requestId, action, phase: 'importing' });
    this.#schedule();
    return { jobId: job.id, state: 'queued', duplicate: false };
  }
  #schedule() {
    if (this.#scheduled) return;
    this.#scheduled = true;
    setImmediate(() => {
      this.#scheduled = false;
      this.#pump();
    });
  }
  #pump() {
    if (this.#active.size) return;
    const p = this.#queue.shift();
    if (!p) return;
    const job = this.database.getJob(p.id);
    if (
      !job ||
      terminalStates.has(
        String(jobCheckpoint(job)?.state ?? job.status) as JobState,
      )
    ) {
      this.#schedule();
      return;
    }
    const controller = new AbortController(),
      promise = Promise.resolve()
        .then(() => this.#run(p, controller))
        .finally(() => {
          this.#active.delete(p.id);
          this.#requests.delete(p.id);
          this.#schedule();
        });
    this.#active.set(p.id, { controller, promise });
  }
  #emit(id: string) {
    const job = this.database.getJob(id);
    if (!job) return;
    const c = jobCheckpoint(job);
    if (
      c?.kind !== 'ipc' ||
      typeof c.sequence !== 'number' ||
      c.sequence < 1 ||
      (this.#lastEmitted.get(id) ?? 0) >= c.sequence
    )
      return;
    this.#lastEmitted.set(id, c.sequence);
    this.onEvent({
      protocolVersion: '1',
      type: 'event',
      jobId: id,
      requestId:
        this.#requests.get(id) ??
        (typeof c.requestId === 'string' ? c.requestId : null),
      sequence: c.sequence,
      state: c.state as JobState,
      at: String(c.updatedAt),
      payload: { failureCode: job.failureCode, result: summary(c.result) },
    });
    if (this.#lastEmitted.size > 2048)
      this.#lastEmitted.delete(this.#lastEmitted.keys().next().value!);
  }
  #state(
    id: string,
    state: JobState,
    code: string | null = null,
    allowSame = false,
    timeoutMs?: number,
  ) {
    this.database.transaction((w) => {
      const old = this.database.getJob(id);
      if (!old) throw new StorageError('JOB_NOT_FOUND');
      const c = jobCheckpoint(old)!;
      if (!allowSame) assertTransition(c.state as JobState, state);
      w.putJob({
        ...old,
        status: persistedStatus(state),
        failureCode: code,
        checkpoint: {
          ...c,
          state,
          sequence: Number(c.sequence ?? 0) + 1,
          updatedAt: new Date().toISOString(),
          ...(state === 'queued' && allowSame
            ? {
                deadlineAt: new Date(
                  Date.now() + (timeoutMs ?? this.options.timeoutMs ?? 45000),
                ).toISOString(),
              }
            : {}),
        },
      });
    });
    this.#emit(id);
  }
  #domainJob(current: Job, domain: Job, terminal: boolean): Job {
    const c = jobCheckpoint(current)!;
    let state = c.state as JobState;
    if (terminal) {
      const dc = jobCheckpoint(domain),
        r = dc?.result as Record<string, unknown> | undefined;
      state =
        domain.status === 'partial' && r?.status === 'confirmation_required'
          ? 'waiting_user'
          : (domain.status as JobState);
      if (state !== c.state) {
        if (state !== 'waiting_user' && state !== 'failed')
          assertTransition(c.state as JobState, state);
        else if (state === 'waiting_user')
          assertTransition(c.state as JobState, 'waiting_user');
      }
    }
    const dc = jobCheckpoint(domain),
      result =
        dc?.phase === 'import'
          ? summary(dc.result)
          : dc?.kind === 'parse'
            ? summary({
                jobId: domain.id,
                paperId: domain.paperId,
                documentVersionId: dc.documentVersionId,
                parseArtifactId: dc.parseArtifactId ?? null,
                status: dc.status ?? domain.status,
                code: domain.failureCode,
                pageCount: dc.pageCount,
                blockCount: dc.blockCount,
              })
            : summary(c.result);
    return {
      ...domain,
      id: current.id,
      idempotencyKey: current.idempotencyKey,
      // Standalone domain jobs initialize this to zero; continuations own it here.
      retryCount: current.retryCount,
      status: terminal ? persistedStatus(state) : current.status,
      cancelRequested: current.cancelRequested,
      checkpoint: {
        ...c,
        state,
        domain: domain.checkpoint,
        result,
        sequence: Number(c.sequence ?? 0) + 1,
        updatedAt: new Date().toISOString(),
      },
    };
  }
  #execution(id: string, controller: AbortController): JobExecution {
    const initial = this.database.getJob(id)!,
      c = jobCheckpoint(initial)!,
      lease = { jobId: id, attemptToken: String(c.attemptToken) },
      active = () => {
        assertJobLease(this.database.getJob(id), lease);
        if (controller.signal.aborted) throw new StorageError('JOB_CANCELLED');
      };
    const mapJob = (job: Job, terminal = true) => {
      active();
      return this.#domainJob(this.database.getJob(id)!, job, terminal);
    };
    return {
      deadlineAtMs: Date.parse(String(c.deadlineAt)),
      jobId: id,
      idempotencyKey: initial.idempotencyKey,
      lease,
      signal: controller.signal,
      assertActive: active,
      prepareCommit: () => {
        active();
        const old = this.database.getJob(id)!,
          c = jobCheckpoint(old)!;
        if (c.state !== 'verifying') this.#state(id, 'verifying');
      },
      mapJob,
      writeJob: (w, job, terminal = true) =>
        w.putGuardedJob(mapJob(job, terminal), lease),
      completeInline: (w, value, terminal = 'completed') => {
        if (!['completed', 'partial'].includes(terminal))
          throw new StorageError('INVALID_JOB_STATE');
        active();
        const old = this.database.getJob(id)!,
          c = jobCheckpoint(old)!;
        assertTransition(c.state as JobState, terminal);
        w.putGuardedJob(
          {
            ...old,
            status: terminal,
            checkpoint: {
              ...c,
              state: terminal,
              result: summary(value),
              sequence: Number(c.sequence ?? 0) + 1,
              updatedAt: new Date().toISOString(),
            },
          },
          lease,
        );
      },
    };
  }
  async #run(p: Pending, controller: AbortController) {
    const timer = setTimeout(
      () => {
        try {
          this.cancel(p.id, 'JOB_TIMEOUT');
        } catch {}
      },
      p.timeoutMs ?? this.options.timeoutMs ?? 45000,
    );
    try {
      this.#state(p.id, 'queued', null, true, p.timeoutMs);
      this.#state(p.id, 'validating');
      this.#state(p.id, p.phase);
      const execution = this.#execution(p.id, controller),
        value = await p.action(execution),
        job = this.database.getJob(p.id)!,
        c = jobCheckpoint(job)!;
      if (job.cancelRequested || controller.signal.aborted) {
        this.#cancelled(p.id);
        return;
      }
      if (
        !terminalStates.has(c.state as JobState) &&
        c.state !== 'waiting_user'
      ) {
        execution.prepareCommit();
        this.database.transaction((w) => execution.completeInline(w, value));
      }
      this.#emit(p.id);
    } catch (error) {
      const job = this.database.getJob(p.id);
      if (!job) return;
      const c = jobCheckpoint(job);
      if (job.cancelRequested || controller.signal.aborted)
        this.#cancelled(p.id);
      else if (!terminalStates.has(String(c?.state ?? job.status) as JobState))
        this.#state(p.id, 'failed', safeCode(error));
      else this.#emit(p.id);
    } finally {
      clearTimeout(timer);
    }
  }
  #cancelled(id: string) {
    const job = this.database.getJob(id);
    if (!job) return;
    const c = jobCheckpoint(job);
    if (terminalStates.has(String(c?.state ?? job.status) as JobState)) return;
    this.database.transaction((w) =>
      w.putJob({
        ...job,
        status: 'cancelled',
        cancelRequested: true,
        failureCode:
          job.failureCode === 'JOB_TIMEOUT' ? 'JOB_TIMEOUT' : 'JOB_CANCELLED',
        checkpoint: {
          ...c,
          state: 'cancelled',
          attemptToken: null,
          sequence: Number(c?.sequence ?? 0) + 1,
          updatedAt: new Date().toISOString(),
        },
      }),
    );
    this.#emit(id);
  }
  cancel(id: string, code = 'JOB_CANCELLED') {
    const job = this.database.getJob(id);
    if (!job) throw new StorageError('JOB_NOT_FOUND');
    const c = jobCheckpoint(job) ?? {};
    if (terminalStates.has(String(c.state ?? job.status) as JobState))
      return this.view(id);
    if (!job.cancelRequested) {
      this.database.transaction((w) =>
        w.putJob({
          ...job,
          status: 'running',
          cancelRequested: true,
          failureCode: code,
          checkpoint: {
            ...c,
            state: 'cancelling',
            sequence: Number(c.sequence ?? 0) + 1,
            updatedAt: new Date().toISOString(),
          },
        }),
      );
      this.#emit(id);
    }
    this.#active.get(id)?.controller.abort();
    if (!this.#active.has(id)) {
      this.#queue = this.#queue.filter((x) => x.id !== id);
      this.#cancelled(id);
      this.#requests.delete(id);
    }
    return this.view(id);
  }
  close(reason: 'eof' | 'shutdown' | 'disconnect'): Promise<void> {
    if (reason !== 'eof')
      for (const id of [
        ...this.#queue.map((x) => x.id),
        ...this.#active.keys(),
      ]) {
        const job = this.database.getJob(id);
        if (jobCheckpoint(job!)?.state !== 'waiting_user') this.cancel(id);
      }
    if (this.#closing) return this.#closing;
    this.#closed = true;
    this.#closing = (async () => {
      const started = Date.now();
      while (this.#queue.length || this.#active.size) {
        if (Date.now() - started > (this.options.shutdownMs ?? 30000))
          throw new StorageError('HOST_SHUTDOWN_TIMEOUT');
        const active = [...this.#active.values()].map((x) => x.promise);
        if (active.length)
          await Promise.race([
            Promise.allSettled(active),
            new Promise((resolve) => setTimeout(resolve, 10)),
          ]);
        else {
          this.#pump();
          await new Promise((resolve) => setImmediate(resolve));
        }
      }
    })();
    return this.#closing;
  }
}
