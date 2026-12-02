import type { LibraryDatabase } from '../storage/database.js';
import type { JobExecution } from '../jobs/state-machine.js';
import type { ModelConfig } from '@pdf-of-view/contracts/ipc-types';
import { SYNTHETIC_DIRECT_SUBMIT_FINAL_PROFILE } from '@pdf-of-view/contracts/analysis-contract';
import { StorageError } from '../storage/safety.js';
import {
  AnalysisError,
  type AnalysisModel,
  type AnalysisScope,
  type AnalysisBudgetConfig,
} from './types.js';
import { snapshotAnalysisSource } from './source.js';
import { buildAnalysisContext, analysisSourceHash } from './context-builder.js';
import { AnalysisBudget } from './budget.js';
import { AnalysisOrchestrator } from './orchestrator.js';
import {
  assertFixtureCaseProtocol,
  fixtureOperationFor,
  type AnalysisExecutionV2,
} from './orchestrator-v2.js';
import type { AttemptAccounting } from './attempt-ledger.js';
export { snapshotAnalysisSource } from './source.js';

// Match the actual Service refusal, not another stage's identically named code.
// This observation belongs to the caught error and is never serialized.
type FixtureSourceRecheckRefusal = 'ANALYSIS_INPUT_CHANGED' | 'PAPER_DELETED';
const fixtureSourceRecheckRefusals = new WeakMap<
  object,
  FixtureSourceRecheckRefusal
>();
export function readFixtureSourceRecheckRefusal(
  error: unknown,
): FixtureSourceRecheckRefusal | null {
  return typeof error === 'object' && error !== null
    ? (fixtureSourceRecheckRefusals.get(error) ?? null)
    : null;
}

