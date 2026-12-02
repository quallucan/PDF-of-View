// Copyright (c) 2026 quallucan
import { Ajv } from 'ajv';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import {
  analysisContractSnapshot,
  analysisContractDigest,
  type DomainAttempt,
} from '@pdf-of-view/contracts/analysis-attempt-ledger';
import {
  ANALYSIS_CONTRACT_VERSION,
  ANALYSIS_RULES,
  ANALYSIS_RULES_SHA256,
  analysisClassificationRules,
  analysisDimensions,
  claimStateRules,
  hasExplicitNotReportedEvidence,
  requiresReportedNumbers,
  numberRules,
  normalizeRawLabel,
  normalizeRawNumber,
} from '@pdf-of-view/contracts/analysis-contract';
import {
  SECTION_KINDS,
  AnalysisError,
  type AnalysisContext,
  type Validation,
} from './types.js';
const require = createRequire(import.meta.url);
export const candidateV2Schema = JSON.parse(
  readFileSync(
    require.resolve('@pdf-of-view/contracts/schema/analysis-candidate-v2'),
    'utf8',
  ),
);
// Result3 inherits these two domains from Result2; derive the W2
// admission bound without changing either wire schema or normalization.
const storedClassification = JSON.parse(
  readFileSync(
    require.resolve('@pdf-of-view/contracts/schema/analysis-result-v2'),
    'utf8',
  ),
).$defs;
const fixtureCanonicalLabelMax = Math.min(
  storedClassification.classificationCandidate.properties.normalizedValue
    .maxLength,
  storedClassification.classificationField.properties.values.items.maxLength,
);
export function fixtureCanonicalLabelFits(value: string): boolean {
  return Array.from(value).length <= fixtureCanonicalLabelMax;
}
const ajv = new Ajv({ strict: true, ownProperties: true, allErrors: false });
const transport = ajv.compile<any>(candidateV2Schema);
const reportShape = ajv.compile<any>({
  ...candidateV2Schema,
  $id: undefined,
  $ref: '#/$defs/validationReport',
});
const rules = new Map(ANALYSIS_RULES.map((r) => [r.ruleId, r]));
const maxReportIssues = 64;
const freeTextLabelDimensions = new Set(
  analysisClassificationRules().freeText.dimensions,
);
const claimTransport = candidateV2Schema.$defs.claim.properties;
export const CANDIDATE2_PACKAGE_LIMIT = 24576;
// Braces, property name and colon around the inner object.
export const CANDIDATE2_PACKAGE_OVERHEAD =
  Buffer.byteLength(JSON.stringify({ candidate: null })) - 4;

function c01LabelFieldIsPossible(
  field: string,
  dimension: string | null,
): boolean {
  return field === 'dimension'
    ? dimension === null
    : field === 'rawValue' &&
        typeof dimension === 'string' &&
        freeTextLabelDimensions.has(dimension);
}
const numberIssueSpecs: Record<string, readonly [string, string]> = {
  number_reference: ['N01', 'rawText'],
  number_raw_span: ['N02', 'rawText'],
  number_normalized_syntax: ['N06', 'rawText'],
  number_normalized_value: ['N06', 'rawText'],
  number_unit: ['N03', 'unit'],
  number_condition: ['N04', 'condition'],
  number_same_excerpt: ['N05', 'condition'],
};
const localIssueFields = new Map<string, readonly string[]>([
  ['V01', ['state']],
  ['V02', ['evidence']],
  ['V03', ['state']],
  ['V04', ['numbers']],
  ['V05', ['missingEvidenceReason']],
  ['C01', ['dimension', 'rawValue']],
  ['C02', ['canonicalValue']],
  ...Object.values(numberIssueSpecs).map(
    ([id, field]) => [id, [field]] as const,
  ),
]);

// The producer emits claim-level reasons before walking numbers; label
// reasons follow their field checks. Ties are allowed (e.g. two bad quotes).
const numberOrder = [
  ...new Set(Object.values(numberIssueSpecs).map(([ruleId]) => ruleId)),
];
const claimOrder = ['V01', 'V05', 'V02', 'V03', 'V04'];
const labelOrder = [
  'C01/dimension',
  'C01/rawValue',
  'C02/canonicalValue',
  'V05/missingEvidenceReason',
];
function localIssueOrder(issue: any): number {
  const { area, numberIndex, field } = issue.path;
  if (area === 'label') return labelOrder.indexOf(`${issue.ruleId}/${field}`);
  if (numberIndex === null) return claimOrder.indexOf(issue.ruleId);
  const rule = numberOrder.indexOf(issue.ruleId);
  return rule < 0
    ? -1
    : claimOrder.length + numberIndex * numberOrder.length + rule;
}

function matchesScopedSections(
  scope: string,
  sections: readonly { kind: string }[],
): boolean {
  const required = scope === 'overview' ? SECTION_KINDS : [scope];
  const kinds = new Set(sections.map((s) => s.kind));
  return (
    sections.length === required.length &&
    kinds.size === required.length &&
    required.every((kind) => kinds.has(kind))
  );
}

