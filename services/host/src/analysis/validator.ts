import { Ajv } from 'ajv';
import { validateCandidateV2 } from './validation-report.js';
import { validateResultV2Structure } from './result-v2.js';
import { types as nodeTypes } from 'node:util';
import {
  claimStateRules,
  numberRules,
  type ClaimStateRule,
  type NumberRule,
} from './candidate-rules.js';
import {
  AnalysisError,
  SECTION_KINDS,
  type AnalysisCandidate,
  type AnalysisContext,
  type AnalysisSection,
  type AnalysisLabel,
  type SectionKind,
  type Validation,
} from './types.js';
import { loadAnalysisHarness } from './context-builder.js';
import { normalizeAnalysisLabel } from './classification.js';
const ajv = new Ajv({ strict: true, allErrors: true, ownProperties: true }),
  compiled = new Map<string, ReturnType<typeof ajv.compile>>();
function checks(context?: Pick<AnalysisContext, 'schemaSha256'>) {
  const h = loadAnalysisHarness();
  if (context && context.schemaSha256 !== h.schemaSha256)
    throw new AnalysisError('ANALYSIS_INPUT_CHANGED');
  let candidate = compiled.get('candidate:' + h.schemaSha256),
    result = compiled.get('result:' + h.schemaSha256);
  if (!candidate) {
    candidate = ajv.compile(h.candidateSchema);
    compiled.set('candidate:' + h.schemaSha256, candidate);
  }
  if (!result) {
    result = ajv.compile(h.schema);
    compiled.set('result:' + h.schemaSha256, result);
  }
  return { candidate, result };
}
function safeJson(v: unknown, depth = 0): boolean {
  if (depth > 16) return false;
  if (v === null || ['string', 'boolean'].includes(typeof v)) return true;
  if (typeof v === 'number') return Number.isFinite(v);
  if (Array.isArray(v))
    return v.length <= 1000 && v.every((x) => safeJson(x, depth + 1));
  if (
    !v ||
    typeof v !== 'object' ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(v))
  )
    return false;
  return Reflect.ownKeys(v).every((k) => {
    if (
      typeof k !== 'string' ||
      ['__proto__', 'constructor', 'prototype'].includes(k)
    )
      return false;
    const d = Object.getOwnPropertyDescriptor(v, k);
    return !!d && Object.hasOwn(d, 'value') && safeJson(d.value, depth + 1);
  });
}
const numberFailureCodes: Record<NumberRule, readonly string[]> = {
  number_reference: ['ANALYSIS_EVIDENCE_UNKNOWN'],
  number_raw_span: ['ANALYSIS_NUMBER_MISMATCH'],
  number_normalized_syntax: ['ANALYSIS_NUMBER_MISMATCH'],
  number_normalized_value: ['ANALYSIS_NUMBER_MISMATCH'],
  number_unit: ['ANALYSIS_UNIT_MISMATCH'],
  number_condition: ['ANALYSIS_CONDITION_MISMATCH'],
  number_same_excerpt: [
    'ANALYSIS_UNIT_MISMATCH',
    'ANALYSIS_CONDITION_MISMATCH',
  ],
};
export function validateAnalysisCandidate(
  input: unknown,
  context: Pick<AnalysisContext, 'source' | 'scope' | 'schemaSha256'>,
  options?: { contractVersion: 2; attemptId: string },
): Validation {
  if (options?.contractVersion === 2)
    return validateCandidateV2(input, context, options.attemptId);
  const codes = new Set<string>(),
    fail = (code: string): Validation => ({
      ok: false,
      codes: [code],
      candidate: null,
      usableSections: [],
      missingEvidence: true,
    });
  let value: unknown = input;
  if (typeof input === 'string') {
    if (Buffer.byteLength(input) > 24576) return fail('ANALYSIS_RESULT_LIMIT');
    try {
      value = JSON.parse(input);
    } catch {
      return fail('ANALYSIS_JSON_INVALID');
    }
  }
  if (!safeJson(value)) return fail('ANALYSIS_SCHEMA_INVALID');
  if (Buffer.byteLength(JSON.stringify(value)) > 24576)
    return fail('ANALYSIS_RESULT_LIMIT');
  if (!checks(context).candidate(value)) return fail('ANALYSIS_SCHEMA_INVALID');
  const v = value as AnalysisCandidate,
    s = context.source,
    blocks = new Map(s.blocks.map((b) => [b.id, b]));
  if (
    v.documentVersionId !== s.documentVersionId ||
    v.parseArtifactId !== s.artifact.id ||
    v.pdfSha256 !== s.pdfSha256
  )
    return fail('ANALYSIS_VERSION_MISMATCH');
  const needed =
    context.scope === 'overview' ? [...SECTION_KINDS] : [context.scope];
  if (
    v.sections.length !== needed.length ||
    new Set(v.sections.map((x) => x.kind)).size !== needed.length ||
    needed.some((k) => !v.sections.some((x) => x.kind === k))
  )
    codes.add('ANALYSIS_SCOPE_MISMATCH');
  let missingEvidence = false;
  const usableSections: AnalysisSection[] = [];
  for (const section of v.sections) {
    const local = new Set<string>();
    for (const claim of section.claims) {
      if (claimStateRules(claim).length) local.add('ANALYSIS_SCHEMA_INVALID');
      if (!claim.evidence.length) {
        if (!claim.missingEvidenceReason?.trim())
          local.add('ANALYSIS_MISSING_EVIDENCE_REASON');
        missingEvidence = true;
      }
      for (const citation of claim.evidence) {
        const b = blocks.get(citation.blockId);
        if (
          !b ||
          b.documentVersionId !== s.documentVersionId ||
          b.parseArtifactId !== s.artifact.id ||
          b.pdfSha256 !== s.pdfSha256
        )
          local.add('ANALYSIS_EVIDENCE_UNKNOWN');
        else if (!citation.quote.trim() || !b.text.includes(citation.quote))
          local.add('ANALYSIS_QUOTE_MISMATCH');
      }
      if (
        claim.state === 'not_reported' &&
        (!claim.evidence.length ||
          !claim.evidence.some((e) =>
            /not (?:explicitly )?reported|未报告|没有报告/i.test(e.quote),
          ))
      )
        local.add('ANALYSIS_NOT_REPORTED_UNSUPPORTED');
      if (
        section.kind === 'D1' &&
        claim.state === 'reported' &&
        claim.nature === 'reported_fact' &&
        !claim.numbers.length
      )
        local.add('ANALYSIS_D1_NUMBERS_REQUIRED');
      for (const n of claim.numbers) {
        if (!blocks.has(n.evidenceBlockId)) {
          local.add('ANALYSIS_EVIDENCE_UNKNOWN');
          continue;
        }
        for (const rule of numberRules(n, claim.evidence))
          for (const code of numberFailureCodes[rule]) local.add(code);
      }
    }
    if (!local.size) usableSections.push(section);
    for (const c of local) codes.add(c);
  }
  for (const label of v.classification) {
    if (
      normalizeAnalysisLabel(label.dimension, label.rawValue) !==
      label.normalizedValue
    )
      codes.add('ANALYSIS_CLASSIFICATION_INVALID');
    if (!label.evidenceBlockIds.length) {
      missingEvidence = true;
      if (!label.missingEvidenceReason?.trim())
        codes.add('ANALYSIS_MISSING_EVIDENCE_REASON');
    }
    for (const id of label.evidenceBlockIds)
      if (!blocks.has(id)) codes.add('ANALYSIS_EVIDENCE_UNKNOWN');
  }
  return {
    ok: codes.size === 0,
    codes: [...codes].slice(0, 32),
    candidate: codes.size ? null : JSON.parse(JSON.stringify(v)),
    usableSections,
    missingEvidence,
  };
}
export function validateAnalysisResultStructure(
  value: unknown,
  expectedVersion?: 1 | 2,
): boolean {
  if (!value || typeof value !== 'object' || nodeTypes.isProxy(value))
    return false;
  const version = Object.getOwnPropertyDescriptor(
    value,
    'schemaVersion',
  )?.value;
  if (
    (version !== 1 && version !== 2) ||
    (expectedVersion !== undefined && version !== expectedVersion)
  )
    return false;
  if (version === 2) return validateResultV2Structure(value);
  return (
    safeJson(value) &&
    Buffer.byteLength(JSON.stringify(value)) <= 49152 &&
    Boolean(checks().result(value))
  );
}

