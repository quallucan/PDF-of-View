// Copyright (c) 2026 quallucan
// Explicit W2 failure evidence, including a committed prior partial when
// applicable. Verify bound contradictions before unconditionally denying admission.
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  analysisContractDigest,
  analysisContractSnapshot,
  createFixturePhaseFold,
  FIXTURE_PHASE_SLOT_LIMIT,
  readFixtureAttemptLedger,
  validateFixtureAttemptLedger,
} from '../../packages/contracts/src/analysis-attempt-ledger.mjs';
import {
  ANALYSIS_CONTRACT_VERSION,
  ANALYSIS_RULES_SHA256,
  SYNTHETIC_DIRECT_SUBMIT_FINAL_PROFILE,
  W2_FIXTURE_PROFILE,
} from '../../packages/contracts/src/analysis-contract.mjs';
import {
  validateAnalysisBudget,
  validateModelConfig,
} from '../../packages/contracts/src/model-security.mjs';
import {
  analysisDatasetIdentity,
  compareAnalysisAnnotation,
} from '../b09-analysis-check.mjs';
import { verifyBuildReceiptEvidence } from '../build-provenance.mjs';
import {
  isSuccessfulFixtureAttempt,
  isValidFixtureEventPrefix,
} from './collect-analysis-evidence.mjs';
import { CONTRACT_FIXTURE_BATCH_MS } from './contract-readback.mjs';
import { readBoundedEvaluationFile } from './evaluation-report-contract.mjs';
import { isW2PartialReadback } from './w2-partial-readback.mjs';

const fail = (code = 'B09_EVAL_REPORT_INVALID') => {
  throw Object.assign(new Error(code), { code });
};
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const same = (a, b) =>
  analysisContractDigest(a, 49152) === analysisContractDigest(b, 49152);
const hex = (s) => typeof s === 'string' && /^[a-f0-9]{64}$/.test(s);
const integer = (n, low, high) =>
  Number.isSafeInteger(n) && n >= low && n <= high;
const time = (s) => {
  const t = typeof s === 'string' ? Date.parse(s) : NaN;
  return Number.isFinite(t) && new Date(t).toISOString() === s ? t : NaN;
};
const keys = (v, list) =>
  v !== null &&
  typeof v === 'object' &&
  !Array.isArray(v) &&
  Object.keys(v).sort().join(',') === list;
const bytesOf = (v) => Buffer.from(JSON.stringify(v, null, 2) + '\n', 'utf8');
function json(bytes) {
  // The W2 writer uses a single canonical file encoding. This also rejects
  // duplicate keys and decoding loss without interpreting a second read.
  let value;
  try {
    value = JSON.parse(bytes.toString('utf8'));
    analysisContractSnapshot(value, 49152);
    if (!bytes.equals(bytesOf(value))) fail();
  } catch {
    fail();
  }
  return value;
}
const closeName = ['uninvoked', 'inner_return', 'inner_throw', 'forced'];
const boundedRuntime =
  '1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9';
const limits = {
  maxRequests: 8,
  maxTotalTokens: 65536,
  maxToolCalls: 32,
  maxOutputTokens: 2048,
  maxCostUsd: 0.1,
};
const unpublishedSteps = (reason) => ({
  result: { state: 'failed', reason },
  comparison: { state: 'not_reached', reason: 'prior_stage_failed' },
  readback: { state: 'not_reached', reason: 'prior_stage_failed' },
});
const partialSteps = (comparison, readback) => ({
  result: { state: 'passed', reason: null },
  comparison: comparison.passed
    ? { state: 'passed', reason: null }
    : { state: 'failed', reason: 'comparison_failed' },
  readback:
    readback !== null
      ? { state: 'passed', reason: null }
      : comparison.passed
        ? { state: 'failed', reason: 'readback_unverified' }
        : { state: 'not_reached', reason: 'prior_stage_failed' },
});
const emptyCauses = [
  'ANALYSIS_TIMEOUT',
  'ANALYSIS_CANCELLED',
  'ANALYSIS_PRICE_UNKNOWN',
  'MODEL_DEADLINE_EXCEEDED',
];
const guardCauses = [
  'ANALYSIS_TIMEOUT',
  'ANALYSIS_CANCELLED',
  'B09_ANALYSIS_AUTH_EXPIRED',
];
const deferredResult = 'B09_EVAL_W2_RESULT_NOT_READY';
export const W2_RESULT_ADMISSION_DISABLED = 'B09_EVAL_W2_ADMISSION_DISABLED';

async function hostContracts(root) {
  const load = (path) =>
    import(pathToFileURL(join(root, 'services/host/dist/analysis', path)).href);
  const [attempt, validation, repair, context, result, activity] =
    await Promise.all([
      load('attempt-ledger.js'),
      load('validation-report.js'),
      load('repair-feedback.js'),
      load('context-builder.js'),
      load('result-v2.js'),
      load('fixture-operation.js'),
    ]);
  return {
    ...attempt,
    ...validation,
    ...repair,
    ...context,
    ...result,
    ...activity,
  };
}

function verifyClose(a, close, D, R, H, ce) {
  const z = a.w[0],
    E = Math.min(D, R);
  if (
    !Array.isArray(close) ||
    close.length !== 3 ||
    close[0] !== closeName[z] ||
    !integer(a.startedAtMs, H, E - 1) ||
    !integer(a.endedAtMs, a.startedAtMs, ce) ||
    !integer(close[1], a.startedAtMs, a.endedAtMs)
  )
    fail('B09_EVAL_TIME_INVALID');
  const [, at, cause] = close;
  if (z === 1 || z === 2) {
    if (cause !== null || at >= E) fail('B09_EVAL_TIME_INVALID');
    return;
  }
  if (!guardCauses.includes(cause) || (z === 0 && a.firstFailure !== cause))
    fail('B09_EVAL_TIME_INVALID');
  const valid =
    z === 0
      ? cause === 'B09_ANALYSIS_AUTH_EXPIRED'
        ? at >= D
        : cause === 'ANALYSIS_CANCELLED'
          ? at < D
          : at >= R && at < D
      : cause === 'ANALYSIS_CANCELLED' ||
        (cause === 'ANALYSIS_TIMEOUT' ? at >= R : at >= D && at < R);
  if (!valid) fail('B09_EVAL_TIME_INVALID');
}