// A numerical issue still owns its claim. A nonrepairable local rule can
// reject an item without turning the entire report into a global fatal.
function localIssueSlot(issue: any, layout: any): string | null {
  const rule = rules.get(issue.ruleId),
    path = issue.path;
  if (
    !rule ||
    issue.stage !== rule.stage ||
    issue.severity !== 'rejection' ||
    issue.repairability !== rule.repairability ||
    !localIssueFields.get(issue.ruleId)?.includes(path.field)
  )
    return null;
  if (
    path.area === 'claim' &&
    ['claim', 'item', 'number'].includes(rule.scope) &&
    path.sectionIndex !== null &&
    path.claimIndex !== null &&
    path.labelIndex === null &&
    (path.numberIndex !== null) ===
      (rule.scope === 'number' || rule.stage === 'number')
  ) {
    if (
      issue.ruleId === 'V04' &&
      layout.sections[path.sectionIndex]?.kind !== 'D1'
    )
      return null;
    return `s${path.sectionIndex}.c${path.claimIndex}`;
  }
  if (
    path.area === 'label' &&
    ['label', 'item'].includes(rule.scope) &&
    path.labelIndex !== null &&
    path.sectionIndex === null &&
    path.claimIndex === null &&
    path.numberIndex === null
  ) {
    if (
      (issue.ruleId === 'C01' &&
        !c01LabelFieldIsPossible(
          path.field,
          layout.labelDimensions[path.labelIndex],
        )) ||
      (issue.ruleId === 'C02' &&
        !freeTextLabelDimensions.has(layout.labelDimensions[path.labelIndex]))
    )
      return null;
    return `l${path.labelIndex}`;
  }
  return null;
}

function validationReportSlots(layout: any): string[] {
  return layout.sections
    .flatMap((s: any, i: number) =>
      Array.from({ length: s.claimCount }, (_, j) => `s${i}.c${j}`),
    )
    .concat(layout.labelDimensions.map((_: any, i: number) => `l${i}`));
}

/** Structural snapshot when the caller has no profile; known producers
 * must pass their lane for every report they consume, not just Result's slot. */
export function snapshotValidationReport(
  input: unknown,
  profile?: 'ordinary' | 'w2',
): any {
  const report: any = analysisContractSnapshot(input, 24576);
  if (
    !reportShape(report) ||
    report.rulesSha256 !== ANALYSIS_RULES_SHA256 ||
    (profile === 'ordinary' &&
      report.issues.some((i: any) => i.ruleId === 'C02'))
  )
    throw new AnalysisError('ANALYSIS_INPUT_INVALID');
  if (report.outcome !== 'fatal') {
    if (!matchesScopedSections(report.scope, report.layout.sections))
      throw new AnalysisError('ANALYSIS_INPUT_INVALID');
    const slots = validationReportSlots(report.layout);
    const all = [
      ...report.acceptedItems,
      ...report.rejectedItems,
      ...report.unvalidatedItems,
    ];
    const rejected = new Set(report.rejectedItems),
      unvalidated = new Set(report.unvalidatedItems),
      rulesBySlot = new Map<string, Set<string>>(),
      presentNumbers = new Set<string>(),
      rulesByNumber = new Map<string, Set<string>>();
    const outcome =
      rejected.size || report.truncated
        ? report.acceptedItems.length
          ? 'partial'
          : 'rejected'
        : 'accepted';
    if (
      new Set(all).size !== all.length ||
      all.length !== slots.length ||
      slots.some((s: string) => !all.includes(s)) ||
      report.truncated !== unvalidated.size > 0 ||
      report.outcome !== outcome
    )
      throw new AnalysisError('ANALYSIS_INPUT_INVALID');
    // The first incomplete item and every later slot form the suffix of
    // the deterministic claim-then-label walk. Only its first slot can
    // already have a partial set of issues.
    const suffix = slots.slice(slots.length - unvalidated.size);
    if (
      report.truncated &&
      (report.issues.length !== maxReportIssues ||
        suffix.some(
          (slot: string, i: number) => slot !== report.unvalidatedItems[i],
        ))
    )
      throw new AnalysisError('ANALYSIS_INPUT_INVALID');
    const slotOrder = new Map(slots.map((slot, index) => [slot, index]));
    let previousIssueSlot = -1,
      previousOrder = -1;
    for (const issue of report.issues) {
      const slot = localIssueSlot(issue, report.layout);
      if (slot === null || !(rejected.has(slot) || slot === suffix[0]))
        throw new AnalysisError('ANALYSIS_INPUT_INVALID');
      const index = slotOrder.get(slot),
        order = localIssueOrder(issue);
      if (
        index === undefined ||
        index < previousIssueSlot ||
        order < 0 ||
        (index === previousIssueSlot && order < previousOrder)
      )
        throw new AnalysisError('ANALYSIS_INPUT_INVALID');
      previousIssueSlot = index;
      previousOrder = order;
      let slotRules = rulesBySlot.get(slot);
      if (!slotRules) rulesBySlot.set(slot, (slotRules = new Set()));
      slotRules.add(issue.ruleId);
      if (issue.path.numberIndex !== null) {
        presentNumbers.add(slot);
        const key = `${slot}.n${issue.path.numberIndex}`;
        let numberRules = rulesByNumber.get(key);
        if (!numberRules) rulesByNumber.set(key, (numberRules = new Set()));
        if (numberRules.has(issue.ruleId))
          throw new AnalysisError('ANALYSIS_INPUT_INVALID');
        numberRules.add(issue.ruleId);
      }
    }
    if (
      (profile !== undefined &&
        (!reportWalkIsReachable(report, slotOrder) ||
          !reportClaimIssuesAreReachable(report) ||
          !nonFatalCutoffCanAppend(report))) ||
      [...rejected].some((slot) => !rulesBySlot.has(slot as string)) ||
      [...rulesByNumber.values()].some(
        (n) =>
          // N01 returns before the remaining rules; N05 requires all three
          // predicates separately supported, but not on one same-block quote.
          (n.has('N01') && n.size > 1) ||
          (n.has('N05') && ['N02', 'N03', 'N04'].some((rule) => n.has(rule))),
      ) ||
      [...rulesBySlot].some(
        ([slot, rules]) =>
          // These inferences use only producing rules, never rejected content.
          (rules.has('V04') &&
            (presentNumbers.has(slot) || rules.has('V03'))) ||
          (rules.has('V05') && rules.has('V02')) ||
          (rules.has('C01') && rules.has('C02')),
      )
    )
      throw new AnalysisError('ANALYSIS_INPUT_INVALID');
  } else if (
    report.acceptedItems.length ||
    report.rejectedItems.length ||
    report.unvalidatedItems.length ||
    !report.issues.length ||
    report.issues.some((issue: any) => {
      const rule = rules.get(issue.ruleId),
        path = issue.path;
      return (
        !rule ||
        !['global', 'attempt'].includes(rule.scope) ||
        issue.stage !== rule.stage ||
        issue.severity !== 'fatal' ||
        issue.repairability !== 'never' ||
        path.area !== 'global' ||
        [
          path.sectionIndex,
          path.claimIndex,
          path.labelIndex,
          path.numberIndex,
        ].some((i) => i !== null)
      );
    })
  )
    throw new AnalysisError('ANALYSIS_INPUT_INVALID');
  return report;
}