type CandidateRuleIssue = Readonly<
  | {
      rule: ClaimStateRule;
      section: SectionKind;
      sectionIndex: number;
      claimIndex: number;
    }
  | {
      rule: 'label_normalization';
      dimension: AnalysisLabel['dimension'];
      labelIndex: number;
    }
>;
export type CandidateRuleObservation = Readonly<{
  schemaVersion: 1;
  kind: 'pov-analysis-candidate-rule-observation-v1';
  scope: 'representation-only';
  status: 'inspected' | 'unavailable';
  reason: 'input_invalid' | 'shape_invalid' | 'schema_unavailable' | null;
  issueCount: number | null;
  issues: readonly CandidateRuleIssue[];
  truncated: boolean;
  notHostValidationOrFinancialReceipt: true;
}>;
const observationBase = {
  schemaVersion: 1,
  kind: 'pov-analysis-candidate-rule-observation-v1',
  scope: 'representation-only',
  notHostValidationOrFinancialReceipt: true,
} as const;
function unavailableObservation(
  reason: Exclude<CandidateRuleObservation['reason'], null>,
): CandidateRuleObservation {
  return Object.freeze({
    ...observationBase,
    status: 'unavailable',
    reason,
    issueCount: null,
    issues: Object.freeze([]),
    truncated: false,
  });
}
/** Inspection budget only, never a new product acceptance/authorization limit. */
function safeObservationInput(input: unknown): boolean {
  let nodes = 0,
    bytes = 0;
  const spend = (n: number) => (bytes += n) <= 24576;
  const string = (v: string) =>
    v.length + 2 <= 24576 - bytes &&
    spend(Buffer.byteLength(JSON.stringify(v)));
  const walk = (v: unknown, depth: number): boolean => {
    if (++nodes > 8192 || depth > 16) return false;
    if (v === null) return spend(4);
    if (typeof v === 'boolean') return spend(v ? 4 : 5);
    if (typeof v === 'string') return string(v);
    if (typeof v === 'number')
      return Number.isFinite(v) && spend(JSON.stringify(v).length);
    if (!v || typeof v !== 'object' || nodeTypes.isProxy(v)) return false;
    const proto = Object.getPrototypeOf(v);
    if (Array.isArray(v)) {
      if (proto !== Array.prototype && proto !== null) return false;
      const length = Object.getOwnPropertyDescriptor(v, 'length')?.value;
      if (
        !Number.isSafeInteger(length) ||
        length < 0 ||
        length > 1000 ||
        Reflect.ownKeys(v).length !== length + 1 ||
        !spend(2 + Math.max(0, length - 1))
      )
        return false;
      for (let i = 0; i < length; i++) {
        const d = Object.getOwnPropertyDescriptor(v, String(i));
        if (!d || !Object.hasOwn(d, 'value') || !walk(d.value, depth + 1))
          return false;
      }
      return true;
    }
    if (proto !== Object.prototype && proto !== null) return false;
    const keys = Reflect.ownKeys(v);
    if (keys.length > 1000 || !spend(2 + Math.max(0, keys.length - 1)))
      return false;
    for (const k of keys) {
      if (
        typeof k !== 'string' ||
        ['__proto__', 'constructor', 'prototype'].includes(k) ||
        !string(k) ||
        !spend(1)
      )
        return false;
      const d = Object.getOwnPropertyDescriptor(v, k);
      if (!d || !Object.hasOwn(d, 'value') || !walk(d.value, depth + 1))
        return false;
    }
    return true;
  };
  return walk(input, 0);
}

