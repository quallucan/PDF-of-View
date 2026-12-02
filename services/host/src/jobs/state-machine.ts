import { StorageError } from '../storage/safety.js';
import { validId, validTime, type Job } from '../storage/contracts.js';
export const jobStates = [
  'queued',
  'validating',
  'importing',
  'parsing',
  'analyzing',
  'verifying',
  'waiting_user',
  'cancelling',
  'completed',
  'partial',
  'failed',
  'cancelled',
  'interrupted',
] as const;
export type JobState = (typeof jobStates)[number];
export type JobLease = { jobId: string; attemptToken: string };
export const terminalStates = new Set<JobState>([
  'completed',
  'partial',
  'failed',
  'cancelled',
  'interrupted',
]);
const next: Record<string, readonly JobState[]> = {
  queued: ['validating'],
  validating: [
    'importing',
    'parsing',
    'analyzing',
    'verifying',
    'waiting_user',
  ],
  importing: ['parsing', 'verifying', 'waiting_user'],
  parsing: ['analyzing', 'verifying', 'waiting_user'],
  analyzing: ['verifying', 'waiting_user'],
  verifying: ['completed', 'partial', 'waiting_user'],
  waiting_user: [
    'validating',
    'importing',
    'parsing',
    'analyzing',
    'verifying',
  ],
  cancelling: ['cancelled'],
};
export function assertTransition(from: JobState, to: JobState) {
  if (
    terminalStates.has(from) ||
    from === to ||
    !(
      next[from]?.includes(to) ||
      ['failed', 'interrupted'].includes(to) ||
      (to === 'cancelling' && from !== 'cancelling')
    )
  )
    throw new StorageError('INVALID_JOB_TRANSITION');
}
export function jobCheckpoint(job: Job): Record<string, unknown> | null {
  const c = job.checkpoint;
  return c !== null && typeof c === 'object' && !Array.isArray(c)
    ? (c as Record<string, unknown>)
    : null;
}
export function assertJobLease(job: Job | null, lease: JobLease): void {
  if (
    !lease ||
    !validId(lease.jobId) ||
    !validId(lease.attemptToken) ||
    !job ||
    job.id !== lease.jobId
  )
    throw new StorageError('JOB_LEASE_LOST');
  const c = jobCheckpoint(job);
  if (
    job.cancelRequested ||
    job.status === 'cancelled' ||
    c?.state === 'cancelling'
  )
    throw new StorageError('JOB_CANCELLED');
  if (c?.attemptToken !== lease.attemptToken)
    throw new StorageError('JOB_LEASE_LOST');
  if (
    terminalStates.has(c?.state as JobState) ||
    !['queued', 'running'].includes(job.status)
  )
    throw new StorageError('JOB_NOT_ACTIVE');
  if (c?.deadlineAt !== undefined && c.deadlineAt !== null) {
    if (!validTime(c.deadlineAt)) throw new StorageError('JOB_LEASE_LOST');
    if (Date.now() >= Date.parse(c.deadlineAt))
      throw new StorageError('JOB_TIMEOUT');
  }
}
export function persistedStatus(state: JobState): Job['status'] {
  return state === 'queued'
    ? 'queued'
    : terminalStates.has(state)
      ? (state as Job['status'])
      : 'running';
}

export type JobExecution = {
  /** Persisted lease cutoff; absent only on legacy/internal test adapters. */
  deadlineAtMs?: number;
  jobId: string;
  idempotencyKey: string;
  lease: JobLease;
  signal: AbortSignal;
  assertActive: () => void;
  prepareCommit: () => void;
  mapJob: (job: Job, terminal?: boolean) => Job;
  writeJob: (
    writer: import('../storage/database.js').LibraryWriter,
    job: Job,
    terminal?: boolean,
  ) => void;
  completeInline: (
    writer: import('../storage/database.js').LibraryWriter,
    value: unknown,
    terminal?: 'completed' | 'partial',
  ) => void;
};