/** Ordered, unique codes from the validated report's bounded reason prefix. */
export function validationReportFailureCodes(report: any): string[] {
  return [
    ...new Set<string>(
      report.issues.map((i: any) => rules.get(i.ruleId)!.legacyCode),
    ),
  ].slice(0, 32);
}

/** The first domain failure (not a later attempt, cleanup error, or free text). */
export function validationReportFirstFailure(
  report: any,
): string | null | undefined {
  return report.outcome === 'accepted'
    ? null
    : rules.get(report.issues[0]?.ruleId)?.legacyCode;
}

type ReportAttempt = Pick<
  DomainAttempt,
  | 'attemptId'
  | 'candidateDigest'
  | 'validationReportDigest'
  | 'candidate'
  | 'firstFailure'
>;

/** Binds a validated report to its owning attempt; this does not select it. */
export function validationReportBindsAttempt(
  report: any,
  a: ReportAttempt,
): boolean {
  return (
    report.attemptId === a.attemptId &&
    report.candidateDigest === a.candidateDigest &&
    analysisContractDigest(report) === a.validationReportDigest &&
    a.candidate === (report.outcome === 'accepted' ? 'accepted' : 'rejected') &&
    a.firstFailure === validationReportFirstFailure(report)
  );
}

/** Report-backed publication/admission check, not a claim about absent reports. */
export function validationReportMatchesAttempt(
  report: any,
  a: ReportAttempt,
): boolean {
  return report.outcome !== 'fatal' && validationReportBindsAttempt(report, a);
}

export function validationReportHasSelectableItems(report: any): boolean {
  return report.outcome !== 'fatal' && report.acceptedItems.length > 0;
}

/** Only after report ownership and (for a repair) the applicable freeze
 * checks. Undefined means single attempt, null means an unbound report. */
export function selectValidationSnapshot(
  first: any,
  repair?: any,
):
  'unavailable' | 'none' | 'initial' | 'repair_accepted' | 'fallback_previous' {
  if (
    !first ||
    first.outcome === 'fatal' ||
    repair === null ||
    repair?.outcome === 'fatal'
  )
    return 'unavailable';
  if (repair?.outcome === 'accepted' && !repair.truncated)
    return 'repair_accepted';
  if (!validationReportHasSelectableItems(first)) return 'none';
  return repair === undefined ? 'initial' : 'fallback_previous';
}

export function protectedRepairIssue() {
  return {
    ruleId: 'R01',
    stage: 'repair',
    path: {
      area: 'global',
      sectionIndex: null,
      claimIndex: null,
      numberIndex: null,
      labelIndex: null,
      field: 'scope',
    },
    severity: 'fatal',
    repairability: 'never',
  } as const;
}

/** Producer-shaped R01 only. Does not reconstruct rejected candidate bytes. */
export function isFixtureProtectedRepairRefusal(report: any): boolean {
  return (
    report.outcome === 'fatal' &&
    report.candidateDigest !== null &&
    report.layout !== null &&
    matchesScopedSections(report.scope, report.layout.sections) &&
    report.issues.length === 1 &&
    analysisContractDigest(report.issues[0]) ===
      analysisContractDigest(protectedRepairIssue())
  );
}

/** Only the W2 fatal paths with a digest but no local layout. The document
 * binding is the Host's, not the rejected candidate's. Bind to the actual
 * attempt separately, as for R01. */
export function isFixtureBoundGlobalRefusal(report: any): boolean {
  if (
    report.outcome !== 'fatal' ||
    report.candidateDigest === null ||
    report.layout !== null ||
    report.truncated ||
    report.acceptedItems.length ||
    report.rejectedItems.length ||
    report.unvalidatedItems.length ||
    report.issues.length !== 1
  )
    return false;
  const found = report.issues[0];
  const field =
    found.ruleId === 'G02'
      ? 'binding'
      : found.ruleId === 'G03'
        ? 'scope'
        : null;
  return (
    field !== null &&
    analysisContractDigest(found) ===
      analysisContractDigest(
        issue(
          found.ruleId,
          path('global', null, null, null, null, field),
          true,
        ),
      )
  );
}

/** A repair may only target the original, completely inspected local refusals. */
export function validationReportAllowsRepair(report: any): boolean {
  if (
    !['partial', 'rejected'].includes(report.outcome) ||
    report.truncated ||
    !report.rejectedItems.length ||
    !report.issues.length
  )
    return false;
  const slots = new Set<string>();
  for (const issue of report.issues) {
    const slot = localIssueSlot(issue, report.layout);
    if (
      slot === null ||
      issue.repairability !== 'domain' ||
      !report.rejectedItems.includes(slot)
    )
      return false;
    slots.add(slot);
  }
  return slots.size === report.rejectedItems.length;
}

