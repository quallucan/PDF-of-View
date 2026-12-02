// Copyright (c) 2026 quallucan
// Shared production attempt-collection boundary. No source slicing/eval, SDK
// initialization or credentials here. The caller owns the authorized model,
// activity guard and immutable artifact sink. Financial authority stays in the
// Host Ledger; this module only witnesses/captures the returned receipt.
import { portablePath } from '../runtime-common.mjs';
import {
  projectAnalysisEvidenceEvent,
  fixtureTraceState,
  advanceFixtureTrace,
} from '../../packages/contracts/src/analysis-contract.mjs';
import {
  domainReceiptEvidenceOption,
  domainHostReceiptCallback,
  createDomainReceiptEvidence,
} from './domain-receipt-evidence.mjs';
import {
  diagnoseClassificationReasons,
  saveClassificationReasonDiagnostic,
} from '../b09-classification-diagnostics.mjs';
export {
  projectAnalysisEvidenceEvent,
  isValidFixtureEventPrefix,
  isSuccessfulFixtureAttempt,
} from '../../packages/contracts/src/analysis-contract.mjs';
const maxCaseAttempts = 2;
export const ANALYSIS_FAILURE_SAMPLE_MAX_EVENTS = 128;
const fixtureTraceMaxEvents = 128;
// The legacy producer can observe up to the existing Host IPC message bound.
// This does not change any model/IPC limit or the fixture artifact bound.
const legacyTraceMaxEvents = 1024;
/** Keep the historic v1 witness semantics at both the producer and file entry.
 * Old v1 files need not have the newer projected-event object shape.
 */
export function isLegacyAnalysisEvidenceTrace(trace) {
  return (
    Array.isArray(trace) &&
    trace.length <= legacyTraceMaxEvents &&
    trace.at(-1)?.type === 'model-settled' &&
    trace.some(
      (e) =>
        e?.type === 'tool-end' &&
        e.tool === 'submit_analysis' &&
        e.isError === false,
    ) &&
    trace.every((e, i) => e?.sequence === i + 1)
  );
}

const fail = (code) => {
  throw Object.assign(new Error(code), { code });
};

/** @param {any} authorization @param {any} left @param {number} deadlineAtMs */
export function analysisCaseBudget(authorization, left, deadlineAtMs) {
  return {
    maxAttempts: maxCaseAttempts,
    maxToolCalls: 16,
    maxRequests: Math.min(4, left.maxRequests),
    maxOutputTokens: authorization.limits.maxOutputTokens,
    maxTotalTokens: left.maxTotalTokens,
    maxCostUsd: left.maxCostUsd,
    timeoutMs: Math.min(45000, Math.max(1, deadlineAtMs - Date.now())),
  };
}

