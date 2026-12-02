// Copyright (c) 2026 quallucan
import type { ModelReceipt } from '@pdf-of-view/contracts/ipc-types';
import {
  AttemptLedger,
  type AttemptBinding,
  type AttemptAccounting,
  type DomainLedgerOptions,
} from './attempt-ledger.js';
import { AnalysisError, type AnalysisBudgetConfig } from './types.js';

/** Budget authority is the Host Ledger; no independent mutable totals. */
export class AnalysisBudget {
  readonly ledger: AttemptLedger;
  constructor(
    config: AnalysisBudgetConfig = {},
    readonly signal?: AbortSignal,
    readonly now: () => number = Date.now,
  ) {
    this.ledger = new AttemptLedger(config, signal, now);
  }
  get policy() {
    return this.ledger.policy;
  }
  get deadlineAtMs() {
    return this.ledger.deadlineAtMs;
  }
  get attempts() {
    return this.ledger.attempts;
  }
  get requests() {
    const t = this.ledger.totals();
    return t.knownSubtotal.requests + t.reservations.requests;
  }
  get toolCalls() {
    const t = this.ledger.totals();
    return t.knownSubtotal.toolCalls + t.reservations.toolCalls;
  }
  get tokens() {
    const t = this.ledger.totals();
    return t.knownSubtotal.tokens + t.reservations.tokens;
  }
  get costUsd() {
    return this.ledger.totals().complete?.costUsd ?? null;
  }
  get usageKnown() {
    return this.ledger.totals().known;
  }
  check() {
    this.ledger.check();
  }
  canRepair() {
    return this.ledger.canBegin();
  }
  begin(preserveActivityFailure = false) {
    return this.ledger.begin(preserveActivityFailure);
  }
  finish(receipt: ModelReceipt) {
    this.ledger.finish(receipt);
    // Keep the earliest deadline check after accounting; paid work is not erased.
    this.check();
  }
  fail(code?: unknown, workerExited = false) {
    this.ledger.fail(code, workerExited);
  }
  bindAccounting(
    binding: AttemptBinding,
    deadlineAtMs?: number,
    domain?: DomainLedgerOptions,
  ) {
    this.ledger.bind(binding, deadlineAtMs, domain);
  }
  recordDomainValidation(value: unknown) {
    this.ledger.recordDomainValidation(value);
  }
  domainSnapshot() {
    return this.ledger.domainSnapshot();
  }
  domainReceiptEvidence(attemptIndex: number) {
    return this.ledger.domainReceiptEvidence(attemptIndex);
  }
  domainEvents() {
    return this.ledger.domainEvents();
  }
  observeDomainCandidateReceived(attemptId: string, digest: string | null) {
    this.ledger.observeDomainCandidateReceived(attemptId, digest);
  }
  accountingSnapshot(): AttemptAccounting {
    return this.ledger.snapshot();
  }
  observePhase(value: unknown) {
    this.ledger.observePhase(value);
  }
  receivedCandidate() {
    this.ledger.receivedCandidate();
  }
  recordValidation(ok: boolean, codes: string[]) {
    this.ledger.validation(ok, codes);
  }
  noteFailure(code: unknown) {
    this.ledger.noteFailure(code);
  }
  legacyAttemptUsage(attemptIndex: number) {
    if (!Number.isSafeInteger(attemptIndex) || attemptIndex < 1)
      throw new AnalysisError('ANALYSIS_BUDGET_STATE');
    const record = this.ledger.snapshot().records[attemptIndex - 1];
    if (!record || record.execution === 'running')
      throw new AnalysisError('ANALYSIS_BUDGET_STATE');
    // Read the indexed Host record, not the whole-run usageKnown or `charged`:
    // an earlier known attempt stays known when a later attempt is unknown.
    if (record.settlement === 'known') {
      if (!record.knownUsage) throw new AnalysisError('ANALYSIS_BUDGET_STATE');
      return {
        requests: record.knownUsage.requests,
        tokens: record.knownUsage.tokens,
        costUsd: record.knownUsage.costUsd,
      };
    }
    // Existing v1 adapter only: this request upper bound is NOT consumption.
    return {
      requests: record.reservation.requests,
      tokens: null,
      costUsd: null,
    };
  }
  snapshot() {
    // Legacy AnalysisRun-v1 adapter ONLY. When usageKnown=false these numeric
    // upper bounds include reservations, never complete consumption. New
    // collector accounting MUST use accountingSnapshot().totals.complete.
    // Removing this adapter/version-routing persisted results belongs to F04.
    return {
      attempts: this.attempts,
      requests: this.requests,
      tokens: this.tokens,
      costUsd: this.costUsd,
      usageKnown: this.usageKnown,
    };
  }
}