// numberRules returns before these checks without a same-block quote.
// Only the same-excerpt refusal needs two quotes and both optional strings.
const fixtureNumberEvidence = new Map<
  string,
  { quotes: number; unit: boolean; condition: boolean; numericQuotes?: number }
>([
  [
    numberIssueSpecs.number_raw_span![0],
    { quotes: 1, unit: false, condition: false },
  ],
  [
    numberIssueSpecs.number_unit![0],
    { quotes: 1, unit: true, condition: false },
  ],
  [
    numberIssueSpecs.number_condition![0],
    { quotes: 1, unit: false, condition: true },
  ],
  [
    numberIssueSpecs.number_same_excerpt![0],
    // N05 splits support within the numeric matching pool. Both distinct
    // quote positions contain the number's complete span.
    { quotes: 2, unit: true, condition: true, numericQuotes: 2 },
  ],
]);

/** Both known producers walk normalized numbers after claim checks. */
function reportClaimIssuesAreReachable(report: any): boolean {
  const nextReference = new Map<string, number>();
  const notReported = new Set<string>();
  const reportedWithoutNumbers = new Set<string>();
  const [referenceRule] = numberIssueSpecs.number_reference!;
  const [normalizationRule] = numberIssueSpecs.number_normalized_value!;
  for (const issue of report.issues) {
    const slot = localIssueSlot(issue, report.layout);
    if (slot === null) continue;
    const { area, numberIndex } = issue.path;
    const rule = issue.ruleId;
    if (numberIndex === null) {
      if (area === 'claim' && rule === 'V05') nextReference.set(slot, 0);
      if (!report.truncated && rule === 'V03') notReported.add(slot);
      if (!report.truncated && rule === 'V04') {
        if (notReported.has(slot)) return false;
        reportedWithoutNumbers.add(slot);
      }
    } else {
      if (reportedWithoutNumbers.has(slot)) return false;
      // The Host normalized the value before running numberRules. A null
      // normalized value is legal; neither N06 sub-rule can be emitted here.
      if (rule === normalizationRule) return false;
      // A V05 claim has only the N01 return for each visited number. No
      // inference is made about numbers not included in the prefix.
      const next = nextReference.get(slot);
      if (next !== undefined) {
        if (rule !== referenceRule || numberIndex !== next) return false;
        nextReference.set(slot, next + 1);
      }
    }
  }
  return true;
}

function fixtureClaimEvidenceFitsIndex(
  report: any,
  indexTotal: number,
): boolean {
  if (indexTotal !== 1) return true;
  const hasQuote = new Set<string>();
  const referencePrefix = new Map<string, number>();
  const [referenceRule] = numberIssueSpecs.number_reference!;
  for (const issue of report.issues) {
    const slot = localIssueSlot(issue, report.layout);
    if (slot === null) continue;
    const {
      ruleId,
      path: { numberIndex },
    } = issue;
    if (ruleId === referenceRule) {
      // Global ownership ran first: in a one-block source N01 implies no
      // citation in this slot, so all earlier numbers would emit N01 too.
      if (numberIndex !== (referencePrefix.get(slot) ?? 0)) return false;
      referencePrefix.set(slot, numberIndex + 1);
    }
    if (ruleId === 'V02' || fixtureNumberEvidence.has(ruleId))
      hasQuote.add(slot);
  }
  return ![...referencePrefix.keys()].some((slot) => hasQuote.has(slot));
}

/** A null dimension always fails first; its nonempty fallback cannot fail rawValue. */
function reportLabelIssuesAreReachable(report: any): boolean {
  if (report.outcome === 'fatal') return true;
  const { labelDimensions } = report.layout;
  const dimensionFailures = new Set<number>();
  for (const { ruleId, path } of report.issues) {
    if (path.area !== 'label') continue;
    const i = path.labelIndex,
      dimension = labelDimensions[i];
    if (ruleId === 'C01') {
      if (!c01LabelFieldIsPossible(path.field, dimension)) return false;
      if (path.field === 'dimension') dimensionFailures.add(i);
    } else if (
      ruleId === 'V05' &&
      dimension === null &&
      !dimensionFailures.has(i)
    )
      return false;
  }
  const completed = new Set([...report.acceptedItems, ...report.rejectedItems]);
  return labelDimensions.every(
    (dimension: string | null, i: number) =>
      dimension !== null || !completed.has(`l${i}`) || dimensionFailures.has(i),
  );
}

/** Necessary original encoding structure from a bound report; a cutoff
 * preserves recorded facts but implies nothing about the unread suffix. */