export type AnalysisStart = {
  documentVersionId: string;
  config: ModelConfig;
  credentialMode: 'memory' | 'system';
  scope?: AnalysisScope;
  budget?: AnalysisBudgetConfig;
  force?: boolean;
  contractVersion?: 1 | 2;
};
export class AnalysisService {
  constructor(
    readonly db: LibraryDatabase,
    readonly model: AnalysisModel,
  ) {}
  prepare(input: AnalysisStart) {
    const source = snapshotAnalysisSource(this.db, input.documentVersionId),
      policy = new AnalysisBudget(input.budget).policy,
      context = buildAnalysisContext(
        source,
        input.config,
        input.scope ?? 'overview',
        {
          contractVersion: input.contractVersion,
          generation: {
            maxOutputTokens: policy.maxOutputTokens,
            maxAttempts: policy.maxAttempts,
          },
        },
      );
    return { source, policy, context };
  }
  async run(
    input: AnalysisStart,
    options: {
      execution?: JobExecution;
      signal?: AbortSignal;
      deadlineAtMs?: number;
      expectedCacheKey?: string;
      onAttemptAccounting?: (value: AttemptAccounting) => void;
      onValidationReport?: AnalysisExecutionV2['onValidationReport'];
      onDomainEvidence?: AnalysisExecutionV2['onDomainEvidence'];
      contractFixture?: AnalysisExecutionV2['contractFixture'];
      evidenceIdentity?: AnalysisExecutionV2['evidenceIdentity'];
    } = {},
  ): Promise<any> {
    const operation = fixtureOperationFor(
      options.contractFixture,
      options.deadlineAtMs,
      input.credentialMode,
    );
    if (operation && (options.execution || input.force !== true))
      throw new AnalysisError('ANALYSIS_INPUT_INVALID');
    const now = operation?.now ?? (() => Date.now());
    const signal = options.signal ?? options.execution?.signal;
    let deadline = Math.min(
      options.deadlineAtMs ?? Infinity,
      options.execution?.deadlineAtMs ?? Infinity,
    );
    const timeActive = () => {
      if (operation) {
        const at = operation.now();
        if (at >= operation.deadlineAtMs)
          throw new StorageError('B09_ANALYSIS_AUTH_EXPIRED');
        if (signal?.aborted) throw new StorageError('ANALYSIS_CANCELLED');
        if (at >= deadline) throw new StorageError('ANALYSIS_TIMEOUT');
        return;
      }
      if (signal?.aborted) throw new AnalysisError('ANALYSIS_CANCELLED');
      if (now() >= deadline) throw new StorageError('ANALYSIS_TIMEOUT');
    };
    const active = () => {
      timeActive();
      options.execution?.assertActive();
    };
    active();
    if (
      !['memory', 'system'].includes(input.credentialMode) ||
      (input.force !== undefined && typeof input.force !== 'boolean') ||
      (options.contractFixture !== undefined &&
        (input.contractVersion !== 2 ||
          (!operation &&
            (input.credentialMode !== 'memory' ||
              options.contractFixture.lifecycleProfile !==
                SYNTHETIC_DIRECT_SUBMIT_FINAL_PROFILE.version ||
              typeof options.contractFixture.checkSettledAttempt !==
                'function' ||
              typeof options.contractFixture.checkCaseProtocol !==
                'function'))))
    )
      throw new AnalysisError('ANALYSIS_INPUT_INVALID');
    const source = snapshotAnalysisSource(this.db, input.documentVersionId),
      policy = new AnalysisBudget(input.budget, signal).policy,
      context = buildAnalysisContext(
        source,
        input.config,
        input.scope ?? 'overview',
        {
          contractVersion: input.contractVersion,
          lifecycleProfileVersion:
            input.contractVersion === 2
              ? (options.contractFixture?.lifecycleProfile ?? 'unproven-1')
              : undefined,
          generation: {
            maxOutputTokens: policy.maxOutputTokens,
            maxAttempts: policy.maxAttempts,
          },
        },
      );
    active();
    if (
      options.expectedCacheKey &&
      options.expectedCacheKey !== context.cacheKey
    )
      throw new AnalysisError('ANALYSIS_INPUT_CHANGED');
    const cached = input.force
      ? null
      : this.db.findCachedAnalysis(source.documentVersionId, context.cacheKey);
    if (cached) {
      active();
      if (options.execution) {
        options.execution.prepareCommit();
        this.db.transaction((w) => {
          active();
          options.execution!.completeInline(
            w,
            this.summary(cached, true),
            cached.status,
          );
          timeActive();
        });
      }
      return { status: cached.status, result: cached, cacheHit: true };
    }
    const outcome = await new AnalysisOrchestrator(this.model).run(
      { ...input, source },
      {
        signal,
        deadlineAtMs: Number.isFinite(deadline) ? deadline : undefined,
        onAttemptAccounting: options.onAttemptAccounting,
        onValidationReport: options.onValidationReport,
        onDomainEvidence: options.onDomainEvidence,
        contractFixture: options.contractFixture,
        evidenceIdentity: options.evidenceIdentity,
      },
    );
    deadline = Math.min(deadline, outcome.deadlineAtMs);
    active();
    const observeRecheck =
      operation && options.contractFixture?.failureEvidence === true;
    let rechecked: ReturnType<typeof snapshotAnalysisSource>;
    try {
      rechecked = snapshotAnalysisSource(this.db, input.documentVersionId);
    } catch (error) {
      if (
        observeRecheck &&
        error instanceof StorageError &&
        error.code === 'PAPER_DELETED'
      )
        fixtureSourceRecheckRefusals.set(error, 'PAPER_DELETED');
      throw error;
    }
    if (analysisSourceHash(rechecked) !== outcome.context.sourceSha256) {
      const error = new AnalysisError('ANALYSIS_INPUT_CHANGED');
      if (observeRecheck)
        fixtureSourceRecheckRefusals.set(error, 'ANALYSIS_INPUT_CHANGED');
      throw error;
    }
    options.execution?.prepareCommit();
    active();
    // Recheck at the write boundary after awaiting the orchestrator. A
    // fixture event can arrive while that result is being handed back.
    assertFixtureCaseProtocol(options.contractFixture);
    const fixturePublication =
      options.contractFixture?.partialPublication === true
        ? operation
        : undefined;
    this.db.transaction((w) => {
      active();
      if (fixturePublication)
        w.putFixtureAnalysisResult(
          outcome.result,
          fixturePublication,
          outcome.context,
        );
      else w.putAnalysisResult(outcome.result);
      active();
      if (options.execution)
        options.execution.completeInline(
          w,
          this.summary(outcome.result, false),
          outcome.status,
        );
      timeActive();
    }, fixturePublication);
    return {
      status: outcome.status,
      result: outcome.result,
      cacheHit: false,
      attemptAccounting: outcome.attemptAccounting,
    };
  }
  get(id: string): any {
    const value = this.db.getAnalysisRun(id);
    if (!value) throw new StorageError('ANALYSIS_NOT_FOUND');
    return value;
  }
  summary(result: any, cacheHit: boolean) {
    return {
      status: result.status,
      paperId: result.paperId,
      documentVersionId: result.documentVersionId,
      analysisRunId: result.analysisRunId,
      parseArtifactId: result.parseArtifactId,
      cacheKey: result.cacheKey,
      cacheHit,
      sectionCount: result.sections.length,
      modelRequests: cacheHit ? 0 : result.usage.requests,
      totalTokens: cacheHit ? 0 : result.usage.tokens,
      estimatedCostUsd: cacheHit ? 0 : result.usage.costUsd,
      usageKnown: cacheHit ? true : result.usage.usageKnown,
      analysisAttempts: cacheHit ? 0 : result.usage.attempts,
    };
  }
}
