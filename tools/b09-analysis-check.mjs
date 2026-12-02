// Copyright (c) 2026 quallucan
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  existsSync,
  lstatSync,
  realpathSync,
} from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { types as nodeTypes } from 'node:util';
import { spawnSync } from 'node:child_process';
import {
  projectRoot,
  sourceFingerprint,
  shaFile,
  filesBelow,
  portablePath,
} from './runtime-common.mjs';
import { verifyBuildReceipt } from './build-provenance.mjs';
import {
  validateModelConfig,
  validateAnalysisBudget,
  normalizeProviderError,
  normalizeModelOutputLimitDiagnostic,
  normalizeModelBudgetDiagnostic,
  normalizeModelPhaseDiagnostic,
} from '../packages/contracts/src/model-security.mjs';
import {
  diagnoseClassificationReasons,
  saveClassificationReasonDiagnostic,
} from './b09-classification-diagnostics.mjs';
import {
  collectAnalysisAttempts,
  analysisCaseBudget,
  ANALYSIS_FAILURE_SAMPLE_MAX_EVENTS,
  isLegacyAnalysisEvidenceTrace,
  projectAnalysisEvidenceEvent,
} from './analysis/collect-analysis-evidence.mjs';
import { domainReceiptEvidenceOption } from './analysis/domain-receipt-evidence.mjs';
export { diagnoseClassificationReasons, saveClassificationReasonDiagnostic };
export const analysisEvalError = (code) =>
  Object.assign(new Error(code), { code });
const fail = (code) => {
    throw analysisEvalError(code);
  },
  sha = (b) => createHash('sha256').update(b).digest('hex'),
  plain = (v) =>
    v &&
    typeof v === 'object' &&
    !Array.isArray(v) &&
    [Object.prototype, null].includes(Object.getPrototypeOf(v)),
  hex = (v) => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
