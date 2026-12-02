// Copyright (c) 2026 quallucan
// Storage structure, optionally compared to supplied Ledger JSON bytes.
// Never authenticates Host origin, other artifacts, grants or live authority.
import {
  closeSync,
  fstatSync,
  openSync,
  readFileSync,
  readSync,
} from 'node:fs';
import { types } from 'node:util';
import { Ajv } from 'ajv';
import { portablePath } from '../runtime-common.mjs';
import {
  analysisContractSnapshot,
  readAnalysisAttemptLedger,
} from '../../packages/contracts/src/analysis-attempt-ledger.mjs';
const schema = JSON.parse(
  readFileSync(
    new URL(
      '../../packages/contracts/schema/analysis-evaluation-v2.schema.json',
      import.meta.url,
    ),
    'utf8',
  ),
);
const shape = new Ajv({
  strict: true,
  allErrors: false,
  ownProperties: true,
}).compile(schema);
const fail = (code = 'B09_EVAL_REPORT_INVALID') => {
  throw Object.assign(new Error(code), { code });
};
// Read at most the opened regular file's checked size plus one byte to
// detect concurrent growth. Consumers hash/parse this buffer, not a re-read.
export function readBoundedEvaluationFile(path, maxBytes, limitCode) {
  const fd = openSync(path, 'r');
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.size > maxBytes) fail(limitCode);
    const bytes = Buffer.allocUnsafe(stat.size + 1);
    let size = 0;
    while (size < bytes.length) {
      const n = readSync(fd, bytes, size, bytes.length - size, null);
      if (!n) break;
      size += n;
    }
    if (size !== stat.size) fail('B09_EVAL_REPORT_HASH_MISMATCH');
    return bytes.subarray(0, size);
  } finally {
    closeSync(fd);
  }
}
const fields = ['requests', 'toolCalls', 'tokens', 'costUsd'];
const zero = () => ({ requests: 0, toolCalls: 0, tokens: 0, costUsd: 0 });
// Exact absence of unresolved reservations is necessary, never proof of known
// usage. Null or even a tiny positive cost is not zero; no rounding tolerance.
const isZeroReservation = (v) => fields.every((k) => v[k] === 0);
// Costs alone retain the existing accounting rounding tolerance; never used for facts.
const equalUsage = (a, b) =>
  a !== null &&
  b !== null &&
  fields.every((k) =>
    k === 'costUsd' && a[k] !== null && b[k] !== null
      ? Math.abs(a[k] - b[k]) <= 1e-12
      : a[k] === b[k],
  );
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
const time = (s) =>
  typeof s === 'string' &&
  Number.isFinite(Date.parse(s)) &&
  new Date(Date.parse(s)).toISOString() === s
    ? Date.parse(s)
    : NaN;
