import {
  loadAnalysisHarness,
  analysisCanonical,
} from '../analysis/context-builder.js';
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtemp, rm, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  ModelConfig,
  ModelLimits,
  ModelReceipt,
  ModelScopeInput,
  NormalizedModelEvent,
} from '@pdf-of-view/contracts/ipc-types';
import {
  ModelBoundaryError,
  createModelDeadline,
  createModelPhaseEmitter,
  normalizeModelPhaseDiagnostic,
  validateModelConfig,
  validateModelLimits,
  normalizeProviderError,
  normalizeModelOutputLimitDiagnostic,
  normalizeModelBudgetDiagnostic,
  redactValue,
} from '@pdf-of-view/contracts/model-security';
import type { LibraryDatabase } from '../storage/database.js';
import type {
  ModelOutputLimitDiagnostic,
  ModelBudgetDiagnostic,
  ModelPhaseDiagnostic,
} from '@pdf-of-view/contracts/model-security';
import {
  createCredentialStore,
  type CredentialMode,
} from '../platform/credential-store.js';
import { workerEnvironment } from '../platform/process-supervisor.js';
import { historyCard } from '../library/history-query.js';
import { CredentialBroker, validProvider } from './credential-broker.js';
type AnalysisBridge = {
  prompt: string;
  parseArtifactId: string;
  candidateSchema: Record<string, unknown>;
  acceptSubmission: (value: unknown) => void;
};
type Scope = {
  paperId: string;
  documentVersionId: string;
  parseArtifactId: string;
  pdfSha256: string;
};
const entry = fileURLToPath(
  new URL('../../../agent-worker/dist/pi-adapter.js', import.meta.url),
);
const id = (v: unknown): v is string =>
  typeof v === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(v);
