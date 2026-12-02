// Copyright (c) 2026 quallucan
import { Ajv } from 'ajv';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import {
  analysisContractSnapshot,
  analysisContractDigest,
  analysisAttemptLedgerSchemas,
  analysisFixtureAttemptLedgerSchema,
  validateAnalysisAttemptLedger,
  validateFixtureAttemptLedger,
  type AnalysisAttemptLedger,
  type FixtureAttemptLedger,
} from '@pdf-of-view/contracts/analysis-attempt-ledger';
import {
  ANALYSIS_RULES_SHA256,
  ANALYSIS_CONTRACT_VERSION,
  ANALYSIS_RULES,
  analysisDimensions,
  normalizeRawLabel,
  normalizeRawNumber,
  numberRules,
  claimStateRules,
  hasExplicitNotReportedEvidence,
  requiresReportedNumbers,
} from '@pdf-of-view/contracts/analysis-contract';
import {
  snapshotValidationReport,
  validationReportAllowsRepair,
  fixtureReportIsReachable,
  fixtureCanonicalLabelFits,
  validationReportFailureCodes,
  validationReportMatchesAttempt,
  modelLabelDeclaresEvidence,
  validateCandidateV2,
  candidateV2Schema,
  CANDIDATE2_PACKAGE_LIMIT,
} from './validation-report.js';
import {
  fixtureCandidatePackageFloor,
  fixtureFeedbackConfidenceMemberRoom,
} from './repair-feedback.js';
import { AnalysisError, SECTION_KINDS, type AnalysisSource } from './types.js';
import type { ModelConfig } from '@pdf-of-view/contracts/ipc-types';
import {
  isRequestedModelAlias,
  isRequestedModelProvider,
} from '@pdf-of-view/contracts/model-security';
import {
  ANALYSIS_CONTEXT_INDEX_LIMIT,
  ANALYSIS_DETAIL_SELECTION_LIMIT,
  OVERVIEW_CLIPPED_PREVIEW_MIN,
  loadAnalysisHarness,
  analysisHeadingBlocks,
  fixtureHistorySelectionIsPossible,
  analysisHash,
  analysisStableId,
} from './context-builder.js';
import {
  analysisCanApplyStoredOverride,
  analysisCanInheritLegacyDimension,
  legacyRecordOrderIsPossible,
  LEGACY_SUBJECT_RETENTION_LIMIT,
  normalizeFixtureInheritedLabel,
  projectAnalysisClassificationDimension,
  reconcileAnalysisClassification,
} from './classification.js';
import {
  fixtureCanContinueAfterThrow,
  permitsPreviousAnalysisSnapshot,
} from './attempt-ledger.js';
import { manualClassificationValuesAreNonBlank } from '../library/metadata.js';
import { validId } from '../storage/contracts.js';
const domainRejectionCodes = new Set(
  ANALYSIS_RULES.filter((r) => r.repairability === 'domain').map(
    (r) => r.legacyCode,
  ),
);
const localRejectionCodes = new Set(
  ANALYSIS_RULES.filter((r) =>
    ['claim', 'number', 'label', 'item'].includes(r.scope),
  ).map((r) => r.legacyCode),
);
const repairNotStarted = new Set([
  'repair_not_started_budget_insufficient',
  'repair_not_started_feasibility_unproven',
]);
const require = createRequire(import.meta.url),
  load = (p: string) => JSON.parse(readFileSync(require.resolve(p), 'utf8'));
const resultSchema = load('@pdf-of-view/contracts/schema/analysis-result-v2');
const ajv = new Ajv({ strict: true, ownProperties: true, allErrors: false })
  .addSchema(candidateV2Schema)
  .addSchema(analysisAttemptLedgerSchemas());
