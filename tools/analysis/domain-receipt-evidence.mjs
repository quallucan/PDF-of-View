// Copyright (c) 2026 quallucan
// Host-only opt-in receipt-boundary evidence, NOT final domain Ledger/admission.
// No financial writes, SDK, file discovery or file access: the caller owns sinks.
import { createHash } from 'node:crypto';
import { types } from 'node:util';
import {
  analysisContractSnapshot,
  analysisContractDigest,
  validateAnalysisAttemptLedger,
} from '../../packages/contracts/src/analysis-attempt-ledger.mjs';
import { normalizeModelUsage } from '../../packages/contracts/src/model-security.mjs';
const fail = (code = 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED') => {
  throw Object.assign(new Error(code), { code });
};
const plain = (v) =>
  v &&
  typeof v === 'object' &&
  !types.isProxy(v) &&
  [Object.prototype, null].includes(Object.getPrototypeOf(v));
const sha = (s) => createHash('sha256').update(s).digest('hex');
/** Read before any factory spread can invoke the new option's getters. */
export function domainReceiptEvidenceOption(options) {
  if (!plain(options)) fail();
  const descriptor = Object.getOwnPropertyDescriptor(options, 'domainEvidence');
  if (!descriptor) return null;
  if (!descriptor.enumerable || !Object.hasOwn(descriptor, 'value')) fail();
  const value = descriptor.value;
  if (!plain(value)) fail();
  const keys = Reflect.ownKeys(value);
  if (
    keys.some((key) => typeof key !== 'string') ||
    keys.sort().join(',') !== 'receipt,saveText,snapshot'
  )
    fail();
  const out = {};
  for (const key of ['snapshot', 'receipt', 'saveText']) {
    const d = Object.getOwnPropertyDescriptor(value, key);
    if (
      !d?.enumerable ||
      !Object.hasOwn(d, 'value') ||
      typeof d.value !== 'function' ||
      types.isProxy(d.value) ||
      types.isAsyncFunction(d.value)
    )
      fail();
    out[key] = d.value;
  }
  return Object.freeze(out);
}
/** C6 notification must be an explicit synchronous Host callback, not ACK. */
export function domainHostReceiptCallback(options) {
  if (!plain(options)) fail();
  const d = Object.getOwnPropertyDescriptor(options, 'onReceipt');
  if (
    !d?.enumerable ||
    !Object.hasOwn(d, 'value') ||
    typeof d.value !== 'function' ||
    types.isProxy(d.value) ||
    types.isAsyncFunction(d.value)
  )
    fail();
  return d.value;
}
/** Called only by the sequential collector after its pre-dispatch checks. */
export function createDomainReceiptEvidence(options, attemptIndex, prefix) {
  const record = {
    attemptIndex,
    attemptId: null,
    scope: 'receipt_boundary_not_final_domain_ledger',
    receiptRef: prefix + '/domain-model-receipt.json',
    receiptSha256: null,
    receiptWrite: 'not_attempted',
    ledgerRef: prefix + '/receipt-boundary-ledger.json',
    ledgerSha256: null,
    ledgerWrite: 'not_attempted',
    preparation: 'not_reached',
    notFinancialAuthorityOrSuccessAdmission: true,
    sinkReturnNotFileExistenceOrFsyncProof: true,
  };
  let notified = false,
    returnedReceipt,
    prepared,
    preparationFailed = false,
    preparationError;
  function prepare() {
    if (preparationFailed) throw preparationError;
    if (prepared) return prepared;
    try {
      const ledger = validateAnalysisAttemptLedger(options.snapshot());
      const evidence = analysisContractSnapshot(
        options.receipt(attemptIndex),
        49152,
      );
      if (
        !evidence ||
        typeof evidence !== 'object' ||
        Array.isArray(evidence) ||
        Object.keys(evidence).sort().join(',') !== 'attemptId,sha256,text' ||
        typeof evidence.text !== 'string' ||
        Buffer.byteLength(evidence.text) > 24576 ||
        Buffer.from(evidence.text, 'utf8').toString('utf8') !== evidence.text ||
        !/^[a-f0-9]{64}$/.test(evidence.sha256) ||
        sha(evidence.text) !== evidence.sha256 ||
        ledger.attempts.length !== attemptIndex
      )
        fail();
      const a = ledger.attempts[attemptIndex - 1];
      if (
        !a ||
        a.attemptId !== evidence.attemptId ||
        a.receiptDigest !== evidence.sha256 ||
        a.execution !== 'completed' ||
        a.settlement !== 'known'
      )
        fail();
      let parsed;
      try {
        parsed = JSON.parse(evidence.text);
      } catch {
        fail();
      }
      // Host format is exactly compact JSON + LF; this also refuses duplicate or
      // escaped duplicate keys/alternate encodings instead of losing them in parse.
      if (
        JSON.stringify(parsed) + '\n' !== evidence.text ||
        analysisContractDigest(parsed) !==
          analysisContractDigest(returnedReceipt)
      )
        fail();
      const usage = normalizeModelUsage(parsed.usage);
      if (
        parsed.status !== 'completed' ||
        parsed.settled !== true ||
        parsed.finishReason !== 'stop' ||
        parsed.workerExited !== true ||
        !usage ||
        parsed.modelRequests !== a.knownUsage.requests ||
        parsed.toolCalls !== a.knownUsage.toolCalls ||
        usage.totalTokens !== a.knownUsage.tokens ||
        parsed.estimatedCostUsd !== a.knownUsage.costUsd
      )
        fail();
      record.attemptId = a.attemptId;
      record.receiptSha256 = evidence.sha256;
      record.preparation = 'validated';
      prepared = { ledger, text: evidence.text };
      return prepared;
    } catch (error) {
      preparationFailed = true;
      preparationError = error;
      record.preparation = 'failed';
      throw error;
    }
  }
  function write(kind, build) {
    const field = kind + 'Write';
    if (!notified || record[field] !== 'not_attempted') return;
    // Set before all preparation/sink calls, including falsy throws. No retry.
    record[field] = 'failed';
    const text = build(prepare());
    if (options.saveText(record[kind + 'Ref'], text) !== undefined) fail();
    record[field] = 'returned';
  }
  return {
    record,
    arm(receipt) {
      if (notified) fail();
      notified = true;
      returnedReceipt = receipt;
    },
    saveReceipt() {
      write('receipt', (value) => value.text);
    },
    saveBoundary() {
      write('ledger', (value) => {
        const text = JSON.stringify(value.ledger) + '\n';
        if (Buffer.byteLength(text) > 8192) fail('ANALYSIS_RESULT_LIMIT');
        record.ledgerSha256 = sha(text);
        return text;
      });
    },
  };
}