export class ModelService {
  #closed = false;
  #running = false;
  #brokers = new Map<CredentialMode, Promise<CredentialBroker>>();
  #workers = new Map<AbortController, Promise<unknown>>();
  constructor(
    readonly database?: LibraryDatabase,
    readonly options: { temporaryRoot?: string } = {},
  ) {}
  #active() {
    if (this.#closed) throw new ModelBoundaryError('MODEL_SERVICE_CLOSED');
  }
  async #broker(mode: CredentialMode) {
    this.#active();
    if (!['memory', 'system'].includes(mode))
      throw new ModelBoundaryError('INVALID_CREDENTIAL_MODE');
    let b = this.#brokers.get(mode);
    if (!b) {
      b = createCredentialStore({ profileId: 'runtime-models', mode }).then(
        (store) => new CredentialBroker(store),
      );
      this.#brokers.set(mode, b);
    }
    return b;
  }
  async setCredential(provider: string, secret: unknown, mode: CredentialMode) {
    return (await this.#broker(mode)).set(provider, secret);
  }
  async removeCredential(provider: string, mode: CredentialMode) {
    return (await this.#broker(mode)).remove(provider);
  }
  async credentialStatus(mode: CredentialMode) {
    return (await this.#broker(mode)).status;
  }
  #scope(value: ModelScopeInput): Scope {
    if (
      !this.database ||
      !value ||
      typeof value !== 'object' ||
      Object.keys(value).some(
        (k) => !['paperId', 'documentVersionId'].includes(k),
      ) ||
      !id(value.paperId) ||
      !id(value.documentVersionId)
    )
      throw new ModelBoundaryError('MODEL_SCOPE_INVALID');
    const paper = this.database.getPaper(value.paperId),
      doc = this.database.getDocumentVersion(value.documentVersionId);
    if (
      !paper ||
      !doc ||
      doc.paperId !== paper.id ||
      this.database.getLibrarySettings(paper.id).deletedAt
    )
      throw new ModelBoundaryError('MODEL_SCOPE_INVALID');
    const artifact = this.database
      .listParseArtifacts(doc.id)
      .find((a) => ['completed', 'partial'].includes(a.status));
    if (!artifact || artifact.pdfSha256 !== doc.pdfSha256)
      throw new ModelBoundaryError('MODEL_SCOPE_INVALID');
    return {
      paperId: paper.id,
      documentVersionId: doc.id,
      parseArtifactId: artifact.id,
      pdfSha256: doc.pdfSha256,
    };
  }
  async #tool(
    scope: Scope,
    call: Record<string, any>,
    signal: AbortSignal,
    acceptSubmission?: (value: unknown) => void,
  ) {
    const active = () => {
      if (signal.aborted) throw new ModelBoundaryError('TOOL_CANCELLED');
      const d = this.database!,
        paper = d.getPaper(scope.paperId),
        doc = d.getDocumentVersion(scope.documentVersionId),
        parse = d.getParseArtifact(scope.parseArtifactId);
      if (
        !paper ||
        !doc ||
        !parse ||
        d.getLibrarySettings(paper.id).deletedAt ||
        doc.paperId !== paper.id ||
        doc.pdfSha256 !== scope.pdfSha256 ||
        parse.documentVersionId !== doc.id ||
        parse.pdfSha256 !== doc.pdfSha256
      )
        throw new ModelBoundaryError('TOOL_SCOPE_FORBIDDEN');
    };
    active();
    if (
      !call ||
      typeof call !== 'object' ||
      !call.scope ||
      Object.keys(call.scope).length !== 4 ||
      Object.keys(scope).some((k) => call.scope[k] !== scope[k as keyof Scope])
    )
      throw new ModelBoundaryError('TOOL_SCOPE_FORBIDDEN');
    if (call.name === 'submit_analysis') {
      if (!acceptSubmission) throw new ModelBoundaryError('TOOL_UNKNOWN');
      if (
        !call.args ||
        typeof call.args !== 'object' ||
        Array.isArray(call.args) ||
        Object.keys(call.args).length !== 1 ||
        !Object.hasOwn(call.args, 'candidate')
      )
        throw new ModelBoundaryError('TOOL_ARGUMENTS_INVALID');
      const text = JSON.stringify(call.args.candidate);
      if (typeof text !== 'string' || Buffer.byteLength(text) > 24576)
        throw new ModelBoundaryError('TOOL_RESULT_LIMIT');
      active();
      acceptSubmission(JSON.parse(text));
      active();
      return { received: true, hostValidationPending: true, persisted: false };
    }
    // One pure validation policy shared with the worker, imported from our own
    // compiled, packaged module. It has no SDK runtime/default resource imports.
    const policy = await import(
        new URL('../../../agent-worker/dist/tools.js', import.meta.url).href
      ),
      checked = policy.validateDomainCall(scope, call.name, call.args) as {
        name: string;
        args: Record<string, any>;
      };
    active();
    const d = this.database!,
      args = checked.args,
      blocks = () => d.listEvidenceBlocks(scope.parseArtifactId);
    let result: unknown;
    if (checked.name === 'get_paper_metadata')
      result = {
        paperId: scope.paperId,
        documentVersionId: scope.documentVersionId,
        metadata: historyCard(d, d.getPaper(scope.paperId)!),
        untrustedDocumentData: true,
      };
    else if (checked.name === 'list_sections') {
      const all = blocks(),
        start =
          args.afterBlockId === undefined
            ? 0
            : all.findIndex((b) => b.id === args.afterBlockId) + 1;
      if (args.afterBlockId !== undefined && start === 0)
        throw new ModelBoundaryError('TOOL_SCOPE_FORBIDDEN');
      const page = all.slice(start, start + 20);
      result = {
        documentVersionId: scope.documentVersionId,
        parseArtifactId: scope.parseArtifactId,
        blocks: page.map((b) => ({
          blockId: b.id,
          pageIndex: b.pageIndex,
          blockIndex: b.blockIndex,
          textPreview: b.text.slice(0, 128),
          textTruncated: b.text.length > 128,
        })),
        nextBlockId:
          start + page.length < all.length ? (page.at(-1)?.id ?? null) : null,
        untrustedDocumentData: true,
      };
    } else if (checked.name === 'read_evidence_blocks') {
      const items = args.blockIds.map((value: string) =>
        d.getEvidenceBlock(value),
      );
      if (
        items.some(
          (b: any) =>
            !b ||
            b.documentVersionId !== scope.documentVersionId ||
            b.parseArtifactId !== scope.parseArtifactId ||
            b.pdfSha256 !== scope.pdfSha256,
        )
      )
        throw new ModelBoundaryError('TOOL_SCOPE_FORBIDDEN');
      result = { blocks: items, untrustedDocumentData: true };
    } else if (checked.name === 'search_paper_text') {
      const query = String(args.query).toLowerCase(),
        matches = blocks().filter((b) => b.text.toLowerCase().includes(query)),
        limit = Number(args.limit ?? 5);
      result = {
        blocks: matches.slice(0, limit),
        totalMatches: matches.length,
        truncated: matches.length > limit,
        untrustedDocumentData: true,
      };
    } else throw new ModelBoundaryError('TOOL_UNKNOWN');
    active();
    if (Buffer.byteLength(JSON.stringify(result)) > 24576)
      throw new ModelBoundaryError('TOOL_RESULT_LIMIT');
    return result;
  }
  async #worker(
    message: Record<string, unknown>,
    options: {
      signal?: AbortSignal;
      scope?: Scope;
      key?: string;
      timeoutMs?: number;
      maxToolCalls?: number;
      assertActive?: () => void;
      acceptSubmission?: (value: unknown) => void;
      onEvent?: (e: NormalizedModelEvent) => void;
      onDiagnostic?: (e: ModelPhaseDiagnostic) => unknown;
    } = {},
  ) {
    this.#active();
    options.assertActive?.();
    if (options.signal?.aborted)
      throw new ModelBoundaryError('MODEL_CANCELLED');
    if (this.#workers.size >= 2) throw new ModelBoundaryError('MODEL_BUSY');
    const controller = new AbortController(),
      promise = this.#startWorker(message, options, controller);
    this.#workers.set(controller, promise);
    try {
      return await promise;
    } finally {
      this.#workers.delete(controller);
    }
  }
  async #startWorker(
    message: Record<string, unknown>,
    options: {
      signal?: AbortSignal;
      scope?: Scope;
      key?: string;
      timeoutMs?: number;
      maxToolCalls?: number;
      assertActive?: () => void;
      acceptSubmission?: (value: unknown) => void;
      onEvent?: (e: NormalizedModelEvent) => void;
      onDiagnostic?: (e: ModelPhaseDiagnostic) => unknown;
    },
    controller: AbortController,
  ) {
    const deliverPhase = (event: unknown) => {
      const checked = normalizeModelPhaseDiagnostic(event);
      if (!checked) return;
      const safe = normalizeModelPhaseDiagnostic(
        redactValue(checked, options.key ? [options.key] : []),
      );
      if (!safe) return;
      try {
        Promise.resolve(options.onDiagnostic?.(safe)).catch(() => {});
      } catch {}
    };
    const phase = createModelPhaseEmitter(
      'host',
      options.onDiagnostic ? deliverPhase : undefined,
    );
    phase('host-start');
    let phaseMessages = 0,
      workerSequence = 0,
      workerElapsed = 0;
    const combined = options.signal
      ? AbortSignal.any([controller.signal, options.signal])
      : controller.signal;
    const active = () => {
      options.assertActive?.();
      if (combined.aborted || this.#closed)
        throw new ModelBoundaryError('MODEL_CANCELLED');
    };
    active();
    try {
      await access(entry);
    } catch {
      throw new ModelBoundaryError('MODEL_BUILD_REQUIRED');
    }
    active();
    const cwd = await mkdtemp(
      join(this.options.temporaryRoot ?? tmpdir(), 'pov-model-worker '),
    );
    try {
      active();
    } catch (error) {
      await rm(cwd, { recursive: true, force: true });
      throw error;
    }
    let child: ChildProcess | undefined;
    const promise = new Promise<{
      result: unknown;
      pid: number;
      toolCalls: number;
    }>((resolveWorker, rejectWorker) => {
      let failure: string | null = null,
        failureDiagnostic: ModelOutputLimitDiagnostic | undefined,
        failureBudgetDiagnostic: ModelBudgetDiagnostic | undefined,
        result: unknown,
        received = false,
        started = false,
        outputBytes = 0,
        messageCount = 0,
        toolCalls = 0,
        hardTimer: ReturnType<typeof setTimeout> | undefined;
      const send = (v: unknown) => {
        if (child?.connected)
          child.send(v as object, (error) => {
            if (error) stop('MODEL_WORKER_FAILED');
          });
      };
      const stop = (code: string) => {
        failure ??= code;
        sendAbort();
        hardTimer ??= setTimeout(() => child?.kill('SIGKILL'), 500);
      };
      const sendAbort = () => {
        if (child?.connected) {
          phase('abort-sent');
          child.send({ kind: 'abort' }, () => {});
        }
      };
      const onAbort = () => {
        let absolute = false;
        try {
          absolute =
            Object.getOwnPropertyDescriptor(combined.reason ?? {}, 'code')
              ?.value === 'MODEL_DEADLINE_EXCEEDED';
        } catch {}
        phase(absolute ? 'absolute-deadline' : 'cancelled');
        stop('MODEL_CANCELLED');
      };
      const allowed = () => {
        try {
          active();
          return true;
        } catch (error) {
          stop(normalizeProviderError(error).code);
          return false;
        }
      };
      const timer = setTimeout(() => {
        phase('watchdog-fired');
        stop('MODEL_TIMEOUT');
      }, options.timeoutMs ?? 30000);
      try {
        active();
        child = spawn(process.execPath, ['--max-old-space-size=384', entry], {
          cwd,
          env: workerEnvironment(cwd),
          shell: false,
          windowsHide: true,
          stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
        });
        phase('worker-spawn');
      } catch {
        clearTimeout(timer);
        void rm(cwd, { recursive: true, force: true }).finally(() =>
          rejectWorker(new ModelBoundaryError('MODEL_WORKER_FAILED')),
        );
        return;
      }
      child.on('error', () => {
        failure ??= 'MODEL_WORKER_FAILED';
      });
      for (const stream of [child.stdout, child.stderr])
        stream?.on('data', (b: Buffer) => {
          outputBytes += b.length;
          if (outputBytes > 65536) stop('MODEL_WORKER_OUTPUT_LIMIT');
        });
      const requests = new Set<string>();
      child.on('message', (value: unknown) => {
        const v = value as Record<string, any>;
        // Non-authoritative diagnostics have a separate bound, and remain
        // observable during abort/exit without changing the1024 normal cap.
        if (v?.kind === 'phase') {
          if (
            !options.onDiagnostic ||
            ++phaseMessages > 64 ||
            Object.keys(v).length !== 2
          )
            return;
          const d = normalizeModelPhaseDiagnostic(v.event);
          if (
            !d ||
            d.origin !== 'worker' ||
            d.sequence <= workerSequence ||
            d.elapsedMs < workerElapsed
          )
            return;
          workerSequence = d.sequence;
          workerElapsed = d.elapsedMs;
          deliverPhase(d);
          return;
        }
        if (failure || !allowed()) return;
        if (
          ++messageCount > 1024 ||
          Buffer.byteLength(JSON.stringify(value)) > 65536
        ) {
          stop('MODEL_WORKER_OUTPUT_LIMIT');
          return;
        }
        if (v?.kind === 'boot' && !started) {
          started = true;
          phase('worker-boot');
          // A synchronous observer can cancel, close or cross the lease.
          if (failure || !allowed()) return;
          send(message);
          phase('run-sent');
          return;
        }
        if (v?.kind === 'event') {
          const e = redactValue(
            v.event,
            options.key ? [options.key] : [],
          ) as NormalizedModelEvent;
          if (
            !e ||
            ![
              'model-start',
              'text-delta',
              'tool-start',
              'tool-end',
              'model-settled',
            ].includes(e.type) ||
            !Number.isSafeInteger(e.sequence)
          ) {
            stop('MODEL_WORKER_FAILED');
            return;
          }
          options.onEvent?.(e);
          allowed();
          return;
        }
        if (v?.kind === 'tool') {
          if (
            !options.scope ||
            typeof v.id !== 'string' ||
            !/^tool-\d+$/.test(v.id) ||
            requests.has(v.id)
          ) {
            stop('MODEL_WORKER_FAILED');
            return;
          }
          if (toolCalls >= (options.maxToolCalls ?? 16)) {
            failureBudgetDiagnostic =
              normalizeModelBudgetDiagnostic(
                {
                  schemaVersion: 1,
                  kind: 'pov-model-budget-diagnostic-v1',
                  boundary: 'tool_calls',
                  requestIndex: 0,
                  observed: toolCalls + 1,
                  limit: options.maxToolCalls ?? 16,
                  reportedTokens: null,
                  reservedTokens: null,
                },
                'MODEL_TOOL_FAILED',
              ) ?? undefined;
            stop('MODEL_TOOL_FAILED');
            return;
          }
          toolCalls++;
          requests.add(v.id);
          void this.#tool(
            options.scope,
            v.call,
            combined,
            options.acceptSubmission,
          ).then(
            (value) => {
              if (!combined.aborted && allowed())
                send({ kind: 'tool-result', id: v.id, value });
            },
            (error) => {
              if (!combined.aborted && allowed()) {
                const code = (error as { code?: string })?.code;
                send({
                  kind: 'tool-result',
                  id: v.id,
                  error:
                    typeof code === 'string' && /^TOOL_[A-Z_]{1,48}$/.test(code)
                      ? code
                      : 'TOOL_HOST_FAILED',
                });
              }
            },
          );
          return;
        }
        if (v?.kind === 'failure') {
          const code = normalizeProviderError(v.error).code;
          const diagnostic =
            v.diagnostic === undefined
              ? undefined
              : normalizeModelOutputLimitDiagnostic(
                  redactValue(v.diagnostic, options.key ? [options.key] : []),
                );
          if (
            v.diagnostic !== undefined &&
            (!diagnostic || code !== 'MODEL_OUTPUT_LIMIT')
          ) {
            stop('MODEL_WORKER_FAILED');
            return;
          }
          const budgetDiagnostic = normalizeModelBudgetDiagnostic(
            v.budgetDiagnostic,
            code,
          );
          if (v.budgetDiagnostic !== undefined && !budgetDiagnostic) {
            stop('MODEL_WORKER_FAILED');
            return;
          }
          failure = code;
          failureDiagnostic = diagnostic ?? undefined;
          failureBudgetDiagnostic =
            normalizeModelBudgetDiagnostic(
              redactValue(budgetDiagnostic, options.key ? [options.key] : []),
              code,
            ) ?? undefined;
          return;
        }
        if (v?.kind === 'result' && !received) {
          received = true;
          result = redactValue(v.result, options.key ? [options.key] : []);
          return;
        }
        stop('MODEL_WORKER_FAILED');
      });
      combined.addEventListener('abort', onAbort, { once: true });
      if (combined.aborted) onAbort();
      child.once('close', (code, signal) => {
        phase('worker-close', 0, {
          exitCode: code,
          exitSignal:
            signal === null
              ? null
              : ['SIGKILL', 'SIGTERM', 'SIGINT'].includes(signal)
                ? (signal as 'SIGKILL' | 'SIGTERM' | 'SIGINT')
                : 'other',
        });
        clearTimeout(timer);
        if (hardTimer) clearTimeout(hardTimer);
        combined.removeEventListener('abort', onAbort);
        void rm(cwd, { recursive: true, force: true }).then(
          () => {
            try {
              active();
            } catch (error) {
              rejectWorker(
                new ModelBoundaryError(normalizeProviderError(error).code),
              );
              return;
            }
            if (combined.aborted)
              rejectWorker(new ModelBoundaryError('MODEL_CANCELLED'));
            else if (failure || code !== 0 || !received || !child?.pid) {
              const error = new ModelBoundaryError(
                failure ?? 'MODEL_WORKER_FAILED',
                failureDiagnostic ?? failureBudgetDiagnostic,
              );
              // This is an observed failure exit, not SDK settlement/success.
              if (error.diagnostic || error.budgetDiagnostic)
                error.workerExited = true;
              rejectWorker(error);
            } else resolveWorker({ result, pid: child.pid, toolCalls });
          },
          () =>
            rejectWorker(new ModelBoundaryError('MODEL_WORKER_CLEANUP_FAILED')),
        );
      });
    });
    return await promise;
  }
  async modelsList(query: Record<string, unknown> = {}) {
    const r = await this.#worker(
      { kind: 'catalog', query },
      { timeoutMs: 15000 },
    );
    return r.result as {
      source: string;
      sdkVersion: string;
      items: unknown[];
      total: number;
      offset: number;
      nextOffset: number | null;
      networkRequests: number;
    };
  }
  assertScope(scope?: ModelScopeInput): void {
    if (scope) this.#scope(scope);
  }
  async connectionTest(
    input: {
      config: ModelConfig;
      credentialMode: CredentialMode;
      limits?: ModelLimits;
      scope?: ModelScopeInput;
    },
    options: {
      signal?: AbortSignal;
      deadlineAtMs?: number;
      onEvent?: (e: NormalizedModelEvent) => void;
      onDiagnostic?: (e: ModelPhaseDiagnostic) => unknown;
    } = {},
  ): Promise<ModelReceipt> {
    return this.#execute(input, options);
  }
  async analyzeCandidate(
    input: {
      config: ModelConfig;
      credentialMode: CredentialMode;
      limits?: ModelLimits;
      scope: ModelScopeInput;
      analysis: {
        prompt: string;
        parseArtifactId: string;
        candidateSchema: Record<string, unknown>;
      };
    },
    options: {
      signal?: AbortSignal;
      deadlineAtMs?: number;
      onEvent?: (e: NormalizedModelEvent) => void;
      onDiagnostic?: (e: ModelPhaseDiagnostic) => unknown;
      /** Host-only: invoked after SDK settlement, managed exit and receipt creation. */
      onReceipt?: (receipt: ModelReceipt) => void;
    } = {},
  ): Promise<{ candidate: unknown; receipt: ModelReceipt }> {
    this.#active();
    const h = loadAnalysisHarness(),
      a = input.analysis;
    if (
      !a ||
      typeof a.prompt !== 'string' ||
      Buffer.byteLength(a.prompt) > 32768 ||
      !Object.values(h.prompts).some((p) => a.prompt.startsWith(p)) ||
      analysisCanonical(a.candidateSchema) !==
        analysisCanonical(h.candidateSchema)
    )
      throw new ModelBoundaryError('MODEL_CONFIG_INVALID');
    let candidate: unknown = null,
      received = false;
    const receipt = await this.#execute(input, options, {
      ...a,
      acceptSubmission: (value) => {
        if (received) throw new ModelBoundaryError('TOOL_SUBMISSION_DUPLICATE');
        received = true;
        candidate = value;
      },
    });
    options.onReceipt?.(receipt);
    return { candidate, receipt };
  }
  async #execute(
    input: {
      config: ModelConfig;
      credentialMode: CredentialMode;
      limits?: ModelLimits;
      scope?: ModelScopeInput;
    },
    options: {
      signal?: AbortSignal;
      deadlineAtMs?: number;
      onEvent?: (e: NormalizedModelEvent) => void;
      onDiagnostic?: (e: ModelPhaseDiagnostic) => unknown;
    } = {},
    analysis?: AnalysisBridge,
  ): Promise<ModelReceipt> {
    this.#active();
    const config = validateModelConfig(input.config),
      limits = validateModelLimits(input.limits ?? {}),
      scope = input.scope ? this.#scope(input.scope) : undefined;
    if (
      analysis &&
      (!scope || scope.parseArtifactId !== analysis.parseArtifactId)
    )
      throw new ModelBoundaryError('MODEL_SCOPE_INVALID');
    if (!validProvider(config.provider))
      throw new ModelBoundaryError('MODEL_CONFIG_INVALID');
    if (options.signal?.aborted)
      throw new ModelBoundaryError('MODEL_CANCELLED');
    if (limits.maxCostUsd !== undefined && !config.pricing)
      throw new ModelBoundaryError('MODEL_PRICE_UNKNOWN');
    if (this.#running) throw new ModelBoundaryError('MODEL_BUSY');
    const window = createModelDeadline(options.deadlineAtMs, options.signal);
    this.#running = true;
    try {
      window.check();
      const broker = await this.#broker(input.credentialMode);
      window.check();
      const result = await broker.withSecret<ModelReceipt>(
        config.provider,
        async (lease) => {
          const worker = await this.#worker(
            {
              kind: 'run',
              ...(options.onDiagnostic ? { diagnostics: true } : {}),
              config,
              limits,
              apiKey: lease.apiKey,
              deadlineAtMs: options.deadlineAtMs,
              ...(scope ? { scope } : {}),
              ...(analysis
                ? {
                    analysis: {
                      prompt: analysis.prompt,
                      candidateSchema: analysis.candidateSchema,
                    },
                  }
                : {}),
            },
            {
              signal: lease.signal,
              assertActive: window.check,
              scope,
              key: lease.apiKey,
              acceptSubmission: analysis?.acceptSubmission,
              timeoutMs: 15000 + limits.timeoutMs,
              maxToolCalls: limits.maxToolCalls,
              onEvent: options.onEvent,
              onDiagnostic: options.onDiagnostic,
            },
          );
          window.check();
          const value = worker.result as ModelReceipt;
          if (
            value?.status !== 'completed' ||
            value.settled !== true ||
            value.sdkVersion !== '1.4.0' ||
            value.provider !== config.provider ||
            value.model !== config.model ||
            value.api !== config.api ||
            !Number.isSafeInteger(value.modelRequests) ||
            value.modelRequests < 1 ||
            value.modelRequests > limits.maxRequests ||
            !Number.isSafeInteger(value.toolCalls) ||
            value.toolCalls < 0 ||
            value.toolCalls > limits.maxToolCalls ||
            value.toolCalls !== worker.toolCalls
          )
            throw new ModelBoundaryError('MODEL_WORKER_FAILED');
          return { ...value, workerPid: worker.pid, workerExited: true };
        },
        window.signal,
        options.deadlineAtMs,
      );
      window.check();
      return result;
    } finally {
      window.dispose();
      this.#running = false;
    }
  }
  async close() {
    if (this.#closed) return;
    this.#closed = true;
    for (const c of this.#workers.keys()) c.abort();
    await Promise.allSettled([...this.#workers.values()]);
    for (const p of this.#brokers.values()) (await p).close();
    this.#brokers.clear();
  }
}

// Deliberately primitive and secret/text/path-free, suitable for durable Job view.
export function modelJobSummary(r: ModelReceipt) {
  return {
    status: r.status,
    modelProvider: r.provider,
    modelId: r.model,
    modelApi: r.api,
    sdkVersion: r.sdkVersion,
    responseModel: r.responseModel,
    responseId: r.responseId,
    modelConfigSha256: r.configSha256,
    modelResourceSha256: r.resourceSha256,
    modelSettled: r.settled,
    textOutputSha256: r.textSha256,
    textCharacters: r.textCharacters,
    modelRequests: r.modelRequests,
    toolCalls: r.toolCalls,
    usageKnown: r.usage !== null,
    inputTokens: r.usage?.input ?? null,
    outputTokens: r.usage?.output ?? null,
    cacheReadTokens: r.usage?.cacheRead ?? null,
    cacheWriteTokens: r.usage?.cacheWrite ?? null,
    totalTokens: r.usage?.totalTokens ?? null,
    estimatedCostUsd: r.estimatedCostUsd,
    priceSource: r.priceSource,
  };
}
