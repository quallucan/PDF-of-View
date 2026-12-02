// Copyright (c) 2026 quallucan
import { AnalysisError } from './types.js';

export const FIXTURE_BATCH_MS = 60_000;
const maxEpoch = 8_640_000_000_000_000;

const epoch = (value: number) => {
  if (!Number.isSafeInteger(value) || value < 0 || value > maxEpoch)
    throw new AnalysisError('ANALYSIS_INPUT_INVALID');
  return value;
};

const operations = new WeakSet<object>();
export type FixtureOperation = Readonly<{
  startedAtMs: number;
  deadlineAtMs: number;
  now: () => number;
}>;

/** Local fixture operation time, not provider or IPC authorization time. */
export function createFixtureOperation(
  wallNow = Date.now,
  monotonicNow = () => performance.now(),
): FixtureOperation {
  const startedAtMs = epoch(wallNow());
  const deadlineAtMs = epoch(startedAtMs + FIXTURE_BATCH_MS);
  const origin = monotonicNow();
  if (!Number.isFinite(origin))
    throw new AnalysisError('ANALYSIS_INPUT_INVALID');
  let offset = startedAtMs,
    previousElapsed = 0;
  const operation = Object.freeze({
    startedAtMs,
    deadlineAtMs,
    now() {
      const elapsed = Math.floor(monotonicNow() - origin);
      if (!Number.isSafeInteger(elapsed) || elapsed < previousElapsed)
        throw new AnalysisError('ANALYSIS_INPUT_INVALID');
      previousElapsed = elapsed;
      offset = Math.max(offset, epoch(wallNow()) - elapsed);
      return epoch(offset + elapsed);
    },
  });
  operations.add(operation);
  return operation;
}

export function isFixtureOperation(value: unknown): value is FixtureOperation {
  return typeof value === 'object' && value !== null && operations.has(value);
}

/** Deadline part of the ledger's grant check, not the dispatch or running guard. */
export function grantDeadlineFailureAt(
  atMs: number,
  relativeDeadlineAtMs: number,
  effectiveDeadlineAtMs: number,
): 'ANALYSIS_TIMEOUT' | 'MODEL_DEADLINE_EXCEEDED' | null {
  if (atMs >= relativeDeadlineAtMs) return 'ANALYSIS_TIMEOUT';
  return atMs >= effectiveDeadlineAtMs ? 'MODEL_DEADLINE_EXCEEDED' : null;
}

/** Necessary bounds for budget.check() followed by window.check(), not
 * for a worker label, a forced close, or Service's batch-first guard. */
export function fixtureBoundActivityFailurePossible(
  cause: string,
  earliestAtMs: number,
  latestAtMs: number,
  relativeDeadlineAtMs: number,
  batchDeadlineAtMs: number,
): boolean {
  const effective = Math.min(relativeDeadlineAtMs, batchDeadlineAtMs);
  if (cause === 'ANALYSIS_CANCELLED') return true;
  if (cause === 'ANALYSIS_TIMEOUT')
    return (
      latestAtMs >= relativeDeadlineAtMs ||
      // The budget sample could have passed, then the stricter window's
      // sample reached the batch boundary. No successful sample is inferred.
      (earliestAtMs < effective && fixtureWindowReached(latestAtMs, effective))
    );
  return (
    cause === 'MODEL_DEADLINE_EXCEEDED' &&
    latestAtMs >= batchDeadlineAtMs &&
    grantDeadlineFailureAt(
      Math.max(earliestAtMs, batchDeadlineAtMs),
      relativeDeadlineAtMs,
      effective,
    ) === cause
  );
}

/** Compare at the actual inner dispatch boundary, not on a timer callback. */
export function fixtureDispatchDecision(
  operation: FixtureOperation,
  deadlineAtMs: number,
  externalSignal?: AbortSignal,
) {
  if (
    !isFixtureOperation(operation) ||
    epoch(deadlineAtMs) > operation.deadlineAtMs
  )
    throw new AnalysisError('ANALYSIS_INPUT_INVALID');
  const atMs = operation.now();
  return {
    atMs,
    cause:
      atMs >= operation.deadlineAtMs
        ? 'B09_ANALYSIS_AUTH_EXPIRED'
        : externalSignal?.aborted
          ? 'ANALYSIS_CANCELLED'
          : atMs >= deadlineAtMs
            ? 'ANALYSIS_TIMEOUT'
            : null,
  };
}

/** Recheck a running attempt at closure. The derived timer signal is not external cancellation. */
export function fixtureRunningDecision(
  operation: FixtureOperation,
  relativeDeadlineAtMs: number,
  externalSignal?: AbortSignal,
) {
  if (!isFixtureOperation(operation))
    throw new AnalysisError('ANALYSIS_INPUT_INVALID');
  const atMs = operation.now();
  return {
    atMs,
    cause: externalSignal?.aborted
      ? 'ANALYSIS_CANCELLED'
      : atMs >= epoch(relativeDeadlineAtMs)
        ? 'ANALYSIS_TIMEOUT'
        : atMs >= operation.deadlineAtMs
          ? 'B09_ANALYSIS_AUTH_EXPIRED'
          : null,
  };
}

/** Also a necessary condition at the file reader's later end sample. */
export function fixtureWindowReached(
  atMs: number,
  effectiveDeadlineAtMs: number,
): boolean {
  return atMs >= effectiveDeadlineAtMs;
}

/** Scheduling is advisory; the operation clock remains the authority. */
export function createFixtureDeadline(
  operation: FixtureOperation,
  deadlineAtMs: number,
  externalSignal?: AbortSignal,
) {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const arm = () => {
    try {
      const left = deadlineAtMs - operation.now();
      if (left <= 0) controller.abort(new AnalysisError('ANALYSIS_TIMEOUT'));
      else {
        timer = setTimeout(arm, left);
        timer.unref();
      }
    } catch (error) {
      controller.abort(error);
    }
  };
  arm();
  return {
    signal: externalSignal
      ? AbortSignal.any([externalSignal, controller.signal])
      : controller.signal,
    check() {
      if (controller.signal.aborted) throw controller.signal.reason;
      if (externalSignal?.aborted)
        throw new AnalysisError('ANALYSIS_CANCELLED');
      if (fixtureWindowReached(operation.now(), deadlineAtMs))
        throw new AnalysisError('ANALYSIS_TIMEOUT');
    },
    dispose() {
      clearTimeout(timer);
    },
  };
}