const shape = ajv.compile<any>(resultSchema);
function fixtureShapes() {
  ajv.addSchema(analysisFixtureAttemptLedgerSchema());
  return {
    result: ajv.compile<any>(
      load('@pdf-of-view/contracts/schema/analysis-result-v3'),
    ),
    claim: ajv.compile({ $ref: `${candidateV2Schema.$id}#/$defs/claim` }),
    label: ajv.compile({ $ref: `${candidateV2Schema.$id}#/$defs/label` }),
  };
}
let w2Shapes: ReturnType<typeof fixtureShapes> | undefined;
const uuid = (value: string, version: 4 | 8) =>
  /^[a-f0-9]{8}-[a-f0-9]{4}-[48][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(
    value,
  ) && value[14] === String(version);

/** Only the authorized unnotified ordinary tail is in this publication slice. */
export function isFixturePartialFallback(l: FixtureAttemptLedger): boolean {
  const [first, tail] = l.attempts;
  return (
    l.attempts.length === 2 &&
    first?.candidate === 'rejected' &&
    first.settlement === 'known' &&
    tail?.execution === 'failed' &&
    tail.candidate === 'absent' &&
    tail.settlement === 'unknown' &&
    tail.w[5] === 0 &&
    fixtureCanContinueAfterThrow(tail.w, tail.firstFailure)
  );
}
export function isFixtureNaturalProjection(
  l: FixtureAttemptLedger,
  selection: string,
): boolean {
  if (!l.totals.known) return false;
  const [first, second] = l.attempts;
  if (selection === 'initial')
    return (
      l.attempts.length === 1 &&
      first?.w[0] === 1 &&
      (first.candidate === 'accepted' || first.candidate === 'rejected')
    );
  return (
    selection === 'repair_accepted' &&
    l.attempts.length === 2 &&
    first?.w[0] === 1 &&
    first.candidate === 'rejected' &&
    second?.w[0] === 1 &&
    second.candidate === 'accepted'
  );
}
/** Route and partial gate only; does not attest that any guard or commit ran.
 * The file reader may not know the private facts that make an initial partial. */
export function fixtureProjectionStage(
  l: FixtureAttemptLedger | undefined,
  selection: string,
  repairEvidence: boolean,
  initialPartial: boolean | null,
): 'blocked' | 'eligible' | 'partial_unproven' {
  const route =
    l &&
    (selection === 'fallback_previous'
      ? isFixturePartialFallback(l)
      : repairEvidence && isFixtureNaturalProjection(l, selection));
  if (!route || (selection === 'initial' && initialPartial === false))
    return 'blocked';
  return selection === 'initial' && initialPartial === null
    ? 'partial_unproven'
    : 'eligible';
}

type FixtureSlotEncoding = { rawBytes: number; outerEscapeBytes: number };
export type FixtureProtectedEncoding = {
  claims: ReadonlyMap<string, FixtureSlotEncoding>;
  labels: ReadonlyMap<string, FixtureSlotEncoding>;
  // undefined: not proved; null: absent; present: value still unknown.
  confidence?: FixtureCandidateConfidence;
};
type FixtureCandidateConfidence = number | null | 'present';

function measureFixtureSlot(value: unknown): FixtureSlotEncoding {
  const json = JSON.stringify(value);
  const rawBytes = Buffer.byteLength(json);
  return {
    rawBytes,
    outerEscapeBytes: Buffer.byteLength(JSON.stringify(json)) - 2 - rawBytes,
  };
}

function fixtureOriginalSlots(result: any, original: ReadonlySet<string>) {
  const claims = new Map<string, unknown>(),
    labels = new Map<string, unknown>();
  for (const [si, section] of result.sections.entries())
    for (const [ci, c] of section.claims.entries()) {
      const slot = `s${si}.c${ci}`;
      if (
        original.has(slot) &&
        c.provenance.kind === 'model' &&
        c.provenance.originalSlot === slot
      )
        claims.set(slot, rawClaim(c));
    }
  for (const dimension of analysisDimensions)
    for (const label of result.classification[dimension].candidates) {
      const slot = label.provenance?.originalSlot;
      if (
        label.source === 'model' &&
        label.sourceRef === result.analysisRunId &&
        original.has(slot)
      )
        labels.set(slot, {
          dimension,
          rawValue: label.rawValue,
          evidenceBlockIds: label.evidenceBlockIds,
          missingEvidenceReason: label.missingEvidenceReason,
        });
    }
  return { claims, labels };
}

function fixtureMeasureSlots(
  slots: ReturnType<typeof fixtureOriginalSlots>,
): FixtureProtectedEncoding {
  const measure = (items: ReadonlyMap<string, unknown>) =>
    new Map(
      Array.from(
        items,
        ([key, value]) => [key, measureFixtureSlot(value)] as const,
      ),
    );
  return { claims: measure(slots.claims), labels: measure(slots.labels) };
}

/** Call with reports and any claimed feedback size already bound to
 * this repair. Use original protected slots, never the repaired target.
 * Null means no common encoding of these ingresses/feedback. */
export function fixtureProtectedEncoding(
  first: any,
  result: any,
  feedback?: {
    prefix: string;
    shape: readonly [number, number, boolean];
    rawBytes: number;
    bodyBytes?: number;
    facts?: readonly FixtureContextExcerpt[];
  },
): FixtureProtectedEncoding | null {
  const selection = result.projection.selectionReason;
  if (selection !== 'repair_accepted' && selection !== 'fallback_previous')
    return { claims: new Map(), labels: new Map() };
  const targets = new Set<string>(first.rejectedItems);
  const selected = new Set<string>(result.validationReport.acceptedItems);
  const original = new Set<string>(
    first.acceptedItems.filter(
      (slot: string) => selected.has(slot) && !targets.has(slot),
    ),
  );
  const measured = fixtureMeasureSlots(fixtureOriginalSlots(result, original));
  if (selection !== 'repair_accepted') return measured;
  // Each ingress is bounded separately. The first target is not known,
  // but its lower bound leaves at most this many optional member bytes
  // for the same value on the accepted, fully recoverable second attempt.
  let room =
    CANDIDATE2_PACKAGE_LIMIT - fixtureCandidatePackageFloor(first, measured);
  if (feedback)
    room = Math.min(
      room,
      fixtureFeedbackConfidenceMemberRoom(first, measured, feedback),
    );
  if (room < 0) return null;
  const r = result.validationReport;
  const confidence = fixtureSelectedConfidence(
    r,
    fixtureOriginalSlots(result, new Set(r.acceptedItems)),
    room,
  );
  if (confidence === false) return null;
  if (confidence !== undefined) measured.confidence = confidence;
  return measured;
}

/** Forward hashes only. `raw` is the uniquely reconstructed, complete
 * required candidate, excluding its one optional confidence member. */
export function fixtureCandidateConfidence(
  raw: Record<string, unknown>,
  digest: string,
  memberRoom = CANDIDATE2_PACKAGE_LIMIT,
): FixtureCandidateConfidence | false {
  const base = Buffer.byteLength(JSON.stringify({ candidate: raw }));
  if (base > CANDIDATE2_PACKAGE_LIMIT) return false;
  if (analysisContractDigest(raw) === digest) return null;
  const available =
    Math.min(CANDIDATE2_PACKAGE_LIMIT - base, memberRoom) -
    Buffer.byteLength(',"confidence":');
  if (available < 1) return false;
  if (available > 3) return 'present';
  const options =
    available === 3
      ? [0, 1, ...Array.from({ length: 9 }, (_, i) => (i + 1) / 10)]
      : [0, 1];
  return (
    options.find(
      (confidence) => analysisContractDigest({ ...raw, confidence }) === digest,
    ) ?? false
  );
}

function fixtureSelectedConfidence(
  report: any,
  slots: ReturnType<typeof fixtureOriginalSlots>,
  memberRoom?: number,
) {
  if (report.outcome !== 'accepted' || report.truncated) return undefined;
  if (slots.claims.size + slots.labels.size !== report.acceptedItems.length)
    return false;
  const { documentVersionId, parseArtifactId, pdfSha256 } =
    report.documentBinding;
  return fixtureCandidateConfidence(
    {
      schemaVersion: 2,
      documentVersionId,
      parseArtifactId,
      pdfSha256,
      sections: report.layout.sections.map(
        ({ kind, claimCount }: any, si: number) => ({
          kind,
          claims: Array.from({ length: claimCount }, (_, ci) =>
            slots.claims.get(`s${si}.c${ci}`),
          ),
        }),
      ),
      classification: report.layout.labelDimensions.map(
        (_: unknown, li: number) => slots.labels.get(`l${li}`),
      ),
    },
    report.candidateDigest,
    memberRoom,
  );
}

/** Necessary original ingress size, not the size of the finished Result.
 * Use exact retained fields and report minima for unavailable positions. */
function fixtureSelectedCandidateFits(result: any, report: any): boolean {
  const slots = fixtureOriginalSlots(result, new Set(report.acceptedItems));
  const floor = fixtureCandidatePackageFloor(
    report,
    fixtureMeasureSlots(slots),
  );
  return (
    floor <= CANDIDATE2_PACKAGE_LIMIT &&
    fixtureSelectedConfidence(report, slots) !== false
  );
}

/** Only for callers holding the original operation's configuration.
 * The selected response identity is bound to its receipt separately. */
export function fixtureModelConfigMatches(
  modelRef: any,
  config: ModelConfig,
): boolean {
  return (
    modelRef.provider === config.provider &&
    modelRef.model === config.model &&
    modelRef.api === config.api &&
    modelRef.configSha256 === analysisContractDigest(config)
  );
}

export type FixtureContextExcerpt = {
  rawBytes: number;
  outerEscapeBytes: number;
  contentBytes: number;
  combinedBytes: number;
  nonExpandingBytes: number;
  previewBytes: number;
};

/** Lower bounds from an already bound and structurally valid Result3.
 * No preview, block text or first-candidate bytes are reconstructed. */
export function fixtureResultContextEvidence(
  result: any,
): readonly FixtureContextExcerpt[] {
  const byBlock = new Map<string, Set<string>>();
  const accepted = new Set(result.validationReport.acceptedItems);
  for (const section of result.sections)
    for (const claim of section.claims) {
      if (
        claim.provenance.kind !== 'model' ||
        !accepted.has(claim.provenance.originalSlot)
      )
        continue;
      for (const { blockId, quote } of claim.evidence) {
        let excerpts = byBlock.get(blockId);
        if (!excerpts) byBlock.set(blockId, (excerpts = new Set()));
        // A quote can split a surrogate pair at either end. Retain only
        // content whose encoding does not depend on an unknown neighbor.
        excerpts.add(quote.replace(/^[\uDC00-\uDFFF]|[\uD800-\uDBFF]$/g, ''));
      }
    }
  return [...byBlock.values()].map(fixtureBlockExcerptFloor);
}

function fixtureBlockExcerptFloor(
  excerpts: ReadonlySet<string>,
): FixtureContextExcerpt {
  const best: FixtureContextExcerpt = {
    rawBytes: 0,
    outerEscapeBytes: 0,
    contentBytes: 0,
    combinedBytes: 0,
    nonExpandingBytes: 0,
    previewBytes: 0,
  };
  const update = (L: number, d: number, previewLength: number) => {
    best.rawBytes = Math.max(best.rawBytes, L);
    best.outerEscapeBytes = Math.max(best.outerEscapeBytes, d);
    best.contentBytes = Math.max(best.contentBytes, L + d);
    best.combinedBytes = Math.max(best.combinedBytes, 2 * L + d);
    best.nonExpandingBytes = Math.max(best.nonExpandingBytes, L - d);
    best.previewBytes = Math.max(
      best.previewBytes,
      Math.min(OVERVIEW_CLIPPED_PREVIEW_MIN, previewLength),
    );
  };
  const characterMax = new Uint32Array(95);
  const groups = new Map<string, number>();
  let nonoverlap = 0;
  for (const content of excerpts) {
    const e = measureFixtureSlot(content);
    update(e.rawBytes - 2, e.outerEscapeBytes - 2, Buffer.byteLength(content));
    const counts = new Uint32Array(characterMax.length);
    let allPlainAscii = content.length > 0;
    for (let i = 0; i < content.length; i++) {
      const c = content.charCodeAt(i);
      if (c < 0x20 || c > 0x7e || c === 0x22 || c === 0x5c) {
        allPlainAscii = false;
        continue;
      }
      const at = c - 0x20,
        count = counts[at]! + 1;
      counts[at] = count;
      if (count > characterMax[at]!) characterMax[at] = count;
    }
    // Equal-length, different excerpts with the same unique leading
    // marker cannot share a start or start inside one another.
    if (allPlainAscii && counts[content.charCodeAt(0) - 0x20] === 1) {
      const key = `${content[0]}:${content.length}`;
      const groupSize = (groups.get(key) ?? 0) + content.length;
      groups.set(key, groupSize);
      nonoverlap = Math.max(nonoverlap, groupSize);
    }
  }
  // Different character classes require different positions. These and
  // disjoint-group facts may prove the same bytes; combine by max only.
  const length = Math.max(
    nonoverlap,
    characterMax.reduce((a, b) => a + b, 0),
  );
  update(length, 0, length);
  return best;
}

function rawClaim(c: any) {
  const { provenance, numbers, ...claim } = c;
  return {
    ...claim,
    numbers: numbers.map(
      ({ normalizedValue, normalizationReason, ...n }: any) => n,
    ),
  };
}
const equal = (a: any, b: any) =>
  analysisContractDigest(a, 49152) === analysisContractDigest(b, 49152);
const invalid = (): never => {
  throw new AnalysisError('ANALYSIS_RESULT_INVALID');
};
// A Run retains just the selected report. Require all provenance that is
// visible here without inventing other reasons from an unavailable report.
function matchesFailureSummary(
  v: any,
  report: any,
  ledger: AnalysisAttemptLedger | FixtureAttemptLedger,
): boolean {
  const codes: string[] = v.failureCodes;
  if (new Set(codes).size !== codes.length) return false;
  const expected = validationReportFailureCodes(report);
  const prefix = (values: readonly string[]) =>
    values.slice(0, 32).every((code, i) => code === codes[i]);
  const exact = (values: readonly string[]) =>
    prefix(values) && codes.length === Math.min(values.length, 32);
  const [first, second] = ledger.attempts;
  if (v.projection.selectionReason === 'initial') {
    return (
      exact(expected) ||
      (prefix(expected) &&
        validationReportAllowsRepair(report) &&
        codes.length === expected.length + 1 &&
        repairNotStarted.has(codes.at(-1)!))
    );
  }
  if (v.projection.selectionReason === 'repair_accepted') {
    return (
      codes[0] === first?.firstFailure &&
      codes.every((c) => domainRejectionCodes.has(c))
    );
  }
  if (!second?.firstFailure) return false;
  const known = [...new Set([...expected, second.firstFailure])];
  return second.candidate === 'rejected' &&
    first?.candidateDigest !== second.candidateDigest
    ? prefix(known) && codes.every((c) => localRejectionCodes.has(c))
    : exact(known);
}

export function validateResultV2Structure(input: unknown): boolean {
  return validateResultStructure(input, false);
}
export function validateFixtureResultStructure(
  input: unknown,
  storage = false,
): boolean {
  return validateResultStructure(input, true, storage);
}

/** Only necessary shape checks when the bound parse is not present. */
export function isFixtureContextShape(
  scope: unknown,
  S: number,
  T: number,
  truncated: unknown,
): boolean {
  if (scope !== 'overview' && !SECTION_KINDS.some((kind) => kind === scope))
    return false;
  if (
    !Number.isSafeInteger(T) ||
    T < 1 ||
    T > 20000 ||
    !Number.isSafeInteger(S) ||
    S < 0 ||
    S >
      Math.min(
        T,
        scope === 'overview' ? 32 : ANALYSIS_DETAIL_SELECTION_LIMIT,
      ) ||
    typeof truncated !== 'boolean'
  )
    return false;
  if (T > ANALYSIS_CONTEXT_INDEX_LIMIT) return truncated;
  if (scope === 'overview') return truncated === S < T;
  return S < Math.min(T, ANALYSIS_DETAIL_SELECTION_LIMIT) || !truncated;
}

function validateResultStructure(
  input: unknown,
  fixture: boolean,
  storage = false,
): boolean {
  try {
    const v: any = analysisContractSnapshot(input, 49152),
      w2 = fixture ? (w2Shapes ??= fixtureShapes()) : null;
    if (!(w2?.result ?? shape)(v)) return false;
    const fixtureLedger = w2
        ? validateFixtureAttemptLedger(v.attemptLedger)
        : null,
      r = snapshotValidationReport(
        v.validationReport,
        fixture ? 'w2' : 'ordinary',
      ),
      l = fixtureLedger ?? validateAnalysisAttemptLedger(v.attemptLedger),
      p = v.projection;
    if (fixtureLedger) {
      const harness = loadAnalysisHarness(2),
        at = Date.parse(v.createdAt);
      if (
        (p.selectionReason === 'fallback_previous'
          ? !isFixturePartialFallback(fixtureLedger) ||
            r.outcome !== 'partial' ||
            v.status !== 'partial'
          : !storage ||
            !isFixtureNaturalProjection(fixtureLedger, p.selectionReason) ||
            (p.selectionReason === 'initial' && v.status !== 'partial')) ||
        !fixtureLedger.identity.datasetSha256 ||
        !Number.isFinite(at) ||
        new Date(at).toISOString() !== v.createdAt ||
        at < (fixtureLedger.attempts.at(-1)?.endedAtMs ?? Infinity) ||
        at >= l.deadlineAtMs ||
        v.harnessVersion !== harness.version ||
        v.harnessSha256 !== harness.sha256 ||
        v.schemaSha256 !== harness.schemaSha256 ||
        !isRequestedModelProvider(v.modelRef.provider) ||
        !isRequestedModelAlias(v.modelRef.model) ||
        l.identity.candidateSchemaSha256 !==
          analysisContractDigest(harness.candidateSchema, 49152) ||
        !uuid(v.paperId, 4) ||
        !uuid(v.documentVersionId, 4) ||
        !uuid(v.parseArtifactId, 8) ||
        (!storage && v.scope !== 'overview') ||
        !isFixtureContextShape(
          v.scope,
          v.context.selectedBlockCount,
          v.context.indexTotal,
          v.context.truncated,
        ) ||
        Buffer.byteLength(JSON.stringify(v)) + 1 > 49152
      )
        return false;
    }
    if (
      r.outcome === 'fatal' ||
      !r.acceptedItems.length ||
      v.analysisRunId !== l.parentRunId ||
      v.contractRef.candidateVersion !== ANALYSIS_CONTRACT_VERSION ||
      v.contractRef.rulesSha256 !== ANALYSIS_RULES_SHA256 ||
      r.rulesSha256 !== l.identity.rulesSha256 ||
      r.scope !== v.scope ||
      v.context.selectedBlockCount > v.context.indexTotal ||
      (v.scope !== 'overview' &&
        v.context.selectedBlockCount > ANALYSIS_DETAIL_SELECTION_LIMIT) ||
      (!v.context.truncated &&
        (v.context.indexTotal > ANALYSIS_CONTEXT_INDEX_LIMIT ||
          (v.scope === 'overview' &&
            v.context.selectedBlockCount < v.context.indexTotal))) ||
      r.attemptId !== p.attemptId ||
      r.candidateDigest !== p.candidateDigest ||
      analysisContractDigest(r) !== p.validationReportDigest ||
      v.harnessSha256 !== l.identity.harnessSha256 ||
      v.modelRef.configSha256 !== l.identity.configSha256
    )
      return false;
    for (const k of [
      'paperId',
      'documentVersionId',
      'parseArtifactId',
      'pdfSha256',
    ])
      if (
        v[k] !== r.documentBinding[k] ||
        v[k] !==
          l.identity.documentBinding[
            k as keyof typeof l.identity.documentBinding
          ]
      )
        return false;
    const selected = l.attempts.find((a) => a.attemptId === p.attemptId);
    if (
      !selected ||
      selected.settlement !== 'known' ||
      !validationReportMatchesAttempt(r, selected) ||
      (fixtureLedger && !fixtureReportIsReachable(r, v.context.indexTotal))
    )
      return false;
    const [first, second] = l.attempts;
    if (p.selectionReason === 'initial') {
      if (l.attempts.length !== 1 || selected !== first) return false;
    } else {
      // Stored results have only the selected report body. For identical
      // rejected candidates the deterministic verdict is known: only its
      // attemptId changes. Different candidates need both report bodies.
      if (
        l.attempts.length !== 2 ||
        !first ||
        !second ||
        first.execution !== 'completed' ||
        first.settlement !== 'known' ||
        first.candidate !== 'rejected' ||
        first.validationReportDigest === null ||
        !domainRejectionCodes.has(first.firstFailure ?? '') ||
        ['not_started', 'running', 'cancelled', 'timed_out'].includes(
          second.execution,
        )
      )
        return false;
      if (p.selectionReason === 'repair_accepted') {
        if (
          selected !== second ||
          r.outcome !== 'accepted' ||
          r.truncated ||
          first.candidateDigest === second.candidateDigest
        )
          return false;
      } else if (
        selected !== first ||
        !validationReportAllowsRepair(r) ||
        second.candidate === 'accepted' ||
        (second.candidate === 'rejected'
          ? !domainRejectionCodes.has(second.firstFailure ?? '') ||
            (first.candidateDigest === second.candidateDigest &&
              !validationReportMatchesAttempt(
                { ...r, attemptId: second.attemptId },
                second,
              ))
          : !permitsPreviousAnalysisSnapshot(second.firstFailure))
      )
        return false;
    }
    if (
      !matchesFailureSummary(v, r, l) ||
      v.usage.attempts !== l.attempts.length ||
      v.usage.usageKnown !== l.totals.known ||
      v.attempts.length !== l.attempts.length
    )
      return false;
    const total = l.totals.complete;
    for (const k of ['requests', 'toolCalls', 'tokens', 'costUsd'] as const)
      if (v.usage[k] !== (total?.[k] ?? null)) return false;
    for (const [i, a] of l.attempts.entries()) {
      const old = v.attempts[i];
      if (
        old.index !== a.attemptIndex ||
        old.accepted !== (a.candidate === 'accepted') ||
        (a.firstFailure === null
          ? old.codes.length !== 0
          : old.codes.length !== 1 || old.codes[0] !== a.firstFailure) ||
        old.requests !== (a.knownUsage?.requests ?? null) ||
        old.tokens !== (a.knownUsage?.tokens ?? null) ||
        old.costUsd !== (a.knownUsage?.costUsd ?? null)
      )
        return false;
    }
    if (v.sections.length !== r.layout.sections.length) return false;
    const revisionIds = new Set<string>();
    const fixtureBlockIds = new Set<string>(),
      fixtureLabels: any[] = [],
      fixtureCoordinates = new Map<string, string>();
    let missingEvidence = r.outcome !== 'accepted' || r.truncated;
    for (const [si, s] of v.sections.entries()) {
      const layout = r.layout.sections[si];
      if (
        s.kind !== layout.kind ||
        s.claims.length !== layout.claimCount ||
        revisionIds.has(s.revisionId) ||
        (fixture && !uuid(s.revisionId, 4)) ||
        s.cardId !==
          analysisStableId(
            'pov-card-1',
            `${v.paperId}:${v.documentVersionId}:${s.kind}`,
          )
      )
        return false;
      revisionIds.add(s.revisionId);
      let citationIndex = 0;
      for (const [ci, c] of s.claims.entries()) {
        const slot = `s${si}.c${ci}`,
          accepted = r.acceptedItems.includes(slot);
        if (c.provenance.originalSlot !== slot) return false;
        if (accepted) {
          if (
            c.provenance.kind !== 'model' ||
            c.provenance.reason !== null ||
            claimStateRules(c).length ||
            (!c.evidence.length && !c.missingEvidenceReason?.trim()) ||
            c.evidence.some((e: { quote: string }) => !e.quote.trim()) ||
            (c.state === 'not_reported' &&
              !hasExplicitNotReportedEvidence(c.evidence)) ||
            (requiresReportedNumbers(s.kind, c) && !c.numbers.length) ||
            (w2 !== null && !w2.claim(rawClaim(c)))
          )
            return false;
          for (const n of c.numbers) {
            if (fixture) fixtureBlockIds.add(n.evidenceBlockId);
            const normalized = normalizeRawNumber(n.rawText);
            if (
              n.normalizedValue !== normalized.normalizedValue ||
              n.normalizationReason !== normalized.normalizationReason ||
              numberRules(n, c.evidence).length
            )
              return false;
          }
        } else {
          const rejected = r.rejectedItems.includes(slot);
          if (
            c.provenance.kind !== 'host_placeholder' ||
            c.provenance.reason !== (rejected ? 'rejected' : 'unvalidated') ||
            c.state !== 'unknown' ||
            c.nature !== 'model_inference' ||
            c.text !== null ||
            c.evidence.length ||
            c.numbers.length ||
            c.missingEvidenceReason !==
              (rejected ? 'host_rejected_item' : 'host_unvalidated_item')
          )
            return false;
        }
        // The evidence order and quote identity are known even at the file
        // entry. Page/coordinate truth still needs the bound parse source.
        for (const e of c.evidence) {
          const citation = s.citations[citationIndex++];
          if (
            !citation ||
            citation.blockId !== e.blockId ||
            citation.documentVersionId !== v.documentVersionId ||
            citation.parseArtifactId !== v.parseArtifactId ||
            citation.pdfSha256 !== v.pdfSha256 ||
            citation.quoteSha256 !== analysisHash(e.quote) ||
            (fixture &&
              (citation.pageIndex !== 0 ||
                !['approximate', 'page_only'].includes(
                  citation.coordinateQuality,
                ) ||
                /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(e.quote)))
          )
            return false;
          if (fixture) {
            const previous = fixtureCoordinates.get(e.blockId);
            if (
              previous !== undefined &&
              previous !== citation.coordinateQuality
            )
              return false;
            fixtureCoordinates.set(e.blockId, citation.coordinateQuality);
            fixtureBlockIds.add(e.blockId);
          }
        }
        missingEvidence ||=
          c.state === 'unknown' ||
          !c.evidence.length ||
          c.numbers.some((n: any) => n.normalizedValue === null);
      }
      if (citationIndex !== s.citations.length) return false;
    }
    const seen = new Set<string>(),
      inheritedOrder: string[][] = [];
    for (const d of analysisDimensions) {
      const field = v.classification[d];
      if (
        field.candidates.length !== Math.min(1000, field.candidateCount) ||
        field.truncated !== field.candidateCount > 1000 ||
        (w2 &&
          storage &&
          field.manual &&
          (!analysisCanApplyStoredOverride(d) ||
            !manualClassificationValuesAreNonBlank(field.values)))
      )
        return false;
      // A truncated historical snapshot cannot reconstruct unpersisted suffix
      // candidates. Never use today's labels/overrides to fill the gap.
      if (!field.truncated) {
        const projected = projectAnalysisClassificationDimension(
          field.candidates,
          field.manual ? field.values : undefined,
        );
        if (
          field.conflict !== projected.conflict ||
          !equal(field.values, projected.values)
        )
          return false;
      }
      let previousModelSlot = -1,
        inheritedSeen = false;
      const records: string[] = [];
      for (const c of field.candidates) {
        if (c.source === 'model' && c.sourceRef === v.analysisRunId) {
          const slot = c.provenance?.originalSlot,
            li = Number(slot?.slice(1));
          if (
            !slot ||
            seen.has(slot) ||
            !r.acceptedItems.includes(slot) ||
            r.layout.labelDimensions[li] !== d ||
            !modelLabelDeclaresEvidence(c)
          )
            return false;
          const n = normalizeRawLabel(d, c.rawValue);
          if (
            n.normalizedValue !== c.normalizedValue ||
            n.normalizationReason !== c.normalizationReason
          )
            return false;
          seen.add(slot);
          if (w2) {
            // The producer appends this Run's model slots in numeric order,
            // then inherits candidates. Check the visible prefix as saved.
            if (inheritedSeen || li <= previousModelSlot) return false;
            previousModelSlot = li;
            const raw = {
              dimension: d,
              rawValue: c.rawValue,
              evidenceBlockIds: c.evidenceBlockIds,
              missingEvidenceReason: c.missingEvidenceReason,
            };
            if (!w2.label(raw) || !fixtureCanonicalLabelFits(n.normalizedValue))
              return false;
            fixtureLabels.push({ ...raw, ...n, provenance: c.provenance });
            for (const id of c.evidenceBlockIds) fixtureBlockIds.add(id);
          }
          missingEvidence ||=
            n.normalizationReason === 'unknown_mapping' ||
            !c.evidenceBlockIds.length;
        } else {
          if (
            c.provenance !== null ||
            (w2 &&
              storage &&
              (!analysisCanInheritLegacyDimension(d) ||
                c.evidenceBlockIds.length !== 0 ||
                c.missingEvidenceReason !== null ||
                !validId(c.sourceRef) ||
                c.sourceRef === v.analysisRunId ||
                c.normalizationReason !== 'legacy' ||
                c.normalizedValue !==
                  normalizeFixtureInheritedLabel(d, c.rawValue)))
          )
            return false;
          inheritedSeen = true;
          if (w2 && storage) records.push(c.sourceRef);
        }
      }
      if (records.length) inheritedOrder.push(records);
    }
    if (
      r.acceptedItems.some(
        (slot: string) => slot.startsWith('l') && !seen.has(slot),
      )
    )
      return false;
    if (
      w2 &&
      ([...fixtureBlockIds].some((id) => !uuid(id, 8)) ||
        fixtureBlockIds.size > v.context.indexTotal ||
        !fixtureSelectedCandidateFits(v, r) ||
        (!storage &&
          !equal(
            v.classification,
            reconcileAnalysisClassification(
              sortedFixtureLabels(fixtureLabels),
              {},
              v.analysisRunId,
              2,
              true,
            ),
          )) ||
        (storage &&
          ((v.classification.legacySubjectsTruncated &&
            v.classification.unmappedLegacySubjects.length !==
              LEGACY_SUBJECT_RETENTION_LIMIT) ||
            v.classification.unmappedLegacySubjects.some(
              (c: any) =>
                !validId(c.sourceRef) ||
                c.sourceRef === v.analysisRunId ||
                c.provenance !== null ||
                c.evidenceBlockIds.length !== 0 ||
                c.missingEvidenceReason !== null ||
                c.normalizationReason !== 'legacy' ||
                c.normalizedValue !== c.rawValue,
            ))))
    )
      return false;
    if (
      w2 &&
      storage &&
      !legacyRecordOrderIsPossible([
        ...inheritedOrder,
        v.classification.unmappedLegacySubjects.map(
          (c: { sourceRef: string }) => c.sourceRef,
        ),
      ])
    )
      return false;
    // Compare the user-visible summary without conflating missing evidence
    // with context, parser, or monetary incompleteness.
    if (
      v.validation.evidence !== (missingEvidence ? 'missing' : 'passed') ||
      v.validation.numbers !==
        (v.status === 'partial' ? 'unknown' : 'passed') ||
      ((missingEvidence || !l.totals.known || v.context.truncated) &&
        v.status !== 'partial')
    )
      return false;
    return true;
  } catch {
    return false;
  }
}
function sortedFixtureLabels(labels: any[]) {
  return labels.sort(
    (a, b) =>
      Number(a.provenance.originalSlot.slice(1)) -
      Number(b.provenance.originalSlot.slice(1)),
  );
}

/** Explicit W2 read: revalidate only retained original slots against the bound parse. */
export function validateFixtureResultFacts(
  v: any,
  source: AnalysisSource,
  storage = false,
  mode: 'history' | 'publication' = 'history',
): void {
  if (
    !validateFixtureResultStructure(v, storage) ||
    v.paperId !== source.paperId ||
    v.documentVersionId !== source.documentVersionId ||
    v.pdfSha256 !== source.pdfSha256 ||
    v.parseArtifactId !== source.artifact.id ||
    v.context.indexTotal !== source.blocks.length
  )
    invalid();
  const partial =
    !v.attemptLedger.totals.known ||
    v.validationReport.outcome !== 'accepted' ||
    v.validation.evidence === 'missing' ||
    v.validationReport.truncated ||
    v.context.truncated ||
    source.artifact.status === 'partial';
  if (v.status !== (partial ? 'partial' : 'completed')) invalid();
  const T = source.blocks.length,
    S = v.context.selectedBlockCount,
    M =
      v.scope === 'overview'
        ? T
        : analysisHeadingBlocks(source.blocks, v.scope).length;
  // In history, old prompt metadata is not available. Reject only what the bound parse can refute.
  if (
    S > M ||
    v.context.truncated !== (T > ANALYSIS_CONTEXT_INDEX_LIMIT || S < M) ||
    (mode === 'history' &&
      !fixtureHistorySelectionIsPossible(source, v.scope, S))
  )
    invalid();
  const blocks = new Map(source.blocks.map((b) => [b.id, b]));
  const owns = (id: string) => {
    const b = blocks.get(id);
    return (
      b &&
      b.documentVersionId === v.documentVersionId &&
      b.parseArtifactId === v.parseArtifactId &&
      b.pdfSha256 === v.pdfSha256
    );
  };
  for (const s of v.sections) {
    let index = 0;
    for (const c of s.claims) {
      if (c.provenance.kind !== 'model') continue;
      for (const e of c.evidence) {
        const citation = s.citations[index++],
          b = blocks.get(e.blockId);
        if (
          !b ||
          !owns(e.blockId) ||
          !b.text.includes(e.quote) ||
          b.pageIndex !== citation.pageIndex ||
          b.coordinateQuality !== citation.coordinateQuality
        )
          invalid();
      }
      for (const n of c.numbers) if (!owns(n.evidenceBlockId)) invalid();
    }
  }
  const labels = [];
  for (const d of analysisDimensions)
    for (const c of v.classification[d].candidates) {
      if (c.source !== 'model' || c.sourceRef !== v.analysisRunId) continue;
      if (c.evidenceBlockIds.some((id: string) => !owns(id))) invalid();
      labels.push({
        dimension: d,
        rawValue: c.rawValue,
        normalizedValue: c.normalizedValue,
        normalizationReason: c.normalizationReason,
        evidenceBlockIds: c.evidenceBlockIds,
        missingEvidenceReason: c.missingEvidenceReason,
        provenance: c.provenance,
      });
    }
  if (
    storage &&
    mode === 'publication' &&
    !equal(
      v.classification,
      reconcileAnalysisClassification(
        sortedFixtureLabels(labels),
        source,
        v.analysisRunId,
        2,
        true,
      ),
    )
  )
    invalid();
}

/** Revalidate retained facts, not unavailable rejected original prose. */
export function validateResultV2Facts(
  v: any,
  source: AnalysisSource,
  mode: 'history' | 'publication' = 'history',
): void {
  if (!validateResultV2Structure(v)) invalid();
  // The bound parse can prove omissions from the initial detail selection.
  // It cannot recover the old prompt bytes or the metadata used to build it.
  const detailMatches =
    v.scope === 'overview'
      ? null
      : analysisHeadingBlocks(source.blocks, v.scope).length;
  if (
    source.paperId !== v.paperId ||
    source.documentVersionId !== v.documentVersionId ||
    source.artifact.id !== v.parseArtifactId ||
    source.pdfSha256 !== v.pdfSha256 ||
    v.context.indexTotal !== source.blocks.length ||
    (detailMatches !== null &&
      (v.context.selectedBlockCount > detailMatches ||
        (!v.context.truncated &&
          v.context.selectedBlockCount < detailMatches))) ||
    (source.artifact.status === 'partial' && v.status !== 'partial')
  )
    invalid();
  const r = v.validationReport,
    raw: any = {
      schemaVersion: 2,
      documentVersionId: v.documentVersionId,
      parseArtifactId: v.parseArtifactId,
      pdfSha256: v.pdfSha256,
      sections: v.sections.map((s: any) => ({
        kind: s.kind,
        claims: s.claims.map((c: any) => ({
          state: c.state,
          nature: c.nature,
          text: c.text,
          evidence: c.evidence,
          missingEvidenceReason: c.missingEvidenceReason,
          numbers: c.numbers.map((n: any) => ({
            rawText: n.rawText,
            unit: n.unit,
            condition: n.condition,
            evidenceBlockId: n.evidenceBlockId,
          })),
        })),
      })),
      classification: r.layout.labelDimensions.map((d: string | null) => ({
        dimension: d ?? 'invalid',
        rawValue: 'host_omitted',
        evidenceBlockIds: [],
        missingEvidenceReason: 'host_omitted',
      })),
    };
  for (const d of [
    'venueType',
    'articleForm',
    'researchTypes',
    'disciplines',
    'topics',
  ])
    for (const c of v.classification[d].candidates)
      if (c.source === 'model' && c.sourceRef === v.analysisRunId) {
        const li = Number(c.provenance.originalSlot.slice(1));
        raw.classification[li] = {
          dimension: d,
          rawValue: c.rawValue,
          evidenceBlockIds: c.evidenceBlockIds,
          missingEvidenceReason: c.missingEvidenceReason,
        };
      }
  const checked = validateCandidateV2(
    raw,
    { source, scope: v.scope },
    r.attemptId,
  );
  if (checked.report.outcome === 'fatal') invalid();
  if (mode === 'publication') {
    const labels = checked.acceptedLabels.filter((label) =>
      r.acceptedItems.includes(label.provenance.originalSlot),
    );
    const expected = reconcileAnalysisClassification(
      labels,
      source,
      v.analysisRunId,
      2,
    );
    if (!equal(expected, v.classification)) invalid();
  }
  for (const slot of r.acceptedItems) {
    if (!checked.report.acceptedItems.includes(slot)) invalid();
    if (slot.startsWith('s')) {
      const [si, ci] = slot.slice(1).split('.c').map(Number),
        c = v.sections[si].claims[ci],
        { provenance, ...saved } = c;
      if (!equal(saved, checked.normalizedCandidate.sections[si].claims[ci]))
        invalid();
    }
  }
}