export function fixtureReportCandidateStructure(report: any) {
  const minimumNumbers = new Map<string, number>();
  const minimumQuotes = new Map<string, number>();
  const rejectedQuotes = new Map<string, number>();
  const unitPositions = new Set<string>();
  const conditionPositions = new Set<string>();
  const evidenceDeclaredSlots = new Set<string>();
  const missingEvidenceReasonSlots = new Set<string>();
  const blankRawLabelSlots = new Set<string>();
  const validClaimDomainSlots = new Set<string>();
  const invalidClaimDomainSlots = new Set<string>();
  const notReportedSlots = new Set<string>();
  const reportedWithoutNumbersSlots = new Set<string>();
  const notReportedOrNumberSlots = new Set<string>();
  const numericSpanPositions = new Set<string>();
  const minimumNumericQuotes = new Map<string, number>();
  const distinctNumericQuotePairSlots = new Set<string>();
  const numbersWithoutReference = new Map<string, Set<number>>();
  const numbersWithoutSpan = new Map<string, Set<number>>();
  const [referenceRule] = numberIssueSpecs.number_reference!;
  const [rawSpanRule] = numberIssueSpecs.number_raw_span!;
  const [sameExcerptRule] = numberIssueSpecs.number_same_excerpt!;
  const recordMissing = (
    checks: Map<string, Set<number>>,
    slot: string,
    numberIndex: number,
  ) => {
    let missing = checks.get(slot);
    if (!missing) checks.set(slot, (missing = new Set()));
    missing.add(numberIndex);
  };
  if (
    report.outcome !== 'fatal' &&
    report.rulesSha256 === ANALYSIS_RULES_SHA256
  ) {
    // A complete slot with no issue at the check has already passed it,
    // even if it was rejected at another check. Never infer hidden values.
    const completed = new Set<string>([
      ...report.acceptedItems,
      ...report.rejectedItems,
    ]);
    for (const slot of completed) {
      evidenceDeclaredSlots.add(slot);
      if (slot.startsWith('s')) validClaimDomainSlots.add(slot);
    }
    for (const issue of report.issues) {
      const slot = localIssueSlot(issue, report.layout);
      if (slot === null) continue;
      if (issue.ruleId === 'V05') {
        evidenceDeclaredSlots.delete(slot);
        missingEvidenceReasonSlots.add(slot);
      }
      if (
        issue.ruleId === 'C01' &&
        issue.path.area === 'label' &&
        issue.path.field === 'rawValue' &&
        freeTextLabelDimensions.has(
          report.layout.labelDimensions[issue.path.labelIndex],
        )
      )
        blankRawLabelSlots.add(slot);
      if (issue.ruleId === 'V01') {
        validClaimDomainSlots.delete(slot);
        invalidClaimDomainSlots.add(slot);
      }
      if (issue.ruleId === 'V03') notReportedSlots.add(slot);
      if (issue.ruleId === 'V04') reportedWithoutNumbersSlots.add(slot);
      if (issue.ruleId === 'V02' && issue.path.area === 'claim') {
        const count = (rejectedQuotes.get(slot) ?? 0) + 1;
        rejectedQuotes.set(slot, count);
        minimumQuotes.set(slot, Math.max(minimumQuotes.get(slot) ?? 0, count));
      }
      const { numberIndex } = issue.path;
      if (numberIndex === null) continue;
      minimumNumbers.set(
        slot,
        Math.max(minimumNumbers.get(slot) ?? 0, numberIndex + 1),
      );
      if (issue.ruleId === referenceRule)
        recordMissing(numbersWithoutReference, slot, numberIndex);
      if (issue.ruleId === rawSpanRule)
        recordMissing(numbersWithoutSpan, slot, numberIndex);
      // Identical quote strings cannot differ in unit/condition support.
      if (issue.ruleId === sameExcerptRule)
        distinctNumericQuotePairSlots.add(slot);
      const shape = fixtureNumberEvidence.get(issue.ruleId);
      if (shape) {
        // Different checks can prove properties of the same entries.
        minimumQuotes.set(
          slot,
          Math.max(minimumQuotes.get(slot) ?? 0, shape.quotes),
        );
        if (shape.numericQuotes)
          minimumNumericQuotes.set(
            slot,
            Math.max(minimumNumericQuotes.get(slot) ?? 0, shape.numericQuotes),
          );
        if (shape.unit) unitPositions.add(`${slot}.n${numberIndex}`);
        if (shape.condition) conditionPositions.add(`${slot}.n${numberIndex}`);
      }
    }
    const last = report.truncated ? report.issues.at(-1) : undefined;
    const active =
      last && localIssueSlot(last, report.layout) === report.unvalidatedItems[0]
        ? report.unvalidatedItems[0]
        : null;
    const activeNumber = active !== null ? last.path.numberIndex : null;
    // The cutoff says a further issue occurred in this same slot.
    if (active !== null && last.path.area === 'claim') {
      const count = claimCutoffMinimumNumbers(last);
      if (count !== null && count > 0) minimumNumbers.set(active, count);
      const order = localIssueOrder(last);
      // Before the last retained check, an issue would already be in
      // the prefix. That does not constrain the unseen suffix.
      if (
        order > claimOrder.indexOf('V01') &&
        !invalidClaimDomainSlots.has(active)
      ) {
        validClaimDomainSlots.add(active);
        // V05 proves no citations, so V02 cannot follow. Outside D1
        // there is no V04: only the V03 branch or a number can append.
        if (
          last.ruleId === 'V05' &&
          report.layout.sections[last.path.sectionIndex].kind !== 'D1'
        )
          notReportedOrNumberSlots.add(active);
      }
      if (
        order > claimOrder.indexOf('V05') &&
        !missingEvidenceReasonSlots.has(active)
      )
        evidenceDeclaredSlots.add(active);
    }
    for (const [slot, count] of minimumNumbers) {
      const frontier = slot === active ? activeNumber : null;
      if (!completed.has(slot) && frontier === null) continue;
      const noReference = numbersWithoutReference.get(slot),
        noSpan = numbersWithoutSpan.get(slot);
      const beforeFrontier = (ni: number, rule: string) =>
        frontier === null ||
        ni < frontier ||
        (ni === frontier &&
          numberOrder.indexOf(rule) < numberOrder.indexOf(last.ruleId));
      for (let ni = 0; ni < count; ni++) {
        // Unrecorded failures are meaningful only for checks already
        // traversed; even a proved successor's verdict can be unknown.
        if (!beforeFrontier(ni, referenceRule) || noReference?.has(ni))
          continue;
        minimumQuotes.set(slot, Math.max(minimumQuotes.get(slot) ?? 0, 1));
        if (!beforeFrontier(ni, rawSpanRule) || noSpan?.has(ni)) continue;
        numericSpanPositions.add(`${slot}.n${ni}`);
        // Numbers can share the same quote(s); never add one per number.
        if (!minimumNumericQuotes.has(slot)) minimumNumericQuotes.set(slot, 1);
      }
    }
  }
  return {
    minimumNumbers,
    minimumQuotes,
    unitPositions,
    conditionPositions,
    evidenceDeclaredSlots,
    missingEvidenceReasonSlots,
    blankRawLabelSlots,
    validClaimDomainSlots,
    invalidClaimDomainSlots,
    notReportedSlots,
    reportedWithoutNumbersSlots,
    notReportedOrNumberSlots,
    numericSpanPositions,
    minimumNumericQuotes,
    distinctNumericQuotePairSlots,
  };
}

