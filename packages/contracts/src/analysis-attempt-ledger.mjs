// Copyright (c) 2026 quallucan
// Pure, bounded read contract. Does not own finance, authenticate Host state,
// observe OS exit/dispatch, verify reports/receipts, or authorize live admission.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { types } from 'node:util';
import { Ajv } from 'ajv';
import {
  MODEL_BUDGET_POLICY,
  MAX_MODEL_PRICE_PER_MILLION,
  normalizeModelPhaseDiagnostic,
} from './model-security.mjs';
const schema = JSON.parse(
  readFileSync(
    new URL(
      '../schema/analysis-attempt-ledger-v1.schema.json',
      import.meta.url,
    ),
    'utf8',
  ),
);
// Only these already-observed Host/operation codes require the new revision.
// This is a data representation change, not a new failure policy or permission.
const extendedFailures = [
  'ANALYSIS_USAGE_INVALID',
  'B09_ANALYSIS_AUTH_EXPIRED',
  'B09_EVAL_ATTEMPT_LIMIT',
  'EACCES',
  'EEXIST',
  'ENOSPC',
  'EPERM',
];
export const isExtendedAnalysisFailure = (code) =>
  extendedFailures.includes(code);
const v2 = structuredClone(schema);
v2.$id = 'urn:pdf-of-view:analysis-attempt-ledger:2';
const defs = v2.$defs;
defs.attemptLedger.properties.schemaVersion.const = 2;
defs.attemptLedger.properties.kind.const = 'pov-analysis-attempt-ledger-2';
defs.failureCode.enum.push(...extendedFailures);
// Separate settled amounts from the unchanged authorization/reservation cap.
// Round the theoretical maximum up to accommodate validated receipt roundoff.
const maxEstimatedUsd = Math.ceil(
  (MODEL_BUDGET_POLICY.maxima.maxTotalTokens * MAX_MODEL_PRICE_PER_MILLION) /
    1_000_000,
);
const reservationUsage = structuredClone(defs.usage);
defs.usage.properties.costUsd.anyOf[0].maximum = maxEstimatedUsd;
defs.reservationUsage = reservationUsage;
defs.attempt.properties.reservation.$ref = '#/$defs/reservationUsage';
defs.attemptLedger.properties.totals.properties.reservations.$ref =
  '#/$defs/reservationUsage';
export const analysisAttemptLedgerSchemas = () => [
  structuredClone(schema),
  structuredClone(v2),
];
const ajv = new Ajv({ strict: true, allErrors: false, ownProperties: true });
const shapes = [null, ajv.compile(schema), ajv.compile(v2)];
// Explicit W2 only. The legacy Result2 reader never registers this shape.
export function analysisFixtureAttemptLedgerSchema() {
  const v3 = structuredClone(v2);
  v3.$id = 'urn:pdf-of-view:analysis-attempt-ledger:3';
  const a = v3.$defs.attempt;
  a.required = a.required.map((k) => (k === 'dispatchWitness' ? 'w' : k));
  delete a.properties.dispatchWitness;
  a.properties.w = {
    type: 'array',
    minItems: 8,
    maxItems: 8,
    items: [3, 32, 33, 128, 128, 4, 31, 7].map((maximum) => ({
      type: 'integer',
      minimum: 0,
      maximum,
    })),
  };
  const l = v3.$defs.attemptLedger.properties;
  l.schemaVersion.const = 3;
  l.kind.const = 'pov-analysis-attempt-ledger-3';
  l.policyVersion.const = 'pov-analysis-attempt-policy-2';
  return v3;
}
let fixtureShape;
const w2Shape = () =>
  (fixtureShape ??= ajv.compile(analysisFixtureAttemptLedgerSchema()));