function verifyPhaseWitness(a, grants, phases) {
  if (!Array.isArray(phases) || phases.length > FIXTURE_PHASE_SLOT_LIMIT)
    fail('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
  const fold = createFixturePhaseFold(grants);
  phases.forEach((event) => {
    if (!fold.observe(event)) fail('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
  });
  if (!same(phases, fold.snapshot()))
    fail('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
  const [, n, h, k, , p, f] = a.w;
  if (
    !fold.acceptsWitnessSummary(n, h, f) ||
    k > phases.length ||
    ((p === 2 || p === 4) && k !== phases.length)
  )
    fail('B09_EVAL_LEDGER_INVALID');
  return fold.facts();
}

/** Common write preflight and actual file reader; consume only bound bytes. */
async function verifyFailure(
  report,
  get,
  {
    root,
    sourceFingerprint,
    buildReceiptSha256,
    dataset,
    storage = false,
    caseProtocolRefused = null,
    projectionRefused = null,
    writerResultRefusal = null,
    sourceRecheckRefusal = null,
    writerTransactionFailure = null,
    writerNativeWriteFailure = false,
    writerTransactionCleanup = null,
    writing = false,
  },
) {
  const r = report;
  if (
    !keys(
      r,
      'authorizationRef,authorizationSha256,buildReceiptSha256,cases,contractVersion,dataset,endedAt,evidenceMode,files,generator,kind,knownSubtotal,lifecycleProfile,mock,notStartedCases,operationsEndedAt,permissionsClosedAfterOperation,policyVersion,reservations,runtime,schemaVersion,sourceFingerprint,startedAt,status,totals,totalsKnown',
    ) ||
    r.schemaVersion !== 3 ||
    r.kind !== 'pov-analysis-evaluation-3' ||
    r.status !== 'failed' ||
    r.evidenceMode !== 'contract_fixture' ||
    r.lifecycleProfile !== W2_FIXTURE_PROFILE ||
    r.mock !== true ||
    r.generator !== 'tools/b09-analysis-check.mjs' ||
    r.permissionsClosedAfterOperation !== true ||
    r.contractVersion !== ANALYSIS_CONTRACT_VERSION ||
    r.policyVersion !== 'pov-analysis-attempt-policy-2' ||
    !r.files ||
    Array.isArray(r.files) ||
    typeof r.files !== 'object' ||
    Object.keys(r.files).length > 32 ||
    !Array.isArray(r.cases) ||
    r.cases.length !== 1
  )
    fail();
  if (r.sourceFingerprint !== sourceFingerprint)
    fail('B09_EVAL_SOURCE_MISMATCH');
  if (
    r.buildReceiptSha256 !== buildReceiptSha256 ||
    !same(r.runtime, { nodeVersion: 'v24.22.2', sha256: boundedRuntime })
  )
    fail('B09_EVAL_BUILD_RUNTIME_MISMATCH');
  const [first, second] = dataset.annotation.cases;
  if (
    !same(r.dataset, {
      id: dataset.annotation.id,
      sha256: dataset.sha256,
      caseCount: 2,
      license: 'MIT',
      scientificHumanReview: false,
    }) ||
    !same(r.notStartedCases, [
      { id: second.id, reason: 'prior_failure', preparationRef: null },
    ])
  )
    fail('B09_EVAL_DATASET_INVALID');
  const c = r.cases[0],
    prefix = 'cases/' + first.id;
  const published = c?.resultRef === prefix + '/result.json';
  if (
    !keys(
      c,
      'analysisRunId,api,attemptRefs,comparisonRef,credentialMode,documentVersionId,id,knownSubtotal,ledgerRef,ledgerSha256,operationsEndedAt,parseArtifactId,pdfSha256,readbackRef,reservations,resultRef,startedAt,status,steps,usage',
    ) ||
    c.id !== first.id ||
    c.status !== 'failed' ||
    c.credentialMode !== 'memory' ||
    (published
      ? c.comparisonRef !== prefix + '/comparison.json' ||
        (c.readbackRef !== null && c.readbackRef !== prefix + '/readback.json')
      : c.resultRef !== null ||
        c.comparisonRef !== null ||
        c.readbackRef !== null) ||
    c.ledgerRef !== prefix + '/attempt-ledger.json' ||
    !hex(c.ledgerSha256) ||
    c.pdfSha256 !== dataset.manifest.files[first.id + '.pdf']?.sha256 ||
    !Array.isArray(c.attemptRefs) ||
    c.attemptRefs.length > 2
  )
    fail();
  const consumed = new Set();
  const artifact = (name, max = 49152) => {
    if (!Object.hasOwn(r.files, name)) fail('B09_EVAL_ARTIFACT_REQUIRED');
    if (!hex(r.files[name])) fail();
    const bytes = get(name, max);
    if (sha(bytes) !== r.files[name]) fail('B09_EVAL_REPORT_HASH_MISMATCH');
    consumed.add(name);
    return bytes;
  };
  if (
    r.authorizationRef !== 'authorization.json' ||
    r.authorizationSha256 !== r.files[r.authorizationRef]
  )
    fail();
  const auth = json(artifact(r.authorizationRef, 8192));
  if (Boolean(auth && Object.hasOwn(auth, 'storageScope')) !== storage) fail();
  const repairEvidence = storage && auth.repairEvidence === true;
  if (repairEvidence && ![1, 2].includes(auth.storageMaxAttempts)) fail();
  const B = time(r.startedAt),
    D = auth?.deadlineAtMs,
    cs = time(c.startedAt),
    ce = time(c.operationsEndedAt),
    end = time(r.endedAt);
  if (
    !keys(
      auth,
      'config,deadlineAtMs,kind,lifecycleProfile,limits,notUserD2OrSdkAuthority,' +
        (repairEvidence ? 'repairEvidence,' : '') +
        'schemaVersion,scope,startedAt' +
        (repairEvidence ? ',storageMaxAttempts' : '') +
        (storage ? ',storageScope' : ''),
    ) ||
    auth.schemaVersion !== 2 ||
    auth.kind !== 'pov-contract-fixture-input-2' ||
    auth.scope !== 'contract_fixture' ||
    auth.lifecycleProfile !== W2_FIXTURE_PROFILE ||
    auth.notUserD2OrSdkAuthority !== true ||
    auth.startedAt !== r.startedAt ||
    !same(auth.limits, limits) ||
    !Number.isFinite(B) ||
    !Number.isFinite(end) ||
    D !== B + CONTRACT_FIXTURE_BATCH_MS ||
    !integer(cs, B, D - 1) ||
    !integer(ce, cs, end) ||
    c.operationsEndedAt !== r.operationsEndedAt
  )
    fail('B09_EVAL_TIME_INVALID');
  for (const [name, expected] of [
    ['annotations.json', dataset.manifest.annotationsSha256],
    [
      'source-manifest.json',
      sha(
        readFileSync(
          join(root, 'tests/fixtures/analysis/source-manifest.json'),
        ),
      ),
    ],
  ])
    if (sha(artifact('dataset/' + name)) !== expected)
      fail('B09_EVAL_DATASET_INVALID');
  let config, policy;
  try {
    config = validateModelConfig(auth.config);
    policy = validateAnalysisBudget(
      json(artifact(prefix + '/budget.json', 8192)),
    );
  } catch (error) {
    if (error?.code?.startsWith('B09_EVAL_')) throw error;
    fail('B09_EVAL_USAGE_INVALID');
  }
  let ledger;
  try {
    const bound = readFixtureAttemptLedger(
      artifact(c.ledgerRef, 8192).toString('utf8'),
    );
    if (bound.byteSha256 !== c.ledgerSha256)
      fail('B09_EVAL_REPORT_HASH_MISMATCH');
    ledger = bound.ledger;
  } catch (error) {
    if (error?.code?.startsWith('B09_EVAL_')) throw error;
    fail('B09_EVAL_LEDGER_INVALID');
  }
  const l = ledger,
    bind = l.identity.documentBinding;
  if (
    c.analysisRunId !== l.parentRunId ||
    c.parseArtifactId !== bind.parseArtifactId ||
    c.documentVersionId !== bind.documentVersionId ||
    c.pdfSha256 !== bind.pdfSha256 ||
    c.api !== config.api ||
    l.identity.sourceSha256 !== sourceFingerprint ||
    l.identity.datasetSha256 !== dataset.sha256 ||
    l.identity.rulesSha256 !== ANALYSIS_RULES_SHA256 ||
    l.identity.configSha256 !== analysisContractDigest(config) ||
    l.identity.budgetSha256 !== analysisContractDigest(policy) ||
    l.attempts.length !== c.attemptRefs.length
  )
    fail('B09_EVAL_LEDGER_INVALID');
  for (const [field, val] of [
    ['knownSubtotal', l.totals.knownSubtotal],
    ['reservations', l.totals.reservations],
  ])
    if (!same(c[field], val) || !same(r[field], val))
      fail('B09_EVAL_USAGE_INVALID');
  if (
    r.totalsKnown !== l.totals.known ||
    !same(c.usage, l.totals.complete) ||
    !same(r.totals, l.totals.complete)
  )
    fail('B09_EVAL_USAGE_INVALID');
  const op = json(artifact(prefix + '/operation.json', 8192));
  if (
    !keys(
      op,
      'caseClock,cause,contextShape,lifecycleProfile,notSdkExitOrBillingProof,realSdkCalls,repairPrompt,scope',
    ) ||
    op.scope !== 'contract_fixture' ||
    op.lifecycleProfile !== W2_FIXTURE_PROFILE ||
    op.realSdkCalls !== 0 ||
    op.notSdkExitOrBillingProof !== true ||
    !Array.isArray(op.caseClock) ||
    op.caseClock.length !== 2 ||
    !Array.isArray(op.contextShape) ||
    op.contextShape.length !== 3
  )
    fail();
  const [P, H] = op.caseClock,
    [S, T, truncated] = op.contextShape,
    R = H + policy.timeoutMs,
    E = Math.min(D, R);
  if (
    !integer(P, cs, Math.min(D - 1, ce)) ||
    !integer(H, P, ce) ||
    E !== l.deadlineAtMs ||
    policy.timeoutMs !== Math.min(45000, D - P)
  )
    fail('B09_EVAL_TIME_INVALID');
  if (
    !same(policy, {
      ...limits,
      maxAttempts: repairEvidence ? auth.storageMaxAttempts : 2,
      maxRequests: 4,
      maxToolCalls: 16,
      timeoutMs: Math.min(45000, D - P),
    }) ||
    l.attempts.length > policy.maxAttempts ||
    (l.attempts.length > 0 && !config.pricing)
  )
    fail('B09_EVAL_USAGE_INVALID');
  const host = await hostContracts(root);
  if (
    op.cause === W2_RESULT_ADMISSION_DISABLED
      ? !published
      : !host.isFixtureOperationFailure(op.cause)
  )
    fail();
  const analysisScope = storage ? auth.storageScope : 'overview';
  if (!host.isFixtureContextShape(analysisScope, S, T, truncated)) fail();
  const harness = host.loadAnalysisHarness(2);
  if (
    l.identity.harnessSha256 !== harness.sha256 ||
    l.identity.candidateSchemaSha256 !==
      analysisContractDigest(harness.candidateSchema, 49152)
  )
    fail('B09_EVAL_LEDGER_INVALID');
  const promptPrefix = host.analysisPromptPrefix(harness, analysisScope);
  if (
    !host.fixtureBasePromptSizeIsPossible(
      promptPrefix,
      bind,
      analysisScope,
      op.contextShape,
    )
  )
    fail('B09_EVAL_USAGE_INVALID');

  const available = {
    requests: policy.maxRequests,
    toolCalls: policy.maxToolCalls,
    tokens: policy.maxTotalTokens,
    costUsd: policy.maxCostUsd,
  };
  const verdicts = [],
    notices = [],
    phaseWindows = [],
    windowFailures = [];
  for (const [i, a] of l.attempts.entries()) {
    const ref = c.attemptRefs[i],
      q = prefix + '/attempts/' + a.attemptIndex,
      [z, n, h, k, e, p, f, competition] = a.w;
    const hasNotice = p === 1 || p === 2;
    if (
      !keys(
        ref,
        'attemptId,attemptIndex,close,eventsDigest,grantId,noticeDigest,phaseDigest,receiptDigest',
      ) ||
      ref.attemptId !== a.attemptId ||
      ref.grantId !== a.grantId ||
      ref.attemptIndex !== a.attemptIndex ||
      (hasNotice ? !hex(ref.noticeDigest) : ref.noticeDigest !== null) ||
      (a.settlement === 'known' && ref.noticeDigest !== a.receiptDigest) ||
      ref.receiptDigest !== a.receiptDigest
    )
      fail('B09_EVAL_LEDGER_INVALID');
    verifyClose(a, ref.close, D, R, H, ce);
    if (z === 0 && (ref.eventsDigest !== null || ref.phaseDigest !== null))
      fail('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
    let phases = [];
    if (ref.phaseDigest !== null) {
      if (ref.phaseDigest !== r.files[q + '/phase-diagnostics.json'])
        fail('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
      phases = json(artifact(q + '/phase-diagnostics.json', 24576));
      if (!Array.isArray(phases) || !phases.length)
        fail('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
    }
    phaseWindows.push(verifyPhaseWitness(a, available.requests, phases));
    let events = [];
    if (ref.eventsDigest !== null) {
      if (ref.eventsDigest !== r.files[q + '/events.json'])
        fail('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
      events = json(artifact(q + '/events.json'));
      if (!isValidFixtureEventPrefix(events))
        fail('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
    }
    if (e > events.length || ((p === 2 || p === 4) && e !== events.length))
      fail('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
    let receipt = null,
      rawNotice;
    if (hasNotice) {
      rawNotice = artifact(q + '/model-receipt.json', 24576);
      if (ref.noticeDigest !== sha(rawNotice))
        fail('B09_EVAL_REPORT_HASH_MISMATCH');
      try {
        receipt = JSON.parse(rawNotice.toString('utf8'));
        if (
          !rawNotice.equals(
            Buffer.from(host.snapshotFixtureModelReceipt(receipt)),
          )
        )
          fail();
      } catch {
        fail('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
      }
    }
    notices.push(receipt);
    const qClaim = receipt?.modelRequests;
    if (((f & 16) !== 0) !== (Number.isSafeInteger(qClaim) && h > qClaim))
      fail('B09_EVAL_LEDGER_INVALID');
    const protocolCertain =
      p >= 3 ||
      competition !== 0 ||
      (hasNotice &&
        (!isSuccessfulFixtureAttempt(events.slice(0, e), receipt) ||
          events.length > e));
    if (protocolCertain && (f & 4) === 0)
      fail('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
    let innerFailure = null;
    if (z === 2) {
      const diag = json(artifact(q + '/attempt-diagnostics.json', 8192));
      innerFailure = diag?.innerFailure;
      if (
        !keys(diag, 'innerFailure') ||
        typeof innerFailure !== 'string' ||
        host.readAnalysisAttemptFailure({ code: innerFailure }) !== innerFailure
      )
        fail('B09_EVAL_LEDGER_INVALID');
    }
    const settlement =
      host.fixtureNaturalWindowRefusal(a.w) ??
      ((z === 1 || z === 2) && receipt
        ? host.decideFixtureReceiptSettlement(
            receipt,
            config,
            available,
            policy.maxOutputTokens,
            n,
          )
        : null);
    const knownUsage = settlement?.state === 'known' ? settlement.usage : null;
    const throwHostFailure =
      z === 2
        ? host.fixtureNaturalThrowHostFailure(a.w, settlement?.code)
        : undefined;
    const determinedFailure =
      z === 0 || z === 3
        ? host.fixtureGuardCloseFailure(a.w, ref.close[2])
        : z === 2
          ? (throwHostFailure ?? innerFailure)
          : (settlement?.code ??
            (knownUsage !== null && host.fixtureWindowProtocolFault(a.w)
              ? 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED'
              : null));
    windowFailures.push({
      cause: determinedFailure,
      inner: z === 2 && throwHostFailure === undefined,
    });
    if (
      (settlement && a.execution !== settlement.execution) ||
      (determinedFailure && a.firstFailure !== determinedFailure)
    )
      fail('B09_EVAL_LEDGER_INVALID');
    if (
      knownUsage === null
        ? a.settlement !== 'unknown' || !same(a.reservation, available)
        : a.settlement !== 'known' || !same(a.knownUsage, knownUsage)
    )
      fail('B09_EVAL_USAGE_INVALID');
    if (knownUsage !== null) {
      const sealed = artifact(q + '/domain-model-receipt.json', 24576);
      if (sha(sealed) !== a.receiptDigest || !sealed.equals(rawNotice))
        fail('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
      for (const field of Object.keys(available))
        available[field] -= knownUsage[field];
    }
    // The W2 ledger already ties a guard-close execution state to its first
    // failure; the shared close decision above binds that failure to the window.
    let verdict = null;
    if (a.validationReportDigest !== null) {
      const raw = json(artifact(q + '/validation-report.json', 24576));
      try {
        verdict = host.snapshotValidationReport(raw, 'w2');
      } catch {
        fail('B09_EVAL_RESULT_INVALID');
      }
      const fatal = verdict.outcome === 'fatal';
      // The writer uses the original Host observation and the reader checks
      // the identical bound report. A pre-layout global rejection does not
      // depend on a previous attempt; the R01 conversion always does.
      const globalRefusal = fatal && host.isFixtureBoundGlobalRefusal(verdict);
      if (
        !host.validationReportBindsAttempt(verdict, a) ||
        verdict.scope !== analysisScope ||
        !same(verdict.documentBinding, bind) ||
        verdict.rulesSha256 !== l.identity.rulesSha256 ||
        !host.fixtureReportIsReachable(verdict, T) ||
        (!fatal &&
          host.fixtureCandidatePackageFloor(verdict) >
            host.CANDIDATE2_PACKAGE_LIMIT) ||
        (verdicts[0] &&
          (!host.fixtureVerdictsRespectCandidateIdentity(
            verdicts[0],
            verdict,
          ) ||
            (!fatal &&
              !host.repairReportsPreserveProtectedVerdicts(
                verdicts[0],
                verdict,
              )))) ||
        (fatal &&
          (published ||
            i !== l.attempts.length - 1 ||
            z !== 1 ||
            determinedFailure !== null ||
            a.endedAtMs >= E ||
            a.execution !== 'completed' ||
            a.settlement !== 'known' ||
            op.cause !== a.firstFailure ||
            (i === 0
              ? !globalRefusal
              : !verdicts[0] ||
                !host.validationReportAllowsRepair(verdicts[0]) ||
                (!globalRefusal &&
                  !host.isFixtureProtectedRepairRefusal(verdict)))))
      )
        fail('B09_EVAL_RESULT_INVALID');
    }
    verdicts.push(verdict);
    if (l.attempts.length === 2 && i === 0) {
      const p = op.repairPrompt;
      if (
        !verdict ||
        !host.validationReportAllowsRepair(verdict) ||
        !host.fixtureRepairPromptSizeIsPossible(
          promptPrefix,
          verdict,
          op.contextShape,
          p,
        ) ||
        host.projectFixtureRepairReservation(
          config,
          policy,
          a.knownUsage,
          p[1],
        ) !== null
      )
        fail('B09_EVAL_USAGE_INVALID');
    }
  }
  // Case-wide phase slots, including the necessary retained return cut when
  // a later allocated phase proves this earlier window did not run out of slots.
  let laterAllocated = false,
    slots = 0;
  const completeRetainedCase =
    phaseWindows.reduce((n, v) => n + v.count, 0) < FIXTURE_PHASE_SLOT_LIMIT &&
    l.attempts.every((a) => (a.w[6] & 2) === 0);
  for (let i = l.attempts.length - 1; i >= 0; i--) {
    const a = l.attempts[i],
      [, n, h, k, , p, f] = a.w,
      seen = phaseWindows[i];
    const noOverflow = (f & 1) === 0 || laterAllocated || completeRetainedCase;
    const observed = n + (f & 8 ? 1 : 0);
    const allocated = noOverflow
      ? observed + (f & 1 ? 1 : 0)
      : i === 0
        ? Math.min(FIXTURE_PHASE_SLOT_LIMIT, observed)
        : 0;
    // Allocation precedes shape/order rejection. In a window known not to
    // have exhausted its allocation, a rejected input used a slot outside
    // the retained attachments. It may already be in the witness bound.
    const retainedAndRejected = seen.count + (noOverflow && f & 2 ? 1 : 0);
    const necessary = Math.max(k, retainedAndRejected, allocated);
    if (
      noOverflow &&
      // A rejected observation may increase the positive high-water mark,
      // but does not count as a distinct compliant fetch index.
      (seen.n !== n ||
        // A positive rejected fetch needs a same-origin retained prior.
        (((f & 2) === 0 || !seen.hasWorkerPrior) && seen.h !== h) ||
        ((f & 2) === 0 &&
          (((f & 1) !== 0 && (seen.flags & 1) === 0) ||
            ((p === 2 || p === 4) && k < necessary))))
    )
      fail('B09_EVAL_LEDGER_INVALID');
    slots += necessary;
    laterAllocated ||= necessary > 0;
  }
  if (
    slots > FIXTURE_PHASE_SLOT_LIMIT ||
    (l.attempts.length < 2 && op.repairPrompt !== null)
  )
    fail('B09_EVAL_LEDGER_INVALID');
  const tail = l.attempts.at(-1);
  const firstSelectable =
    host.selectValidationSnapshot(verdicts[0]) === 'initial';
  const naturalSelection = l.attempts.every(
    (a) => a.w[0] === 1 && a.settlement === 'known',
  )
    ? host.selectValidationSnapshot(verdicts[0], verdicts[1])
    : 'unavailable';
  const hasNaturalSelection = !['none', 'unavailable'].includes(
    naturalSelection,
  );
  const naturalMaterial =
    published && repairEvidence && op.cause === W2_RESULT_ADMISSION_DISABLED;
  const canContinueAfterThrow =
    l.attempts.length === 2 &&
    firstSelectable &&
    host.fixtureCanContinueAfterThrow(tail.w, tail.firstFailure);
  const selection = canContinueAfterThrow
    ? 'fallback_previous'
    : naturalSelection;
  // An accepted report alone does not prove a complete result: the file may
  // not know missing-evidence or parse facts. A definite partial can be
  // proved without a Result from a bound partial verdict or context cut.
  const initialPartial =
    verdicts[0]?.outcome === 'partial' || truncated ? true : null;
  const projection = host.fixtureProjectionStage(
    l,
    selection,
    repairEvidence,
    initialPartial,
  );
  // Entering the next active() is not the same as possibly passing it.
  // Its first sample cannot precede the last attempt's terminal sample.
  const mayPassActivity =
    tail !== undefined && !host.fixtureWindowReached(tail.endedAtMs, E);
  const deferredFallback =
    op.cause === deferredResult &&
    canContinueAfterThrow &&
    mayPassActivity &&
    (!storage || projection === 'blocked');
  let unpublishedReason = 'not_published';
  if (tail) {
    const deferredNatural =
      op.cause === deferredResult &&
      hasNaturalSelection &&
      mayPassActivity &&
      projection !== 'eligible';
    const continued =
      naturalSelection !== 'unavailable' || canContinueAfterThrow;
    const afterActivity = continued && mayPassActivity;
    const canProject = afterActivity && projection === 'eligible';
    const canReturnToService = afterActivity && projection !== 'blocked';
    const boundActivity = host.fixtureBoundActivityFailurePossible(
      op.cause,
      tail.endedAtMs,
      ce,
      R,
      D,
    );
    const { cause: boundWindowCause, inner } = windowFailures.at(-1);
    const verdict = verdicts.at(-1);
    const returnBeforeVerdict =
      tail.w[0] === 1 && boundWindowCause === null && verdict === null;
    const caseProtocolPossible =
      op.cause === 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED' &&
      caseProtocolRefused !== false;
    const preValidationRefusal =
      returnBeforeVerdict &&
      (boundActivity ||
        op.cause === 'ANALYSIS_RESULT_LIMIT' ||
        (mayPassActivity &&
          (caseProtocolPossible || op.cause === 'ANALYSIS_SCHEMA_INVALID')));
    // A verified throw's label (or a receipt/forced-close refusal) is not
    // a later Host time check, even when the printable codes are identical.
    const attemptFailure =
      !published &&
      !continued &&
      op.cause === tail.firstFailure &&
      (op.cause === boundWindowCause ||
        preValidationRefusal ||
        verdict?.outcome === 'fatal');
    const activityFailure =
      !published &&
      ((continued && boundActivity) ||
        (canReturnToService &&
          op.cause === 'B09_ANALYSIS_AUTH_EXPIRED' &&
          ce >= D));
    // The producer observes actual refusals; the reader only proves phase
    // compatibility. Projection refusal is not evidence of a transaction.
    const caseProtocolFailure =
      !published && afterActivity && caseProtocolPossible;
    // Private evidence/parse facts can make a bound initial verdict partial.
    // That possible route does not establish that a projection, return to
    // Service, or transaction actually ran.
    const unprovedInitialPartialPossible =
      afterActivity &&
      storage &&
      repairEvidence &&
      selection === 'initial' &&
      projection === 'partial_unproven' &&
      verdict?.outcome === 'accepted';
    const projectionFailure =
      !published &&
      (canProject || unprovedInitialPartialPossible) &&
      op.cause === 'ANALYSIS_RESULT_INVALID' &&
      (!writing || projectionRefused === true);
    // Require Service's separate observation after the actual hand-back and
    // its own first activity check; the projection marker cannot stand in.
    const sourceRecheckFailure =
      !published &&
      (canProject || unprovedInitialPartialPossible) &&
      (op.cause === 'ANALYSIS_INPUT_CHANGED' || op.cause === 'PAPER_DELETED') &&
      (!writing || sourceRecheckRefusal === op.cause);
    // Without a live writer observation the file can only establish the
    // compatibility of this cause, not which refusal or cleanup occurred.
    const writerRefusal =
      !published &&
      (canProject || unprovedInitialPartialPossible) &&
      op.cause === 'ANALYSIS_RESULT_INVALID' &&
      (!writing ||
        (projectionRefused !== true &&
          !sourceRecheckRefusal &&
          caseProtocolRefused !== true &&
          (writerResultRefusal === 'reread_refused' ||
            (storage &&
              canContinueAfterThrow &&
              writerResultRefusal === 'write_refused'))));
    const transactionFailure =
      !published &&
      op.cause === 'STORAGE_TRANSACTION_FAILED' &&
      (canProject || unprovedInitialPartialPossible) &&
      // Only the writer knows the phase or the original pre-commit SQLite
      // write fault. Unconfirmed cleanup cannot erase that fault, and does
      // not imply a rollback. The file reader only checks compatibility.
      (!writing ||
        ((writerTransactionFailure === 'begin_failed' ||
          writerTransactionFailure === 'rolled_back' ||
          writerTransactionFailure === 'ended_during_write' ||
          (writerNativeWriteFailure === true &&
            writerTransactionCleanup === 'unconfirmed')) &&
          projectionRefused !== true &&
          !sourceRecheckRefusal &&
          caseProtocolRefused !== true));
    const publishedTailFailure =
      published &&
      canContinueAfterThrow &&
      canProject &&
      op.cause === tail.firstFailure;
    const reportsNoSelection = op.cause === 'ANALYSIS_NO_ACCEPTED_ITEMS';
    if (naturalSelection === 'none' || reportsNoSelection) {
      if (
        published ||
        naturalSelection !== 'none' ||
        (!(reportsNoSelection && afterActivity) &&
          !activityFailure &&
          !caseProtocolFailure)
      )
        fail('B09_EVAL_LEDGER_INVALID');
    } else if (
      !deferredNatural &&
      !deferredFallback &&
      !naturalMaterial &&
      !attemptFailure &&
      !activityFailure &&
      !caseProtocolFailure &&
      !publishedTailFailure &&
      !projectionFailure &&
      !writerRefusal &&
      !sourceRecheckFailure &&
      !transactionFailure
    )
      fail('B09_EVAL_LEDGER_INVALID');

    // Reuse the admitted stage facts after resolving the window's winner.
    // A candidate or an inner label alone cannot assign the failure owner.
    const modelRefused = attemptFailure && inner;
    const hostRefused =
      (attemptFailure && !inner) ||
      activityFailure ||
      caseProtocolFailure ||
      projectionFailure ||
      writerRefusal ||
      sourceRecheckFailure ||
      transactionFailure ||
      (naturalSelection === 'none' && reportsNoSelection && afterActivity);
    if (modelRefused !== hostRefused)
      unpublishedReason = modelRefused ? 'model_failed' : 'host_rejected';
  } else if (
    !emptyCauses.includes(op.cause) ||
    // A missing-price decision may be in time even when the case ends late.
    (op.cause === 'ANALYSIS_PRICE_UNKNOWN'
      ? config.pricing || H >= E
      : !host.fixtureBoundActivityFailurePossible(op.cause, H, ce, R, D))
  )
    fail('B09_EVAL_TIME_INVALID');
  else unpublishedReason = 'host_rejected';
  let publishedSelection, publishedStatus;
  if (published) {
    const raw = artifact(c.resultRef);
    let result;
    try {
      result = JSON.parse(raw.toString('utf8'));
    } catch {
      fail('B09_EVAL_RESULT_INVALID');
    }
    const selection = result?.projection?.selectionReason;
    const selected = selection === 'repair_accepted' ? 1 : 0,
      receipt = notices[selected];
    if (
      (naturalMaterial
        ? selection !== naturalSelection ||
          !host.isFixtureNaturalProjection(l, selection)
        : selection !== 'fallback_previous' ||
          !firstSelectable ||
          !host.isFixturePartialFallback(l) ||
          op.cause !== tail.firstFailure) ||
      !host.validateFixtureResultStructure(result, storage) ||
      result.scope !== analysisScope ||
      !raw.equals(Buffer.from(JSON.stringify(result) + '\n', 'utf8')) ||
      !same(result.attemptLedger, l) ||
      !same(result.validationReport, verdicts[selected]) ||
      !same(
        [
          result.context.selectedBlockCount,
          result.context.indexTotal,
          result.context.truncated,
        ],
        op.contextShape,
      ) ||
      !receipt ||
      !host.fixtureModelConfigMatches(result.modelRef, config) ||
      result.modelRef.responseId !== (receipt.responseId ?? null) ||
      result.modelRef.responseModel !== (receipt.responseModel ?? null) ||
      time(result.createdAt) > ce
    )
      fail('B09_EVAL_RESULT_INVALID');
    // Bound quotes belong to the original parse, even for a repaired
    // target. Refute an impossible *base* prompt before checking the
    // separate first-candidate feedback. This also applies to a single attempt.
    const contextFacts = host.fixtureResultContextEvidence(result);
    if (
      !host.fixtureBasePromptSizeIsPossible(
        promptPrefix,
        bind,
        analysisScope,
        op.contextShape,
        contextFacts,
      )
    )
      fail('B09_EVAL_USAGE_INVALID');
    if (l.attempts.length === 2) {
      const before = verdicts[0];
      let protectedEncoding = host.fixtureProtectedEncoding(before, result);
      if (protectedEncoding === null) fail('B09_EVAL_RESULT_INVALID');
      // The actual feedback carrier is bound earlier. If the ingress caps
      // alone leave a wide numeric domain, its raw size may close that domain.
      if (protectedEncoding.confidence === 'present') {
        protectedEncoding = host.fixtureProtectedEncoding(before, result, {
          prefix: promptPrefix,
          shape: op.contextShape,
          rawBytes: op.repairPrompt[0],
          bodyBytes: op.repairPrompt[1],
          facts: contextFacts,
        });
        if (protectedEncoding === null) fail('B09_EVAL_USAGE_INVALID');
      }
      if (
        !host.fixtureRepairPromptSizeIsPossible(
          promptPrefix,
          before,
          op.contextShape,
          op.repairPrompt,
          protectedEncoding,
          contextFacts,
        )
      )
        fail('B09_EVAL_USAGE_INVALID');
    }
    if (naturalMaterial) {
      const first = verdicts[0];
      const codes = [
        ...new Set(
          verdicts.flatMap((v) => host.validationReportFailureCodes(v)),
        ),
      ].slice(0, 32);
      const actual = result.failureCodes;
      if (selection === 'repair_accepted') {
        if (!same(codes, actual)) fail('B09_EVAL_RESULT_INVALID');
      } else {
        const expected =
          policy.maxAttempts > 1 && host.validationReportAllowsRepair(first);
        const reason = actual.at(-1);
        if (
          !same(expected ? actual.slice(0, -1) : actual, codes) ||
          (expected &&
            !(
              reason === 'repair_not_started_budget_insufficient' ||
              (reason === 'repair_not_started_feasibility_unproven' &&
                !host.fixtureRepairHardStop(policy, l.attempts[0].knownUsage))
            ))
        )
          fail('B09_EVAL_RESULT_INVALID');
      }
    }
    publishedSelection = selection;
    publishedStatus = result.status;
    const comparison = json(artifact(c.comparisonRef, 8192));
    if (
      !same(
        comparison,
        compareAnalysisAnnotation(
          result,
          first.expected,
          analysisScope === 'overview' ? undefined : analysisScope,
        ),
      )
    )
      fail('B09_EVAL_RESULT_INVALID');
    const readback =
      c.readbackRef === null ? null : json(artifact(c.readbackRef, 8192));
    if (
      !same(c.steps, partialSteps(comparison, readback)) ||
      (c.readbackRef !== null &&
        (!comparison.passed ||
          !isW2PartialReadback(readback, {
            result,
            caseStartedAtMs: cs,
            caseEndedAtMs: ce,
            firstAttemptStartedAtMs: l.attempts[0].startedAtMs,
            lastAttemptEndedAtMs: tail.endedAtMs,
            deadlineAtMs: E,
            storage,
          })))
    )
      fail('B09_EVAL_READBACK_FAILED');
  }
  if (consumed.size !== Object.keys(r.files).length)
    fail('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
  if (!published) {
    const steps = unpublishedSteps(unpublishedReason);
    // Preflight fills only the writer's new in-memory root. The reader
    // independently requires the exact same summary of the bound stages.
    if (writing) c.steps = steps;
    else if (!same(c.steps, steps)) fail();
  }
  return {
    ledgerVersion: 3,
    reportVersion: 3,
    failureReadable: true,
    contractAdmission: false,
    providerLiveAdmission: false,
    cause: op.cause,
    ...(deferredFallback ? { deferredSelection: 'fallback_previous' } : {}),
    knownSubtotal: l.totals.knownSubtotal,
    reservations: l.totals.reservations,
    ...(published
      ? {
          ...(publishedStatus === 'partial'
            ? { partialPublished: true }
            : { completedProjectionReadable: true }),
          selection: publishedSelection,
        }
      : {}),
    readbackRef: c.readbackRef,
  };
}

export async function writeW2FailureEvaluation({
  root,
  output,
  report,
  save,
  dataset,
  sourceFingerprint,
  buildReceiptSha256,
  auth,
  latest,
  reports,
  traces,
  item,
  caseStart,
  budgetAtMs,
  endedAtMs,
  resultFailure,
  caseProtocolRefused = false,
  writerResultRefusal = null,
  sourceRecheckRefusal = null,
  writerTransactionFailure = null,
  writerNativeWriteFailure = false,
  writerTransactionCleanup = null,
  published,
  storage = false,
}) {
  const fixture = latest?.fixture;
  if (!fixture) fail('B09_EVAL_W2_TERMINAL_NOT_READY');
  const l = validateFixtureAttemptLedger(fixture.ledger),
    prefix = 'cases/' + item.id;
  if (
    l.attempts.length !== traces.length ||
    l.attempts.length !== fixture.windows.length ||
    (!l.attempts.length && !emptyCauses.includes(resultFailure))
  )
    fail('B09_EVAL_W2_TERMINAL_NOT_READY');
  const bind = l.identity.documentBinding;
  const ledgerRef = save(prefix + '/attempt-ledger.json', l);
  const attemptRefs = l.attempts.map((a, i) => {
    const trace = traces[i],
      z = a.w[0],
      window = fixture.windows[i],
      q = prefix + '/attempts/' + a.attemptIndex;
    if (
      trace.attemptId !== a.attemptId ||
      trace.grantId !== a.grantId ||
      trace.modelInvoked !== (z !== 0) ||
      (z === 0 &&
        (window.events.length ||
          window.phases.length ||
          window.noticeText !== null))
    )
      fail('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
    const artifact = (name, body) => report.files[save(q + '/' + name, body)];
    const eventsDigest = window.events.length
      ? artifact('events.json', window.events)
      : null;
    const phaseDigest = window.phases.length
      ? artifact('phase-diagnostics.json', window.phases)
      : null;
    const noticeDigest =
      window.noticeText !== null
        ? artifact('model-receipt.json', window.noticeText)
        : null;
    if (z === 2)
      artifact('attempt-diagnostics.json', {
        innerFailure: window.innerFailure,
      });
    if (a.receiptDigest !== null) {
      const receipt = latest.receipts.find((v) => v.attemptId === a.attemptId);
      if (!receipt || receipt.sha256 !== a.receiptDigest)
        fail('B09_EVAL_ARTIFACT_REQUIRED');
      artifact('domain-model-receipt.json', receipt.text);
    }
    if (a.validationReportDigest !== null) {
      const verdict = reports.get(a.attemptId);
      if (!verdict) fail('B09_EVAL_ARTIFACT_REQUIRED');
      artifact('validation-report.json', verdict);
    }
    return {
      attemptId: a.attemptId,
      attemptIndex: a.attemptIndex,
      grantId: a.grantId,
      close: fixture.closes[i],
      eventsDigest,
      phaseDigest,
      noticeDigest,
      receiptDigest: a.receiptDigest,
    };
  });
  save(prefix + '/operation.json', {
    scope: 'contract_fixture',
    lifecycleProfile: W2_FIXTURE_PROFILE,
    caseClock: [budgetAtMs, fixture.hostStartedAtMs],
    cause: resultFailure,
    contextShape: fixture.contextShape,
    repairPrompt: fixture.repairPrompt,
    realSdkCalls: 0,
    notSdkExitOrBillingProof: true,
  });
  const resultRef = published
    ? save(prefix + '/result.json', JSON.stringify(published.result) + '\n')
    : null;
  const comparisonRef = published
    ? save(prefix + '/comparison.json', published.comparison)
    : null;
  const readbackRef = published?.readback
    ? save(prefix + '/readback.json', published.readback)
    : null;
  const { sdkVersion, ...shared } = report;
  const stop = new Date(endedAtMs).toISOString();
  const eval3 = {
    ...shared,
    schemaVersion: 3,
    kind: 'pov-analysis-evaluation-3',
    policyVersion: 'pov-analysis-attempt-policy-2',
    lifecycleProfile: W2_FIXTURE_PROFILE,
    status: 'failed',
    operationsEndedAt: stop,
    endedAt: stop,
    permissionsClosedAfterOperation: true,
    cases: [
      {
        id: item.id,
        api: auth.config.api,
        startedAt: caseStart,
        operationsEndedAt: stop,
        analysisRunId: l.parentRunId,
        documentVersionId: bind.documentVersionId,
        parseArtifactId: bind.parseArtifactId,
        pdfSha256: bind.pdfSha256,
        status: 'failed',
        credentialMode: 'memory',
        ledgerRef,
        ledgerSha256: report.files[ledgerRef],
        attemptRefs,
        usage: l.totals.complete,
        knownSubtotal: l.totals.knownSubtotal,
        reservations: l.totals.reservations,
        resultRef,
        comparisonRef,
        readbackRef,
        steps: published
          ? partialSteps(published.comparison, published.readback)
          : null,
      },
    ],
    notStartedCases: [
      {
        id: dataset.annotation.cases[1].id,
        reason: 'prior_failure',
        preparationRef: null,
      },
    ],
    totals: l.totals.complete,
    totalsKnown: l.totals.known,
    knownSubtotal: l.totals.knownSubtotal,
    reservations: l.totals.reservations,
  };
  const path = join(output, 'report.json');
  await verifyFailure(
    eval3,
    (name, max) =>
      readBoundedEvaluationFile(
        join(output, name),
        max,
        'B09_EVAL_ARTIFACT_REQUIRED',
      ),
    {
      root,
      sourceFingerprint,
      buildReceiptSha256,
      dataset,
      storage,
      caseProtocolRefused,
      projectionRefused: fixture.projectionRefused === true,
      writerResultRefusal,
      sourceRecheckRefusal,
      writerTransactionFailure,
      writerNativeWriteFailure,
      writerTransactionCleanup,
      writing: true,
    },
  );
  writeFileSync(path, bytesOf(eval3), { flag: 'wx' });
  return { report: eval3, reportPath: path };
}

export async function readW2FailureEvaluation(
  path,
  root,
  rootBytes,
  storage = false,
) {
  const report = json(rootBytes),
    base = dirname(path);
  if (
    report?.kind !== 'pov-analysis-evaluation-3' ||
    report?.lifecycleProfile !== W2_FIXTURE_PROFILE ||
    report?.status !== 'failed' ||
    report?.mock !== true ||
    report?.evidenceMode !== 'contract_fixture'
  )
    fail();
  const { receipt, sha256 } = await verifyBuildReceiptEvidence(root);
  const dataset = analysisDatasetIdentity(root);
  return verifyFailure(
    report,
    (name, max) => {
      const target = join(base, name);
      let real;
      try {
        if (lstatSync(target).isSymbolicLink()) fail('B09_EVAL_PATH_INVALID');
        real = realpathSync(target);
        if (!real.startsWith(base + sep)) fail('B09_EVAL_PATH_INVALID');
      } catch (error) {
        if (error?.code === 'B09_EVAL_PATH_INVALID') throw error;
        fail('B09_EVAL_ARTIFACT_REQUIRED');
      }
      return readBoundedEvaluationFile(real, max, 'B09_EVAL_ARTIFACT_REQUIRED');
    },
    {
      root,
      sourceFingerprint: receipt.source.fingerprint,
      buildReceiptSha256: sha256,
      dataset,
      storage,
    },
  );
}