// Reference-only representation policy. Do not normalize a model's condition or
// use this matcher instead of Host evidence/numeric validation. Snapshot data
// descriptors before reading results, so accessors/proxies cannot supply policy.
function referenceNumber(expected) {
  const invalid = () => fail('B09_EVAL_DATASET_INVALID'),
    record = (value) => {
      if (
        !value ||
        typeof value !== 'object' ||
        nodeTypes.isProxy(value) ||
        Array.isArray(value) ||
        ![Object.prototype, null].includes(Object.getPrototypeOf(value))
      )
        invalid();
      return value;
    },
    text = (value, max) =>
      typeof value === 'string' &&
      value.length > 0 &&
      value.length <= max * 2 &&
      value.trim().length > 0 &&
      [...value].length <= max;
  record(expected);
  const entry = Object.getOwnPropertyDescriptor(expected, 'number');
  if (!entry || !entry.enumerable || !Object.hasOwn(entry, 'value')) invalid();
  const value = record(entry.value),
    fields = Object.getOwnPropertyDescriptors(value),
    keys = Reflect.ownKeys(fields);
  if (
    keys.length < 3 ||
    keys.length > 4 ||
    keys.some(
      (k) =>
        typeof k !== 'string' ||
        !['rawText', 'unit', 'condition', 'conditionForms'].includes(k) ||
        !fields[k].enumerable ||
        !Object.hasOwn(fields[k], 'value'),
    ) ||
    ['rawText', 'unit', 'condition'].some((k) => !Object.hasOwn(fields, k))
  )
    invalid();
  const rawText = fields.rawText.value,
    unit = fields.unit.value,
    condition = fields.condition.value;
  if (
    !text(rawText, 128) ||
    (unit !== null && !text(unit, 128)) ||
    (condition !== null && !text(condition, 512))
  )
    invalid();
  let forms = [condition];
  if (Object.hasOwn(fields, 'conditionForms')) {
    const list = fields.conditionForms.value;
    if (
      condition === null ||
      !list ||
      typeof list !== 'object' ||
      nodeTypes.isProxy(list) ||
      !Array.isArray(list) ||
      Object.getPrototypeOf(list) !== Array.prototype
    )
      invalid();
    const length = Object.getOwnPropertyDescriptor(list, 'length')?.value;
    if (!Number.isSafeInteger(length) || length < 1 || length > 2) invalid();
    const entries = Object.getOwnPropertyDescriptors(list),
      ownKeys = Reflect.ownKeys(entries);
    if (
      ownKeys.length !== length + 1 ||
      ownKeys.some(
        (k) => !['length', '0', ...(length === 2 ? ['1'] : [])].includes(k),
      )
    )
      invalid();
    forms = [];
    for (let i = 0; i < length; i++) {
      const d = entries[String(i)];
      if (
        !d ||
        !d.enumerable ||
        !Object.hasOwn(d, 'value') ||
        !text(d.value, 512)
      )
        invalid();
      forms.push(d.value);
    }
    if (forms[0] !== condition || new Set(forms).size !== forms.length)
      invalid();
  }
  return Object.freeze({
    rawText,
    unit,
    condition,
    forms: Object.freeze(forms),
  });
}
export function analysisDatasetIdentity(root = projectRoot) {
  const dir = join(root, 'tests/fixtures/analysis'),
    annotationBytes = readFileSync(join(dir, 'annotations.json')),
    manifestBytes = readFileSync(join(dir, 'source-manifest.json')),
    annotation = JSON.parse(annotationBytes),
    manifest = JSON.parse(manifestBytes);
  if (
    annotation.schemaVersion !== 1 ||
    manifest.schemaVersion !== 1 ||
    annotation.id !== 'b09-synthetic-annotations-v2' ||
    manifest.id !== 'b09-synthetic-annotations-v2' ||
    manifest.annotationsSha256 !== sha(annotationBytes) ||
    manifest.selfAuthoredSynthetic !== true ||
    manifest.scientificHumanReview !== false ||
    manifest.license !== 'MIT'
  )
    fail('B09_EVAL_DATASET_INVALID');
  for (const [file, v] of Object.entries(manifest.files)) {
    if (
      !['conference-review.pdf', 'letter-experiment.pdf'].includes(file) ||
      !hex(v.sha256) ||
      sha(readFileSync(join(dir, file))) !== v.sha256
    )
      fail('B09_EVAL_DATASET_INVALID');
  }
  if (
    Object.keys(manifest.files).length !== 2 ||
    !Array.isArray(annotation.cases) ||
    annotation.cases.length !== 2
  )
    fail('B09_EVAL_DATASET_INVALID');
  for (const item of annotation.cases) referenceNumber(item?.expected);
  return {
    annotation,
    manifest,
    sha256: sha(Buffer.concat([annotationBytes, manifestBytes])),
  };
}
export function validateAnalysisAuthorization(
  value,
  { now = Date.now(), sourceFingerprint: source, datasetSha256 } = {},
) {
  if (
    !plain(value) ||
    Object.keys(value).some(
      (k) =>
        ![
          'schemaVersion',
          'round',
          'approved',
          'notBefore',
          'expiresAt',
          'sourceFingerprint',
          'datasetSha256',
          'config',
          'credentialMode',
          'confirmations',
          'limits',
          'stopOnFirstError',
        ].includes(k),
    ) ||
    value.schemaVersion !== 1 ||
    value.round !== 'B09' ||
    value.approved !== true
  )
    fail('B09_ANALYSIS_AUTH_REQUIRED');
  const start = Date.parse(value.notBefore),
    end = Date.parse(value.expiresAt);
  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    end <= start ||
    end - start > 1800000 ||
    now < start ||
    now >= end
  )
    fail('B09_ANALYSIS_AUTH_EXPIRED');
  if (
    value.sourceFingerprint !== source ||
    value.datasetSha256 !== datasetSha256
  )
    fail('B09_ANALYSIS_AUTH_TARGET_MISMATCH');
  if (
    value.credentialMode !== 'system' ||
    value.stopOnFirstError !== true ||
    !plain(value.confirmations) ||
    Object.keys(value.confirmations).sort().join(',') !==
      'allowExternalSyntheticContent,allowProviderCalls,allowSystemAvailabilityProbe,allowSystemCredentialRead,preserveExistingKey' ||
    Object.values(value.confirmations).some((v) => v !== true)
  )
    fail('B09_ANALYSIS_AUTH_REQUIRED');
  const config = validateModelConfig(value.config);
  if (!config.pricing) fail('B09_ANALYSIS_PRICE_REQUIRED');
  const limits = value.limits;
  if (
    !plain(limits) ||
    Object.keys(limits).sort().join(',') !==
      'maxCostUsd,maxOutputTokens,maxRequests,maxTotalTokens,timeoutMs'
  )
    fail('B09_ANALYSIS_BUDGET_INVALID');
  for (const [k, max] of [
    ['maxRequests', 8],
    ['maxOutputTokens', 2048],
    ['maxTotalTokens', 65536],
    ['timeoutMs', 60000],
  ])
    if (!Number.isSafeInteger(limits[k]) || limits[k] < 1 || limits[k] > max)
      fail('B09_ANALYSIS_BUDGET_INVALID');
  if (
    !Number.isFinite(limits.maxCostUsd) ||
    limits.maxCostUsd <= 0 ||
    limits.maxCostUsd > 0.1
  )
    fail('B09_ANALYSIS_BUDGET_INVALID');
  return { ...value, config };
}
export function compareAnalysisAnnotation(result, expected, fixtureDetail) {
  const n = referenceNumber(expected),
    codes = [],
    sections = new Map((result.sections ?? []).map((s) => [s.kind, s]));
  for (const kind of [
    'metadata',
    'background',
    'methods',
    'results',
    'limitations',
    'D0',
    'D1',
  ])
    if (
      (fixtureDetail === undefined || fixtureDetail === kind) &&
      !sections.has(kind)
    )
      codes.push('EXPECTED_SECTION_' + kind.toUpperCase());
  if (
    (fixtureDetail === undefined || fixtureDetail === 'D0') &&
    !sections
      .get('D0')
      ?.claims.some((c) => c.state === expected.dataStatementState)
  )
    codes.push('EXPECTED_D0_STATE');
  if (
    (fixtureDetail === undefined || fixtureDetail === 'D1') &&
    !sections
      .get('D1')
      ?.claims.some((c) =>
        c.numbers?.some(
          (x) =>
            x.rawText === n.rawText &&
            x.unit === n.unit &&
            n.forms.includes(x.condition),
        ),
      )
  )
    codes.push('EXPECTED_REPORTED_NUMBER');
  // Explicit Result3 uses the same current-Run provenance, not legacy label credit.
  const modern = result.schemaVersion === 2 || result.schemaVersion === 3;
  const report = modern ? result.validationReport : null;
  const accepted = new Set(report?.acceptedItems ?? []);
  const isCurrentLabel = (label, dimension) => {
    if (!modern) return true; // legacy comparisons have no v2 slot identity
    const slot = label.provenance?.originalSlot;
    return (
      label.sourceRef === result.analysisRunId &&
      typeof slot === 'string' &&
      /^l(?:0|[1-9][0-9]*)$/.test(slot) &&
      accepted.has(slot) &&
      report?.layout?.labelDimensions?.[Number(slot.slice(1))] === dimension
    );
  };
  for (const dimension of [
    'venueType',
    'articleForm',
    'researchTypes',
    'disciplines',
    'topics',
  ])
    for (const value of expected[dimension])
      if (
        !result.classification?.[dimension]?.candidates.some(
          (c) =>
            c.source === 'model' &&
            c.normalizedValue === value &&
            isCurrentLabel(c, dimension),
        )
      )
        codes.push('EXPECTED_CLASSIFICATION_' + dimension.toUpperCase());
  const claims = (result.sections ?? []).flatMap((s) => s.claims),
    citedClaims = claims.filter((c) => c.evidence?.length).length;
  if (citedClaims === 0) codes.push('NO_CITED_CLAIMS');
  if (
    result.validation?.semantic !== 'not_manually_verified' ||
    result.validation?.modelConfidenceIsCorrectness !== false
  )
    codes.push('SEMANTIC_REVIEW_MISREPRESENTED');
  return {
    passed: codes.length === 0,
    codes,
    citedClaims,
    claimCount: claims.length,
    scientificHumanReview: false,
    modelConfidenceUsedAsCorrectness: false,
  };
}
const readbackCode =
  "const fs=require('fs'),p=require('path'),c=require('crypto'),{DatabaseSync}=require('node:sqlite');const d=new DatabaseSync(p.join(process.argv[1],'library.sqlite'),{readOnly:true,allowExtension:false});try{const row=d.prepare('SELECT body FROM analysis_runs WHERE id=?').get(process.argv[2]);if(!row)throw Error('RUN_NOT_FOUND');const v=JSON.parse(row.body),revisions=v.sections.map(s=>d.prepare('SELECT source,body FROM card_revisions WHERE id=? AND card_id=?').get(s.revisionId,s.cardId));console.log(JSON.stringify({analysisRunId:v.analysisRunId,status:v.status,resultSha256:c.createHash('sha256').update(row.body).digest('hex'),revisionCount:revisions.length,allAI:revisions.every(r=>r&&r.source==='ai'),integrity:d.prepare('PRAGMA integrity_check').get().integrity_check,foreignKeyViolations:d.prepare('PRAGMA foreign_key_check').all().length}));}finally{d.close();}";