/**
 * Opt-in, synchronous non-content observation. No model call, external sink or
 * input mutation. Zero issues is NOT full host validation: no source binding,
 * evidence, numeric support, scope or scientific correctness is checked here.
 * Locations are zero-based candidate array indices, never PDF page/coordinates.
 */
export function diagnoseAnalysisCandidateRules(
  input: unknown,
): CandidateRuleObservation {
  let snapshot: unknown;
  try {
    if (typeof input === 'string') {
      if (Buffer.byteLength(input) > 24576)
        return unavailableObservation('input_invalid');
      input = JSON.parse(input);
    }
    if (!safeObservationInput(input))
      return unavailableObservation('input_invalid');
    const serialized = JSON.stringify(input);
    if (Buffer.byteLength(serialized) > 24576)
      return unavailableObservation('input_invalid');
    snapshot = JSON.parse(serialized);
  } catch {
    return unavailableObservation('input_invalid');
  }
  try {
    if (!checks().candidate(snapshot))
      return unavailableObservation('shape_invalid');
    const v = snapshot as AnalysisCandidate,
      issues: CandidateRuleIssue[] = [];
    let issueCount = 0;
    const add = (issue: CandidateRuleIssue) => {
      issueCount++;
      if (issues.length < 64) issues.push(Object.freeze(issue));
    };
    v.sections.forEach((section, sectionIndex) =>
      section.claims.forEach((claim, claimIndex) => {
        for (const rule of claimStateRules(claim))
          add({ rule, section: section.kind, sectionIndex, claimIndex });
      }),
    );
    v.classification.forEach((label, labelIndex) => {
      if (
        normalizeAnalysisLabel(label.dimension, label.rawValue) !==
        label.normalizedValue
      )
        add({
          rule: 'label_normalization',
          dimension: label.dimension,
          labelIndex,
        });
    });
    return Object.freeze({
      ...observationBase,
      status: 'inspected',
      reason: null,
      issueCount,
      issues: Object.freeze(issues),
      truncated: issueCount > issues.length,
    });
  } catch {
    return unavailableObservation('schema_unavailable');
  }
}

