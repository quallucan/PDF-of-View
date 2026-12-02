import { readFileSync, lstatSync, realpathSync } from 'node:fs';
import { join, resolve, dirname, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { types as nodeTypes } from 'node:util';
import {
  readBoundedEvaluationFile,
  validateEvaluationReportStorage,
} from './analysis/evaluation-report-contract.mjs';
import { isLegacyAnalysisEvidenceTrace } from './analysis/collect-analysis-evidence.mjs';
import {
  sourceFingerprint,
  shaFile,
  portablePath,
  projectRoot,
} from './runtime-common.mjs';
import { verifyBuildReceipt } from './build-provenance.mjs';
import { validateModelConfig } from '../packages/contracts/src/model-security.mjs';
import {
  analysisEvalError,
  analysisDatasetIdentity,
  validateAnalysisAuthorization,
  compareAnalysisAnnotation,
} from './b09-analysis-check.mjs';
const fail = (code) => {
    throw analysisEvalError(code);
  },
  sha = (b) => createHash('sha256').update(b).digest('hex'),
  plain = (v) => v && typeof v === 'object' && !Array.isArray(v),
  hex = (v) => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v),
  time = (s) => {
    const n = Date.parse(s);
    return typeof s === 'string' &&
      Number.isFinite(n) &&
      new Date(n).toISOString() === s
      ? n
      : NaN;
  },
  tools = [
    'get_paper_metadata',
    'list_sections',
    'read_evidence_blocks',
    'search_paper_text',
    'submit_analysis',
  ];