// Failed operations preserve only fixed codes, numeric observations and event
// shapes. Never include a prompt, content delta, raw error/stack/path or Key.
function capturePhaseTrace(values) {
  const phases = [],
    last = new Map();
  let phasesRejected = 0,
    phasesTruncated = false;
  let count;
  try {
    if (!Array.isArray(values))
      return { phases, phasesRejected: 1, phasesTruncated };
    count = Object.getOwnPropertyDescriptor(values, 'length')?.value;
    if (!Number.isSafeInteger(count) || count < 0)
      return { phases, phasesRejected: 1, phasesTruncated };
  } catch {
    return { phases, phasesRejected: 1, phasesTruncated };
  }
  phasesTruncated = count > 128;
  for (let i = 0; i < Math.min(count, 128); i++) {
    let event = null;
    try {
      event = normalizeModelPhaseDiagnostic(
        Object.getOwnPropertyDescriptor(values, String(i))?.value,
      );
    } catch {}
    const previous = event && last.get(event.origin);
    if (
      !event ||
      (previous &&
        (event.sequence <= previous.sequence ||
          event.elapsedMs < previous.elapsedMs))
    ) {
      phasesRejected++;
      continue;
    }
    phases.push(event);
    last.set(event.origin, event);
    phasesTruncated ||= event.phase === 'trace-truncated';
  }
  return { phases, phasesRejected, phasesTruncated };
}
/** @param {unknown} error @param {any[]} [events] @param {unknown[]} [phases] */
export function captureModelFailureDiagnostic(
  error,
  events = [],
  phases = undefined,
) {
  const own = (name) =>
    error && typeof error === 'object' && !nodeTypes.isProxy(error)
      ? Object.getOwnPropertyDescriptor(error, name)?.value
      : undefined;
  const count =
    Array.isArray(events) && !nodeTypes.isProxy(events) ? events.length : 0;
  const safe = [];
  for (
    let i = 0;
    i < Math.min(count, ANALYSIS_FAILURE_SAMPLE_MAX_EVENTS);
    i++
  ) {
    const e = projectAnalysisEvidenceEvent(
      Object.getOwnPropertyDescriptor(events, String(i))?.value,
    );
    if (e) safe.push(e);
  }
  return {
    kind: 'pov-model-failure-diagnostic-v1',
    code: normalizeProviderError({ code: own('code') }).code,
    workerExited: own('workerExited') === true,
    diagnostic: normalizeModelOutputLimitDiagnostic(own('diagnostic')),
    ...(own('budgetDiagnostic') === undefined
      ? {}
      : {
          budgetDiagnostic: normalizeModelBudgetDiagnostic(
            own('budgetDiagnostic'),
            normalizeProviderError({ code: own('code') }).code,
          ),
        }),
    eventCount: count,
    eventsTruncated: count > ANALYSIS_FAILURE_SAMPLE_MAX_EVENTS,
    events: safe,
    notSuccessfulAnalysisOrFinancialReceipt: true,
    ...(phases === undefined ? {} : capturePhaseTrace(phases)),
  };
}

