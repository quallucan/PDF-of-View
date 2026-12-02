import { randomUUID } from 'node:crypto';
import { runAnalysisV2, type AnalysisExecutionV2 } from './orchestrator-v2.js';
import { types as nodeTypes } from 'node:util';
import type {
  ModelConfig,
  ModelReceipt,
} from '@pdf-of-view/contracts/ipc-types';
import { createModelDeadline } from '@pdf-of-view/contracts/model-security';
import {
  buildAnalysisContext,
  analysisHash,
  analysisCanonical,
  analysisStableId,
} from './context-builder.js';
import {
  validateAnalysisCandidate,
  validateAnalysisResultStructure,
} from './validator.js';
import { reconcileAnalysisClassification } from './classification.js';
import { AnalysisBudget } from './budget.js';
import type { AttemptAccounting } from './attempt-ledger.js';
import {
  AnalysisError,
  SECTION_KINDS,
  type AnalysisSource,
  type AnalysisModel,
  type AnalysisScope,
  type AnalysisBudgetConfig,
  type AnalysisSection,
  type AnalysisLabel,
} from './types.js';
function unknown(kind: AnalysisSection['kind']): AnalysisSection {
  return {
    kind,
    claims: [
      {
        state: 'unknown',
        nature: 'model_inference',
        text: null,
        evidence: [],
        missingEvidenceReason: 'analysis_not_established',
        numbers: [],
      },
    ],
  };
}
const own = (e: unknown, name: string) =>
  e !== null && typeof e === 'object' && !nodeTypes.isProxy(e)
    ? Object.getOwnPropertyDescriptor(e, name)?.value
    : undefined;
