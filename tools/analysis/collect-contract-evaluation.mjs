// Copyright (c) 2026 quallucan
// Explicit OFFLINE model-boundary fixture entry. This cannot authorize a model,
// read credentials, instantiate a ModelService, or yield provider-live admission.
import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  existsSync,
  readdirSync,
} from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash, randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { types } from 'node:util';
import { isSuccessfulFixtureAttempt } from './collect-analysis-evidence.mjs';
import {
  CONTRACT_FIXTURE_BATCH_MS,
  CONTRACT_READBACK_MAX_MS,
  isSuccessfulContractReadback,
} from './contract-readback.mjs';
import {
  sourceFingerprint,
  shaFile,
  portablePath,
} from '../runtime-common.mjs';
import { verifyBuildReceiptEvidence } from '../build-provenance.mjs';
import {
  analysisContractDigest,
  validateAnalysisAttemptLedger,
} from '../../packages/contracts/src/analysis-attempt-ledger.mjs';
import {
  validateModelConfig,
  validateAnalysisBudget,
} from '../../packages/contracts/src/model-security.mjs';
import {
  ANALYSIS_CONTRACT_VERSION,
  SYNTHETIC_DIRECT_SUBMIT_FINAL_PROFILE,
  W2_FIXTURE_PROFILE,
} from '../../packages/contracts/src/analysis-contract.mjs';
import {
  analysisDatasetIdentity,
  compareAnalysisAnnotation,
  createAnalysisAttemptCollector,
} from '../b09-analysis-check.mjs';
import {
  isW2PartialReadback,
  readW2PartialAfter,
  readW2PartialBefore,
} from './w2-partial-readback.mjs';
const hash = (b) => createHash('sha256').update(b).digest('hex');
const fail = (code) => {
  throw Object.assign(new Error(code), { code });
};
const zero = () => ({ requests: 0, toolCalls: 0, tokens: 0, costUsd: 0 });
const sum = (values) =>
  values.reduce(
    (a, b) =>
      Object.fromEntries(
        Object.keys(a).map((k) => [
          k,
          a[k] === null || b[k] === null ? null : a[k] + b[k],
        ]),
      ),
    zero(),
  );
const readbackCode = `
const { DatabaseSync } = require('node:sqlite');
const { createHash } = require('node:crypto');
const { join } = require('node:path');
const [, root, runId, noteId, noteBody, paperId, paperSha256, revisionContract] = process.argv;
const sha = (value) => createHash('sha256').update(value).digest('hex');
(async () => {
const { matchesStoredAnalysisRevision } = await import(revisionContract);
const db = new DatabaseSync(join(root, 'library.sqlite'), { readOnly: true, allowExtension: false });
try {
  const row = db.prepare('SELECT body FROM analysis_runs WHERE id=?').get(runId);
  if (!row) throw Error('RUN_NOT_FOUND');
  const result = JSON.parse(row.body);
  const rev = db.prepare('SELECT id,card_id,parent_revision_id,source,CASE WHEN length(CAST(body AS BLOB))<=49152 THEN body END body FROM card_revisions WHERE id=? AND card_id=?');
  const revisions = result.sections.map(s => rev.get(s.revisionId, s.cardId));
  const revisionBodiesMatch = new Set(result.sections.map(s => s.revisionId)).size === revisions.length &&
    result.sections.every((s, i) => matchesStoredAnalysisRevision(result, s, revisions[i]));
  const paper = db.prepare('SELECT body FROM papers WHERE id=?').get(paperId);
  console.log(JSON.stringify({
    analysisRunId: result.analysisRunId,
    resultSha256: sha(row.body),
    integrity: db.prepare('PRAGMA integrity_check').get().integrity_check,
    foreignKeyViolations: db.prepare('PRAGMA foreign_key_check').all().length,
    revisionCount: revisions.filter(Boolean).length,
    allAI: revisions.every(r => r?.source === 'ai'),
    revisionBodiesMatch,
    notePreserved: db.prepare('SELECT body FROM user_notes WHERE id=?').get(noteId)?.body === noteBody,
    paperPreserved: result.paperId === paperId && !!paper && sha(paper.body) === paperSha256,
  }));
} finally { db.close(); }
})().catch(() => { process.exitCode = 1; });
`;
const completeAttempt = (trace, receipt) =>
  !!trace &&
  !trace.incomplete &&
  isSuccessfulFixtureAttempt(trace.events, receipt);
const nonNegativeInteger = (value) =>
  Number.isSafeInteger(value) && value >= 0 ? value : null;
