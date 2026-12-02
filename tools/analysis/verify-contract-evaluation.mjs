// Copyright (c) 2026 quallucan
// Real file admission for the explicitly synthetic model boundary. NOT a live
// SDK/OS/billing attestation and never a Harness/provider-live pass.
import { lstatSync, readFileSync, realpathSync } from 'node:fs';
import { join, dirname, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { sourceFingerprint, portablePath } from '../runtime-common.mjs';
import { verifyBuildReceiptEvidence } from '../build-provenance.mjs';
import {
  preflightEvaluationReport,
  readBoundedEvaluationFile,
  validateEvaluationReportStorage,
} from './evaluation-report-contract.mjs';
import { isSuccessfulFixtureAttempt } from './collect-analysis-evidence.mjs';
import {
  CONTRACT_FIXTURE_BATCH_MS,
  isSuccessfulContractReadback,
} from './contract-readback.mjs';
import { SYNTHETIC_DIRECT_SUBMIT_FINAL_PROFILE } from '../../packages/contracts/src/analysis-contract.mjs';
import {
  analysisContractDigest,
  readAnalysisAttemptLedger,
} from '../../packages/contracts/src/analysis-attempt-ledger.mjs';
import {
  validateModelConfig,
  validateAnalysisBudget,
  normalizeModelUsage,
  matchesConfiguredModelEstimate,
} from '../../packages/contracts/src/model-security.mjs';
import {
  analysisDatasetIdentity,
  compareAnalysisAnnotation,
} from '../b09-analysis-check.mjs';
const fail = (code) => {
  throw Object.assign(new Error(code), { code });
};
const sha = (b) => createHash('sha256').update(b).digest('hex');
const equal = (a, b) =>
  analysisContractDigest(a, 49152) === analysisContractDigest(b, 49152);
const maxArtifactBytes = 16 * 1024 * 1024;
const maxLedgerBytes = 8192;
export async function verifyContractAnalysisEvidence(path, root, report) {
  if (report?.evidenceMode !== 'contract_fixture' || report.mock !== true)
    fail('B09_EVAL_SCOPE_INVALID');
  const base = dirname(path),
    r = preflightEvaluationReport(report);
  const ledgerRefs = new Set(r.cases.map((c) => c.ledgerRef));
  const artifact = (file) => {
    if (!portablePath(file)) fail('B09_EVAL_PATH_INVALID');
    if (!Object.hasOwn(r.files, file)) fail('B09_EVAL_ARTIFACT_REQUIRED');
    const target = join(base, file);
    let real;
    try {
      if (lstatSync(target).isSymbolicLink()) fail('B09_EVAL_PATH_INVALID');
      real = realpathSync(target);
      if (!real.startsWith(base + sep)) fail('B09_EVAL_PATH_INVALID');
      const stat = lstatSync(real);
      if (!stat.isFile() || stat.size > maxArtifactBytes)
        fail('B09_EVAL_PATH_INVALID');
    } catch {
      fail('B09_EVAL_ARTIFACT_REQUIRED');
    }
    const isLedger = ledgerRefs.has(file);
    const bytes = readBoundedEvaluationFile(
      real,
      isLedger ? maxLedgerBytes : maxArtifactBytes,
      isLedger ? 'B09_EVAL_LEDGER_INVALID' : 'B09_EVAL_ARTIFACT_REQUIRED',
    );
    if (sha(bytes) !== r.files[file]) fail('B09_EVAL_REPORT_HASH_MISMATCH');
    return bytes;
  };
  const declaredFiles = Object.keys(r.files);
  for (const f of declaredFiles) artifact(f);
  const json = (file) => JSON.parse(artifact(file).toString('utf8'));
  const { receipt: build, sha256: buildReceiptSha256 } =
      await verifyBuildReceiptEvidence(root),
    source = await sourceFingerprint(root),
    dataset = analysisDatasetIdentity(root);
  const context = {
    sourceFingerprint: source.fingerprint,
    buildReceiptSha256,
    datasetSha256: dataset.sha256,
    nodeSha256:
      '1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9',
    ledgerFiles: Object.fromEntries(
      r.cases.map((c) => [c.ledgerRef, artifact(c.ledgerRef).toString('utf8')]),
    ),
  };
  validateEvaluationReportStorage(r, context);
  if (
    r.status !== 'passed' ||
    r.notStartedCases.length ||
    r.cases.length !== 2 ||
    r.permissionsClosedAfterOperation !== true ||
    !r.totalsKnown
  )
    fail('B09_EVAL_CASE_INCOMPLETE');
  // The report validator matched attemptRefs to the actual Ledger. No listed
  // attempt artifact may claim a different slot, including an index alias.
  const owners = new Set(
    r.cases.flatMap((c) =>
      c.attemptRefs.map((ref) => `cases/${c.id}/attempts/${ref.attemptIndex}`),
    ),
  );
  for (const file of declaredFiles) {
    const parts = file.split('/');
    if (
      parts[0]?.toLowerCase() !== 'cases' ||
      parts[2]?.toLowerCase() !== 'attempts'
    )
      continue;
    const name = parts[4]?.toLowerCase();
    if (
      !owners.has(parts.slice(0, 4).join('/')) ||
      parts.length !== 5 ||
      ((name === 'model-receipt.json' ||
        name === 'domain-model-receipt.json') &&
        parts[4] !== name)
    )
      fail('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
  }
  if (
    sha(artifact('dataset/annotations.json')) !==
      dataset.manifest.annotationsSha256 ||
    sha(artifact('dataset/source-manifest.json')) !==
      sha(
        readFileSync(
          join(root, 'tests/fixtures/analysis/source-manifest.json'),
        ),
      )
  )
    fail('B09_EVAL_DATASET_INVALID');
  const a = json(r.authorizationRef);
  if (
    a.kind !== 'pov-contract-fixture-input-1' ||
    a.scope !== 'contract_fixture' ||
    a.notUserD2OrSdkAuthority !== true ||
    a.limits?.maxRequests !== 8 ||
    a.limits?.maxTotalTokens !== 65536 ||
    a.limits?.maxToolCalls !== 32 ||
    a.limits?.maxOutputTokens !== 2048 ||
    a.limits?.maxCostUsd !== 0.1 ||
    !Number.isSafeInteger(a.deadlineAtMs) ||
    a.startedAt !== r.startedAt ||
    a.deadlineAtMs <= Date.parse(r.startedAt) ||
    a.deadlineAtMs - Date.parse(r.startedAt) > CONTRACT_FIXTURE_BATCH_MS ||
    Date.parse(r.operationsEndedAt) >= a.deadlineAtMs
  )
    fail('B09_EVAL_FIXTURE_INPUT_INVALID');
  const config = validateModelConfig(a.config),
    receiptConfigSha256 = sha(JSON.stringify(config)),
    configSha256 = analysisContractDigest(config);
  // The contract fixture always has a positive shared money cap.
  if (!config.pricing) fail('B09_EVAL_USAGE_INVALID');
  const { validateAnalysisResultStructure } = await import(
    pathToFileURL(join(root, 'services/host/dist/analysis/validator.js')).href
  );
  const { snapshotFixtureModelReceipt } = await import(
    pathToFileURL(join(root, 'services/host/dist/analysis/attempt-ledger.js'))
      .href
  );
  const {
    snapshotValidationReport,
    validationReportAllowsRepair,
    validationReportFailureCodes,
    validationReportMatchesAttempt,
    repairReportsPreserveLayout,
    sameCandidateVerdict,
  } = await import(
    pathToFileURL(
      join(root, 'services/host/dist/analysis/validation-report.js'),
    ).href
  );
  const { analysisStableId, loadAnalysisHarness } = await import(
    pathToFileURL(join(root, 'services/host/dist/analysis/context-builder.js'))
      .href
  );
  const { checkFixtureRepairReservationLowerBound } = await import(
    pathToFileURL(join(root, 'services/host/dist/analysis/repair-feedback.js'))
      .href
  );
  const harness = loadAnalysisHarness(2);
  let attempts = 0,
    requests = 0,
    tokens = 0,
    tools = 0,
    cost = 0;
  for (const c of r.cases) {
    const l = readAnalysisAttemptLedger(
        artifact(c.ledgerRef).toString('utf8'),
      ).ledger,
      policy = validateAnalysisBudget(json('cases/' + c.id + '/budget.json')),
      firstStarted = l.attempts[0]?.startedAtMs;
    // Case budget accrues before the first attempt. Its start therefore puts
    // an upper bound on the latest possible case deadline, not a new grant.
    if (
      !equal(l, json(c.resultRef).attemptLedger) ||
      l.identity.configSha256 !== configSha256 ||
      l.identity.harnessSha256 !== harness.sha256 ||
      l.identity.candidateSchemaSha256 !==
        analysisContractDigest(harness.candidateSchema, 49152) ||
      l.identity.budgetSha256 !== analysisContractDigest(policy) ||
      policy.maxRequests > 4 ||
      policy.maxAttempts !== 2 ||
      policy.maxToolCalls > Math.min(16, 32 - tools) ||
      policy.maxOutputTokens !== 2048 ||
      policy.maxTotalTokens > 65536 - tokens ||
      policy.maxRequests > 8 - requests ||
      !Number.isFinite(policy.maxCostUsd) ||
      policy.maxCostUsd <= 0 ||
      policy.maxCostUsd > 0.1 - cost ||
      policy.timeoutMs > 45000 ||
      !Number.isSafeInteger(firstStarted) ||
      l.deadlineAtMs >
        Math.min(a.deadlineAtMs, firstStarted + policy.timeoutMs) ||
      c.api !== config.api ||
      c.credentialMode !== 'memory' ||
      c.keyPreserved !== true
    )
      fail('B09_EVAL_LEDGER_INVALID');
    const result = json(c.resultRef),
      comparison = json(c.comparisonRef),
      readback = json(c.readbackRef),
      receipts = json(c.receiptsRef),
      events = json(c.eventsRef),
      item = dataset.annotation.cases.find((v) => v.id === c.id);
    if (
      !validateAnalysisResultStructure(result, 2) ||
      result.scope !== 'overview' ||
      result.analysisRunId !== c.analysisRunId ||
      result.documentVersionId !== c.documentVersionId ||
      result.parseArtifactId !== c.parseArtifactId ||
      result.pdfSha256 !== c.pdfSha256 ||
      result.pdfSha256 !== dataset.manifest.files[c.id + '.pdf'].sha256 ||
      result.status !== c.status ||
      result.modelRef.provider !== config.provider ||
      result.modelRef.model !== config.model ||
      result.modelRef.api !== config.api ||
      result.modelRef.configSha256 !== configSha256 ||
      result.harnessSha256 !== harness.sha256 ||
      result.schemaSha256 !== harness.schemaSha256 ||
      result.validationReport.truncated ||
      result.contractRef.lifecycleProfileVersion !==
        SYNTHETIC_DIRECT_SUBMIT_FINAL_PROFILE.version
    )
      fail('B09_EVAL_RESULT_INVALID');
    const expected = compareAnalysisAnnotation(result, item.expected);
    if (
      !expected.passed ||
      JSON.stringify(expected) !== JSON.stringify(comparison)
    )
      fail('B09_EVAL_COMPARISON_INVALID');
    if (
      !isSuccessfulContractReadback(readback, {
        analysisRunId: result.analysisRunId,
        resultSha256: sha(JSON.stringify(result)),
        lastAttemptEndedAtMs: l.attempts.at(-1)?.endedAtMs,
        deadlineAtMs: Math.min(l.deadlineAtMs, a.deadlineAtMs),
      }) ||
      readback.passed !== true ||
      readback.completedAtMs > Date.parse(c.operationsEndedAt)
    )
      fail('B09_EVAL_READBACK_INVALID');
    const operation = json('cases/' + c.id + '/operation.json'),
      windows = operation?.fixtureEventWindows;
    if (
      operation?.scope !== 'contract_fixture' ||
      operation.realSdkCalls !== 0 ||
      operation.notSdkExitOrBillingProof !== true ||
      operation.fixtureEventWindowVersion !== 1 ||
      operation.protocolFailure !== null ||
      !Array.isArray(operation.eventsAfterReceiptAttempts) ||
      operation.eventsAfterReceiptAttempts.length !== 0 ||
      !Array.isArray(operation.unexpectedReceiptAttempts) ||
      operation.unexpectedReceiptAttempts.length !== 0 ||
      !Array.isArray(operation.incompleteEventTraces) ||
      operation.incompleteEventTraces.length !== 0 ||
      !Array.isArray(windows) ||
      windows.length !== l.attempts.length ||
      !Array.isArray(receipts) ||
      !Array.isArray(events) ||
      receipts.length !== l.attempts.length ||
      events.length !== l.attempts.length ||
      l.attempts.length < 1 ||
      l.attempts.length > 2
    )
      fail('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
    if (
      operation.cause !== null ||
      operation.resultFailure !== null ||
      operation.readbackFailure !== null ||
      operation.validationFailure !== null ||
      !Array.isArray(operation.notReachedValidationAttempts) ||
      operation.notReachedValidationAttempts.length !== 0 ||
      !Array.isArray(operation.truncatedAttempts) ||
      operation.truncatedAttempts.length !== 0
    )
      fail('B09_EVAL_CASE_INCOMPLETE');
    let caseRequests = 0,
      caseTokens = 0,
      caseTools = 0,
      caseCost = 0,
      firstReport = null;
    const failureCodes = new Set();
    for (const [i, record] of l.attempts.entries()) {
      if (
        i === 1 &&
        checkFixtureRepairReservationLowerBound(config, policy, {
          requests: caseRequests,
          tokens: caseTokens,
          toolCalls: caseTools,
          costUsd: caseCost,
        }) !== null
      )
        fail('B09_EVAL_USAGE_INVALID');
      const prefix = 'cases/' + c.id + '/attempts/' + (i + 1),
        rawReceipt = artifact(prefix + '/domain-model-receipt.json'),
        rawEvents = artifact(prefix + '/events.json'),
        receipt = JSON.parse(rawReceipt.toString('utf8')),
        trace = JSON.parse(rawEvents.toString('utf8')),
        window = windows[i],
        eventsDigest = c.attemptRefs[i].eventsDigest;
      if (
        !window ||
        Object.keys(window).sort().join(',') !==
          'attemptId,complete,eventAfterReceipt,eventsDigest' ||
        window.attemptId !== record.attemptId ||
        window.eventsDigest !== eventsDigest ||
        window.complete !== true ||
        window.eventAfterReceipt !== false ||
        rawReceipt.length > 24576 ||
        sha(rawReceipt) !== record.receiptDigest ||
        sha(rawEvents) !== eventsDigest ||
        !equal(receipt, receipts[i]) ||
        !equal(trace, events[i]) ||
        record.attemptId !==
          analysisStableId('pov-attempt-1', l.parentRunId + ':' + (i + 1)) ||
        record.grantId !==
          analysisStableId(
            'pov-attempt-grant-1',
            l.parentRunId + ':' + (i + 1),
          ) ||
        record.execution !== 'completed' ||
        record.settlement !== 'known' ||
        record.endedAtMs >= l.deadlineAtMs ||
        record.startedAtMs >= l.deadlineAtMs
      )
        fail('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
      try {
        const canonicalReceipt = Buffer.from(
          snapshotFixtureModelReceipt(receipt),
          'utf8',
        );
        if (!rawReceipt.equals(canonicalReceipt))
          fail('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
      } catch {
        fail('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
      }
      // Diagnostics are optional and never authorize settlement. If included
      // in the report, they must be the same safe bytes as the Host receipt.
      const diagnostic = prefix + '/model-receipt.json';
      if (
        Object.hasOwn(r.files, diagnostic) &&
        !artifact(diagnostic).equals(rawReceipt)
      )
        fail('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
      const usage = normalizeModelUsage(receipt.usage);
      if (
        !usage ||
        receipt.status !== 'completed' ||
        receipt.settled !== true ||
        receipt.finishReason !== 'stop' ||
        receipt.workerExited !== true ||
        receipt.api !== config.api ||
        receipt.provider !== config.provider ||
        receipt.model !== config.model ||
        receipt.configSha256 !== receiptConfigSha256 ||
        !Number.isSafeInteger(receipt.modelRequests) ||
        receipt.modelRequests < 1 ||
        receipt.modelRequests > policy.maxRequests - caseRequests ||
        !Number.isSafeInteger(receipt.toolCalls) ||
        receipt.toolCalls < 1 ||
        receipt.toolCalls > policy.maxToolCalls - caseTools ||
        usage.output > policy.maxOutputTokens * receipt.modelRequests ||
        usage.totalTokens > policy.maxTotalTokens - caseTokens ||
        !Number.isFinite(receipt.estimatedCostUsd) ||
        receipt.estimatedCostUsd < 0 ||
        receipt.priceSource !== 'user-provided' ||
        !matchesConfiguredModelEstimate(
          usage,
          config.pricing,
          receipt.estimatedCostUsd,
          receipt.modelRequests,
        ) ||
        receipt.estimatedCostUsd > policy.maxCostUsd - caseCost ||
        !equal(record.knownUsage, {
          requests: receipt.modelRequests,
          toolCalls: receipt.toolCalls,
          tokens: usage.totalTokens,
          costUsd: receipt.estimatedCostUsd,
        })
      )
        fail('B09_EVAL_USAGE_INVALID');
      if (!isSuccessfulFixtureAttempt(trace, receipt))
        fail('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
      if (
        record.attemptId === result.projection.attemptId &&
        (result.modelRef.responseId !== (receipt.responseId ?? null) ||
          result.modelRef.responseModel !== (receipt.responseModel ?? null))
      )
        fail('B09_EVAL_RESULT_INVALID');
      if (record.validationReportDigest === null)
        fail('B09_EVAL_RESULT_INVALID');
      const reportInput = json(prefix + '/validation-report.json');
      let report;
      try {
        // The old fixture profile is already bound for this file. Its
        // unselected repair report must also be producible by that profile.
        report = snapshotValidationReport(reportInput, 'ordinary');
      } catch {
        fail('B09_EVAL_RESULT_INVALID');
      }
      if (
        !validationReportMatchesAttempt(report, record) ||
        !equal(report.documentBinding, l.identity.documentBinding) ||
        report.scope !== result.scope ||
        report.rulesSha256 !== l.identity.rulesSha256 ||
        report.truncated ||
        (l.attempts.length === 2 &&
          (i === 0
            ? !validationReportAllowsRepair(report)
            : !repairReportsPreserveLayout(firstReport, report) ||
              firstReport.acceptedItems.some(
                (slot) => !report.acceptedItems.includes(slot),
              ) ||
              (firstReport.candidateDigest === report.candidateDigest &&
                !sameCandidateVerdict(firstReport, report))))
      )
        fail('B09_EVAL_RESULT_INVALID');
      if (i === 0) firstReport = report;
      for (const code of validationReportFailureCodes(report))
        failureCodes.add(code);
      caseRequests += receipt.modelRequests;
      caseTokens += usage.totalTokens;
      caseTools += receipt.toolCalls;
      caseCost += receipt.estimatedCostUsd;
    }
    const reportedFailures = [...failureCodes].slice(0, 32);
    const codes = result.failureCodes;
    // This file has the policy an independently read Run does not. If
    // there was some budget left, the omitted feedback could have prevented
    // the reservation check itself, so do not guess the exact reason.
    const expectedNonStart =
        l.attempts.length === 1 &&
        policy.maxAttempts > 1 &&
        validationReportAllowsRepair(firstReport),
      exhausted =
        caseRequests >= policy.maxRequests ||
        caseTools >= policy.maxToolCalls ||
        caseTokens >= policy.maxTotalTokens ||
        caseCost >= policy.maxCostUsd,
      nonStart = codes[reportedFailures.length];
    if (
      !reportedFailures.every((code, i) => codes[i] === code) ||
      (l.attempts.length > 1 && codes.length !== reportedFailures.length) ||
      (expectedNonStart &&
        nonStart !== 'repair_not_started_budget_insufficient' &&
        (exhausted || nonStart !== 'repair_not_started_feasibility_unproven'))
    )
      fail('B09_EVAL_RESULT_INVALID');
    if (
      !equal(c.usage, {
        requests: caseRequests,
        toolCalls: caseTools,
        tokens: caseTokens,
        costUsd: caseCost,
      })
    )
      fail('B09_EVAL_USAGE_INVALID');
    attempts += l.attempts.length;
    requests += caseRequests;
    tokens += caseTokens;
    tools += caseTools;
    cost += caseCost;
  }
  if (
    requests > 8 ||
    tokens > 65536 ||
    tools > 32 ||
    cost > 0.1 ||
    !equal(r.totals, { requests, toolCalls: tools, tokens, costUsd: cost }) ||
    build.source.fingerprint !== source.fingerprint
  )
    fail('B09_EVAL_BUDGET_INVALID');
  return {
    status: 'contract_verified',
    verifiedScope: 'contract_fixture',
    contractAdmission: true,
    providerLiveAdmission: false,
    sdkOrOsExitOrBillingVerified: false,
    harnessPassed: false,
    cases: 2,
    attempts,
    modelRequests: requests,
    totalTokens: tokens,
    estimatedCostUsd: cost,
    scientificHumanReview: false,
  };
}