/** Call with two validated, complete reports already bound to the same context. */
export function sameCandidateVerdict(previous: any, next: any): boolean {
  const { attemptId: _previousId, ...a } = previous;
  const { attemptId: _nextId, ...b } = next;
  return analysisContractDigest(a) === analysisContractDigest(b);
}

/** Compare only reports from the same bound validation context. */
export function fixtureVerdictsRespectCandidateIdentity(
  first: any,
  next: any,
): boolean {
  return (
    first.candidateDigest !== next.candidateDigest ||
    (next.candidateDigest !== null && sameCandidateVerdict(first, next))
  );
}

/** Report-only part of the repair freeze. No assertion about candidate bytes. */
export function repairReportsPreserveLayout(previous: any, next: any): boolean {
  const a = previous.layout,
    b = next.layout;
  if (
    !a ||
    !b ||
    a.sections.length !== b.sections.length ||
    a.labelDimensions.length !== b.labelDimensions.length
  )
    return false;
  const targets = new Set(previous.rejectedItems);
  return (
    a.sections.every(
      (s: any, i: number) =>
        s.kind === b.sections[i].kind &&
        s.claimCount === b.sections[i].claimCount,
    ) &&
    a.labelDimensions.every(
      (d: string | null, i: number) =>
        targets.has(`l${i}`) || d === b.labelDimensions[i],
    )
  );
}

/** Minimum numbers for a possible further issue in the *same* claim.
 * Null excludes the cutoff; zero leaves a non-number continuation open. */
function claimCutoffMinimumNumbers(last: any): number | null {
  const index = last.path.numberIndex;
  if (index === null) {
    if (last.ruleId === 'V04') return null; // last claim check, numbers empty
    // V03 implies not_reported; V04 needs reported/reported_fact. All
    // other claim checks have run, so only the number walk can append.
    return last.ruleId === 'V03' ? 1 : 0;
  }
  // N01 returns immediately, N04 excludes N05, N05 is the last check.
  const count = index + 1 + Number(['N01', 'N04', 'N05'].includes(last.ruleId));
  return count <= claimTransport.numbers.maxItems ? count : null;
}

/** Necessary append after the retained prefix, not a reconstruction of it.
 * The caller has already validated the bounded report and traversal order. */
export function fixtureTruncationCanAppend(report: any): boolean {
  if (!report.truncated) return true;
  if (report.outcome === 'fatal') {
    if (!isFixtureProtectedRepairRefusal(report)) return false;
    // R01 preserves this attempt's layout and truncation bit, but replaces
    // its issues and clears the old partition. Test only the pre-conversion
    // upper bound, not a reconstructed walk or the first attempt's layout.
    const quotes = claimTransport.evidence.maxItems;
    const numbers = claimTransport.numbers.maxItems;
    const perClaim = Math.max(
      1 + quotes + 1 + 3 * numbers, // own citations; at most N02/N03/N04 per number, never N06
      1 + 1 + 1 + numbers, // no citations; V05 and N01 are possible
      1 + Math.max(1, quotes) + 1, // no numbers; V03 and V04 cannot both occur
    );
    const claims = report.layout.sections.reduce(
      (sum: number, s: { claimCount: number }) => sum + s.claimCount,
      0,
    );
    const labels = report.layout.labelDimensions.reduce(
      (sum: number, d: string | null) =>
        sum + (d === null || freeTextLabelDimensions.has(d) ? 2 : 1),
      0,
    );
    return claims * perClaim + labels > maxReportIssues;
  }
  return nonFatalCutoffCanAppend(report);
}

/** Both producers cut at the next attempted append in the active slot. */
function nonFatalCutoffCanAppend(report: any): boolean {
  if (!report.truncated) return true;
  const last = report.issues.at(-1);
  if (localIssueSlot(last, report.layout) !== report.unvalidatedItems[0])
    return true;
  if (last.path.area === 'label')
    return localIssueOrder(last) < labelOrder.length - 1;
  return claimCutoffMinimumNumbers(last) !== null;
}

/** Both known producers record the same walk and per-field occurrence
 * counts. Only V02 can repeat at the same non-numeric path. */
function reportWalkIsReachable(
  report: any,
  ranks?: ReadonlyMap<string, number>,
): boolean {
  if (report.outcome === 'fatal') return true;
  const order =
    ranks ??
    new Map(validationReportSlots(report.layout).map((slot, i) => [slot, i]));
  const occurrences = new Map<string, number>();
  for (const issue of report.issues) {
    const slot = localIssueSlot(issue, report.layout);
    if (slot === null) return false;
    if (issue.path.numberIndex !== null) continue;
    const key = `${slot}/${issue.ruleId}/${issue.path.field}`;
    const count = (occurrences.get(key) ?? 0) + 1;
    if (count > (issue.ruleId === 'V02' ? claimTransport.evidence.maxItems : 1))
      return false;
    occurrences.set(key, count);
  }
  if (!reportLabelIssuesAreReachable(report)) return false;
  return [report.acceptedItems, report.rejectedItems].every(
    (items: string[]) => {
      let last = -1;
      return items.every((slot) => {
        const rank = order.get(slot);
        if (rank === undefined || rank <= last) return false;
        last = rank;
        return true;
      });
    },
  );
}