/** @param {any} models @param {any} options */
export function collectAnalysisAttempts(models, options) {
  const domain = domainReceiptEvidenceOption(options);
  const domainRecords = [];
  const {
    active,
    save,
    prefix,
    inspect,
    numeric,
    normalize,
    rules,
    captureFailure,
    capturePhases,
    legacyProtocol = false,
    fixtureProtocol = false,
    fixtureOperation,
    snapshotFixtureReceipt,
    observer = diagnoseClassificationReasons,
  } = options;
  const traceMaxEvents = legacyProtocol
    ? legacyTraceMaxEvents
    : fixtureTraceMaxEvents;
  if (!portablePath(prefix) || !prefix.startsWith('cases/'))
    fail('B09_EVAL_PATH_INVALID');
  if (
    (fixtureProtocol && typeof snapshotFixtureReceipt !== 'function') ||
    (fixtureOperation && (!fixtureProtocol || domain || legacyProtocol))
  )
    fail('B09_EVAL_FIXTURE_INPUT_INVALID');
  // Resolve the local method before the final Host guard. No model-supplied
  // property access belongs between guarded dispatch and the actual call.
  const w2Inner = fixtureOperation ? models.analyzeCandidate : undefined;
  if (fixtureOperation && typeof w2Inner !== 'function')
    fail('B09_EVAL_FIXTURE_INPUT_INVALID');
  let attemptIndex = 0;
  let capturedCasePhases = 0;
  let fixtureCaseClosed = false;
  let w2LateCallback = false;
  let w2LateCallbackRefused = false;
  const receipts = [],
    traces = [],
    attemptTraces = [],
    wrapped = {
      analyzeCandidate: async (input, options = {}) => {
        if (!fixtureProtocol) active();
        // The domain path must check the Host callback's descriptor before
        // any spread can evaluate an accessor.
        const hostOnReceipt = domain
          ? domainHostReceiptCallback(options)
          : null;
        const fixtureAttempt = fixtureProtocol ? options.fixtureAttempt : null;
        if (attemptIndex >= maxCaseAttempts) fail('B09_EVAL_ATTEMPT_LIMIT');
        if (
          fixtureProtocol &&
          (!fixtureAttempt ||
            fixtureCaseClosed ||
            fixtureAttempt.attemptIndex !== attemptIndex + 1 ||
            attemptTraces.some((t) => t.attemptId === fixtureAttempt.attemptId))
        )
          fail('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
        const attemptPrefix = prefix + '/attempts/' + ++attemptIndex;
        const domainSeal = domain
          ? createDomainReceiptEvidence(domain, attemptIndex, attemptPrefix)
          : null;
        if (domainSeal) domainRecords.push(domainSeal.record);
        const events = [],
          attemptDiagnostics = [],
          phaseDiagnostics = [],
          trace = {
            events,
            incomplete: false,
            eventAfterReceipt: false,
            unexpectedReceipt: false,
            attemptId: fixtureAttempt?.attemptId,
            grantId: fixtureAttempt?.grantId,
            modelInvoked: false,
          };
        const fixtureState = fixtureProtocol ? fixtureTraceState() : null;
        // In fixture mode this is the Host grant's window, even when the
        // activity guard refuses to invoke the model at all.
        attemptTraces.push(trace);
        if (fixtureOperation) {
          const gate = fixtureAttempt.returnGate;
          if (!gate) fail('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
          const observing = () => {
            if (fixtureCaseClosed) return false;
            if (gate.open()) return true;
            if (trace.modelInvoked) w2LateCallback = true;
            return false;
          };
          const unsupported = () => {
            if (!observing()) return;
            gate.rejectObservation();
            fail('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
          };
          const callbacks = {
            signal: options.signal,
            deadlineAtMs: options.deadlineAtMs,
            onReceipt: gate.fullWindow
              ? (value) => {
                  if (observing()) gate.observeReceipt(value);
                }
              : unsupported,
            onDiagnostic: gate.fullWindow
              ? (value) => {
                  if (observing()) gate.observePhase(value);
                }
              : unsupported,
            onEvent(value) {
              if (!observing()) return;
              if (gate.fullWindow) return gate.observeEvent(value);
              const event = projectAnalysisEvidenceEvent(value);
              if (
                trace.events.length < traceMaxEvents &&
                event &&
                event.sequence === trace.events.length + 1
              )
                trace.events.push(event);
              else trace.incomplete = true;
            },
          };
          return gate.invoke(
            () => {
              trace.modelInvoked = true;
              return Reflect.apply(w2Inner, models, [input, callbacks]);
            },
            () => (trace.incomplete ? null : trace.events.length),
          );
        }
        let observedEvents = 0;
        let returnedReceipt = null;
        let diagnosticReceipt = null;
        let receiptMetadataRejected = false;
        let candidateDiagnostic = null;
        let candidateNumericDiagnostic = null;
        let classificationReasonDiagnostic = null;
        let phaseCaptureTruncated = false;
        let finished = false;
        let failed = false;
        let receiptNotified = false;
        let receiptSaveAttempted = false;
        const saveReceipt = () => {
          if (!diagnosticReceipt || receiptSaveAttempted) return;
          // Exactly one immutable write attempt, even when the sink rejects it.
          receiptSaveAttempted = true;
          save(attemptPrefix + '/model-receipt.json', diagnosticReceipt);
        };
        const notifyReceipt = (receipt) => {
          active();
          if (fixtureCaseClosed || finished || receiptNotified) {
            if (fixtureProtocol && !fixtureCaseClosed) {
              trace.unexpectedReceipt = true;
              trace.incomplete = true;
            }
            fail('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
          }
          // In fixture mode this closes the witness window before notifying
          // the Host. Later callbacks cannot complete that trace.
          receiptNotified = true;
          returnedReceipt = receipt;
          if (fixtureState && !fixtureState.settled) trace.incomplete = true;
          if (fixtureProtocol) {
            try {
              diagnosticReceipt = snapshotFixtureReceipt(receipt);
              receipts.push(JSON.parse(diagnosticReceipt));
            } catch {
              diagnosticReceipt = null;
              receiptMetadataRejected = true;
              trace.incomplete = true;
            }
          } else {
            diagnosticReceipt = receipt;
            receipts.push(receipt);
          }
          traces.push(events);
          domainSeal?.arm(receipt);
          // The Host retains authority to decide financial settlement or
          // rejection. Only the admitted immutable metadata goes to a sink.
          const notified = domain
            ? hostOnReceipt(receipt)
            : options.onReceipt?.(receipt);
          if (receiptMetadataRejected) fail('ANALYSIS_USAGE_INVALID');
          if (domain && notified !== undefined)
            fail('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
          // Settlement is authoritative before I/O; observer/diagnostic failure
          // must not prevent this already-returned receipt from being sealed.
          saveReceipt();
        };
        try {
          const modelOptions = { ...options };
          if (fixtureProtocol) delete modelOptions.fixtureAttempt;
          const callbacks = {
            ...modelOptions,
            onReceipt: notifyReceipt,
            onEvent: (e) => {
              if (fixtureCaseClosed) return;
              if (!finished && observedEvents <= traceMaxEvents)
                observedEvents++;
              if (fixtureProtocol && (finished || receiptNotified)) {
                // An attempt can return while its owning case is still live.
                // Latch only bounded metadata against the original window.
                trace.eventAfterReceipt ||= receiptNotified;
                trace.incomplete = true;
                return;
              }
              if (finished) return;
              if (observedEvents > traceMaxEvents) {
                trace.incomplete = true;
                return;
              }
              const event = projectAnalysisEvidenceEvent(e);
              if (
                !event ||
                event.sequence !== observedEvents ||
                (fixtureState &&
                  !trace.incomplete &&
                  !advanceFixtureTrace(fixtureState, event))
              )
                trace.incomplete = true;
              if (event) events.push(event);
            },
            onDiagnostic: (e) => {
              if (finished) return;
              // Original case-wide cap, never reset for the repair attempt.
              if (capturedCasePhases < 128) {
                phaseDiagnostics.push(e);
                capturedCasePhases++;
              } else phaseCaptureTruncated = true;
              options.onDiagnostic?.(e);
            },
          };
          if (fixtureProtocol) {
            // Register the real grant above, but never start it past the
            // batch or the (possibly earlier) Host case boundary.
            active();
            if (modelOptions.signal?.aborted) fail('ANALYSIS_CANCELLED');
            if (Date.now() >= modelOptions.deadlineAtMs)
              fail('ANALYSIS_TIMEOUT');
          }
          trace.modelInvoked = true;
          const r = await models.analyzeCandidate(input, callbacks);
          if (!receiptNotified) notifyReceipt(r.receipt);
          else {
            active();
            if (receiptMetadataRejected) fail('ANALYSIS_USAGE_INVALID');
            if (r.receipt !== returnedReceipt)
              fail('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
          }
          // The authoritative Host callback has completed. Seal opt-in byte
          // evidence before observing candidates; the model may have failed
          // after its receipt callback, in which case finally still seals it.
          domainSeal?.saveReceipt();
          domainSeal?.saveBoundary();
          candidateDiagnostic = inspect(r.candidate);
          candidateNumericDiagnostic = numeric(r.candidate);
          classificationReasonDiagnostic = observer(r.candidate, {
            inspect,
            normalize,
            rules,
          });
          return r;
        } catch (error) {
          failed = true;
          const diagnostic = captureFailure(
            error,
            events.slice(0, ANALYSIS_FAILURE_SAMPLE_MAX_EVENTS),
            phaseDiagnostics,
          );
          attemptDiagnostics.push({
            ...diagnostic,
            ...(receiptMetadataRejected
              ? { receiptDiagnosticFailure: 'ANALYSIS_USAGE_INVALID' }
              : {}),
            eventCount: observedEvents,
            eventsTruncated:
              observedEvents > ANALYSIS_FAILURE_SAMPLE_MAX_EVENTS ||
              trace.incomplete ||
              diagnostic.eventsTruncated,
            phasesTruncated:
              phaseCaptureTruncated || diagnostic.phasesTruncated,
          });
          throw error;
        } finally {
          finished = true;
          let firstSealError;
          let sealFailed = false;
          const seal = (action) => {
            try {
              action();
            } catch (error) {
              // A sink may throw null/undefined/false: truthiness is not success.
              if (!sealFailed) firstSealError = error;
              sealFailed = true;
            }
          };
          // A Host settlement rejection can precede the early write. The
          // fixture may keep a shape-safe receipt without certifying it known.
          seal(saveReceipt);
          seal(() => domainSeal?.saveReceipt());
          seal(() => domainSeal?.saveBoundary());
          // Each existing artifact is independent: one failed sink must not
          // suppress all remaining evidence or replace an earlier operation error.
          seal(() =>
            save(
              attemptPrefix + '/attempt-diagnostics.json',
              attemptDiagnostics,
            ),
          );
          seal(() => {
            const phases = capturePhases(phaseDiagnostics);
            save(attemptPrefix + '/phase-diagnostics.json', {
              schemaVersion: 1,
              kind: 'pov-model-phase-trace-v1',
              separateMonotonicOrigins: true,
              ...phases,
              phasesTruncated: phaseCaptureTruncated || phases.phasesTruncated,
            });
          });
          seal(() =>
            save(
              attemptPrefix + '/candidate-diagnostics.json',
              candidateDiagnostic,
            ),
          );
          seal(() =>
            save(
              attemptPrefix + '/candidate-numeric-diagnostics.json',
              candidateNumericDiagnostic,
            ),
          );
          seal(() =>
            saveClassificationReasonDiagnostic(
              save,
              attemptPrefix,
              classificationReasonDiagnostic,
            ),
          );
          if (!failed && sealFailed) throw firstSealError;
        }
      },
    };
  return {
    wrapped,
    receipts,
    traces,
    // Only an observed fault sets incomplete. A normal prefix that ends
    // before receipt/settled still permits the ordinary missing-receipt path.
    checkFixtureCaseProtocol: () => {
      if (fixtureCaseClosed) return false;
      // This is an in-memory observation of the actual case guard, not
      // another window event or a fact reconstructed from a failure code.
      if (w2LateCallback) w2LateCallbackRefused = true;
      return (
        !w2LateCallback && !attemptTraces.some((trace) => trace.incomplete)
      );
    },
    closeFixtureCase: () => {
      if (fixtureProtocol) fixtureCaseClosed = true;
      return w2LateCallbackRefused;
    },
    get attemptTraces() {
      return attemptTraces.map((t) => ({
        incomplete: t.incomplete,
        ...(fixtureProtocol
          ? {
              attemptId: t.attemptId,
              grantId: t.grantId,
              modelInvoked: t.modelInvoked,
              eventAfterReceipt: t.eventAfterReceipt,
              unexpectedReceipt: t.unexpectedReceipt,
            }
          : {}),
        events: t.events.map((e) => ({ ...e })),
      }));
    },
    get domainArtifacts() {
      return domainRecords.map((record) => ({ ...record }));
    },
    get attemptIndex() {
      return attemptIndex;
    },
    budget: analysisCaseBudget,
  };
}