type CandidateNumberIssue = Readonly<{
  rule: NumberRule;
  section: SectionKind;
  sectionIndex: number;
  claimIndex: number;
  numberIndex: number;
}>;
export type CandidateNumberObservation = Readonly<
  Omit<CandidateRuleObservation, 'kind' | 'scope' | 'issues'> & {
    kind: 'pov-analysis-candidate-number-observation-v1';
    scope: 'candidate-numeric-consistency-only';
    issues: readonly CandidateNumberIssue[];
  }
>;
const numberObservationBase = {
  schemaVersion: 1,
  kind: 'pov-analysis-candidate-number-observation-v1',
  scope: 'candidate-numeric-consistency-only',
  notHostValidationOrFinancialReceipt: true,
} as const;
function unavailableNumbers(
  reason: Exclude<CandidateNumberObservation['reason'], null>,
): CandidateNumberObservation {
  return Object.freeze({
    ...numberObservationBase,
    status: 'unavailable',
    reason,
    issueCount: null,
    issues: Object.freeze([]),
    truncated: false,
  });
}
/**
 * Fixed non-content issues for candidate-local numeric consistency only. Shares
 * the exact host numeric predicates, but has NO trusted source: a fabricated
 * quote can have zero issues. Does not check source binding, quote authenticity,
 * scope, other host rules or scientific meaning. Zero is not host acceptance.
 * Uses the same bounded, proxy/getter-safe snapshot guard as representation-only
 * observation. Indices locate candidate arrays, never PDF coordinates.
 */
export function diagnoseAnalysisCandidateNumbers(
  input: unknown,
): CandidateNumberObservation {
  let snapshot: unknown;
  try {
    if (typeof input === 'string') {
      if (Buffer.byteLength(input) > 24576)
        return unavailableNumbers('input_invalid');
      input = JSON.parse(input);
    }
    if (!safeObservationInput(input))
      return unavailableNumbers('input_invalid');
    const serialized = JSON.stringify(input);
    if (Buffer.byteLength(serialized) > 24576)
      return unavailableNumbers('input_invalid');
    snapshot = JSON.parse(serialized);
  } catch {
    return unavailableNumbers('input_invalid');
  }
  try {
    if (!checks().candidate(snapshot))
      return unavailableNumbers('shape_invalid');
    const issues: CandidateNumberIssue[] = [];
    let issueCount = 0;
    (snapshot as AnalysisCandidate).sections.forEach((section, sectionIndex) =>
      section.claims.forEach((claim, claimIndex) =>
        claim.numbers.forEach((n, numberIndex) => {
          for (const rule of numberRules(n, claim.evidence)) {
            issueCount++;
            if (issues.length < 64)
              issues.push(
                Object.freeze({
                  rule,
                  section: section.kind,
                  sectionIndex,
                  claimIndex,
                  numberIndex,
                }),
              );
          }
        }),
      ),
    );
    return Object.freeze({
      ...numberObservationBase,
      status: 'inspected',
      reason: null,
      issueCount,
      issues: Object.freeze(issues),
      truncated: issueCount > issues.length,
    });
  } catch {
    return unavailableNumbers('schema_unavailable');
  }
}