/** Shared by the explicit Result3 and Eval3 paths after their report binding. */
export function fixtureReportIsReachable(
  report: any,
  indexTotal: number,
): boolean {
  return (
    reportWalkIsReachable(report) &&
    reportClaimIssuesAreReachable(report) &&
    fixtureClaimEvidenceFitsIndex(report, indexTotal) &&
    fixtureTruncationCanAppend(report)
  );
}

/** Check the report-only part of the freeze before any W2 selection. The
 * first slot of a truncated suffix tried to append an issue after the cap;
 * only the remaining suffix is wholly uninspected. */
export function repairReportsPreserveProtectedVerdicts(
  previous: any,
  next: any,
): boolean {
  if (!repairReportsPreserveLayout(previous, next)) return false;
  const protectedAccepted = new Set<string | null>(previous.acceptedItems);
  return (
    !(next.truncated && protectedAccepted.has(next.unvalidatedItems[0])) &&
    next.issues.every(
      (issue: any) =>
        !protectedAccepted.has(localIssueSlot(issue, next.layout)),
    )
  );
}

export type CandidateValidationV2 = Validation & {
  report: any;
  rawCandidate: any | null;
  normalizedCandidate: any | null;
  projectedSections: any[];
  acceptedLabels: any[];
};
const path = (
  area = 'global',
  sectionIndex: number | null = null,
  claimIndex: number | null = null,
  numberIndex: number | null = null,
  labelIndex: number | null = null,
  field = 'envelope',
) => ({ area, sectionIndex, claimIndex, numberIndex, labelIndex, field });
function issue(ruleId: string, at: ReturnType<typeof path>, fatal = false) {
  const rule = rules.get(ruleId)!;
  return {
    ruleId,
    stage: rule.stage,
    path: at,
    severity: fatal ? 'fatal' : 'rejection',
    repairability: fatal ? 'never' : rule.repairability,
  };
}
/** V05's source-independent condition for a label emitted by this Run. */
export function modelLabelDeclaresEvidence(label: {
  evidenceBlockIds: readonly string[];
  missingEvidenceReason?: string | null;
}): boolean {
  return (
    label.evidenceBlockIds.length > 0 ||
    Boolean(label.missingEvidenceReason?.trim())
  );
}