/** Explicit offline model-boundary fixture; never the provider-live CLI. */
export async function runContractAnalysisEvaluation(options) {
  const { collectContractAnalysisEvaluation } =
    await import('./analysis/collect-contract-evaluation.mjs');
  return collectContractAnalysisEvaluation(options);
}

/** @param {any} models @param {any} options */
export function createAnalysisAttemptCollector(models, options) {
  // Inspect the new Host-only option before spreading can invoke its getters.
  const domain = domainReceiptEvidenceOption(options);
  return collectAnalysisAttempts(models, {
    ...options,
    ...(domain === null ? {} : { domainEvidence: domain }),
    captureFailure: captureModelFailureDiagnostic,
    capturePhases: capturePhaseTrace,
  });
}
// Exceptions are data, not a reason to invoke accessors/proxy traps or log a
// provider message, stack, path or credential. Keep the existing bounded codes.
function evaluationFailureCode(error, fallback = 'B09_EVAL_FAILED') {
  if (error && typeof error === 'object' && !nodeTypes.isProxy(error)) {
    const descriptor = Object.getOwnPropertyDescriptor(error, 'code');
    const code =
      descriptor && Object.hasOwn(descriptor, 'value')
        ? descriptor.value
        : undefined;
    if (typeof code === 'string' && /^[A-Z0-9_]{1,128}$/.test(code))
      return code;
  }
  return fallback;
}
async function closeAnalysisResource(resource, report) {
  try {
    await resource.close();
  } catch (error) {
    report.permissionsClosedAfterOperation = false;
    throw analysisEvalError(
      evaluationFailureCode(error, 'B09_EVAL_RESOURCE_CLEANUP_FAILED'),
    );
  }
}
const productionIO = Object.freeze({
  readFileSync,
  writeFileSync,
  mkdirSync,
  existsSync,
  sourceFingerprint,
  analysisDatasetIdentity,
  validateAnalysisAuthorization,
  verifyBuildReceipt,
  shaFile,
  filesBelow,
  compareAnalysisAnnotation,
  spawnSync,
  process,
  loadModule: (specifier) => import(specifier),
});
/**
 * The CLI always uses productionIO. An explicitly injected unit I/O boundary
 * executes this SAME complete function but irreversibly marks its report mock;
 * the formal provider-live verifier rejects it. This is not v2 fixture admission.
 * @param {{authorizationPath?: string, output?: string, root?: string}} [options]
 * @param {any} [unitIO]
 */
