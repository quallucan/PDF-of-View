import { createHash } from 'node:crypto';
import { normalizeModelPhaseDiagnostic } from '../packages/contracts/src/model-security.mjs';
const limit = 65536,
  prefix = 'POV_SDK_PHASE ';
const stages = new Set([
  'run-start',
  'sdk-import-start',
  'sdk-import-ready',
  'model-runtime-start',
  'model-runtime-ready',
  'session-start',
  'session-ready',
  'summary-ready',
  'stdin-ended',
  'shutdown-wait',
  'dispose-start',
  'dispose-complete',
  'main-complete',
  'trace-truncated',
]);
const own = (value, key) => {
  try {
    if (!value || typeof value !== 'object') return { present: false };
    const d = Object.getOwnPropertyDescriptor(value, key);
    return d
      ? 'value' in d
        ? { present: true, value: d.value }
        : { present: true, unavailable: true }
      : { present: false };
  } catch {
    return { present: true, unavailable: true };
  }
};
const integer = (value) =>
  Number.isSafeInteger(value) && value >= -2147483648 && value <= 4294967295
    ? value
    : null;
const signal = (value) =>
  value === null
    ? null
    : ['SIGKILL', 'SIGTERM', 'SIGINT'].includes(value)
      ? value
      : typeof value === 'string'
        ? 'other'
        : null;
function stream(value, stderr) {
  const result = {
    available: typeof value === 'string',
    bytes: null,
    sha256: null,
    hashScope: null,
    truncated: false,
    ...(stderr
      ? {
          phases: [],
          phaseRowsRejected: 0,
          phaseScanTruncated: false,
          lastPhase: null,
          failureMarkerSeen: false,
        }
      : { readySeen: false, stoppedSeen: false }),
  };
  if (typeof value !== 'string') return result;
  const bytes = Buffer.from(value, 'utf8'),
    sample = bytes.subarray(0, limit);
  result.bytes = bytes.length;
  result.sha256 = createHash('sha256').update(sample).digest('hex');
  result.hashScope = bytes.length > limit ? 'prefix_65536_bytes' : 'full';
  result.truncated = bytes.length > limit;
  const lines = sample.toString('utf8').split(/\r?\n/);
  if (stderr) {
    result.phaseScanTruncated = result.truncated || lines.length > 128;
    let attempts = 0,
      previous = null;
    for (const line of lines.slice(0, 128)) {
      if (line === 'SDK_START_FAILED') result.failureMarkerSeen = true;
      if (!line.startsWith(prefix)) continue;
      if (++attempts > 64) {
        result.phaseScanTruncated = true;
        break;
      }
      let event = null;
      try {
        event = normalizeModelPhaseDiagnostic(
          JSON.parse(line.slice(prefix.length)),
        );
      } catch {}
      if (
        !event ||
        event.origin !== 'worker' ||
        event.requestIndex !== 0 ||
        !stages.has(event.phase) ||
        (previous &&
          (event.sequence <= previous.sequence ||
            event.elapsedMs < previous.elapsedMs))
      ) {
        result.phaseRowsRejected++;
        continue;
      }
      result.phases.push(event);
      previous = event;
      result.lastPhase = event.phase;
      result.phaseScanTruncated ||= event.phase === 'trace-truncated';
    }
  } else {
    const readyKeys = [
      'event',
      'sdkVersion',
      'sessionCreated',
      'activeTools',
      'messageCount',
      'extensionCount',
      'contextFileCount',
      'networkAttempts',
    ];
    for (const line of lines.slice(0, 8)) {
      let row;
      try {
        row = JSON.parse(line);
      } catch {
        continue;
      }
      if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
      const keys = Object.keys(row);
      if (
        keys.length === readyKeys.length &&
        keys.every((k) => readyKeys.includes(k)) &&
        row.event === 'sdk-ready' &&
        row.sdkVersion === '1.4.0' &&
        row.sessionCreated === true &&
        Array.isArray(row.activeTools) &&
        row.activeTools.length === 0 &&
        [
          row.messageCount,
          row.extensionCount,
          row.contextFileCount,
          row.networkAttempts,
        ].every((x) => x === 0)
      )
        result.readySeen = true;
      if (
        keys.length === 2 &&
        keys.includes('event') &&
        keys.includes('disposed') &&
        row.event === 'sdk-stopped' &&
        row.disposed === true
      )
        result.stoppedSeen = true;
    }
  }
  return result;
}
// Only fixed scalar native metadata and bounded hashes/phase rows leave this helper.
// No argv, cwd, error.message/stack, raw output, or arbitrary provider strings.
/**
 * @typedef {import('../packages/contracts/src/model-security.mjs').ModelPhaseDiagnostic} SDKPhase
 * @typedef {{available: boolean, bytes: number|null, sha256: string|null, hashScope: 'full'|'prefix_65536_bytes'|null, truncated: boolean}} OutputHash
 * @typedef {{schemaVersion: 1, kind: 'pov-sdk-native-diagnostic-v1', available: boolean, errorState: 'unavailable'|'none'|'observed', errorCode: string|null, errno: number|null, status: number|null, signal: string|null, elapsedMs: number|null, stdout: OutputHash & {readySeen: boolean, stoppedSeen: boolean}, stderr: OutputHash & {phases: SDKPhase[], phaseRowsRejected: number, phaseScanTruncated: boolean, lastPhase: string|null, failureMarkerSeen: boolean}}} SDKNativeDiagnostic
 * @param {unknown} value
 * @param {unknown} elapsedMs
 * @returns {SDKNativeDiagnostic}
 */
export function captureSdkIsolationResult(value, elapsedMs) {
  const result = {
    schemaVersion: 1,
    kind: 'pov-sdk-native-diagnostic-v1',
    available: false,
    errorState: 'unavailable',
    errorCode: null,
    errno: null,
    status: null,
    signal: null,
    elapsedMs:
      typeof elapsedMs === 'number' &&
      Number.isFinite(elapsedMs) &&
      elapsedMs >= 0 &&
      elapsedMs <= 86400000
        ? elapsedMs
        : null,
    stdout: stream(undefined, false),
    stderr: stream(undefined, true),
  };
  try {
    if (
      !value ||
      typeof value !== 'object' ||
      Array.isArray(value) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value))
    )
      return result;
    result.available = true;
    const e = own(value, 'error');
    if (
      !e.unavailable &&
      (!e.present || e.value === undefined || e.value === null)
    )
      result.errorState = 'none';
    else if (!e.unavailable && e.value && typeof e.value === 'object') {
      result.errorState = 'observed';
      const code = own(e.value, 'code'),
        errno = own(e.value, 'errno');
      result.errorCode = code.unavailable
        ? null
        : [
              'ETIMEDOUT',
              'ENOBUFS',
              'ENOENT',
              'EACCES',
              'EPERM',
              'ENOMEM',
              'UNKNOWN',
            ].includes(code.value)
          ? code.value
          : typeof code.value === 'string'
            ? 'other'
            : null;
      result.errno = integer(errno.value);
    }
    result.status = integer(own(value, 'status').value);
    result.signal = signal(own(value, 'signal').value);
    result.stdout = stream(own(value, 'stdout').value, false);
    result.stderr = stream(own(value, 'stderr').value, true);
  } catch {
    /* Capture cannot replace the original native result or assertion. */
  }
  return result;
}