function snapshot(input) {
  let nodes = 0,
    bytes = 0;
  const seen = new Set();
  function walk(v, depth) {
    if (++nodes > 8192 || depth > 16 || types.isProxy(v)) fail();
    if (typeof v === 'string') {
      bytes += Buffer.byteLength(v);
      if (bytes > 4 * 1024 * 1024) fail();
      return v;
    }
    if (v === null || typeof v === 'boolean') return v;
    if (typeof v === 'number') {
      if (!Number.isFinite(v)) fail();
      return v;
    }
    if (!v || typeof v !== 'object' || seen.has(v)) fail();
    const array = Array.isArray(v),
      proto = Object.getPrototypeOf(v);
    if (
      (!array && proto !== Object.prototype && proto !== null) ||
      (array && proto !== Array.prototype)
    )
      fail();
    if (array && v.length > 1000) fail();
    const keys = Reflect.ownKeys(v);
    if (
      array &&
      (keys.length !== v.length + 1 ||
        keys.some(
          (k) =>
            k !== 'length' &&
            (typeof k !== 'string' ||
              !/^(0|[1-9][0-9]*)$/.test(k) ||
              Number(k) >= v.length),
        ))
    )
      fail();
    seen.add(v);
    const out = array ? [] : Object.create(null);
    for (const key of keys) {
      if (array && key === 'length') continue;
      if (
        typeof key !== 'string' ||
        ['__proto__', 'prototype', 'constructor', 'toJSON'].includes(key)
      )
        fail();
      bytes += Buffer.byteLength(key);
      if (bytes > 4 * 1024 * 1024) fail();
      const d = Object.getOwnPropertyDescriptor(v, key);
      if (!d || !Object.hasOwn(d, 'value') || !d.enumerable) fail();
      out[key] = walk(d.value, depth + 1);
    }
    seen.delete(v);
    return out;
  }
  const value = walk(input, 0);
  if (Buffer.byteLength(JSON.stringify(value)) > 4 * 1024 * 1024) fail();
  return value;
}
function suppliedLedgerFiles(context) {
  if (types.isProxy(context)) fail('B09_EVAL_LEDGER_INVALID');
  if (!Object.hasOwn(context, 'ledgerFiles')) return null;
  const descriptor = Object.getOwnPropertyDescriptor(context, 'ledgerFiles');
  if (!descriptor?.enumerable || !Object.hasOwn(descriptor, 'value'))
    fail('B09_EVAL_LEDGER_INVALID');
  try {
    const files = analysisContractSnapshot(descriptor.value, 49152);
    if (!files || typeof files !== 'object' || Array.isArray(files))
      fail('B09_EVAL_LEDGER_INVALID');
    return files;
  } catch {
    fail('B09_EVAL_LEDGER_INVALID');
  }
}
function compareLedgerFiles(r, files) {
  if (Object.keys(files).length !== r.cases.length)
    fail('B09_EVAL_LEDGER_INVALID');
  for (const c of r.cases) {
    if (!Object.hasOwn(files, c.ledgerRef)) fail('B09_EVAL_LEDGER_INVALID');
    let read;
    try {
      read = readAnalysisAttemptLedger(files[c.ledgerRef]);
    } catch {
      fail('B09_EVAL_LEDGER_INVALID');
    }
    const l = read.ledger,
      d = l.identity.documentBinding;
    if (
      read.byteSha256 !== c.ledgerSha256 ||
      l.parentRunId !== c.analysisRunId ||
      l.policyVersion !== r.policyVersion ||
      l.identity.sourceSha256 !== r.sourceFingerprint ||
      l.identity.datasetSha256 !== r.dataset.sha256 ||
      d.documentVersionId !== c.documentVersionId ||
      d.parseArtifactId !== c.parseArtifactId ||
      d.pdfSha256 !== c.pdfSha256 ||
      l.attempts.length !== c.attemptRefs.length ||
      l.totals.known !== (c.usage !== null) ||
      (c.usage === null
        ? l.totals.complete !== null
        : !equalUsage(c.usage, l.totals.complete)) ||
      !equalUsage(c.knownSubtotal, l.totals.knownSubtotal) ||
      !fields.every((k) => c.reservations[k] === l.totals.reservations[k])
    )
      fail('B09_EVAL_LEDGER_INVALID');
    for (const [i, a] of l.attempts.entries()) {
      const ref = c.attemptRefs[i];
      if (
        ref.attemptId !== a.attemptId ||
        ref.attemptIndex !== a.attemptIndex ||
        ref.receiptDigest !== a.receiptDigest ||
        (a.startedAtMs !== null && a.startedAtMs < time(c.startedAt)) ||
        (a.startedAtMs !== null && a.startedAtMs > time(c.operationsEndedAt)) ||
        (a.endedAtMs !== null && a.endedAtMs > time(c.operationsEndedAt))
      )
        fail('B09_EVAL_LEDGER_INVALID');
    }
  }
}
/** Pure preflight: reject invalid case/reference shape before file I/O. */
export function preflightEvaluationReport(input) {
  const r = snapshot(input);
  if (
    !shape(r) ||
    Object.keys(r.files).length > 1024 ||
    (r.evidenceMode === 'contract_fixture') !== r.mock
  )
    fail();
  const allIds = [...r.cases, ...r.notStartedCases].map((c) => c.id);
  if (allIds.length !== 2 || new Set(allIds).size !== 2) fail();
  for (const file of Object.keys(r.files)) if (!portablePath(file)) fail();
  const runIds = new Set(),
    ledgerRefs = new Set();
  for (const c of r.cases) {
    if (
      runIds.has(c.analysisRunId) ||
      ledgerRefs.has(c.ledgerRef) ||
      !portablePath(c.ledgerRef) ||
      !Object.hasOwn(r.files, c.ledgerRef) ||
      r.files[c.ledgerRef] !== c.ledgerSha256
    )
      fail();
    runIds.add(c.analysisRunId);
    ledgerRefs.add(c.ledgerRef);
  }
  return r;
}
export function validateEvaluationReportStorage(input, context) {
  const ledgerFiles = suppliedLedgerFiles(context);
  const r = preflightEvaluationReport(input);
  if (r.sourceFingerprint !== context.sourceFingerprint)
    fail('B09_EVAL_SOURCE_MISMATCH');
  if (
    r.buildReceiptSha256 !== context.buildReceiptSha256 ||
    r.runtime.sha256 !== context.nodeSha256
  )
    fail('B09_EVAL_BUILD_RUNTIME_MISMATCH');
  if (r.dataset.sha256 !== context.datasetSha256)
    fail('B09_EVAL_DATASET_INVALID');
  const start = time(r.startedAt),
    stop = time(r.operationsEndedAt),
    end = time(r.endedAt);
  if (![start, stop, end].every(Number.isFinite) || start > stop || stop > end)
    fail('B09_EVAL_TIME_INVALID');
  const ref = (file) => {
    if (file === null || !portablePath(file) || !Object.hasOwn(r.files, file))
      fail();
  };
  ref(r.authorizationRef);
  if (r.files[r.authorizationRef] !== r.authorizationSha256) fail();
  let previous = start;
  for (const c of r.cases) {
    const cs = time(c.startedAt),
      ce = time(c.operationsEndedAt);
    if (
      ![cs, ce].every(Number.isFinite) ||
      cs < previous ||
      ce < cs ||
      ce > stop
    )
      fail('B09_EVAL_TIME_INVALID');
    previous = ce;
    for (const key of [
      'resultRef',
      'comparisonRef',
      'readbackRef',
      'receiptsRef',
      'eventsRef',
    ])
      if (c[key] !== null) ref(c[key]);
    const ids = new Set();
    c.attemptRefs.forEach((a, i) => {
      if (a.attemptIndex !== i + 1 || ids.has(a.attemptId)) fail();
      ids.add(a.attemptId);
    });
    const { result, comparison, readback } = c.steps;
    if ((result.state === 'available') !== (c.resultRef !== null)) fail();
    for (const [step, file, boolean] of [
      [comparison, c.comparisonRef, c.comparisonPassed],
      [readback, c.readbackRef, c.independentReadback],
    ]) {
      if (step.state === 'not_reached') {
        if (file !== null || boolean !== null) fail();
      } else if (file === null || boolean !== (step.state === 'passed')) fail();
    }
    if (comparison.state !== 'not_reached' && result.state !== 'available')
      fail();
    if (readback.state !== 'not_reached' && comparison.state !== 'passed')
      fail();
    if (
      c.usage !== null &&
      (!equalUsage(c.usage, c.knownSubtotal) ||
        !isZeroReservation(c.reservations))
    )
      fail();
    if (
      r.status === 'passed' &&
      (c.attemptRefs.length < 1 ||
        c.attemptRefs.length > 2 ||
        c.attemptRefs.some(
          (a) => a.receiptDigest === null || a.eventsDigest === null,
        ) ||
        c.receiptsRef === null ||
        c.eventsRef === null ||
        c.usage === null ||
        c.usage.costUsd === null ||
        result.state !== 'available' ||
        comparison.state !== 'passed' ||
        readback.state !== 'passed')
    )
      fail();
  }
  const known = r.cases.every((c) => c.usage !== null);
  if (
    r.totalsKnown !== known ||
    (known && !isZeroReservation(r.reservations)) ||
    !equalUsage(r.knownSubtotal, sum(r.cases.map((c) => c.knownSubtotal))) ||
    !equalUsage(r.reservations, sum(r.cases.map((c) => c.reservations))) ||
    (known
      ? !equalUsage(r.totals, sum(r.cases.map((c) => c.usage)))
      : r.totals !== null)
  )
    fail('B09_EVAL_USAGE_INVALID');
  if (ledgerFiles !== null) compareLedgerFiles(r, ledgerFiles);
  return {
    ...(ledgerFiles !== null
      ? {
          ledgerMetadataValidated: true,
          ledgerScope: 'supplied_ledger_bytes_and_report_consistency_only',
          ledgerFilesChecked: r.cases.length,
          grantsReportsReceiptsAndEventsVerified: false,
        }
      : {}),
    status: 'storage_validated',
    sourceFingerprint: r.sourceFingerprint,
    cases: r.cases.length,
    modelRequests: r.totals?.requests ?? null,
    totalTokens: r.totals?.tokens ?? null,
    estimatedCostUsd: r.totals?.costUsd ?? null,
    scientificHumanReview: false,
    scope: 'report_structure_only',
    doesNotAuthenticateReviewerOrGrantPermission: true,
    successAdmission: false,
    artifactsVerified: false,
    hostLedgerVerified: false,
  };
}