export async function runAnalysisEvaluation(
  { authorizationPath, output, root = projectRoot } = {},
  unitIO = undefined,
) {
  const {
    readFileSync,
    writeFileSync,
    mkdirSync,
    existsSync,
    sourceFingerprint,
    analysisDatasetIdentity,
    validateAnalysisAuthorization,
    verifyBuildReceipt,
    shaFile,
    filesBelow,
    compareAnalysisAnnotation,
    spawnSync,
    process,
    loadModule,
  } = unitIO === undefined ? productionIO : { ...productionIO, ...unitIO };
  if (!authorizationPath) fail('B09_ANALYSIS_AUTH_REQUIRED');
  if (!output || existsSync(resolve(output)))
    fail('B09_EVAL_FRESH_OUTPUT_REQUIRED');
  const raw = readFileSync(resolve(authorizationPath));
  if (raw.length > 32768) fail('B09_ANALYSIS_AUTH_REQUIRED');
  const source = await sourceFingerprint(root),
    dataset = analysisDatasetIdentity(root),
    authorization = validateAnalysisAuthorization(JSON.parse(raw), {
      sourceFingerprint: source.fingerprint,
      datasetSha256: dataset.sha256,
    });
  const build = await verifyBuildReceipt(root),
    buildReceiptSha256 = await shaFile(
      join(root, 'services/host/dist/build-manifest.json'),
    ),
    nodeSha256 = await shaFile(process.execPath);
  if (
    process.version !== 'v24.22.2' ||
    nodeSha256 !==
      '1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9'
  )
    fail('B09_EVAL_VERIFIED_NODE_REQUIRED');
  output = resolve(output);
  mkdirSync(output, { recursive: true });
  const save = (file, value) => {
    if (!portablePath(file)) fail('B09_EVAL_PATH_INVALID');
    const path = join(output, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(
      path,
      typeof value === 'string' || value instanceof Uint8Array
        ? value
        : JSON.stringify(value, null, 2) + '\n',
      { flag: 'wx' },
    );
  };
  save('authorization.json', raw);
  save(
    'dataset/annotations.json',
    readFileSync(join(root, 'tests/fixtures/analysis/annotations.json')),
  );
  save(
    'dataset/source-manifest.json',
    readFileSync(join(root, 'tests/fixtures/analysis/source-manifest.json')),
  );
  const startedAt = new Date().toISOString(),
    deadlineAtMs = Math.min(
      Date.parse(authorization.expiresAt),
      Date.now() + authorization.limits.timeoutMs,
    ),
    controller = new AbortController(),
    timer = setTimeout(
      () => controller.abort(),
      Math.max(1, deadlineAtMs - Date.now()),
    ),
    active = () => {
      if (controller.signal.aborted || Date.now() >= deadlineAtMs)
        fail('B09_ANALYSIS_AUTH_EXPIRED');
    };
  const report = {
    schemaVersion: 1,
    kind: 'pov-b09-analysis-evaluation-v1',
    generator: 'tools/b09-analysis-check.mjs',
    mock: unitIO !== undefined,
    status: 'failed',
    sourceFingerprint: source.fingerprint,
    buildReceiptSha256,
    sdkVersion: '1.4.0',
    runtime: { nodeVersion: process.version, sha256: nodeSha256 },
    authorizationRef: 'authorization.json',
    authorizationSha256: sha(raw),
    dataset: {
      id: dataset.annotation.id,
      sha256: dataset.sha256,
      caseCount: 2,
      license: 'MIT',
      scientificHumanReview: false,
    },
    startedAt,
    operationsEndedAt: null,
    endedAt: null,
    cases: [],
    totals: { requests: 0, tokens: 0, costUsd: 0 },
    permissionsClosedAfterOperation: true,
    totalsKnown: true,
    files: {},
  };
  const caseAccounting = [];
  let refreshAccounting = null;
  let failure = null,
    models,
    library;
  try {
    active();
    const { openLibrary } = await loadModule(
        pathToFileURL(join(root, 'services/host/dist/storage/database.js')),
      ),
      { ImportService } = await loadModule(
        pathToFileURL(
          join(root, 'services/host/dist/import/import-service.js'),
        ),
      ),
      { ParserService } = await loadModule(
        pathToFileURL(
          join(root, 'services/host/dist/parsing/parser-service.js'),
        ),
      ),
      { ModelService } = await loadModule(
        pathToFileURL(join(root, 'services/host/dist/models/model-service.js')),
      ),
      { AnalysisService } = await loadModule(
        pathToFileURL(join(root, 'services/host/dist/analysis/service.js')),
      ),
      { diagnoseAnalysisCandidateRules, diagnoseAnalysisCandidateNumbers } =
        await loadModule(
          pathToFileURL(join(root, 'services/host/dist/analysis/validator.js')),
        ),
      { normalizeAnalysisLabel, analysisClassificationRules } =
        await loadModule(
          pathToFileURL(
            join(root, 'services/host/dist/analysis/classification.js'),
          ),
        ),
      {
        validateAttemptAccounting,
        projectAttemptAccounting,
        attemptReceiptFingerprint,
      } = await loadModule(
        pathToFileURL(
          join(root, 'services/host/dist/analysis/attempt-ledger.js'),
        ),
      ),
      { randomUUID } = await loadModule('node:crypto');
    refreshAccounting = () => {
      const missing = caseAccounting.some(
        (c) =>
          c.collection.attemptIndex > 0 &&
          (!c.snapshot ||
            c.snapshot.records.length !== c.collection.attemptIndex),
      );
      const totals = projectAttemptAccounting(
        caseAccounting.flatMap((c) => (c.snapshot ? [c.snapshot] : [])),
      );
      report.totalsKnown = !missing && totals.known;
      report.totals = report.totalsKnown
        ? {
            requests: totals.complete.requests,
            tokens: totals.complete.tokens,
            costUsd: totals.complete.costUsd,
          }
        : { requests: null, tokens: null, costUsd: null };
      return {
        ...totals,
        known: report.totalsKnown,
        complete: report.totalsKnown ? totals.complete : null,
        reservations: missing ? null : totals.reservations,
        missingHostAccounting: missing,
      };
    };
    for (const item of dataset.annotation.cases) {
      active();
      const caseStart = new Date().toISOString(),
        prefix = 'cases/' + item.id,
        libraryRoot = join(output, 'libraries', item.id);
      library = await openLibrary(libraryRoot);
      active();
      /** @type {import('../services/host/src/import/pdf-inspect.js').PdfInspectionDiagnostic[]} */
      const importDiagnostics = [];
      let imported;
      try {
        imported = await new ImportService({
          library,
          onInspectionDiagnostic: (event) => importDiagnostics.push(event),
        }).importFile(join(root, 'tests/fixtures/analysis', item.id + '.pdf'));
      } finally {
        // Local sealing remains possible after the bounded operation stops.
        save(prefix + '/import-diagnostics.json', importDiagnostics);
      }
      active();
      if (!imported.paperId) fail('B09_EVAL_IMPORT_FAILED');
      const doc = library.listDocumentVersions(imported.paperId)[0];
      if (
        !doc ||
        doc.pdfSha256 !== dataset.manifest.files[item.id + '.pdf'].sha256
      )
        fail('B09_EVAL_IMPORT_FAILED');
      await new ParserService({ library }).parse(doc.id);
      active();
      library.transaction((w) =>
        w.putBibliographicRecord({
          id: randomUUID(),
          paperId: doc.paperId,
          documentVersionId: doc.id,
          title: null,
          authors: [],
          publicationDates: [],
          affiliations: [],
          authorAffiliationLinks: [],
          firstAffiliationId: null,
          rawLabels: [item.publisherFixture],
          fieldSources: {},
          manualRevision: false,
        }),
      );
      models = new ModelService(library);
      const collection = createAnalysisAttemptCollector(models, {
        legacyProtocol: true,
        active,
        save,
        prefix,
        inspect: diagnoseAnalysisCandidateRules,
        numeric: diagnoseAnalysisCandidateNumbers,
        normalize: normalizeAnalysisLabel,
        rules: analysisClassificationRules,
      });
      const { wrapped, receipts, traces } = collection;
      const left = {
        maxRequests: authorization.limits.maxRequests - report.totals.requests,
        maxTotalTokens:
          authorization.limits.maxTotalTokens - report.totals.tokens,
        maxCostUsd: authorization.limits.maxCostUsd - report.totals.costUsd,
      };
      if (
        left.maxRequests < 1 ||
        left.maxTotalTokens < 1 ||
        left.maxCostUsd <= 0
      )
        fail('B09_EVAL_BUDGET_EXHAUSTED');
      const caseBudget = analysisCaseBudget(authorization, left, deadlineAtMs);
      const normalizedBudget = validateAnalysisBudget(caseBudget);
      const receiptConfigSha256 = sha(
        JSON.stringify(validateModelConfig(authorization.config)),
      );
      const account = { id: item.id, prefix, collection, snapshot: null };
      caseAccounting.push(account);
      let outcome;
      let serviceThrew = false;
      try {
        outcome = await new AnalysisService(library, wrapped).run(
          {
            documentVersionId: doc.id,
            config: authorization.config,
            credentialMode: 'system',
            scope: 'overview',
            force: true,
            budget: caseBudget,
          },
          {
            signal: controller.signal,
            deadlineAtMs,
            onAttemptAccounting: (value) => {
              const snapshot = validateAttemptAccounting(value);
              const b = snapshot.binding;
              if (
                !b ||
                b.documentVersionId !== doc.id ||
                b.paperId !== doc.paperId ||
                b.pdfSha256 !== doc.pdfSha256 ||
                b.receiptConfigSha256 !== receiptConfigSha256 ||
                b.provider !== authorization.config.provider ||
                b.model !== authorization.config.model ||
                b.api !== authorization.config.api ||
                snapshot.deadlineAtMs > deadlineAtMs ||
                JSON.stringify(snapshot.policy) !==
                  JSON.stringify(
                    normalizedBudget,
                    Object.keys(normalizedBudget).sort(),
                  )
              )
                fail('B09_EVAL_RECEIPT_REQUIRED');
              account.snapshot = snapshot;
            },
          },
        );
      } catch (error) {
        serviceThrew = true;
        throw error;
      } finally {
        if (account.snapshot) {
          try {
            save(prefix + '/attempt-accounting.json', account.snapshot);
          } catch (error) {
            if (!serviceThrew) throw error;
          }
        }
      }
      active();
      const result = outcome.result,
        comparison = compareAnalysisAnnotation(result, item.expected);
      const accounting = account.snapshot;
      if (
        !accounting ||
        !accounting.totals.known ||
        !accounting.totals.complete ||
        accounting.binding.parentRunId !== result.analysisRunId ||
        accounting.binding.parseArtifactId !== result.parseArtifactId ||
        accounting.records.length !== collection.attemptIndex ||
        !receipts.length ||
        receipts.length !== collection.attemptIndex ||
        receipts.some(
          (r) =>
            r.settled !== true ||
            r.workerExited !== true ||
            !r.usage ||
            r.estimatedCostUsd === null,
        )
      )
        fail('B09_EVAL_RECEIPT_REQUIRED');
      for (const [i, r] of receipts.entries()) {
        const record = accounting.records[i];
        if (
          record.attemptIndex !== i + 1 ||
          record.settlement !== 'known' ||
          record.receiptFingerprint !== attemptReceiptFingerprint(r) ||
          record.knownUsage.requests !== r.modelRequests ||
          record.knownUsage.toolCalls !== r.toolCalls ||
          record.knownUsage.tokens !== r.usage.totalTokens ||
          record.knownUsage.costUsd !== r.estimatedCostUsd
        )
          fail('B09_EVAL_RECEIPT_REQUIRED');
      }
      const complete = accounting.totals.complete;
      const usage = {
        requests: complete.requests,
        tokens: complete.tokens,
        costUsd: complete.costUsd,
      };
      refreshAccounting();
      if (
        report.totals.requests > authorization.limits.maxRequests ||
        report.totals.tokens > authorization.limits.maxTotalTokens ||
        report.totals.costUsd > authorization.limits.maxCostUsd
      )
        fail('B09_EVAL_BUDGET_EXHAUSTED');
      const operationsEndedAt = new Date().toISOString();
      save(prefix + '/result.json', result);
      save(prefix + '/comparison.json', comparison);
      save(prefix + '/receipts.json', receipts);
      save(prefix + '/events.json', traces);
      if (
        comparison.passed &&
        (traces.length !== receipts.length ||
          collection.attemptTraces.some((trace) => trace.incomplete) ||
          !traces.every(isLegacyAnalysisEvidenceTrace))
      )
        fail('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
      // Release ownership before the single close attempt: finally must not
      // retry a failed close, but must still attempt the other owned resource.
      const closingModels = models;
      models = null;
      await closeAnalysisResource(closingModels, report);
      const closingLibrary = library;
      library = null;
      await closeAnalysisResource(closingLibrary, report);
      const child = spawnSync(
        process.execPath,
        ['-e', readbackCode, libraryRoot, result.analysisRunId],
        {
          encoding: 'utf8',
          shell: false,
          timeout: 5000,
          killSignal: 'SIGKILL',
          maxBuffer: 65536,
        },
      );
      save(prefix + '/readback.stdout', child.stdout ?? '');
      save(prefix + '/readback.stderr', child.stderr ?? '');
      if (child.status !== 0) fail('B09_EVAL_READBACK_FAILED');
      const readback = JSON.parse(child.stdout);
      if (
        readback.analysisRunId !== result.analysisRunId ||
        readback.resultSha256 !== sha(JSON.stringify(result)) ||
        readback.integrity !== 'ok' ||
        readback.foreignKeyViolations ||
        !readback.allAI ||
        readback.revisionCount !== 7
      )
        fail('B09_EVAL_READBACK_FAILED');
      save(prefix + '/readback.json', readback);
      report.cases.push({
        id: item.id,
        api: authorization.config.api,
        startedAt: caseStart,
        operationsEndedAt,
        analysisRunId: result.analysisRunId,
        documentVersionId: doc.id,
        pdfSha256: doc.pdfSha256,
        parseArtifactId: result.parseArtifactId,
        status: result.status,
        resultRef: prefix + '/result.json',
        comparisonRef: prefix + '/comparison.json',
        receiptsRef: prefix + '/receipts.json',
        eventsRef: prefix + '/events.json',
        readbackRef: prefix + '/readback.json',
        usage,
        comparisonPassed: comparison.passed,
        independentReadback: true,
        credentialMode: 'system',
        keyPreserved: true,
      });
      if (!comparison.passed) fail('B09_EVAL_ANNOTATION_MISMATCH');
    }
    report.status = 'passed';
  } catch (error) {
    // The shared terminal path owns projection and failure-file sealing too;
    // either may fail without replacing this first operation cause.
    failure = evaluationFailureCode(error);
  } finally {
    failure = await finalizeAnalysisEvaluation({
      controller,
      timer,
      models,
      library,
      report,
      output,
      save,
      refreshAccounting,
      caseAccounting,
      failure,
      filesBelow,
      shaFile,
    });
  }
  if (failure) {
    const error = analysisEvalError(failure);
    error.reportPath = join(output, 'report.json');
    throw error;
  }
  return { report, reportPath: join(output, 'report.json') };
}
/** Production teardown/sealing entry; tests inject only local resource I/O.
 * @param {{controller: AbortController, timer: ReturnType<typeof setTimeout>|undefined,
 * models: {close(): unknown}|undefined, library: {close(): unknown}|undefined,
 * report: any, output: string, save: (file: string, value: any) => void,
 * refreshAccounting?: null|(() => unknown),
 * caseAccounting?: {id: string, prefix: string, collection: {attemptIndex: number}, snapshot: unknown}[],
 * failure?: string|null, filesBelow?: (dir: string) => string[],
 * shaFile?: (file: string) => Promise<string>|string}} io
 */
export async function finalizeAnalysisEvaluation({
  controller,
  timer,
  models,
  library,
  report,
  output,
  save,
  refreshAccounting = null,
  caseAccounting = [],
  failure = null,
  filesBelow: enumerateFiles = filesBelow,
  shaFile: hashFile = shaFile,
}) {
  controller.abort();
  clearTimeout(timer);
  const operationFailure = failure;
  const latch = (error, fallback = 'B09_EVAL_FILE_INVALID') => {
    const code = evaluationFailureCode(error, fallback);
    failure ??= code;
    report.status = 'failed';
    return code;
  };
  if (failure !== null) report.status = 'failed';
  const resources = { models: 'not_owned', library: 'not_owned' };
  const priorResourceClosureUnconfirmed =
    report.permissionsClosedAfterOperation === false;
  // Independent resource attempts; no cleanup failure can suppress another.
  for (const [name, resource] of [
    ['models', models],
    ['library', library],
  ]) {
    if (!resource) continue;
    try {
      await closeAnalysisResource(resource, report);
      resources[name] = 'closed';
    } catch (error) {
      resources[name] = 'failed';
      latch(error, 'B09_EVAL_RESOURCE_CLEANUP_FAILED');
    }
  }
  // Do not backfill this from the last successful case, including on failure.
  report.operationsEndedAt = new Date().toISOString();
  let projection = null;
  let projectionAvailable = false;
  let accountingFailure = null;
  const accounting = { projection: 'not_requested', index: 'not_requested' };
  if (refreshAccounting) {
    try {
      projection = refreshAccounting();
      if (!projection || typeof projection !== 'object')
        throw analysisEvalError('B09_EVAL_FILE_INVALID');
      projectionAvailable = true;
      accounting.projection = 'available';
    } catch (error) {
      accounting.projection = 'failed';
      accountingFailure = latch(error);
      // No trusted complete projection is available. Do not certify an old
      // subtotal or invent zero; the original Host snapshots remain untouched.
      report.totalsKnown = false;
      report.totals = { requests: null, tokens: null, costUsd: null };
    }
    try {
      save('attempt-accounting-index.json', {
        schemaVersion: 1,
        kind: 'pov-analysis-attempt-accounting-index-1',
        notReportV2OrInvoice: true,
        cases: caseAccounting.map((c) => ({
          id: c.id,
          observedInvocations: c.collection.attemptIndex,
          accountingRef: c.snapshot
            ? c.prefix + '/attempt-accounting.json'
            : null,
        })),
        totals: projectionAvailable ? projection : null,
        projectionAvailable,
      });
      accounting.index = 'saved';
    } catch (error) {
      accounting.index = 'failed';
      const code = latch(error);
      accountingFailure ??= code;
    }
    if (accountingFailure !== null) {
      try {
        save('accounting-seal-failure.json', {
          code: accountingFailure,
          firstFailure: failure,
        });
      } catch (error) {
        latch(error);
      }
    }
  }
  try {
    // Finite non-content observation at this point, NOT a final receipt or a
    // claim that the subsequent index/report write/fsync has succeeded.
    save('evaluation-finalization.json', {
      schemaVersion: 1,
      kind: 'pov-analysis-evaluation-finalization-1',
      notReportV2OrFinancialReceipt: true,
      operationFailure,
      firstFailureAtSnapshot: failure,
      resources,
      priorResourceClosureUnconfirmed,
      accounting,
      snapshotBeforeFileIndexAndReport: true,
      reportSaveOutcomeNotObserved: true,
    });
  } catch (error) {
    latch(error);
  }
  let failureSaveAttempted = false;
  const saveFailure = () => {
    if (failure === null || failureSaveAttempted) return false;
    failureSaveAttempted = true;
    try {
      save('failure.json', { code: failure, totalsKnown: report.totalsKnown });
      return true;
    } catch (error) {
      latch(error);
      return false;
    }
  };
  saveFailure();
  const seen = new Set();
  const indexFile = async (file) => {
    if (file === 'report.json') return;
    if (!portablePath(file) || seen.has(file)) {
      latch(analysisEvalError('B09_EVAL_FILE_INVALID'));
      return;
    }
    seen.add(file);
    try {
      const digest = await hashFile(join(output, file));
      if (!hex(digest)) throw analysisEvalError('B09_EVAL_FILE_INVALID');
      report.files[file] = digest;
    } catch (error) {
      latch(error);
    }
  };
  try {
    const files = enumerateFiles(output);
    if (!Array.isArray(files) || files.length > 1024)
      throw analysisEvalError('B09_EVAL_FILE_INVALID');
    for (const file of files) await indexFile(file);
  } catch (error) {
    latch(error);
  }
  // An index/hash failure may be the first failure. Seal it once, and index
  // that new file directly without repeating enumeration or failed hashes.
  if (saveFailure()) await indexFile('failure.json');
  report.endedAt = new Date().toISOString();
  try {
    save('report.json', report);
  } catch (error) {
    latch(error);
    // The report itself may be the first failed write. Preserve that cause in
    // a separate failure file if possible, never retry/overwrite the report.
    saveFailure();
  }
  return failure;
}
async function main() {
  const args = process.argv.slice(2),
    get = (name) => {
      const i = args.indexOf(name);
      return i < 0 ? undefined : args[i + 1];
    };
  if (args.length !== 4 || !get('--authorization') || !get('--output'))
    fail('B09_ANALYSIS_AUTH_REQUIRED');
  const result = await runAnalysisEvaluation({
    authorizationPath: get('--authorization'),
    output: get('--output'),
  });
  console.log(
    JSON.stringify({
      status: result.report.status,
      cases: result.report.cases.length,
      totals: result.report.totals,
      report: result.reportPath,
      notInvoiceOrB13HumanReview: true,
    }),
  );
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  main().catch((e) => {
    console.error(typeof e?.code === 'string' ? e.code : 'B09_EVAL_FAILED');
    process.exitCode = 2;
  });