export function validateCandidateV2(
  input: unknown,
  context: Pick<AnalysisContext, 'source' | 'scope'>,
  attemptId: string,
  fixtureW2 = false,
): CandidateValidationV2 {
  if (!/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(attemptId))
    throw new AnalysisError('ANALYSIS_INPUT_INVALID');
  const source = context.source;
  const report: any = {
    schemaVersion: 1,
    kind: 'pov-analysis-validation-1',
    contractVersion: ANALYSIS_CONTRACT_VERSION,
    rulesSha256: ANALYSIS_RULES_SHA256,
    candidateDigest: null,
    attemptId,
    layout: null,
    documentBinding: {
      paperId: source.paperId,
      documentVersionId: source.documentVersionId,
      parseArtifactId: source.artifact.id,
      pdfSha256: source.pdfSha256,
    },
    scope: context.scope,
    outcome: 'fatal',
    issues: [],
    acceptedItems: [],
    rejectedItems: [],
    unvalidatedItems: [],
    truncated: false,
  };
  const codes = () => validationReportFailureCodes(report);
  const failure = (id: string, field = 'envelope'): CandidateValidationV2 => {
    report.outcome = 'fatal';
    report.issues = [
      issue(id, path('global', null, null, null, null, field), true),
    ];
    report.acceptedItems = [];
    report.rejectedItems = [];
    report.unvalidatedItems = [];
    return {
      ok: false,
      codes: codes(),
      candidate: null,
      usableSections: [],
      missingEvidence: true,
      report,
      rawCandidate: null,
      normalizedCandidate: null,
      projectedSections: [],
      acceptedLabels: [],
    };
  };
  let raw: any;
  try {
    let value = input;
    if (typeof value === 'string') {
      if (Buffer.byteLength(value) > 24576) return failure('G04');
      value = JSON.parse(value);
    }
    raw = analysisContractSnapshot(value, 24576);
  } catch {
    return failure('G01');
  }
  if (
    Buffer.byteLength(JSON.stringify({ candidate: raw })) >
    CANDIDATE2_PACKAGE_LIMIT
  )
    return failure('G04');
  if (!transport(raw)) return failure('G01');
  report.candidateDigest = analysisContractDigest(raw);
  if (
    raw.documentVersionId !== source.documentVersionId ||
    raw.parseArtifactId !== source.artifact.id ||
    raw.pdfSha256 !== source.pdfSha256
  )
    return failure('G02', 'binding');
  if (!matchesScopedSections(context.scope, raw.sections))
    return failure('G03', 'scope');
  const blocks = new Map(source.blocks.map((b) => [b.id, b]));
  // Ownership is globally fatal, including references in an item that would be
  // rejected locally or not reached after the bounded report fills.
  const owns = (id: string) => {
    const b = blocks.get(id);
    return (
      !!b &&
      b.documentVersionId === source.documentVersionId &&
      b.parseArtifactId === source.artifact.id &&
      b.pdfSha256 === source.pdfSha256
    );
  };
  for (const section of raw.sections)
    for (const claim of section.claims) {
      if (
        claim.evidence.some((e: any) => !owns(e.blockId)) ||
        claim.numbers.some((n: any) => !owns(n.evidenceBlockId))
      )
        return failure('G02', 'binding');
    }
  if (
    raw.classification.some((l: any) =>
      l.evidenceBlockIds.some((id: string) => !owns(id)),
    )
  )
    return failure('G02', 'binding');
  report.layout = {
    sections: raw.sections.map((s: any) => ({
      kind: s.kind,
      claimCount: s.claims.length,
    })),
    labelDimensions: raw.classification.map((l: any) =>
      analysisDimensions.includes(l.dimension) ? l.dimension : null,
    ),
  };
  const normalized = JSON.parse(JSON.stringify(raw)),
    projected: any[] = [],
    acceptedLabels: any[] = [],
    limit = Symbol('report_limit');
  let missingEvidence = false;
  const append = (id: string, at: ReturnType<typeof path>) => {
    if (report.issues.length === maxReportIssues) {
      report.truncated = true;
      throw limit;
    }
    report.issues.push(issue(id, at));
  };
  const processItem = (slot: string, work: () => void) => {
    if (report.truncated) {
      report.unvalidatedItems.push(slot);
      return;
    }
    const before = report.issues.length;
    try {
      work();
      (report.issues.length === before
        ? report.acceptedItems
        : report.rejectedItems
      ).push(slot);
    } catch (e) {
      if (e !== limit) throw e;
      report.unvalidatedItems.push(slot);
    }
  };
  for (const [si, section] of normalized.sections.entries()) {
    const claims: any[] = [];
    for (const [ci, claim] of section.claims.entries()) {
      const slot = `s${si}.c${ci}`,
        at = (field: string, ni: number | null = null) =>
          path('claim', si, ci, ni, null, field);
      processItem(slot, () => {
        if (
          !candidateV2Schema.$defs.claimDomain.properties.state.enum.includes(
            claim.state,
          ) ||
          !candidateV2Schema.$defs.claimDomain.properties.nature.enum.includes(
            claim.nature,
          ) ||
          claimStateRules(claim).length
        )
          append('V01', at('state'));
        if (!claim.evidence.length) {
          missingEvidence = true;
          if (!claim.missingEvidenceReason?.trim())
            append('V05', at('missingEvidenceReason'));
        }
        for (const e of claim.evidence)
          if (!e.quote.trim() || !blocks.get(e.blockId)!.text.includes(e.quote))
            append('V02', at('evidence'));
        if (
          claim.state === 'not_reported' &&
          !hasExplicitNotReportedEvidence(claim.evidence)
        )
          append('V03', at('state'));
        if (
          requiresReportedNumbers(section.kind, claim) &&
          !claim.numbers.length
        )
          append('V04', at('numbers'));
        if (claim.state === 'unknown') missingEvidence = true;
        for (const [ni, n] of claim.numbers.entries()) {
          Object.assign(n, normalizeRawNumber(n.rawText));
          if (n.normalizedValue === null) missingEvidence = true;
          for (const r of numberRules(n, claim.evidence)) {
            const [ruleId, field] = numberIssueSpecs[r]!;
            append(ruleId, at(field, ni));
          }
        }
      });
      if (report.acceptedItems.includes(slot))
        claims.push({
          ...claim,
          provenance: { kind: 'model', originalSlot: slot, reason: null },
        });
      else
        claims.push({
          state: 'unknown',
          nature: 'model_inference',
          text: null,
          evidence: [],
          numbers: [],
          missingEvidenceReason: report.rejectedItems.includes(slot)
            ? 'host_rejected_item'
            : 'host_unvalidated_item',
          provenance: {
            kind: 'host_placeholder',
            originalSlot: slot,
            reason: report.rejectedItems.includes(slot)
              ? 'rejected'
              : 'unvalidated',
          },
        });
    }
    projected.push({ kind: section.kind, claims });
  }
  for (const [li, l] of normalized.classification.entries()) {
    const slot = `l${li}`;
    processItem(slot, () => {
      if (!analysisDimensions.includes(l.dimension))
        append('C01', path('label', null, null, null, li, 'dimension'));
      Object.assign(l, normalizeRawLabel(l.dimension, l.rawValue));
      if (!l.normalizedValue.trim())
        append('C01', path('label', null, null, null, li, 'rawValue'));
      else if (fixtureW2 && !fixtureCanonicalLabelFits(l.normalizedValue))
        append('C02', path('label', null, null, null, li, 'canonicalValue'));
      if (l.normalizationReason === 'unknown_mapping') missingEvidence = true;
      if (!l.evidenceBlockIds.length) missingEvidence = true;
      if (!modelLabelDeclaresEvidence(l))
        append(
          'V05',
          path('label', null, null, null, li, 'missingEvidenceReason'),
        );
    });
    if (report.acceptedItems.includes(slot))
      acceptedLabels.push({ ...l, provenance: { originalSlot: slot } });
  }
  report.outcome =
    report.truncated || report.rejectedItems.length
      ? report.acceptedItems.length
        ? 'partial'
        : 'rejected'
      : 'accepted';
  if (!reportShape(report) || Buffer.byteLength(JSON.stringify(report)) > 24576)
    throw new AnalysisError('ANALYSIS_RESULT_LIMIT');
  return {
    ok: report.outcome === 'accepted',
    codes: codes(),
    candidate: report.outcome === 'accepted' ? normalized : null,
    usableSections: projected,
    missingEvidence,
    report,
    rawCandidate: raw,
    normalizedCandidate: normalized,
    projectedSections: projected,
    acceptedLabels,
  };
}
