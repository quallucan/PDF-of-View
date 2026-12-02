// Copyright (c) 2026 quallucan
// Shared conditions for the owned fixture's separate SQLite reader. The parent
// observes dispatch and return; neither a declared PID nor this check authenticates
// another process or proves anything about the SDK worker.
export const CONTRACT_FIXTURE_BATCH_MS = 60000;
export const CONTRACT_READBACK_MAX_MS = 5000;

/** Call on projected parent observations or decoded JSON, never raw model output. */
export function isSuccessfulContractReadback(
  evidence,
  {
    analysisRunId,
    resultSha256,
    lastAttemptEndedAtMs,
    deadlineAtMs,
    expectedRevisionCount = 7,
  },
) {
  return (
    evidence?.analysisRunId === analysisRunId &&
    evidence.resultSha256 === resultSha256 &&
    evidence.integrity === 'ok' &&
    evidence.foreignKeyViolations === 0 &&
    evidence.revisionCount === expectedRevisionCount &&
    evidence.allAI === true &&
    evidence.revisionBodiesMatch === true &&
    evidence.notePreserved === true &&
    evidence.paperPreserved === true &&
    Number.isSafeInteger(evidence.child?.pid) &&
    evidence.child.pid > 0 &&
    evidence.child.status === 0 &&
    evidence.child.signal === null &&
    evidence.child.timedOut === false &&
    Number.isSafeInteger(lastAttemptEndedAtMs) &&
    Number.isSafeInteger(evidence.startedAtMs) &&
    evidence.startedAtMs >= lastAttemptEndedAtMs &&
    Number.isSafeInteger(evidence.completedAtMs) &&
    evidence.completedAtMs >= evidence.startedAtMs &&
    evidence.completedAtMs - evidence.startedAtMs <= CONTRACT_READBACK_MAX_MS &&
    evidence.completedAtMs < deadlineAtMs
  );
}