const code = (e: unknown) => {
  const c = own(e, 'code');
  return typeof c === 'string' && /^[A-Z0-9_]{1,128}$/.test(c)
    ? c
    : 'ANALYSIS_MODEL_FAILED';
};
export class AnalysisOrchestrator {
  constructor(readonly model: AnalysisModel) {}
  async run(
    input: {
      source: AnalysisSource;
      config: ModelConfig;
      credentialMode: 'memory' | 'system';
      scope?: AnalysisScope;
      budget?: AnalysisBudgetConfig;
      contractVersion?: 1 | 2;
    },
    options: AnalysisExecutionV2 = {},
  ): Promise<any> {
    if (
      input.contractVersion !== undefined &&
      ![1, 2].includes(input.contractVersion)
    )
      throw new AnalysisError('ANALYSIS_INPUT_INVALID');
    if (input.contractVersion === 2)
      return runAnalysisV2(this.model, input, options);
    const budget = new AnalysisBudget(input.budget, options.signal),
      context = buildAnalysisContext(
        input.source,
        input.config,
        input.scope ?? 'overview',
        {
          generation: {
            maxOutputTokens: budget.policy.maxOutputTokens,
            maxAttempts: budget.policy.maxAttempts,
          },
        },
      ),
      window = createModelDeadline(
        Math.min(
          budget.deadlineAtMs,
          options.deadlineAtMs ?? Number.MAX_SAFE_INTEGER,
        ),
        options.signal,
      ),
      active = () => {
        budget.check();
        window.check();
      };
    const runId = randomUUID();
    budget.bindAccounting(
      {
        parentRunId: runId,
        paperId: context.source.paperId,
        documentVersionId: context.source.documentVersionId,
        parseArtifactId: context.source.artifact.id,
        pdfSha256: context.source.pdfSha256,
        provider: context.modelConfig.provider,
        model: context.modelConfig.model,
        api: context.modelConfig.api,
        receiptConfigSha256: analysisHash(JSON.stringify(context.modelConfig)),
      },
      Math.min(
        budget.deadlineAtMs,
        options.deadlineAtMs ?? Number.MAX_SAFE_INTEGER,
      ),
    );
    const emitAccounting = () =>
      options.onAttemptAccounting?.(budget.accountingSnapshot());
    const attempts: any[] = [],
      failures = new Set<string>();
    let hadThrown = false;
    let selected: AnalysisSection[] = [],
      labels: AnalysisLabel[] = [],
      accepted = false,
      missing = true,
      lastReceipt: ModelReceipt | undefined;
    try {
      active();
      if (
        budget.policy.maxCostUsd !== undefined &&
        !context.modelConfig.pricing
      )
        throw new AnalysisError('ANALYSIS_PRICE_UNKNOWN');
      while (budget.canRepair()) {
        active();
        const limits = budget.begin();
        let charged = false;
        let attemptFinished = false;
        const receiveReceipt = (receipt: ModelReceipt) => {
          if (attemptFinished || charged)
            throw new AnalysisError('ANALYSIS_BUDGET_STATE');
          budget.finish(receipt);
          lastReceipt = receipt;
          charged = true;
        };
        try {
          const repair = failures.size
            ? '\nHost validation failed on the preceding candidate. Repair only these codes within the same bound document, and submit once: ' +
              JSON.stringify([...failures].slice(-16))
            : '';
          const response = await this.model.analyzeCandidate(
            {
              config: context.modelConfig,
              credentialMode: input.credentialMode,
              limits,
              scope: {
                paperId: context.source.paperId,
                documentVersionId: context.source.documentVersionId,
              },
              analysis: {
                prompt: context.prompt + repair,
                parseArtifactId: context.source.artifact.id,
                candidateSchema: context.candidateSchema,
              },
            },
            {
              signal: window.signal,
              onReceipt: receiveReceipt,
              onDiagnostic: (value) => {
                if (!attemptFinished) budget.observePhase(value);
              },
              deadlineAtMs: Math.min(
                budget.deadlineAtMs,
                options.deadlineAtMs ?? Number.MAX_SAFE_INTEGER,
              ),
            },
          );
          lastReceipt = response.receipt;
          budget.receivedCandidate();
          if (!charged) receiveReceipt(response.receipt);
          active();
          if (!budget.usageKnown)
            throw new AnalysisError('ANALYSIS_USAGE_INVALID');
          const checked = validateAnalysisCandidate(
            response.candidate,
            context,
          );
          budget.recordValidation(checked.ok, checked.codes);
          for (const c of checked.codes) failures.add(c);
          emitAccounting();
          attempts.push({
            index: budget.attempts,
            accepted: checked.ok,
            codes: checked.codes,
            ...budget.legacyAttemptUsage(budget.attempts),
          });
          if (checked.usableSections.length) selected = checked.usableSections;
          if (checked.ok) {
            selected = checked.candidate!.sections;
            labels = checked.candidate!.classification;
            accepted = true;
            missing = checked.missingEvidence;
            break;
          }
        } catch (error) {
          const c = code(error);
          if (!charged) budget.fail(c, own(error, 'workerExited') === true);
          budget.noteFailure(c);
          emitAccounting();
          active();
          if (
            [
              'MODEL_CANCELLED',
              'MODEL_DEADLINE_EXCEEDED',
              'ANALYSIS_CANCELLED',
              'ANALYSIS_TIMEOUT',
            ].includes(c)
          )
            throw error;
          failures.add(c);
          attempts.push({
            index: budget.attempts,
            accepted: false,
            codes: [c],
            ...budget.legacyAttemptUsage(budget.attempts),
          });
          break;
        } finally {
          attemptFinished = true;
        }
      }
      active();
      const kinds =
          context.scope === 'overview' ? SECTION_KINDS : [context.scope],
        rawSections = kinds.map(
          (kind) => selected.find((s) => s.kind === kind) ?? unknown(kind),
        );
      missing ||= rawSections.some((s) =>
        s.claims.some((c) => !c.evidence.length || c.state === 'unknown'),
      );
      const partial =
        !budget.usageKnown ||
        !accepted ||
        missing ||
        context.source.artifact.status === 'partial' ||
        context.truncated;
      const sections = rawSections.map((s) => ({
          ...s,
          cardId: analysisStableId(
            'pov-card-1',
            context.source.paperId +
              ':' +
              context.source.documentVersionId +
              ':' +
              s.kind,
          ),
          revisionId: randomUUID(),
          citations: s.claims.flatMap((c) =>
            c.evidence.map((e) => {
              const b = context.source.blocks.find((b) => b.id === e.blockId);
              if (!b) throw new AnalysisError('ANALYSIS_EVIDENCE_UNKNOWN');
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
        })),
        usage = budget.snapshot();
      const result = {
        schemaVersion: 1,
        analysisRunId: runId,
        paperId: context.source.paperId,
        documentVersionId: context.source.documentVersionId,
        parseArtifactId: context.source.artifact.id,
        pdfSha256: context.source.pdfSha256,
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
          responseModel: lastReceipt?.responseModel ?? null,
          responseId: lastReceipt?.responseId ?? null,
        },
        status: partial ? 'partial' : 'completed',
        context: {
          selectedBlockCount: context.selectedBlocks.length,
          indexTotal: context.indexTotal,
          truncated: context.truncated,
        },
        sections,
        classification: reconcileAnalysisClassification(
          labels,
          context.source,
          runId,
        ),
        validation: {
          schema: 'passed',
          evidence: missing ? 'missing' : 'passed',
          numbers: rawSections.some((s) =>
            s.claims.some(
              (c) =>
                c.state === 'unknown' ||
                c.numbers.some((n) => n.normalizedValue === null),
            ),
          )
            ? 'unknown'
            : 'passed',
          semantic: 'not_manually_verified',
          modelConfidenceIsCorrectness: false,
        },
        usage: { ...usage, tokens: usage.usageKnown ? usage.tokens : null },
        attempts,
        failureCodes: [...failures].slice(0, 32),
        createdAt: new Date().toISOString(),
      };
      if (!validateAnalysisResultStructure(result))
        throw new AnalysisError('ANALYSIS_RESULT_INVALID');
      active();
      return {
        status: result.status,
        result,
        context,
        deadlineAtMs: Math.min(
          budget.deadlineAtMs,
          options.deadlineAtMs ?? Number.MAX_SAFE_INTEGER,
        ),
        attempts: budget.attempts,
        attemptAccounting: budget.accountingSnapshot(),
      };
    } catch (error) {
      hadThrown = true;
      throw error;
    } finally {
      try {
        emitAccounting();
      } catch (error) {
        if (!hadThrown) throw error;
      } finally {
        window.dispose();
      }
    }
  }
}