export function analysisStableId(domain, value) {
  const h = hash(domain + '\0' + value)
    .slice(0, 32)
    .split('');
  h[12] = '8';
  h[16] = ((Number.parseInt(h[16], 16) & 3) | 8).toString(16);
  const x = h.join('');
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`;
}

// Host writer chooses the revision by its actual bounded projection. Readers
// do not retry a bad version as another version or infer financial state.
export function analysisLedgerVersionFor(totals, attempts) {
  const v1Amount = schema.$defs.usage.properties.costUsd.anyOf[0].maximum;
  return totals.knownSubtotal.costUsd > v1Amount ||
    attempts.some(
      (a) =>
        a.knownUsage?.costUsd > v1Amount ||
        isExtendedAnalysisFailure(a.firstFailure),
    )
    ? { schemaVersion: 2, kind: 'pov-analysis-attempt-ledger-2' }
    : { schemaVersion: 1, kind: 'pov-analysis-attempt-ledger-1' };
}
const fail = () => {
  throw Object.assign(new Error('ANALYSIS_LEDGER_INVALID'), {
    code: 'ANALYSIS_LEDGER_INVALID',
  });
};
const fields = ['requests', 'toolCalls', 'tokens', 'costUsd'];
const zero = () => ({ requests: 0, toolCalls: 0, tokens: 0, costUsd: 0 });
const isZero = (u) => fields.every((k) => u[k] === 0);
const sum = (values) =>
  values.reduce(
    (a, b) =>
      Object.fromEntries(
        fields.map((k) => [
          k,
          a[k] === null || b[k] === null ? null : a[k] + b[k],
        ]),
      ),
    zero(),
  );
const equal = (a, b, costTolerance = true) =>
  a === null || b === null
    ? a === b
    : fields.every((k) =>
        costTolerance && k === 'costUsd' && a[k] !== null && b[k] !== null
          ? Math.abs(a[k] - b[k]) <= 1e-12
          : a[k] === b[k],
      );
const hash = (text) => createHash('sha256').update(text, 'utf8').digest('hex');
// Without the original configuration we can only prove the theoretical v2
// ceiling, not the actual estimate. Match the bounded per-request roundoff.
function withinEstimateCeiling({ costUsd, tokens, requests }) {
  if (costUsd === null) return true;
  const max = (tokens * MAX_MODEL_PRICE_PER_MILLION) / 1_000_000;
  return (
    costUsd <= max || costUsd - max <= max * Number.EPSILON * (requests + 8)
  );
}

/** Snapshot plain JSON without invoking user getters/proxy/toJSON. No truncation. */
export function analysisContractSnapshot(input, maxBytes = 24576) {
  if (![8192, 24576, 49152].includes(maxBytes)) fail();
  let nodes = 0,
    bytes = 0;
  const seen = new Set(),
    add = (n) => {
      bytes += n;
      if (bytes > maxBytes) fail();
    };
  const stringSize = (s) => {
    if (Buffer.byteLength(s) > maxBytes) fail();
    return Buffer.byteLength(JSON.stringify(s));
  };
  function walk(v, depth) {
    if (++nodes > 8192 || depth > 16 || types.isProxy(v)) fail();
    if (
      v === null ||
      typeof v === 'boolean' ||
      (typeof v === 'number' && Number.isFinite(v))
    ) {
      add(Buffer.byteLength(JSON.stringify(v)));
      return v;
    }
    if (typeof v === 'string') {
      add(stringSize(v));
      return v;
    }
    if (!v || typeof v !== 'object' || seen.has(v)) fail();
    const array = Array.isArray(v),
      proto = Object.getPrototypeOf(v);
    if (
      array
        ? proto !== Array.prototype
        : proto !== Object.prototype && proto !== null
    )
      fail();
    const keys = Reflect.ownKeys(v);
    if (
      keys.length > 8192 ||
      keys.some(
        (k) =>
          typeof k !== 'string' ||
          ['__proto__', 'constructor', 'prototype', 'toJSON'].includes(k),
      )
    )
      fail();
    const descriptors = Object.getOwnPropertyDescriptors(v);
    seen.add(v);
    let out;
    if (array) {
      const n = descriptors.length?.value;
      if (
        !Number.isSafeInteger(n) ||
        n < 0 ||
        n > 1000 ||
        keys.length !== n + 1
      )
        fail();
      add(2 + Math.max(0, n - 1));
      out = [];
      for (let i = 0; i < n; i++) {
        const d = descriptors[String(i)];
        if (!d || !d.enumerable || !Object.hasOwn(d, 'value')) fail();
        out.push(walk(d.value, depth + 1));
      }
    } else {
      add(2 + Math.max(0, keys.length - 1));
      out = Object.create(null);
      for (const k of keys.sort()) {
        const d = descriptors[k];
        if (!d || !d.enumerable || !Object.hasOwn(d, 'value')) fail();
        add(stringSize(k) + 1);
        out[k] = walk(d.value, depth + 1);
      }
    }
    seen.delete(v);
    return out;
  }
  return walk(input, 0);
}
function canonical(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(canonical).join(',') + ']';
  // Build text directly: JSON.stringify(object) would reorder integer-like keys.
  return (
    '{' +
    Object.keys(v)
      .sort()
      .map((k) => JSON.stringify(k) + ':' + canonical(v[k]))
      .join(',') +
    '}'
  );
}
export function canonicalAnalysisJson(input, maxBytes = 24576) {
  return canonical(analysisContractSnapshot(input, maxBytes));
}
export function analysisContractDigest(input, maxBytes = 24576) {
  return hash(canonicalAnalysisJson(input, maxBytes));
}

// The case allocates before the fold decides whether to retain an input.
export const FIXTURE_PHASE_SLOT_LIMIT = 128;
// normalizeModelPhaseDiagnostic reserves sequence 64 for trace-truncated.
const FIXTURE_LAST_POSITIVE_WORKER_SEQUENCE = 63;

/** Fold one W2 phase window. The case owns allocation; this window owns the
 * projected observations, not the source objects or any invoice. */
export function createFixturePhaseFold(grantRequests) {
  const last = new Map(),
    indices = new Set(),
    phases = [];
  let highest = 0,
    flags = 0;
  return {
    observe(input, allocated = true) {
      if (!allocated) flags |= 1;
      let phase;
      try {
        const safe = analysisContractSnapshot(input, 8192);
        if (safe && typeof safe === 'object' && !Array.isArray(safe))
          phase = normalizeModelPhaseDiagnostic({ ...safe });
      } catch {
        /* Never read a rejected original. */
      }
      if (
        !phase ||
        (phase.phase === 'trace-truncated' && phase.requestIndex !== 0)
      ) {
        flags |= 2;
        return false;
      }
      const q =
        phase.origin === 'worker' && phase.phase === 'fetch-start'
          ? phase.requestIndex
          : 0;
      highest = Math.max(highest, q);
      const prior = last.get(phase.origin);
      if (
        prior &&
        (prior.phase === 'trace-truncated' ||
          phase.sequence <= prior.sequence ||
          phase.elapsedMs < prior.elapsedMs)
      ) {
        flags |= 2;
        return false;
      }
      last.set(phase.origin, phase);
      if (phase.phase === 'trace-truncated') flags |= 1;
      if (q > 0 && q <= grantRequests) indices.add(q);
      if (allocated && phases.length < FIXTURE_PHASE_SLOT_LIMIT)
        phases.push(phase);
      else flags |= 1;
      return true;
    },
    facts() {
      return {
        n: indices.size,
        h: highest,
        flags,
        count: phases.length,
        // On replay of a lossless retained prefix this proves that a later
        // worker observation could have failed the same-origin order check.
        hasWorkerPrior: last.has('worker'),
        workerTraceEnded: last.get('worker')?.phase === 'trace-truncated',
      };
    },
    /** On replay of retained phases, bound both declared witness counts
     * against this same fold. Capacity loss does not change index admission. */
    acceptsWitnessSummary(n, h, flagsAtClose) {
      const worker = last.get('worker');
      const completeWorkerPrefix =
        (flagsAtClose & 1) === 0 || worker?.phase === 'trace-truncated';
      const rejectedObservation = (flagsAtClose & 2) !== 0;
      const remainingWorkerSequences = completeWorkerPrefix
        ? 0
        : FIXTURE_LAST_POSITIVE_WORKER_SEQUENCE - (worker?.sequence ?? 0);
      // Each added compliant index consumes its own sequence. An unseen
      // out-of-grant high index requires another valid sequence unless it
      // may instead come from an observation rejected by the order check.
      const addedInGrant = n - indices.size;
      const unseenOutOfGrant =
        !rejectedObservation && h > highest && h > grantRequests;
      return (
        (flags & ~flagsAtClose) === 0 &&
        addedInGrant >= 0 &&
        addedInGrant + Number(unseenOutOfGrant) <= remainingWorkerSequences &&
        highest <= h &&
        (!completeWorkerPrefix || rejectedObservation || highest === h) &&
        // A larger in-grant fetch index not in this prefix must have added
        // a member to the same set unless an observation was rejected.
        (rejectedObservation ||
          h === highest ||
          h > grantRequests ||
          n > indices.size)
      );
    },
    snapshot() {
      return phases.slice();
    },
  };
}

/** A pending grant closed by fail(), not a receipt settlement decision. */
export function unsettledAttemptExecution(cause) {
  return ['MODEL_CANCELLED', 'ANALYSIS_CANCELLED'].includes(cause)
    ? 'cancelled'
    : ['MODEL_TIMEOUT', 'MODEL_DEADLINE_EXCEEDED', 'ANALYSIS_TIMEOUT'].includes(
          cause,
        )
      ? 'timed_out'
      : 'failed';
}

function fixtureWindowShape(a, requests, deadline) {
  const [z, n, h, k, e, p, f, c] = a.w;
  const safeNotice = p === 1 || p === 2;
  const candidate = a.candidate !== 'absent';
  const witnessMin = n + (h > requests ? 1 : 0);
  // A natural throw without a safe notification cannot enter settlement.
  const closedPending = z === 0 || z === 3 || (z === 2 && !safeNotice);
  if (
    n > Math.min(requests, h) ||
    ((f & 8) !== 0) !== h > requests ||
    ((f & 16) !== 0 && (!safeNotice || h === 0)) ||
    ((f & 2) === 0 && h > 0 && h <= requests && n === 0) ||
    (c !== 0 && ((p !== 1 && p !== 3) || (f & 4) === 0)) ||
    (p === 3 && (c & 3) !== 0) ||
    (p === 0 && (k !== 0 || e !== 0)) ||
    (z === 0 && a.w.some(Boolean)) ||
    (z === 1 && (p === 0 || (p === 3 && c !== 4))) ||
    (z !== 1 && (p === 2 || p === 4)) ||
    ((p === 2 || p === 4) && (f & 3) === 0 && k < witnessMin) ||
    (a.w[5] >= 3 && (f & 4) === 0) ||
    (a.settlement === 'known' &&
      (!safeNotice ||
        z === 0 ||
        z === 3 ||
        (f & 24) !== 0 ||
        (c & 6) !== 0 ||
        a.knownUsage.costUsd === null ||
        h > a.knownUsage.requests)) ||
    (a.settlement === 'unknown' &&
      (a.cleanup.status !== 'unknown' ||
        a.cleanup.workerExited !== null ||
        a.firstFailure === null ||
        (closedPending &&
          a.execution !== unsettledAttemptExecution(a.firstFailure)))) ||
    (candidate &&
      (!['accepted', 'rejected'].includes(a.candidate) ||
        z !== 1 ||
        !safeNotice ||
        c !== 0 ||
        (f & 30) !== 0 ||
        a.settlement !== 'known' ||
        a.endedAtMs >= deadline ||
        a.knownUsage.requests < 2 ||
        a.knownUsage.toolCalls < 1 ||
        e < 2 + 2 * a.knownUsage.toolCalls))
  )
    fail();
}

/** Validate static declarations, NOT their provenance or historical transitions. */
export function validateAnalysisAttemptLedger(input) {
  return validateLedger(input, false);
}

export function validateFixtureAttemptLedger(input) {
  return validateLedger(input, true);
}

function validateLedger(input, fixture) {
  const l = analysisContractSnapshot(input, 8192);
  if (fixture) {
    if (
      !w2Shape()(l) ||
      l.attempts.length > 2 ||
      !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(
        l.parentRunId,
      )
    )
      fail();
  } else if (![1, 2].includes(l?.schemaVersion) || !shapes[l.schemaVersion](l))
    fail();
  const isV2 = fixture || l.schemaVersion === 2,
    ids = new Set(),
    grants = new Set();
  let previousEnd = null;
  for (const [i, a] of l.attempts.entries()) {
    const p = l.parentRunId + ':' + (i + 1),
      observed = fixture ? a.w[1] : a.dispatchWitness.observedRequests,
      witnessStatus = fixture ? 'indeterminate' : a.dispatchWitness.status;
    if (fixture) {
      const previous = l.attempts[i - 1];
      if (
        a.attemptId !== analysisStableId('pov-attempt-1', p) ||
        a.grantId !== analysisStableId('pov-attempt-grant-1', p) ||
        ['not_started', 'running'].includes(a.execution) ||
        l.deadlineAtMs - a.startedAtMs > 45000 ||
        (previous &&
          (previous.w[0] !== 1 ||
            previous.candidate !== 'rejected' ||
            previous.knownUsage?.requests !== 2))
      )
        fail();
      const requests = 4 - (previous?.knownUsage?.requests ?? 0),
        tools = 16 - (previous?.knownUsage?.toolCalls ?? 0);
      fixtureWindowShape(a, requests, l.deadlineAtMs);
      if (
        a.settlement === 'unknown'
          ? a.reservation.requests !== requests ||
            a.reservation.toolCalls !== tools ||
            a.reservation.costUsd === null
          : a.knownUsage.requests > requests || a.knownUsage.toolCalls > tools
      )
        fail();
    }
    if (
      a.attemptIndex !== i + 1 ||
      ids.has(a.attemptId) ||
      grants.has(a.grantId)
    )
      fail();
    ids.add(a.attemptId);
    grants.add(a.grantId);
    const notStarted = a.execution === 'not_started',
      running = a.execution === 'running',
      previous = l.attempts[i - 1];
    if (
      previous &&
      (previous.settlement !== 'known' ||
        (isV2 &&
          !notStarted &&
          isExtendedAnalysisFailure(previous.firstFailure)))
    )
      fail();
    if (notStarted) {
      if (
        a.settlement !== 'not_applicable' ||
        a.startedAtMs !== null ||
        a.endedAtMs !== null ||
        a.candidate !== 'absent' ||
        a.candidateDigest !== null ||
        a.validationReportDigest !== null ||
        a.knownUsage !== null ||
        a.receiptDigest !== null ||
        !isZero(a.reservation) ||
        witnessStatus !== 'not_dispatched_proven' ||
        observed !== 0 ||
        a.cleanup.status !== 'not_started' ||
        a.cleanup.workerExited !== null ||
        i !== l.attempts.length - 1
      )
        fail();
    } else {
      if (
        !Number.isSafeInteger(a.startedAtMs) ||
        a.startedAtMs < 0 ||
        a.startedAtMs >= l.deadlineAtMs ||
        (previousEnd !== null && a.startedAtMs < previousEnd) ||
        a.settlement === 'not_applicable' ||
        witnessStatus === 'not_dispatched_proven'
      )
        fail();
      if (
        running
          ? a.endedAtMs !== null || i !== l.attempts.length - 1
          : !Number.isSafeInteger(a.endedAtMs) || a.endedAtMs < a.startedAtMs
      )
        fail();
      if (!running) previousEnd = a.endedAtMs;
    }
    if (!fixture && (witnessStatus === 'started') !== observed > 0) fail();
    if (
      (a.cleanup.status === 'exited') !== (a.cleanup.workerExited === true) ||
      (a.cleanup.status === 'not_started' && a.cleanup.workerExited !== null)
    )
      fail();
    if (
      a.candidate === 'absent' &&
      (a.candidateDigest !== null || a.validationReportDigest !== null)
    )
      fail();
    if (a.candidate === 'received' && a.validationReportDigest !== null) fail();
    if (
      ['accepted', 'rejected'].includes(a.candidate) &&
      (a.candidateDigest === null ||
        a.validationReportDigest === null ||
        a.settlement !== 'known')
    )
      fail();
    if (a.settlement === 'known') {
      if (
        a.execution !== 'completed' ||
        a.cleanup.status !== 'exited' ||
        a.cleanup.workerExited !== true ||
        a.receiptDigest === null ||
        a.knownUsage === null ||
        a.knownUsage.requests < 1 ||
        observed > a.knownUsage.requests ||
        !isZero(a.reservation) ||
        (isV2 && !withinEstimateCeiling(a.knownUsage))
      )
        fail();
    } else if (
      a.knownUsage !== null ||
      (isV2 &&
        !notStarted &&
        (a.receiptDigest !== null ||
          a.reservation.requests < 1 ||
          a.reservation.tokens < 1 ||
          a.reservation.toolCalls < 1 ||
          a.reservation.costUsd === 0))
    )
      fail();
    if (
      ['failed', 'cancelled', 'timed_out'].includes(a.execution) &&
      a.firstFailure === null
    )
      fail();
  }
  const known = l.attempts.every((a) =>
      ['known', 'not_applicable'].includes(a.settlement),
    ),
    subtotal = sum(
      l.attempts.flatMap((a) => (a.knownUsage === null ? [] : [a.knownUsage])),
    ),
    reservations = sum(l.attempts.map((a) => a.reservation)),
    witnesses = l.attempts.reduce(
      (s, a) => s + (fixture ? a.w[1] : a.dispatchWitness.observedRequests),
      0,
    );
  if (
    l.totals.known !== known ||
    !equal(l.totals.complete, known ? subtotal : null) ||
    !equal(l.totals.knownSubtotal, subtotal) ||
    !equal(l.totals.reservations, reservations, false) ||
    l.totals.dispatchWitnesses !== witnesses ||
    (known && !isZero(l.totals.reservations))
  )
    fail();
  return l;
}
// JSON.parse alone loses duplicate keys. Scan valid JSON tokens, tracking decoded
// object keys before accepting its plain snapshot. Bounded by the 8192-byte text.
function rejectDuplicateKeys(text) {
  const tokens =
      text.match(
        /"(?:\\[\s\S]|[^"\\])*"|[{}\[\],:]|true|false|null|-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?/g,
      ) ?? [],
    stack = [];
  for (const token of tokens) {
    if (token === '{') stack.push({ keys: new Set(), key: true });
    else if (token === '[') stack.push(null);
    else if (token === '}' || token === ']') stack.pop();
    else if (token === ',') {
      if (stack.at(-1)) stack.at(-1).key = true;
    } else if (token[0] === '"' && stack.at(-1)?.key) {
      const item = stack.at(-1),
        k = JSON.parse(token);
      if (item.keys.has(k)) fail();
      item.keys.add(k);
      item.key = false;
    }
  }
}
/** Original UTF-8 JSON bytes hash is distinct from canonical structure digest. */
export function readAnalysisAttemptLedger(text) {
  return readLedger(text, false);
}
export function readFixtureAttemptLedger(text) {
  return readLedger(text, true);
}
function readLedger(text, fixture) {
  if (
    typeof text !== 'string' ||
    Buffer.byteLength(text) > 8192 ||
    Buffer.from(text, 'utf8').toString('utf8') !== text
  )
    fail();
  let input;
  try {
    input = JSON.parse(text);
    rejectDuplicateKeys(text);
  } catch {
    fail();
  }
  return {
    ledger: validateLedger(input, fixture),
    byteSha256: hash(text),
  };
}