export async function collectContractAnalysisEvaluation(options) {
  if (
    options.lifecycleProfile === W2_FIXTURE_PROFILE &&
    options.failureEvidence !== true
  )
    fail('B09_EVAL_W2_TERMINAL_NOT_READY');
  const { report, reportPath } = await collectFixture(options);
  if (report === null || reportPath === null)
    throw Object.assign(new Error('B09_EVAL_W2_TERMINAL_NOT_READY'), {
      code: 'B09_EVAL_W2_TERMINAL_NOT_READY',
    });
  return {
    report,
    reportPath,
    verifiedScope: 'contract_fixture',
    providerLiveAdmission: false,
  };
}

/** Host-owned local diagnostic entry, not an Eval3 writer. */
export async function collectW2ClockDiagnostic(options) {
  return collectFixture({
    ...options,
    lifecycleProfile: W2_FIXTURE_PROFILE,
    failureEvidence: undefined,
  });
}

async function collectFixture({
  root,
  output,
  config,
  modelFactory,
  lifecycleProfile = SYNTHETIC_DIRECT_SUBMIT_FINAL_PROFILE.version,
  fixtureClock,
  signal,
  failureEvidence,
  partialPublication,
  storageFixture,
}) {
  const w2 = lifecycleProfile === W2_FIXTURE_PROFILE;
  const storage = storageFixture !== undefined;
  root = resolve(root);
  output = resolve(output);
  if (
    typeof modelFactory !== 'function' ||
    (failureEvidence !== undefined && (!w2 || failureEvidence !== true)) ||
    (partialPublication !== undefined &&
      (!w2 || failureEvidence !== true || partialPublication !== true)) ||
    (storage &&
      (!w2 ||
        partialPublication !== true ||
        !storageFixture ||
        typeof storageFixture !== 'object' ||
        types.isProxy(storageFixture) ||
        ![
          'overview',
          'metadata',
          'background',
          'methods',
          'results',
          'limitations',
          'D0',
          'D1',
        ].includes(storageFixture.scope) ||
        (storageFixture.prepare !== undefined &&
          typeof storageFixture.prepare !== 'function') ||
        (storageFixture.repairEvidence !== undefined &&
          storageFixture.repairEvidence !== true) ||
        (storageFixture.maxAttempts !== undefined &&
          (storageFixture.repairEvidence !== true ||
            ![1, 2].includes(storageFixture.maxAttempts))))) ||
    (!w2 &&
      (lifecycleProfile !== SYNTHETIC_DIRECT_SUBMIT_FINAL_PROFILE.version ||
        fixtureClock !== undefined ||
        signal !== undefined)) ||
    (existsSync(output) && readdirSync(output).length)
  )
    fail('B09_EVAL_FIXTURE_INPUT_INVALID');
  const analysisScope = storage ? storageFixture.scope : 'overview';
  const repairEvidence = storage && storageFixture.repairEvidence === true;
  const maxAttempts = repairEvidence ? (storageFixture.maxAttempts ?? 2) : 2;
  const fixtureDetail =
    analysisScope === 'overview' ? undefined : analysisScope;
  config = validateModelConfig(config);
  const { receipt: build, sha256: buildReceiptSha256 } =
      await verifyBuildReceiptEvidence(root),
    source = await sourceFingerprint(root),
    dataset = analysisDatasetIdentity(root),
    nodeSha256 = await shaFile(process.execPath);
  if (
    process.version !== 'v24.22.2' ||
    nodeSha256 !==
      '1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9' ||
    build.source.fingerprint !== source.fingerprint
  )
    fail('B09_EVAL_BUILD_RUNTIME_MISMATCH');
  const module = async (p) =>
    import(pathToFileURL(join(root, 'services/host/dist', p)).href);
  const {
      openLibrary,
      readFixtureNativeWriteFailure,
      readFixtureTransactionCleanup,
      readFixtureTransactionFailure,
      readFixtureWriterResultRefusal,
    } = await module('storage/database.js'),
    { ImportService } = await module('import/import-service.js'),
    { ParserService } = await module('parsing/parser-service.js'),
    {
      AnalysisService,
      snapshotAnalysisSource,
      readFixtureSourceRecheckRefusal,
    } = await module('analysis/service.js'),
    validation = await module('analysis/validator.js'),
    classification = await module('analysis/classification.js'),
    {
      readAnalysisAttemptFailure,
      readFixtureOperationFailure,
      snapshotFixtureModelReceipt,
    } = await module('analysis/attempt-ledger.js'),
    { validationReportMatchesAttempt } = await module(
      'analysis/validation-report.js',
    );
  const readResultFailure = (e) => {
    if (w2) return readFixtureOperationFailure(e, storage);
    const code =
      e && typeof e === 'object' && !types.isProxy(e)
        ? Object.getOwnPropertyDescriptor(e, 'code')?.value
        : null;
    return [
      'ANALYSIS_NO_ACCEPTED_ITEMS',
      'ANALYSIS_RESULT_INVALID',
      'STORAGE_TRANSACTION_FAILED',
    ].includes(code)
      ? code
      : readAnalysisAttemptFailure(e);
  };
  const operation = w2
    ? (await module('analysis/fixture-operation.js')).createFixtureOperation(
        fixtureClock?.wallNow,
        fixtureClock?.monotonicNow,
      )
    : undefined;
  const now = operation?.now ?? (() => Date.now());
  const startedAtMs = operation?.startedAtMs ?? now(),
    startedAt = new Date(startedAtMs).toISOString(),
    deadlineAtMs =
      operation?.deadlineAtMs ?? startedAtMs + CONTRACT_FIXTURE_BATCH_MS,
    files = {};
  const save = (file, value) => {
    if (!portablePath(file) || Object.hasOwn(files, file))
      fail('B09_EVAL_PATH_INVALID');
    const bytes =
      typeof value === 'string'
        ? Buffer.from(value)
        : Buffer.isBuffer(value)
          ? value
          : Buffer.from(JSON.stringify(value, null, 2) + '\n');
    const target = join(output, file);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, bytes, { flag: 'wx' });
    files[file] = hash(bytes);
    return file;
  };
  const auth = {
    schemaVersion: failureEvidence ? 2 : 1,
    kind: failureEvidence
      ? 'pov-contract-fixture-input-2'
      : w2
        ? 'pov-contract-fixture-clock-diagnostic-1'
        : 'pov-contract-fixture-input-1',
    ...(w2 ? { lifecycleProfile } : {}),
    ...(storage ? { storageScope: analysisScope } : {}),
    ...(repairEvidence
      ? { repairEvidence: true, storageMaxAttempts: maxAttempts }
      : {}),
    scope: 'contract_fixture',
    config,
    startedAt,
    deadlineAtMs,
    limits: {
      maxRequests: 8,
      maxTotalTokens: 65536,
      maxToolCalls: 32,
      maxOutputTokens: 2048,
      maxCostUsd: 0.1,
    },
    notUserD2OrSdkAuthority: true,
  };
  save('authorization.json', auth);
  save(
    'dataset/annotations.json',
    readFileSync(join(root, 'tests/fixtures/analysis/annotations.json')),
  );
  save(
    'dataset/source-manifest.json',
    readFileSync(join(root, 'tests/fixtures/analysis/source-manifest.json')),
  );
  const report = {
    schemaVersion: 2,
    kind: 'pov-analysis-evaluation-2',
    generator: 'tools/b09-analysis-check.mjs',
    mock: true,
    evidenceMode: 'contract_fixture',
    status: 'failed',
    contractVersion: ANALYSIS_CONTRACT_VERSION,
    policyVersion: 'pov-analysis-attempt-policy-1',
    sourceFingerprint: source.fingerprint,
    buildReceiptSha256,
    sdkVersion: SYNTHETIC_DIRECT_SUBMIT_FINAL_PROFILE.sdkVersion,
    runtime: { nodeVersion: process.version, sha256: nodeSha256 },
    authorizationRef: 'authorization.json',
    authorizationSha256: files['authorization.json'],
    dataset: {
      id: dataset.annotation.id,
      sha256: dataset.sha256,
      caseCount: 2,
      license: 'MIT',
      scientificHumanReview: false,
    },
    startedAt,
    operationsEndedAt: startedAt,
    endedAt: startedAt,
    cases: [],
    notStartedCases: [],
    totals: zero(),
    knownSubtotal: zero(),
    reservations: zero(),
    permissionsClosedAfterOperation: false,
    totalsKnown: true,
    files,
  };
  let stopReason = null;
  for (const item of dataset.annotation.cases) {
    const prefix = 'cases/' + item.id,
      caseStart = w2 ? new Date(now()).toISOString() : new Date().toISOString(),
      libraryRoot = join(output, 'libraries', item.id);
    // Keep a settled first case when the batch cannot grant another one.
    // Decide before opening its library or creating its model boundary.
    const left = {
      requests: 8 - report.knownSubtotal.requests,
      tokens: 65536 - report.knownSubtotal.tokens,
      tools: 32 - report.knownSubtotal.toolCalls,
      cost: 0.1 - report.knownSubtotal.costUsd,
    };
    if (!stopReason) {
      if (now() >= deadlineAtMs) stopReason = 'deadline_exceeded';
      else if (
        !report.totalsKnown ||
        left.requests <
          SYNTHETIC_DIRECT_SUBMIT_FINAL_PROFILE.minModelRequests ||
        left.tokens < 1 ||
        left.tools < 1 ||
        !(left.cost > 0)
      )
        stopReason = 'budget_exhausted';
    }
    if (stopReason) {
      report.notStartedCases.push({ id: item.id, reason: stopReason });
      continue;
    }
    if (partialPublication) {
      mkdirSync(dirname(libraryRoot), { recursive: true });
      mkdirSync(libraryRoot); // exclusive new owned case; never write an existing library
    }
    const db = await openLibrary(
      libraryRoot,
      partialPublication ? operation : undefined,
      storage,
    );
    let latest = null,
      outcome = null,
      resultFailure = null,
      caseProtocolRefused = false,
      writerResultRefusal = null,
      sourceRecheckRefusal = null,
      writerTransactionFailure = null,
      writerNativeWriteFailure = false,
      writerTransactionCleanup = null,
      comparison = null,
      readback = null,
      readbackFailure = null;
    const reports = new Map(),
      active = () => {
        if (now() >= deadlineAtMs) fail('B09_ANALYSIS_AUTH_EXPIRED');
      };
    let collection;
    try {
      active();
      const imported = await new ImportService({ library: db }).importFile(
        join(root, 'tests/fixtures/analysis', item.id + '.pdf'),
      );
      const doc = db.listDocumentVersions(imported.paperId)[0];
      if (
        !doc ||
        doc.pdfSha256 !== dataset.manifest.files[item.id + '.pdf'].sha256
      )
        fail('B09_EVAL_IMPORT_FAILED');
      await new ParserService({ library: db }).parse(doc.id);
      if (storage)
        await storageFixture.prepare?.({ db, doc, libraryRoot, config });
      active();
      const note = {
        id: randomUUID(),
        paperId: doc.paperId,
        text: 'Owned M1 note must survive analysis',
        createdAt: new Date().toISOString(),
      };
      db.transaction((w) => w.putNote(note));
      const paperSha256 = hash(JSON.stringify(db.getPaper(doc.paperId))),
        sourceDocument = snapshotAnalysisSource(db, doc.id),
        before = partialPublication
          ? readW2PartialBefore({
              root,
              libraryRoot,
              doc,
              note,
              now,
              deadline: deadlineAtMs,
              signal,
              storage,
            })
          : null;
      if (partialPublication && !before) fail('B09_EVAL_READBACK_FAILED');
      const model = modelFactory({ id: item.id, source: sourceDocument });
      if (!model || typeof model.analyzeCandidate !== 'function')
        fail('B09_EVAL_FIXTURE_INPUT_INVALID');
      collection = createAnalysisAttemptCollector(model, {
        fixtureProtocol: true,
        ...(operation ? { fixtureOperation: operation } : {}),
        snapshotFixtureReceipt: snapshotFixtureModelReceipt,
        active,
        save,
        prefix,
        inspect: validation.diagnoseAnalysisCandidateRules,
        numeric: validation.diagnoseAnalysisCandidateNumbers,
        normalize: classification.normalizeAnalysisLabel,
        rules: classification.analysisClassificationRules,
      });
      const budgetAtMs = now();
      if (w2 && budgetAtMs >= deadlineAtMs) fail('B09_ANALYSIS_AUTH_EXPIRED');
      const budget = validateAnalysisBudget({
        maxAttempts,
        maxRequests: Math.min(4, left.requests),
        maxTotalTokens: left.tokens,
        maxToolCalls: Math.min(16, left.tools),
        maxOutputTokens: 2048,
        maxCostUsd: left.cost,
        timeoutMs: Math.min(45000, deadlineAtMs - budgetAtMs),
      });
      save(prefix + '/budget.json', budget);
      try {
        outcome = await new AnalysisService(db, collection.wrapped).run(
          {
            documentVersionId: doc.id,
            config,
            credentialMode: 'memory',
            scope: analysisScope,
            contractVersion: 2,
            force: true,
            budget,
          },
          {
            deadlineAtMs,
            ...(w2 ? { signal } : {}),
            contractFixture: {
              lifecycleProfile,
              ...(operation ? { operation } : {}),
              ...(failureEvidence ? { failureEvidence: true } : {}),
              ...(partialPublication ? { partialPublication: true } : {}),
              ...(storage ? { storageResult: true } : {}),
              ...(repairEvidence ? { repairEvidence: true } : {}),
              checkCaseProtocol: collection.checkFixtureCaseProtocol,
              checkSettledAttempt(index, receipt) {
                const trace = collection.attemptTraces[index - 1];
                return (
                  trace?.attemptId === receipt.attemptId &&
                  completeAttempt(trace, JSON.parse(receipt.text))
                );
              },
            },
            evidenceIdentity: {
              sourceFingerprint: source.fingerprint,
              datasetSha256: dataset.sha256,
            },
            onDomainEvidence: (v) => {
              latest = v;
            },
            onValidationReport: (r) => {
              reports.set(r.attemptId, r);
            },
          },
        );
      } catch (e) {
        sourceRecheckRefusal = failureEvidence
          ? readFixtureSourceRecheckRefusal(e)
          : null;
        if (failureEvidence && partialPublication === true) {
          writerTransactionFailure = readFixtureTransactionFailure(
            e,
            operation,
          );
          writerNativeWriteFailure = readFixtureNativeWriteFailure(
            e,
            operation,
          );
          writerTransactionCleanup = readFixtureTransactionCleanup(
            e,
            operation,
          );
          writerResultRefusal = readFixtureWriterResultRefusal(e, operation);
        }
        resultFailure =
          sourceRecheckRefusal ??
          (writerResultRefusal === 'reread_refused'
            ? 'ANALYSIS_RESULT_INVALID'
            : readResultFailure(e));
      } finally {
        // The Host has completed or rejected the transaction. Freeze the
        // case-wide observation now; do not wait for future callbacks.
        caseProtocolRefused = collection.closeFixtureCase();
      }
      if (failureEvidence) {
        const { writeW2FailureEvaluation, W2_RESULT_ADMISSION_DISABLED } =
          await import('./w2-failure-evidence.mjs');
        let published = null;
        if (outcome) {
          const { result } = outcome,
            ledger = latest?.fixture?.ledger;
          if (!partialPublication || !ledger || result.schemaVersion !== 3)
            fail('B09_EVAL_W2_RESULT_NOT_READY');
          const comparison = compareAnalysisAnnotation(
            result,
            item.expected,
            fixtureDetail,
          );
          let readback = comparison.passed
            ? readW2PartialAfter({
                before,
                root,
                libraryRoot,
                doc,
                note,
                result,
                paperSha256,
                now,
                deadline: ledger.deadlineAtMs,
                signal,
                storage,
              })
            : null;
          if (
            readback &&
            !isW2PartialReadback(readback, {
              result,
              caseStartedAtMs: Date.parse(caseStart),
              caseEndedAtMs: now(),
              firstAttemptStartedAtMs: ledger.attempts[0].startedAtMs,
              lastAttemptEndedAtMs: ledger.attempts.at(-1).endedAtMs,
              deadlineAtMs: ledger.deadlineAtMs,
              storage,
            })
          )
            readback = null;
          published = { result, comparison, readback };
          resultFailure =
            result.projection.selectionReason === 'fallback_previous'
              ? ledger.attempts.at(-1).firstFailure
              : W2_RESULT_ADMISSION_DISABLED;
        }
        return writeW2FailureEvaluation({
          root,
          output,
          report,
          save,
          dataset,
          sourceFingerprint: source.fingerprint,
          buildReceiptSha256,
          auth,
          latest,
          reports,
          traces: collection.attemptTraces,
          item,
          caseStart,
          budgetAtMs,
          endedAtMs: now(),
          resultFailure,
          caseProtocolRefused,
          writerResultRefusal,
          sourceRecheckRefusal,
          writerTransactionFailure,
          writerNativeWriteFailure,
          writerTransactionCleanup,
          published,
          storage,
        });
      }
      if (operation) {
        // The same Host book may now contain a settled natural return, but
        // this is still only a checkpoint diagnostic, not a Ledger3/Eval3
        // writer or an admission path.
        if (outcome) fail('B09_EVAL_W2_RESULT_NOT_READY');
        const diagnosticRef = save('w2-clock-diagnostic.json', {
          kind: 'pov-w2-clock-diagnostic-1',
          lifecycleProfile,
          sourceFingerprint: source.fingerprint,
          buildReceiptSha256,
          datasetSha256: dataset.sha256,
          caseId: item.id,
          startedAtMs,
          deadlineAtMs,
          budgetAtMs,
          operationsEndedAtMs: now(),
          resultFailure,
          hostLedgerDiagnostic: latest?.ledger ?? null,
          attempts: collection.attemptTraces,
          files: { ...files },
          reportWritten: false,
          providerLiveAdmission: false,
        });
        return {
          diagnosticPath: join(output, diagnosticRef),
          report: null,
          reportPath: null,
          providerLiveAdmission: false,
        };
      }
      if (!latest) fail('B09_EVAL_LEDGER_REQUIRED');
      const ledger = validateAnalysisAttemptLedger(latest.ledger),
        attemptTraces = collection.attemptTraces;
      if (
        ledger.attempts.length !== attemptTraces.length ||
        ledger.attempts.some((a, i) => {
          const trace = attemptTraces[i];
          const uninvokedTerminal =
            (a.execution === 'failed' &&
              a.firstFailure === 'B09_ANALYSIS_AUTH_EXPIRED') ||
            (a.execution === 'timed_out' &&
              a.firstFailure === 'ANALYSIS_TIMEOUT') ||
            (a.execution === 'cancelled' &&
              a.firstFailure === 'ANALYSIS_CANCELLED');
          return (
            a.execution === 'running' ||
            a.execution === 'not_started' ||
            a.attemptId !== trace.attemptId ||
            a.grantId !== trace.grantId ||
            (!trace.modelInvoked &&
              (i !== ledger.attempts.length - 1 ||
                !uninvokedTerminal ||
                a.settlement !== 'unknown' ||
                a.candidate !== 'absent' ||
                a.receiptDigest !== null ||
                a.dispatchWitness.observedRequests !== 0 ||
                trace.events.length !== 0))
          );
        })
      )
        fail('B09_EVAL_LEDGER_REQUIRED');
      const ledgerRef = save(
          prefix + '/attempt-ledger.json',
          JSON.stringify(ledger) + '\n',
        ),
        attemptRefs = [],
        receiptById = new Map(latest.receipts.map((r) => [r.attemptId, r])),
        attemptReceipts = [],
        attemptReports = [];
      if (receiptById.size !== latest.receipts.length)
        fail('B09_EVAL_RECEIPT_REQUIRED');
      for (const a of ledger.attempts) {
        const receipt = receiptById.get(a.attemptId);
        if (
          (receipt?.sha256 ?? null) !== a.receiptDigest ||
          (receipt && hash(receipt.text) !== a.receiptDigest)
        )
          fail('B09_EVAL_RECEIPT_REQUIRED');
        attemptReceipts.push(receipt ? JSON.parse(receipt.text) : null);
        if (receipt) {
          receiptById.delete(a.attemptId);
          save(
            prefix +
              '/attempts/' +
              a.attemptIndex +
              '/domain-model-receipt.json',
            receipt.text,
          );
        }
        const trace = attemptTraces[a.attemptIndex - 1]?.events,
          eventsRef = trace?.length
            ? save(
                prefix + '/attempts/' + a.attemptIndex + '/events.json',
                trace,
              )
            : null;
        const validationReport = reports.get(a.attemptId) ?? null;
        attemptReports.push(validationReport);
        if (validationReport !== null)
          save(
            prefix + '/attempts/' + a.attemptIndex + '/validation-report.json',
            validationReport,
          );
        attemptRefs.push({
          attemptId: a.attemptId,
          attemptIndex: a.attemptIndex,
          receiptDigest: a.receiptDigest,
          eventsDigest: eventsRef ? files[eventsRef] : null,
        });
      }
      if (receiptById.size) fail('B09_EVAL_RECEIPT_REQUIRED');
      const sealedReceipts = attemptReceipts.filter((r) => r !== null);
      const receiptsRef = sealedReceipts.length
          ? save(prefix + '/receipts.json', sealedReceipts)
          : null,
        eventsRef = attemptRefs.some((a) => a.eventsDigest !== null)
          ? save(
              prefix + '/events.json',
              attemptTraces.map((t) => (t.events.length ? t.events : null)),
            )
          : null;
      let resultRef = null,
        comparisonRef = null,
        readbackRef = null;
      if (outcome) {
        resultRef = save(prefix + '/result.json', outcome.result);
        comparison = compareAnalysisAnnotation(outcome.result, item.expected);
        comparisonRef = save(prefix + '/comparison.json', comparison);
        if (comparison.passed) {
          const args = [
              '-e',
              readbackCode,
              libraryRoot,
              outcome.result.analysisRunId,
              note.id,
              JSON.stringify(note),
              doc.paperId,
              paperSha256,
              pathToFileURL(
                join(root, 'packages/contracts/src/analysis-contract.mjs'),
              ).href,
            ],
            readbackDeadline = Math.min(ledger.deadlineAtMs, deadlineAtMs),
            readbackStartedAtMs = Date.now(),
            remaining = readbackDeadline - readbackStartedAtMs;
          if (remaining <= 0) readbackFailure = 'B09_ANALYSIS_AUTH_EXPIRED';
          else {
            const child = spawnSync(process.execPath, args, {
              encoding: 'utf8',
              windowsHide: true,
              shell: false,
              maxBuffer: 1024 * 1024,
              timeout: Math.min(CONTRACT_READBACK_MAX_MS, remaining),
              killSignal: 'SIGKILL',
            });
            const completedAtMs = Date.now(),
              timedOut = child.error?.code === 'ETIMEDOUT';
            const exitedNormally =
              child.status === 0 && child.signal === null && !child.error;
            let observed = null;
            if (exitedNormally) {
              try {
                observed = JSON.parse(child.stdout);
              } catch {
                // Keep a failed bounded observation rather than raw stdout.
              }
            }
            const result = outcome.result,
              resultSha256 = hash(JSON.stringify(result));
            const witness = {
              analysisRunId:
                observed?.analysisRunId === result.analysisRunId
                  ? result.analysisRunId
                  : null,
              resultSha256:
                observed?.resultSha256 === resultSha256 ? resultSha256 : null,
              integrity: observed?.integrity === 'ok' ? 'ok' : null,
              foreignKeyViolations: nonNegativeInteger(
                observed?.foreignKeyViolations,
              ),
              revisionCount: nonNegativeInteger(observed?.revisionCount),
              allAI: observed?.allAI === true,
              revisionBodiesMatch: observed?.revisionBodiesMatch === true,
              notePreserved: observed?.notePreserved === true,
              paperPreserved: observed?.paperPreserved === true,
              startedAtMs: readbackStartedAtMs,
              completedAtMs,
              child: {
                pid: child.pid,
                status: child.status,
                signal: child.signal,
                timedOut,
              },
            };
            const valid = isSuccessfulContractReadback(witness, {
              analysisRunId: result.analysisRunId,
              resultSha256,
              lastAttemptEndedAtMs: ledger.attempts.at(-1)?.endedAtMs,
              deadlineAtMs: readbackDeadline,
            });
            if (!valid)
              readbackFailure = timedOut
                ? 'B09_EVAL_READBACK_TIMEOUT'
                : completedAtMs >= readbackDeadline
                  ? 'B09_ANALYSIS_AUTH_EXPIRED'
                  : 'B09_EVAL_READBACK_FAILED';
            readback = { ...witness, passed: valid };
            readbackRef = save(prefix + '/readback.json', readback);
          }
        }
      }
      // Bind the window to the same attempt and immutable event bytes. A
      // settled-looking array alone cannot witness the absence of late events.
      const fixtureEventWindows = attemptRefs.map((ref, i) => ({
        attemptId: ref.attemptId,
        eventsDigest: ref.eventsDigest,
        complete: completeAttempt(attemptTraces[i], attemptReceipts[i]),
        eventAfterReceipt: attemptTraces[i]?.eventAfterReceipt === true,
      }));
      const completeFixtureProtocol =
        ledger.attempts.length >= 1 &&
        ledger.attempts.length <= 2 &&
        attemptTraces.length === ledger.attempts.length &&
        sealedReceipts.length === ledger.attempts.length &&
        fixtureEventWindows.every((w) => w.complete && !w.eventAfterReceipt);
      // Missing settlement alone is not a witnessed protocol violation. A
      // latched fault in an event window is affirmative even if usage is unknown.
      const protocolFailure =
        attemptTraces.some((t) => t.incomplete) ||
        (ledger.attempts.length > 0 &&
          ledger.totals.known &&
          !completeFixtureProtocol)
          ? 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED'
          : null;
      const notReachedValidationAttempts = [];
      let completeFixtureValidation = true,
        invalidValidationEvidence = false;
      for (const [i, a] of ledger.attempts.entries()) {
        const r = attemptReports[i];
        if (r === null && a.validationReportDigest === null) {
          notReachedValidationAttempts.push(a.attemptIndex);
          completeFixtureValidation = false;
        } else if (
          r === null ||
          r.truncated ||
          !validationReportMatchesAttempt(r, a)
        ) {
          invalidValidationEvidence = true;
          completeFixtureValidation = false;
        }
      }
      const validationFailure =
        outcome && invalidValidationEvidence ? 'B09_EVAL_RESULT_INVALID' : null;
      const successful =
        !!outcome &&
        comparison?.passed === true &&
        readback?.passed === true &&
        ledger.totals.known &&
        completeFixtureProtocol &&
        completeFixtureValidation;
      report.cases.push({
        id: item.id,
        api: config.api,
        startedAt: caseStart,
        operationsEndedAt: new Date().toISOString(),
        analysisRunId: ledger.parentRunId,
        documentVersionId: doc.id,
        parseArtifactId: sourceDocument.artifact.id,
        pdfSha256: doc.pdfSha256,
        // Case status is evaluation status, not the existence/status of a
        // published partial Run. Failed comparison/readback/unknown settlement
        // stays failed while resultRef still retains that actual partial Run.
        status: successful ? outcome.status : 'failed',
        resultRef,
        comparisonRef,
        readbackRef,
        receiptsRef,
        eventsRef,
        ledgerRef,
        ledgerSha256: files[ledgerRef],
        attemptRefs,
        usage: ledger.totals.complete,
        knownSubtotal: ledger.totals.knownSubtotal,
        reservations: ledger.totals.reservations,
        steps: {
          result: outcome
            ? { state: 'available', reason: null }
            : {
                state: 'failed',
                reason:
                  resultFailure === 'ANALYSIS_NO_ACCEPTED_ITEMS' &&
                  ledger.attempts.at(-1)?.candidate === 'rejected'
                    ? 'host_rejected'
                    : 'model_failed',
              },
          comparison: comparison
            ? {
                state: comparison.passed ? 'passed' : 'failed',
                reason: comparison.passed ? null : 'comparison_mismatch',
              }
            : { state: 'not_reached', reason: 'prior_stage_failed' },
          readback: readback
            ? {
                state: readback.passed ? 'passed' : 'failed',
                reason: readback.passed ? null : 'readback_failed',
              }
            : {
                state: 'not_reached',
                reason: readbackFailure
                  ? 'deadline_exceeded'
                  : 'prior_stage_failed',
              },
        },
        comparisonPassed: comparison?.passed ?? null,
        independentReadback: readback?.passed ?? null,
        credentialMode: 'memory',
        keyPreserved: true,
      });
      save(prefix + '/operation.json', {
        scope: 'contract_fixture',
        cause: successful
          ? null
          : ((resultFailure === 'ANALYSIS_NO_ACCEPTED_ITEMS'
              ? (ledger.attempts.at(-1)?.firstFailure ?? resultFailure)
              : resultFailure) ??
            readbackFailure ??
            ledger.attempts.at(-1)?.firstFailure ??
            protocolFailure ??
            validationFailure),
        resultFailure,
        readbackFailure,
        protocolFailure,
        validationFailure,
        notReachedValidationAttempts,
        fixtureEventWindowVersion: 1,
        fixtureEventWindows,
        eventsAfterReceiptAttempts: attemptTraces.flatMap((t, i) =>
          t.eventAfterReceipt ? [i + 1] : [],
        ),
        unexpectedReceiptAttempts: attemptTraces.flatMap((t, i) =>
          t.unexpectedReceipt ? [i + 1] : [],
        ),
        truncatedAttempts: attemptReports.flatMap((r, i) =>
          r?.truncated ? [i + 1] : [],
        ),
        incompleteEventTraces: attemptTraces
          .map((t, i) => (t.incomplete ? i + 1 : null))
          .filter((x) => x !== null),
        realSdkCalls: 0,
        notSdkExitOrBillingProof: true,
      });
      report.totalsKnown = report.cases.every((c) => c.usage !== null);
      report.knownSubtotal = sum(report.cases.map((c) => c.knownSubtotal));
      report.reservations = sum(report.cases.map((c) => c.reservations));
      report.totals = report.totalsKnown
        ? sum(report.cases.map((c) => c.usage))
        : null;
      if (!successful) stopReason = 'prior_failure';
    } finally {
      collection?.closeFixtureCase();
      db.close();
    }
  }
  const operationsEndedAtMs = Date.now();
  report.operationsEndedAt = new Date(operationsEndedAtMs).toISOString();
  report.permissionsClosedAfterOperation = true;
  report.endedAt = new Date(Date.now()).toISOString();
  report.status =
    operationsEndedAtMs < deadlineAtMs &&
    !stopReason &&
    report.cases.length === 2 &&
    report.notStartedCases.length === 0
      ? 'passed'
      : 'failed';
  writeFileSync(
    join(output, 'report.json'),
    JSON.stringify(report, null, 2) + '\n',
    { flag: 'wx' },
  );
  return {
    report,
    reportPath: join(output, 'report.json'),
    verifiedScope: 'contract_fixture',
    providerLiveAdmission: false,
  };
}
