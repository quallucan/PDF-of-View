// Copyright (c) 2026 quallucan
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';

import type {
  ModelConfig,
  ModelReceipt,
} from '@pdf-of-view/contracts/ipc-types';
import { createModelDeadline } from '@pdf-of-view/contracts/model-security';
import {
  ANALYSIS_CONTRACT_VERSION,
  ANALYSIS_RULES_SHA256,
  SYNTHETIC_DIRECT_SUBMIT_FINAL_PROFILE,
  W2_FIXTURE_PROFILE,
} from '@pdf-of-view/contracts/analysis-contract';
import { analysisContractDigest } from '@pdf-of-view/contracts/analysis-attempt-ledger';
import { AnalysisBudget } from './budget.js';
import {
  createFixtureDeadline,
  isFixtureOperation,
  type FixtureOperation,
} from './fixture-operation.js';
import {
  analysisHash,
  analysisCanonical,
  analysisStableId,
  buildAnalysisContext,
} from './context-builder.js';
import { reconcileAnalysisClassification } from './classification.js';
import {
  protectedRepairIssue,
  selectValidationSnapshot,
  validateCandidateV2,
  validationReportAllowsRepair,
  type CandidateValidationV2,
} from './validation-report.js';
import { validateAnalysisResultStructure } from './validator.js';
import {
  fixtureProjectionStage,
  validateFixtureResultStructure,
} from './result-v2.js';
import {
  AnalysisError,
  type AnalysisModel,
  type AnalysisSource,
  type AnalysisScope,
  type AnalysisBudgetConfig,
} from './types.js';
import {
  attemptReceiptFingerprint,
  fixtureCanContinueAfterThrow,
  snapshotFixtureModelReceipt,
  permitsPreviousAnalysisSnapshot,
  readAnalysisAttemptFailure,
  type AttemptAccounting,
  type AttemptLedger,
} from './attempt-ledger.js';
import {
  createRepairFeedback,
  checkFixtureRepairReservation,
  fixtureRepairHardStop,
  repairCandidateMatches,
} from './repair-feedback.js';
export type AnalysisExecutionV2 = {
  signal?: AbortSignal;
  deadlineAtMs?: number;
  onAttemptAccounting?: (value: AttemptAccounting) => void;
  onValidationReport?: (value: unknown) => void;
  onDomainEvidence?: (value: {
    ledger: unknown;
    receipts: { attemptId: string; text: string; sha256: string }[];
    fixture?: NonNullable<ReturnType<AttemptLedger['fixtureEvidence']>> & {
      contextShape: [number, number, boolean];
      repairPrompt: [number, number] | null;
      /** In-memory only: actual final projection checker refused this case. */
      projectionRefused?: true;
    };
  }) => void;
  /** Explicit local model-boundary fixture only, never IPC/provider authority. */
  contractFixture?: {
    lifecycleProfile:
      | typeof SYNTHETIC_DIRECT_SUBMIT_FINAL_PROFILE.version
      | typeof W2_FIXTURE_PROFILE;
    operation?: FixtureOperation;
    failureEvidence?: true;
    partialPublication?: true;
    storageResult?: true;
    repairEvidence?: true;
    /** False once a closed attempt emitted an event within this case. */
    checkCaseProtocol: () => boolean;
    /** Check the frozen notice-time trace and that attempt's profile. */
    checkSettledAttempt: (
      attemptIndex: number,
      receipt: Readonly<{ attemptId: string; text: string; sha256: string }>,
    ) => boolean;
  };
  /** Software/dataset evidence identity, distinct from result.sourceSha256 (document snapshot). */
  evidenceIdentity?: {
    sourceFingerprint: string;
    datasetSha256: string | null;
  };
};
export function assertFixtureCaseProtocol(
  fixture: AnalysisExecutionV2['contractFixture'],
): void {
  if (!fixture) return;
  let healthy = false;
  try {
    healthy = fixture.checkCaseProtocol() === true;
  } catch {
    /* fail closed */
  }
  if (!healthy) throw new AnalysisError('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
}
export function fixtureOperationFor(
  fixture: AnalysisExecutionV2['contractFixture'],
  deadlineAtMs: number | undefined,
  credentialMode: 'memory' | 'system',
) {
  if (fixture?.lifecycleProfile !== W2_FIXTURE_PROFILE) {
    if (
      fixture?.operation !== undefined ||
      fixture?.failureEvidence !== undefined ||
      fixture?.partialPublication !== undefined ||
      fixture?.storageResult !== undefined ||
      fixture?.repairEvidence !== undefined
    )
      throw new AnalysisError('ANALYSIS_INPUT_INVALID');
    return undefined;
  }
  if (
    credentialMode !== 'memory' ||
    (fixture.partialPublication !== undefined &&
      (fixture.partialPublication !== true ||
        fixture.failureEvidence !== true)) ||
    (fixture.storageResult !== undefined &&
      (fixture.storageResult !== true ||
        fixture.partialPublication !== true)) ||
    (fixture.repairEvidence !== undefined &&
      (fixture.repairEvidence !== true || fixture.storageResult !== true)) ||
    typeof fixture.checkCaseProtocol !== 'function' ||
    typeof fixture.checkSettledAttempt !== 'function' ||
    !isFixtureOperation(fixture.operation) ||
    fixture.operation.deadlineAtMs !== deadlineAtMs
  )
    throw new AnalysisError('ANALYSIS_INPUT_INVALID');
  return fixture.operation;
}

export async function runAnalysisV2(
  model: AnalysisModel,
  input: {
    source: AnalysisSource;
    config: ModelConfig;
    credentialMode: 'memory' | 'system';
    scope?: AnalysisScope;
    budget?: AnalysisBudgetConfig;
  },
  options: AnalysisExecutionV2 = {},
): Promise<any> {
  const fixture = options.contractFixture;
  const operation = fixtureOperationFor(
    fixture,
    options.deadlineAtMs,
    input.credentialMode,
  );
  const budget = new AnalysisBudget(
      input.budget,
      options.signal,
      operation?.now,
    ),
    context = buildAnalysisContext(
      input.source,
      input.config,
      input.scope ?? 'overview',
      {
        contractVersion: 2,
        lifecycleProfileVersion: operation
          ? W2_FIXTURE_PROFILE
          : fixture
            ? SYNTHETIC_DIRECT_SUBMIT_FINAL_PROFILE.version
            : 'unproven-1',
        generation: {
          maxOutputTokens: budget.policy.maxOutputTokens,
          maxAttempts: budget.policy.maxAttempts,
        },
      },
    );
  const deadline = Math.min(
      budget.deadlineAtMs,
      options.deadlineAtMs ?? Number.MAX_SAFE_INTEGER,
    ),
    window = operation
      ? createFixtureDeadline(operation, deadline, options.signal)
      : createModelDeadline(deadline, options.signal),
    active = () => {
      budget.check();
      window.check();
    };
  const runId = randomUUID(),
    binding = {
      paperId: context.source.paperId,
      documentVersionId: context.source.documentVersionId,
      parseArtifactId: context.source.artifact.id,
      pdfSha256: context.source.pdfSha256,
    };
  const softwareSource =
    options.evidenceIdentity?.sourceFingerprint ??
    JSON.parse(
      readFileSync(
        new URL('../../dist/build-manifest.json', import.meta.url),
        'utf8',
      ),
    ).source.fingerprint;
  budget.bindAccounting(
    {
      parentRunId: runId,
      ...binding,
      provider: context.modelConfig.provider,
      model: context.modelConfig.model,
      api: context.modelConfig.api,
      receiptConfigSha256: analysisHash(JSON.stringify(context.modelConfig)),
    },
    deadline,
    {
      config: context.modelConfig,
      identity: {
        documentBinding: binding,
        sourceSha256: softwareSource,
        harnessSha256: context.harnessSha256,
        candidateSchemaSha256: analysisContractDigest(
          context.candidateSchema,
          49152,
        ),
        rulesSha256: ANALYSIS_RULES_SHA256,
        configSha256: analysisContractDigest(context.modelConfig),
        datasetSha256: options.evidenceIdentity?.datasetSha256 ?? null,
        budgetSha256: analysisContractDigest(budget.policy),
      },
    },
  );
  let repairPromptMeasure: [number, number] | null = null;
  let projectionRefused = false;
  const emit = () => {
      options.onAttemptAccounting?.(budget.accountingSnapshot());
      if (options.onDomainEvidence) {
        const fixtureEvidence =
          operation && fixture?.failureEvidence
            ? budget.ledger.fixtureEvidence(operation)
            : null;
        if (operation && fixture?.failureEvidence && !fixtureEvidence) {
          // A previous attempt's readable projection is not the final book.
          options.onDomainEvidence({ ledger: null, receipts: [] });
          return;
        }
        const ledger = fixtureEvidence?.ledger ?? budget.domainSnapshot();
        options.onDomainEvidence({
          ledger,
          ...(fixtureEvidence
            ? {
                fixture: {
                  ...fixtureEvidence,
                  contextShape: [
                    context.selectedBlocks.length,
                    context.indexTotal,
                    context.truncated,
                  ],
                  repairPrompt:
                    budget.attempts === 2 ? repairPromptMeasure : null,
                  ...(projectionRefused ? { projectionRefused: true } : {}),
                },
              }
            : {}),
          receipts: ledger.attempts.flatMap((a) =>
            a.receiptDigest === null
              ? []
              : [budget.domainReceiptEvidence(a.attemptIndex)],
          ),
        });
      }
    },
    failures = new Set<string>();
  let selected: {
      checked: CandidateValidationV2;
      receipt: ModelReceipt;
    } | null = null,
    previous: CandidateValidationV2 | null = null,
    repairPrompt = '',
    selectionReason = 'initial',
    thrown = false;
  try {
    active();
    if (budget.policy.maxCostUsd !== undefined && !context.modelConfig.pricing)
      throw new AnalysisError('ANALYSIS_PRICE_UNKNOWN');
    if (
      fixture &&
      !operation &&
      (fixture.lifecycleProfile !==
        SYNTHETIC_DIRECT_SUBMIT_FINAL_PROFILE.version ||
        typeof fixture.checkSettledAttempt !== 'function' ||
        typeof fixture.checkCaseProtocol !== 'function' ||
        input.credentialMode !== 'memory')
    )
      throw new AnalysisError('ANALYSIS_INPUT_INVALID');
    while (budget.canRepair()) {
      active();
      assertFixtureCaseProtocol(fixture);
      const limits = budget.begin(operation !== undefined),
        { attemptId, attemptIndex, grantId } = budget
          .accountingSnapshot()
          .records.at(-1)!;
      const returnGate = operation
          ? budget.ledger.fixtureReturnGate(
              operation,
              window.signal,
              fixture?.failureEvidence === true,
            )
          : undefined,
        notice = { entered: false, returned: false };
      let closed = false,
        fixtureValidAtReceipt = false;
      const checkFixtureWitness = () => {
        try {
          return (
            fixture?.checkSettledAttempt(
              budget.attempts,
              budget.domainReceiptEvidence(budget.attempts),
            ) === true
          );
        } catch {
          return false;
        }
      };
      const onReceipt = (receipt: ModelReceipt) => {
        // Full W2 receipts reach the original Host handle via the collector, not this legacy callback.
        if (returnGate) {
          returnGate.rejectObservation();
          throw new AnalysisError('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
        }
        if (closed || notice.entered)
          throw new AnalysisError('ANALYSIS_BUDGET_STATE');
        notice.entered = true;
        // No fixture evidence, including the final ledger's receipt bytes,
        // may carry an unapproved metadata shape. The Host still settles on
        // its own policy, even if a shape-safe receipt has unknown usage.
        if (fixture) {
          try {
            snapshotFixtureModelReceipt(receipt);
          } catch {
            budget.fail('ANALYSIS_USAGE_INVALID');
            throw new AnalysisError('ANALYSIS_USAGE_INVALID');
          }
        }
        budget.finish(receipt);
        notice.returned = true;
        if (fixture && budget.usageKnown)
          fixtureValidAtReceipt = checkFixtureWitness();
      };
      try {
        const response = await model.analyzeCandidate(
          {
            config: context.modelConfig,
            credentialMode: input.credentialMode,
            limits,
            scope: {
              paperId: binding.paperId,
              documentVersionId: binding.documentVersionId,
            },
            analysis: {
              prompt: context.prompt + repairPrompt,
              parseArtifactId: binding.parseArtifactId,
              candidateSchema: context.candidateSchema,
            },
          },
          {
            signal: window.signal,
            deadlineAtMs: deadline,
            ...(fixture
              ? {
                  fixtureAttempt: Object.freeze({
                    attemptId,
                    attemptIndex,
                    grantId,
                    ...(returnGate ? { returnGate } : {}),
                  }),
                }
              : {}),
            onReceipt,
            onDiagnostic: (v) => {
              if (returnGate) returnGate.rejectObservation();
              else if (!closed) budget.observePhase(v);
            },
          },
        );
        if (!returnGate) {
          if (!notice.entered) onReceipt(response.receipt);
          else {
            const account = budget.accountingSnapshot().records.at(-1)!;
            if (!notice.returned)
              throw new AnalysisError(
                account.firstFailure ?? 'ANALYSIS_USAGE_INVALID',
              );
            if (
              attemptReceiptFingerprint(response.receipt) !==
              account.receiptFingerprint
            )
              throw new AnalysisError('ANALYSIS_USAGE_INVALID');
          }
        }
        budget.receivedCandidate();
        active();
        if (!budget.usageKnown)
          throw new AnalysisError('ANALYSIS_USAGE_INVALID');
        // A complete receipt settles the synthetic count even when the
        // protocol witness is incomplete. Do not validate, retry or publish
        // that candidate just because settlement is known.
        if (
          fixture &&
          !returnGate?.fullWindow &&
          ((!returnGate && !fixtureValidAtReceipt) || !checkFixtureWitness())
        )
          throw new AnalysisError('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
        assertFixtureCaseProtocol(fixture);
        const receipt: ModelReceipt = JSON.parse(
          budget.domainReceiptEvidence(budget.attempts).text,
        );
        const checked = validateCandidateV2(
          response.candidate,
          context,
          attemptId,
          operation !== undefined,
        );
        if (
          previous &&
          checked.report.outcome !== 'fatal' &&
          !repairCandidateMatches(previous, checked, operation !== undefined)
        ) {
          checked.ok = false;
          checked.codes = ['ANALYSIS_INPUT_CHANGED'];
          checked.report.outcome = 'fatal';
          checked.report.acceptedItems = [];
          checked.report.rejectedItems = [];
          checked.report.unvalidatedItems = [];
          checked.report.issues = [protectedRepairIssue()];
        }
        options.onValidationReport?.(checked.report);
        if (checked.report.candidateDigest !== null)
          budget.recordDomainValidation(checked.report);
        else budget.recordValidation(false, checked.codes);
        for (const c of checked.codes) failures.add(c);
        emit();
        if (checked.report.outcome === 'fatal')
          throw new AnalysisError(
            checked.codes[0] ?? 'ANALYSIS_SCHEMA_INVALID',
          );
        const choice = previous
          ? selectValidationSnapshot(previous.report, checked.report)
          : selectValidationSnapshot(checked.report);
        if (choice === 'initial') selected = { checked, receipt };
        if (choice === 'repair_accepted') {
          selected = { checked, receipt };
          selectionReason = 'repair_accepted';
          break;
        }
        if (
          checked.ok ||
          previous ||
          !validationReportAllowsRepair(checked.report)
        )
          break;
        previous = checked;
        if (budget.attempts >= budget.policy.maxAttempts) break;
        active();
        if (
          !budget.canRepair() ||
          (fixture?.repairEvidence &&
            fixtureRepairHardStop(
              budget.policy,
              budget.ledger.totals().complete,
            ))
        ) {
          failures.add('repair_not_started_budget_insufficient');
          break;
        }
        if (!fixture) {
          failures.add('repair_not_started_feasibility_unproven');
          break;
        }
        try {
          repairPrompt = createRepairFeedback(previous, context.prompt);
        } catch (error) {
          if (
            !(error instanceof AnalysisError) ||
            error.code !== 'ANALYSIS_CONTEXT_LIMIT'
          )
            throw error;
          failures.add('repair_not_started_feasibility_unproven');
          break;
        }
        const blocked = checkFixtureRepairReservation(
          context.modelConfig,
          budget,
          context.prompt + repairPrompt,
        );
        if (blocked !== null) {
          failures.add(blocked);
          break;
        }
        if (fixture?.failureEvidence) {
          const prompt = context.prompt + repairPrompt;
          repairPromptMeasure = [
            Buffer.byteLength(prompt),
            Buffer.byteLength(JSON.stringify({ prompt })),
          ];
        }
      } catch (e) {
        const reported = readAnalysisAttemptFailure(e),
          accounting = budget.accountingSnapshot().records.at(-1)!;
        let c =
          returnGate && accounting.settlement === 'unknown'
            ? (accounting.firstFailure ?? reported)
            : reported;
        if (notice.entered && permitsPreviousAnalysisSnapshot(reported)) {
          // The callback can reject or return with unknown usage. Neither
          // turns an already-latched Host refusal into a recoverable tail
          // error. The collector records the network and protocol facts.
          if (
            accounting.settlement === 'unknown' &&
            accounting.firstFailure !== null &&
            !permitsPreviousAnalysisSnapshot(accounting.firstFailure)
          )
            c = accounting.firstFailure;
          else if (
            notice.returned &&
            fixture &&
            accounting.settlement === 'known' &&
            (!fixtureValidAtReceipt || !checkFixtureWitness())
          )
            c = 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED';
        }
        // Closing a pending grant is a no-op if the callback already did so.
        budget.fail(c);
        budget.noteFailure(c);
        // Reporting cannot replace an already-known refusal or permit publication.
        try {
          emit();
        } catch {
          throw new AnalysisError(c);
        }
        // W2 may select a prior eligible partial on a real ordinary throw.
        // The Result3/transaction fence below remains the publication gate.
        if (returnGate) {
          const w =
            returnGate.fullWindow && operation
              ? budget.ledger.fixtureEvidence(operation)?.ledger.attempts.at(-1)
                  ?.w
              : undefined;
          if (!selected || !fixtureCanContinueAfterThrow(w, c))
            throw new AnalysisError(c);
        } else if (c === 'B09_ANALYSIS_AUTH_EXPIRED')
          throw new AnalysisError(c);
        active();
        if (!permitsPreviousAnalysisSnapshot(c)) throw new AnalysisError(c);
        failures.add(c);
        break;
      } finally {
        closed = true;
      }
    }
    active();
    assertFixtureCaseProtocol(fixture);
    if (!selected) throw new AnalysisError('ANALYSIS_NO_ACCEPTED_ITEMS');
    if (budget.attempts > 1 && selectionReason !== 'repair_accepted')
      selectionReason = 'fallback_previous';
    const fixtureLedger =
      operation && fixture?.partialPublication === true
        ? budget.ledger.fixtureEvidence(operation)?.ledger
        : undefined;
    // Only the explicit storage-evidence route may publish a natural W2 projection.
    // It never enables successful file admission or the legacy write path.
    if (
      operation &&
      fixtureProjectionStage(
        fixtureLedger,
        selectionReason,
        fixture?.repairEvidence === true,
        null,
      ) === 'blocked'
    )
      throw new AnalysisError('B09_EVAL_W2_RESULT_NOT_READY');
    const { checked, receipt } = selected,
      ledger = fixtureLedger ?? budget.domainSnapshot(),
      complete = ledger.totals.complete;
    const partial =
      !ledger.totals.known ||
      !checked.ok ||
      checked.missingEvidence ||
      checked.report.truncated ||
      context.truncated ||
      context.source.artifact.status === 'partial';
    if (
      operation &&
      fixtureProjectionStage(
        fixtureLedger,
        selectionReason,
        fixture?.repairEvidence === true,
        partial,
      ) !== 'eligible'
    )
      throw new AnalysisError('B09_EVAL_W2_RESULT_NOT_READY');
    const sections = checked.projectedSections.map((s) => ({
      ...s,
      cardId: analysisStableId(
        'pov-card-1',
        binding.paperId + ':' + binding.documentVersionId + ':' + s.kind,
      ),
      revisionId: randomUUID(),
      citations: s.claims.flatMap((c: any) =>
        c.evidence.map((e: any) => {
          const b = context.source.blocks.find((b) => b.id === e.blockId)!;
          return {
            blockId: b.id,
            documentVersionId: b.documentVersionId,
            parseArtifactId: b.parseArtifactId,
            pdfSha256: b.pdfSha256,
            pageIndex: b.pageIndex,
            coordinateQuality: b.coordinateQuality,
            quoteSha256: analysisHash(e.quote),
          };
        }),
      ),
    }));
    const result = {
      schemaVersion: operation ? 3 : 2,
      analysisRunId: runId,
      ...binding,
      cacheKey: context.cacheKey,
      sourceSha256: context.sourceSha256,
      harnessVersion: context.harnessVersion,
      harnessSha256: context.harnessSha256,
      schemaSha256: context.schemaSha256,
      scope: context.scope,
      modelRef: {
        provider: context.modelConfig.provider,
        model: context.modelConfig.model,
        api: context.modelConfig.api,
        configSha256: analysisHash(analysisCanonical(context.modelConfig)),
        responseModel: receipt.responseModel ?? null,
        responseId: receipt.responseId ?? null,
      },
      status: partial ? 'partial' : 'completed',
      context: {
        selectedBlockCount: context.selectedBlocks.length,
        indexTotal: context.indexTotal,
        truncated: context.truncated,
      },
      sections,
      classification: reconcileAnalysisClassification(
        checked.acceptedLabels,
        context.source,
        runId,
        2,
        operation !== undefined,
      ),
      validation: {
        schema: 'passed',
        evidence: checked.missingEvidence || !checked.ok ? 'missing' : 'passed',
        numbers: partial ? 'unknown' : 'passed',
        semantic: 'not_manually_verified',
        modelConfidenceIsCorrectness: false,
      },
      usage: {
        attempts: ledger.attempts.length,
        usageKnown: ledger.totals.known,
        requests: complete?.requests ?? null,
        toolCalls: complete?.toolCalls ?? null,
        tokens: complete?.tokens ?? null,
        costUsd: complete?.costUsd ?? null,
      },
      attempts: ledger.attempts.map((a) => ({
        index: a.attemptIndex,
        accepted: a.candidate === 'accepted',
        codes: a.firstFailure ? [a.firstFailure] : [],
        requests: a.knownUsage?.requests ?? null,
        tokens: a.knownUsage?.tokens ?? null,
        costUsd: a.knownUsage?.costUsd ?? null,
      })),
      failureCodes: [...failures].slice(0, 32),
      createdAt: new Date(operation?.now() ?? Date.now()).toISOString(),
      contractRef: {
        candidateVersion: ANALYSIS_CONTRACT_VERSION,
        rulesSha256: ANALYSIS_RULES_SHA256,
        lifecycleProfileVersion: operation
          ? W2_FIXTURE_PROFILE
          : fixture
            ? SYNTHETIC_DIRECT_SUBMIT_FINAL_PROFILE.version
            : 'unproven-1',
      },
      validationReport: checked.report,
      attemptLedger: ledger,
      projection: {
        attemptId: checked.report.attemptId,
        candidateDigest: checked.report.candidateDigest,
        validationReportDigest: analysisContractDigest(checked.report),
        selectionReason,
      },
    };
    if (operation) active();
    if (
      !(operation
        ? validateFixtureResultStructure(
            result,
            fixture?.storageResult === true,
          )
        : validateAnalysisResultStructure(result))
    ) {
      projectionRefused = operation !== undefined;
      throw new AnalysisError('ANALYSIS_RESULT_INVALID');
    }
    active();
    return {
      status: result.status,
      result,
      context,
      deadlineAtMs: deadline,
      attempts: budget.attempts,
      attemptAccounting: budget.accountingSnapshot(),
      validationReports: undefined,
    };
  } catch (e) {
    thrown = true;
    throw e;
  } finally {
    try {
      emit();
    } catch (e) {
      if (!thrown) throw e;
    } finally {
      window.dispose();
    }
  }
}