export function validateAnalysisEvaluationReport(report, context) {
  // Version 2 storage is an explicit, non-admission operation. The formal CLI
  // supplies no storage scope and remains fail-closed until full v2 admission.
  if (!plain(report) || nodeTypes.isProxy(report))
    fail('B09_EVAL_REPORT_INVALID');
  const version = Object.getOwnPropertyDescriptor(report, 'schemaVersion');
  if (!version || !Object.hasOwn(version, 'value'))
    fail('B09_EVAL_REPORT_INVALID');
  if (version.value === 2) {
    if (context?.scope !== 'storage') fail('B09_EVAL_REPORT_INVALID');
    return validateEvaluationReportStorage(report, context);
  }
  const allowed = [
    'schemaVersion',
    'kind',
    'generator',
    'mock',
    'status',
    'sourceFingerprint',
    'buildReceiptSha256',
    'sdkVersion',
    'runtime',
    'authorizationRef',
    'authorizationSha256',
    'dataset',
    'startedAt',
    'operationsEndedAt',
    'endedAt',
    'cases',
    'totals',
    'totalsKnown',
    'permissionsClosedAfterOperation',
    'files',
  ];
  const invalid = () => fail('B09_EVAL_REPORT_INVALID');
  if (
    !plain(report) ||
    Object.keys(report).some((k) => !allowed.includes(k)) ||
    report.schemaVersion !== 1 ||
    report.kind !== 'pov-b09-analysis-evaluation-v1' ||
    report.generator !== 'tools/b09-analysis-check.mjs' ||
    report.mock !== false ||
    report.status !== 'passed' ||
    report.authorizationRef !== 'authorization.json' ||
    !hex(report.authorizationSha256) ||
    !plain(report.files) ||
    Object.keys(report.files).length > 1024 ||
    Object.entries(report.files).some(([f, h]) => !portablePath(f) || !hex(h))
  )
    return invalid();
  if (report.sourceFingerprint !== context.sourceFingerprint)
    fail('B09_EVAL_SOURCE_MISMATCH');
  if (
    report.buildReceiptSha256 !== context.buildReceiptSha256 ||
    report.sdkVersion !== '1.4.0' ||
    report.runtime?.nodeVersion !== 'v24.22.2' ||
    report.runtime?.sha256 !== context.nodeSha256
  )
    fail('B09_EVAL_BUILD_RUNTIME_MISMATCH');
  if (
    report.dataset?.sha256 !== context.datasetSha256 ||
    report.dataset?.id !== 'b09-synthetic-annotations-v2' ||
    report.dataset?.caseCount !== 2 ||
    report.dataset?.scientificHumanReview !== false ||
    report.dataset?.license !== 'MIT'
  )
    fail('B09_EVAL_DATASET_INVALID');
  const start = time(report.startedAt),
    stop = time(report.operationsEndedAt),
    end = time(report.endedAt),
    auth = validateAnalysisAuthorization(context.authorization, {
      now: start,
      sourceFingerprint: context.sourceFingerprint,
      datasetSha256: context.datasetSha256,
    });
  if (
    !Number.isFinite(start) ||
    !Number.isFinite(stop) ||
    !Number.isFinite(end) ||
    stop < start ||
    end < stop ||
    stop >= Date.parse(auth.expiresAt) ||
    stop - start > auth.limits.timeoutMs ||
    report.permissionsClosedAfterOperation !== true
  )
    fail('B09_EVAL_TIME_INVALID');
  if (
    !Array.isArray(report.cases) ||
    report.cases.length !== 2 ||
    new Set(report.cases.map((c) => c.id)).size !== 2
  )
    return invalid();
  let previous = start,
    requests = 0,
    tokens = 0,
    costUsd = 0;
  for (const c of report.cases) {
    const prefix = 'cases/' + c.id;
    if (
      !['conference-review', 'letter-experiment'].includes(c.id) ||
      c.api !== auth.config.api ||
      !['completed', 'partial'].includes(c.status) ||
      c.credentialMode !== 'system' ||
      c.keyPreserved !== true ||
      c.independentReadback !== true ||
      c.comparisonPassed !== true ||
      !hex(c.pdfSha256) ||
      typeof c.analysisRunId !== 'string'
    )
      return invalid();
    const cs = time(c.startedAt),
      ce = time(c.operationsEndedAt);
    if (
      !Number.isFinite(cs) ||
      !Number.isFinite(ce) ||
      cs < previous ||
      ce < cs ||
      ce > stop
    )
      fail('B09_EVAL_TIME_INVALID');
    previous = ce;
    for (const [key, file] of Object.entries({
      resultRef: 'result.json',
      comparisonRef: 'comparison.json',
      receiptsRef: 'receipts.json',
      eventsRef: 'events.json',
      readbackRef: 'readback.json',
    }))
      if (
        c[key] !== prefix + '/' + file ||
        !Object.hasOwn(report.files, c[key])
      )
        return invalid();
    const u = c.usage;
    if (
      !plain(u) ||
      !Number.isSafeInteger(u.requests) ||
      u.requests < 1 ||
      u.requests > 4 ||
      !Number.isSafeInteger(u.tokens) ||
      u.tokens < 1 ||
      !Number.isFinite(u.costUsd) ||
      u.costUsd < 0
    )
      return invalid();
    requests += u.requests;
    tokens += u.tokens;
    costUsd += u.costUsd;
  }
  if (
    requests > auth.limits.maxRequests ||
    tokens > auth.limits.maxTotalTokens ||
    costUsd > auth.limits.maxCostUsd ||
    report.totals?.requests !== requests ||
    report.totals?.tokens !== tokens ||
    !Number.isFinite(report.totals?.costUsd) ||
    Math.abs(report.totals?.costUsd - costUsd) > 1e-12 ||
    report.totalsKnown !== true
  )
    fail('B09_EVAL_BUDGET_INVALID');
  return {
    status: 'passed',
    sourceFingerprint: report.sourceFingerprint,
    cases: 2,
    modelRequests: requests,
    totalTokens: tokens,
    estimatedCostUsd: costUsd,
    scientificHumanReview: false,
    scope:
      'B09_annotated_synthetic_real_endpoint_evaluation_not_B13_scientific_quality',
    doesNotAuthenticateReviewerOrGrantPermission: true,
  };
}
export async function verifyAnalysisEvidence(
  reportPath,
  { root = projectRoot, scope = 'provider_live', fixtureStorage = false } = {},
) {
  if (
    !['provider_live', 'contract_fixture'].includes(scope) ||
    (fixtureStorage !== false &&
      (fixtureStorage !== true || scope !== 'contract_fixture'))
  )
    fail('B09_EVAL_SCOPE_INVALID');
  if (!reportPath) fail('B09_EVAL_REPORT_REQUIRED');
  let path, rootBytes;
  try {
    path = realpathSync(resolve(reportPath));
    if (!lstatSync(path).isFile()) fail('B09_EVAL_REPORT_INVALID');
    rootBytes = readBoundedEvaluationFile(
      path,
      4 * 1024 * 1024,
      'B09_EVAL_REPORT_INVALID',
    );
  } catch {
    fail('B09_EVAL_REPORT_REQUIRED');
  }
  const base = dirname(path),
    report = JSON.parse(rootBytes.toString('utf8'));
  if (fixtureStorage && report?.schemaVersion !== 3)
    fail('B09_EVAL_SCOPE_INVALID');
  // Clock diagnostics are not ledger/report admission evidence in either
  // scope. Do not read their declared materials as an Eval2 fallback.
  if (report?.kind === 'pov-w2-clock-diagnostic-1')
    fail('B09_EVAL_W2_TERMINAL_NOT_READY');
  if (report?.schemaVersion === 3) {
    if (scope !== 'contract_fixture') fail('B09_EVAL_SCOPE_INVALID');
    const { readW2FailureEvaluation } =
      await import('./analysis/w2-failure-evidence.mjs');
    const failureReadback = await readW2FailureEvaluation(
      path,
      root,
      rootBytes,
      fixtureStorage,
    );
    throw Object.assign(analysisEvalError('B09_EVAL_CASE_INCOMPLETE'), {
      failureReadback,
    });
  }
  // A legal stored v2 report is not yet evidence of the complete admission
  // chain. Do not read its declared artifacts or authorization as live proof.
  if (report?.schemaVersion === 2) {
    if (scope === 'contract_fixture') {
      const { verifyContractAnalysisEvidence } =
        await import('./analysis/verify-contract-evaluation.mjs');
      return verifyContractAnalysisEvidence(path, root, report);
    }
    fail('B09_EVAL_V2_ADMISSION_NOT_IMPLEMENTED');
  }
  if (scope !== 'provider_live') fail('B09_EVAL_SCOPE_INVALID');
  const artifact = (file) => {
    if (!portablePath(file)) fail('B09_EVAL_PATH_INVALID');
    const candidate = join(base, file);
    if (lstatSync(candidate).isSymbolicLink()) fail('B09_EVAL_PATH_INVALID');
    const real = realpathSync(candidate);
    if (!real.startsWith(base + sep)) fail('B09_EVAL_PATH_INVALID');
    if (lstatSync(real).size > 16 * 1024 * 1024) fail('B09_EVAL_FILE_LIMIT');
    return readFileSync(real);
  };
  if (!plain(report.files)) fail('B09_EVAL_REPORT_INVALID');
  for (const [f, h] of Object.entries(report.files))
    if (sha(artifact(f)) !== h) fail('B09_EVAL_REPORT_HASH_MISMATCH');
  const rawAuthorization = artifact('authorization.json');
  if (sha(rawAuthorization) !== report.authorizationSha256)
    fail('B09_EVAL_REPORT_HASH_MISMATCH');
  const authorization = JSON.parse(rawAuthorization),
    dataset = analysisDatasetIdentity(root),
    build = await verifyBuildReceipt(root),
    source = await sourceFingerprint(root),
    context = {
      authorization,
      sourceFingerprint: source.fingerprint,
      buildReceiptSha256: await shaFile(
        join(root, 'services/host/dist/build-manifest.json'),
      ),
      datasetSha256: dataset.sha256,
      nodeSha256:
        '1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9',
    };
  const accepted = validateAnalysisEvaluationReport(report, context);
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
  const { validateAnalysisResultStructure } = await import(
    pathToFileURL(join(root, 'services/host/dist/analysis/validator.js'))
  );
  const { analysisCanonical } = await import(
    pathToFileURL(join(root, 'services/host/dist/analysis/context-builder.js'))
  );
  const normalizedConfig = validateModelConfig(authorization.config),
    receiptConfigSha256 = sha(JSON.stringify(normalizedConfig)),
    resultConfigSha256 = sha(analysisCanonical(normalizedConfig));
  for (const c of report.cases) {
    const result = JSON.parse(artifact(c.resultRef)),
      comparison = JSON.parse(artifact(c.comparisonRef)),
      receipts = JSON.parse(artifact(c.receiptsRef)),
      events = JSON.parse(artifact(c.eventsRef)),
      readback = JSON.parse(artifact(c.readbackRef)),
      item = dataset.annotation.cases.find((v) => v.id === c.id);
    if (
      !validateAnalysisResultStructure(result, 1) ||
      result.analysisRunId !== c.analysisRunId ||
      result.documentVersionId !== c.documentVersionId ||
      result.parseArtifactId !== c.parseArtifactId ||
      result.pdfSha256 !== dataset.manifest.files[c.id + '.pdf'].sha256 ||
      result.pdfSha256 !== c.pdfSha256 ||
      result.modelRef.provider !== authorization.config.provider ||
      result.modelRef.model !== authorization.config.model ||
      result.modelRef.api !== authorization.config.api ||
      result.modelRef.configSha256 !== resultConfigSha256 ||
      result.status !== c.status
    )
      fail('B09_EVAL_RESULT_INVALID');
    const expected = compareAnalysisAnnotation(result, item.expected);
    if (
      !expected.passed ||
      JSON.stringify(expected) !== JSON.stringify(comparison)
    )
      fail('B09_EVAL_COMPARISON_INVALID');
    if (
      readback.analysisRunId !== result.analysisRunId ||
      readback.resultSha256 !== sha(JSON.stringify(result)) ||
      readback.integrity !== 'ok' ||
      readback.foreignKeyViolations !== 0 ||
      readback.allAI !== true ||
      readback.revisionCount !== 7
    )
      fail('B09_EVAL_READBACK_INVALID');
    if (
      !Array.isArray(receipts) ||
      receipts.length !== 1 ||
      !Array.isArray(events) ||
      events.length !== 1
    )
      fail('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
    let requests = 0,
      tokens = 0,
      cost = 0;
    for (let i = 0; i < receipts.length; i++) {
      const r = receipts[i],
        trace = events[i];
      if (
        !plain(r.usage) ||
        !['input', 'output', 'cacheRead', 'cacheWrite', 'totalTokens'].every(
          (k) => Number.isSafeInteger(r.usage[k]) && r.usage[k] >= 0,
        )
      )
        fail('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
      if (
        r.status !== 'completed' ||
        r.settled !== true ||
        r.finishReason !== 'stop' ||
        r.sdkVersion !== '1.4.0' ||
        r.api !== authorization.config.api ||
        r.provider !== authorization.config.provider ||
        r.model !== authorization.config.model ||
        r.configSha256 !== receiptConfigSha256 ||
        r.workerExited !== true ||
        !Number.isSafeInteger(r.workerPid) ||
        r.workerPid < 1 ||
        r.toolCalls < 1 ||
        r.sessionStored !== false ||
        r.contextFileCount !== 0 ||
        r.extensionCount !== 0 ||
        JSON.stringify(r.activeTools) !== JSON.stringify(tools) ||
        !r.usage ||
        !Number.isSafeInteger(r.modelRequests) ||
        r.modelRequests < 1 ||
        r.modelRequests > 4 ||
        !Number.isFinite(r.estimatedCostUsd) ||
        r.estimatedCostUsd < 0 ||
        !Number.isSafeInteger(r.usage.totalTokens) ||
        r.usage.totalTokens < 1 ||
        r.usage.output > authorization.limits.maxOutputTokens * r.modelRequests
      )
        fail('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
      if (!isLegacyAnalysisEvidenceTrace(trace))
        fail('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
      requests += r.modelRequests;
      tokens += r.usage.totalTokens;
      cost += r.estimatedCostUsd;
    }
    if (
      requests !== c.usage.requests ||
      tokens !== c.usage.tokens ||
      Math.abs(cost - c.usage.costUsd) > 1e-12 ||
      result.usage.requests !== requests ||
      result.usage.tokens !== tokens ||
      !Number.isFinite(result.usage.costUsd) ||
      Math.abs(result.usage.costUsd - cost) > 1e-12 ||
      result.usage.usageKnown !== true
    )
      fail('B09_EVAL_USAGE_INVALID');
  }
  return accepted;
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  verifyAnalysisEvidence(process.env.POV_B09_ANALYSIS_REPORT)
    .then((x) => console.log(JSON.stringify(x)))
    .catch((e) => {
      console.error(
        typeof e?.code === 'string' ? e.code : 'B09_EVAL_REPORT_INVALID',
      );
      process.exitCode = 2;
    });
