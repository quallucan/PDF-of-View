// Copyright (c) 2026 quallucan
import { createHash } from 'node:crypto';
import { types } from 'node:util';
import { MODEL_RESPONSE_POLICY } from './model-security.mjs';
import { analysisContractDigest } from './analysis-attempt-ledger.mjs';
export const ANALYSIS_CONTRACT_VERSION = 'pov-analysis-candidate-2';

/** Match a decoded v2 Run to an immutable AI revision row (not a card head). */
export function matchesStoredAnalysisRevision(run, section, row) {
  if (
    !row ||
    row.id !== section.revisionId ||
    row.card_id !== section.cardId ||
    row.source !== 'ai' ||
    typeof row.body !== 'string' ||
    Buffer.byteLength(row.body) > 49152
  )
    return false;
  try {
    const v = JSON.parse(row.body);
    return (
      v?.schemaVersion === 1 &&
      v.id === row.id &&
      v.cardId === row.card_id &&
      v.parentRevisionId === row.parent_revision_id &&
      v.source === row.source &&
      v.analysisRunId === run.analysisRunId &&
      v.createdAt === run.createdAt &&
      analysisContractDigest(v.content, 49152) ===
        analysisContractDigest(section, 49152) &&
      analysisContractDigest(v.validation) ===
        analysisContractDigest(run.validation)
    );
  } catch {
    return false;
  }
}
// Fixed names allowed in analysis evidence, not an SDK capability grant.
export const ANALYSIS_EVIDENCE_TOOLS = Object.freeze([
  'get_paper_metadata',
  'list_sections',
  'read_evidence_blocks',
  'search_paper_text',
  'submit_analysis',
]);
// Only the opt-in synthetic fixture claims this profile; not SDK feasibility.
export const SYNTHETIC_DIRECT_SUBMIT_FINAL_PROFILE = Object.freeze({
  version: 'synthetic-direct-submit-final-1',
  sdkVersion: '1.4.0', // required fixture declaration, not runtime proof
  minModelRequests: 2, // submit request plus subsequent final request
  submitTool: 'submit_analysis',
});
// Separate from the legacy fixture and never inferred from a report/version gap.
export const W2_FIXTURE_PROFILE = 'synthetic-direct-submit-final-2';
const fixtureTraceMaxEvents = 128;
const legacyTraceMaxEvents = 1024;
const evidenceTools = new Set(ANALYSIS_EVIDENCE_TOOLS);
const evidenceEventTypes = new Set([
  'model-start',
  'text-delta',
  'tool-start',
  'tool-end',
  'model-settled',
]);

/** @typedef {{type: string, sequence: number, tool?: string, isError?: boolean, textCharacters?: number}} AnalysisEvidenceEvent */
/** Only bounded metadata crosses the evidence boundary; never copy a delta, tool args, or error text.
 * @returns {AnalysisEvidenceEvent | null}
 */
export function projectAnalysisEvidenceEvent(input) {
  if (!input || typeof input !== 'object' || types.isProxy(input)) return null;
  const field = (name) => Object.getOwnPropertyDescriptor(input, name)?.value;
  const type = field('type'),
    sequence = field('sequence');
  if (
    !evidenceEventTypes.has(type) ||
    !Number.isSafeInteger(sequence) ||
    sequence < 1 ||
    sequence > legacyTraceMaxEvents
  )
    return null;
  const event = { type, sequence };
  if (type === 'text-delta') {
    const text = field('text'),
      length = typeof text === 'string' ? text.length : field('textCharacters');
    if (!Number.isSafeInteger(length) || length < 0) return null;
    return { ...event, textCharacters: length };
  }
  if (type === 'tool-start' || type === 'tool-end') {
    const tool = field('tool'),
      safeTool = evidenceTools.has(tool) ? tool : 'unknown-tool';
    return type === 'tool-start'
      ? { ...event, tool: safeTool }
      : { ...event, tool: safeTool, isError: field('isError') !== false };
  }
  return event;
}

export const fixtureTraceState = () => ({
  started: false,
  settled: false,
  submitted: false,
  pending: new Map(),
  paired: 0,
});

// Consume one projected event. A started tool with no end yet is an ordinary
// prefix, and a paired tool error is not an impossible pairing. Success still
// requires a complete non-error witness and a matching, settled receipt.
export function advanceFixtureTrace(state, event) {
  const { type, tool } = event;
  if (state.settled) return false;
  if (!state.started) return (state.started = type === 'model-start');
  if (type === 'model-start') return false;
  if (type === 'model-settled') {
    if (state.pending.size) return false;
    state.settled = true;
  } else if (type === 'tool-start' || type === 'tool-end') {
    if (!evidenceTools.has(tool) || state.submitted) return false;
    const count = state.pending.get(tool) ?? 0;
    if (type === 'tool-start') state.pending.set(tool, count + 1);
    else {
      if (!count) return false;
      if (count === 1) state.pending.delete(tool);
      else state.pending.set(tool, count - 1);
      state.paired++;
      state.submitted =
        tool === SYNTHETIC_DIRECT_SUBMIT_FINAL_PROFILE.submitTool &&
        event.isError === false;
      if (state.submitted && state.pending.size) return false;
    }
  }
  return true;
}

/** A W2 failure may retain a normal prefix without a receipt or a settled event. */
export function isValidFixtureEventPrefix(trace) {
  if (
    !Array.isArray(trace) ||
    !trace.length ||
    trace.length > fixtureTraceMaxEvents
  )
    return false;
  const state = fixtureTraceState();
  return trace.every((e, i) => {
    const shape = projectAnalysisEvidenceEvent(e);
    return (
      shape !== null &&
      shape.sequence === i + 1 &&
      Object.keys(e).length === Object.keys(shape).length &&
      Object.keys(shape).every(
        (k) => Object.hasOwn(e, k) && e[k] === shape[k],
      ) &&
      advanceFixtureTrace(state, shape)
    );
  });
}

/** Success for the named synthetic profile only. This checks compatibility of
 * a receipt with the bounded witness; it never derives billed requests or usage.
 */
export function isSuccessfulFixtureAttempt(trace, receipt) {
  const { minModelRequests, sdkVersion } =
    SYNTHETIC_DIRECT_SUBMIT_FINAL_PROFILE;
  if (
    receipt?.sdkVersion !== sdkVersion ||
    // Other fields are already required by the financial and profile checks.
    // A shape-safe diagnostic may omit these; successful evidence may not.
    ![
      'resourceSha256',
      'textSha256',
      'textCharacters',
      'responseId',
      'responseModel',
    ].every((key) => Object.hasOwn(receipt, key)) ||
    // A necessary bound in UTF-16 code units, not final UTF-8 byte proof.
    !Number.isSafeInteger(receipt.textCharacters) ||
    receipt.textCharacters < 1 ||
    receipt.textCharacters > MODEL_RESPONSE_POLICY.textBytes ||
    !Number.isSafeInteger(receipt.modelRequests) ||
    receipt.modelRequests < minModelRequests ||
    !Number.isSafeInteger(receipt.toolCalls) ||
    receipt.toolCalls < 1 ||
    receipt.sessionStored !== false ||
    receipt.contextFileCount !== 0 ||
    receipt.extensionCount !== 0 ||
    !Array.isArray(receipt.activeTools) ||
    receipt.activeTools.length > evidenceTools.size ||
    !receipt.activeTools.every((tool) => evidenceTools.has(tool)) ||
    !Array.isArray(trace) ||
    trace.length < 4 ||
    trace.length > fixtureTraceMaxEvents ||
    trace[0]?.type !== 'model-start' ||
    trace.at(-1)?.type !== 'model-settled'
  )
    return false;
  const declaredTools = new Set(receipt.activeTools);
  if (declaredTools.size !== receipt.activeTools.length) return false;
  const state = fixtureTraceState();
  for (const [i, e] of trace.entries()) {
    const shape = projectAnalysisEvidenceEvent(e);
    if (
      shape === null ||
      shape.sequence !== i + 1 ||
      shape.isError === true ||
      (shape.tool !== undefined && !declaredTools.has(shape.tool)) ||
      Object.keys(e).length !== Object.keys(shape).length ||
      Object.keys(shape).some(
        (k) => !Object.hasOwn(e, k) || e[k] !== shape[k],
      ) ||
      !advanceFixtureTrace(state, shape)
    )
      return false;
  }
  return state.settled && state.submitted && state.paired === receipt.toolCalls;
}
export const ANALYSIS_RULES = Object.freeze(
  [
    {
      ruleId: 'G01',
      stage: 'transport',
      scope: 'global',
      repairability: 'never',
      legacyCode: 'ANALYSIS_SCHEMA_INVALID',
      constraint:
        'plain bounded JSON; no getters/proxies/prototype keys/unknown properties',
    },
    {
      ruleId: 'G02',
      stage: 'binding',
      scope: 'global',
      repairability: 'never',
      legacyCode: 'ANALYSIS_VERSION_MISMATCH',
      constraint:
        'document/parse/PDF and evidence ownership match trusted source',
    },
    {
      ruleId: 'G03',
      stage: 'scope',
      scope: 'global',
      repairability: 'never',
      legacyCode: 'ANALYSIS_SCOPE_MISMATCH',
      constraint:
        'exact requested sections, unique kinds and fixed slot layout',
    },
    {
      ruleId: 'G04',
      stage: 'transport',
      scope: 'global',
      repairability: 'never',
      legacyCode: 'ANALYSIS_RESULT_LIMIT',
      constraint: 'candidate wrapper 24576 UTF-8 bytes; safe walk before clone',
    },
    {
      ruleId: 'G05',
      stage: 'activity',
      scope: 'global',
      repairability: 'never',
      legacyCode: 'ANALYSIS_TIMEOUT',
      constraint:
        'minimum absolute deadline, cancellation, active lease and transaction check',
    },
    {
      ruleId: 'V01',
      stage: 'domain',
      scope: 'claim',
      repairability: 'domain',
      legacyCode: 'ANALYSIS_SCHEMA_INVALID',
      constraint:
        'state/nature enums; unknown text null/numbers []; reported text nonblank',
    },
    {
      ruleId: 'V02',
      stage: 'evidence',
      scope: 'claim',
      repairability: 'domain',
      legacyCode: 'ANALYSIS_QUOTE_MISMATCH',
      constraint: 'quote exact nonblank contiguous text in owned block',
    },
    {
      ruleId: 'V03',
      stage: 'evidence',
      scope: 'claim',
      repairability: 'domain',
      legacyCode: 'ANALYSIS_NOT_REPORTED_UNSUPPORTED',
      constraint:
        'not_reported requires existing explicit absence quote, not search absence',
    },
    {
      ruleId: 'V04',
      stage: 'domain',
      scope: 'claim',
      repairability: 'domain',
      legacyCode: 'ANALYSIS_D1_NUMBERS_REQUIRED',
      constraint: 'D1 reported_fact requires reported number',
    },
    {
      ruleId: 'V05',
      stage: 'evidence',
      scope: 'item',
      repairability: 'domain',
      legacyCode: 'ANALYSIS_MISSING_EVIDENCE_REASON',
      constraint:
        'no citation requires explicit bounded reason; unknown remains partial',
    },
    {
      ruleId: 'N01',
      stage: 'number',
      scope: 'claim',
      repairability: 'domain',
      legacyCode: 'ANALYSIS_EVIDENCE_UNKNOWN',
      constraint: 'number references a quote in the same claim and owned block',
    },
    {
      ruleId: 'N02',
      stage: 'number',
      scope: 'claim',
      repairability: 'domain',
      legacyCode: 'ANALYSIS_NUMBER_MISMATCH',
      constraint: 'retain current whole numeric-span predicate',
    },
    {
      ruleId: 'N03',
      stage: 'number',
      scope: 'claim',
      repairability: 'domain',
      legacyCode: 'ANALYSIS_UNIT_MISMATCH',
      constraint: 'retain current full-unit boundary predicate',
    },
    {
      ruleId: 'N04',
      stage: 'number',
      scope: 'claim',
      repairability: 'domain',
      legacyCode: 'ANALYSIS_CONDITION_MISMATCH',
      constraint: 'retain exact original condition inclusion in source quote',
    },
    {
      ruleId: 'N05',
      stage: 'number',
      scope: 'claim',
      repairability: 'domain',
      legacyCode: 'ANALYSIS_CONDITION_MISMATCH',
      constraint:
        'one same-block quote satisfies raw/unit/condition together; never splice',
    },
    {
      ruleId: 'N06',
      stage: 'normalization',
      scope: 'number',
      repairability: 'never',
      legacyCode: 'ANALYSIS_NUMBER_MISMATCH',
      constraint:
        'derive only supported unambiguous finite decimal round-trip; otherwise null, retain raw',
    },
    {
      ruleId: 'C01',
      stage: 'domain',
      scope: 'label',
      repairability: 'domain',
      legacyCode: 'ANALYSIS_CLASSIFICATION_INVALID',
      constraint:
        'five existing dimensions only; invalid label cannot erase other items',
    },
    {
      ruleId: 'C02',
      stage: 'normalization',
      scope: 'label',
      repairability: 'never',
      legacyCode: 'ANALYSIS_CLASSIFICATION_INVALID',
      constraint:
        'existing alias table only; raw verbatim, canonical host derived, unknown reason',
    },
    {
      ruleId: 'R01',
      stage: 'repair',
      scope: 'global',
      repairability: 'never',
      legacyCode: 'ANALYSIS_INPUT_CHANGED',
      constraint:
        'base digest, identity, slots and all non-target accepted item bytes frozen',
    },
    {
      ruleId: 'L01',
      stage: 'settlement',
      scope: 'attempt',
      repairability: 'never',
      legacyCode: 'B09_EVAL_RECEIPT_REQUIRED',
      constraint:
        'every started attempt has complete settled receipt and actual worker exit, or whole unknown',
    },
    {
      ruleId: 'L02',
      stage: 'settlement',
      scope: 'attempt',
      repairability: 'never',
      legacyCode: 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
      constraint:
        'unique contiguous attempt order; result/ledger/receipt/event one-to-one',
    },
    {
      ruleId: 'L03',
      stage: 'budget',
      scope: 'global',
      repairability: 'never',
      legacyCode: 'ANALYSIS_BUDGET_EXHAUSTED',
      constraint:
        'shared requests/tokens/tools/cost and earliest absolute deadline; no unknown refund',
    },
    {
      ruleId: 'A01',
      stage: 'admission',
      scope: 'global',
      repairability: 'never',
      legacyCode: 'B09_EVAL_REPORT_INVALID',
      constraint:
        'contract fixture validation never equals provider-live admission',
    },
    {
      ruleId: 'E01',
      stage: 'applicability',
      scope: 'global',
      repairability: 'never',
      legacyCode: 'EVIDENCE_APPLICABILITY_INDETERMINATE',
      constraint:
        'unclosed dependencies or unknown dynamic/resource edge require retest/block',
    },
  ].map(Object.freeze),
);
export const ANALYSIS_RULES_SHA256 = createHash('sha256')
  .update(JSON.stringify(ANALYSIS_RULES))
  .digest('hex');
export const analysisDimensions = [
  'venueType',
  'articleForm',
  'researchTypes',
  'disciplines',
  'topics',
];
const aliases = {
  venueType: {
    journal: 'journal',
    conference: 'conference',
    proceedings: 'conference',
    conference_paper: 'conference',
    preprint: 'preprint',
    book: 'book',
    book_chapter: 'book_chapter',
    thesis: 'thesis',
    other: 'other',
    unknown: 'unknown',
  },
  articleForm: {
    letter: 'letter',
    review: 'review',
    systematic_review: 'review',
    research_article: 'research_article',
    journal_article: 'research_article',
    article: 'research_article',
    editorial: 'editorial',
    short_communication: 'short_communication',
    protocol: 'protocol',
    other: 'other',
    unknown: 'unknown',
  },
  researchTypes: {
    experimental: 'experimental',
    experiment: 'experimental',
    experimental_study: 'experimental',
    observational: 'observational',
    theoretical: 'theoretical',
    computational: 'computational',
    methodological: 'methodological',
    review: 'review',
    other: 'other',
    unknown: 'unknown',
  },
};
/** Audited disclosure only. Do not normalize or overwrite raw source labels here. */
export function analysisClassificationRules() {
  // Identity values and nonidentity aliases are a lossless partition of the
  // existing table, not a second normalization policy. Avoid repeating every
  // identity value on the wire: the SDK reserves complete request bytes.
  return Object.freeze({
    normalize: Object.freeze(['NFKC', 'trim', 'lowercase']),
    canonical: Object.freeze(
      Object.fromEntries(
        Object.entries(aliases).map(([dimension, values]) => [
          dimension,
          Object.freeze(
            Object.entries(values)
              .filter(([raw, normal]) => raw === normal)
              .map(([raw]) => raw),
          ),
        ]),
      ),
    ),
    aliases: Object.freeze(
      Object.fromEntries(
        Object.entries(aliases).map(([dimension, values]) => [
          dimension,
          Object.freeze(
            Object.fromEntries(
              Object.entries(values).filter(([raw, normal]) => raw !== normal),
            ),
          ),
        ]),
      ),
    ),
    lookup: '[ -]+ -> _; canonical/alias, else unknown',
    // The original canonical lookup never gives these a valid string result.
    invalidLookup: Object.freeze(['constructor', '__proto__']),
    freeText: Object.freeze({
      dimensions: Object.freeze(['disciplines', 'topics']),
      rule: 'preprocess only; keep internal spaces/hyphens; nonempty',
    }),
  });
}
export function normalizeAnalysisLabel(dimension, raw) {
  const s = raw.normalize('NFKC').trim().toLowerCase();
  return (
    aliases[dimension]?.[s.replace(/[ -]+/g, '_')] ??
    (dimension === 'disciplines' || dimension === 'topics' ? s : 'unknown')
  );
}

/** Same predicate as the original host check; no inference about factual support. */
export function claimStateRules(claim) {
  const issues = [];
  if (claim.state === 'unknown') {
    if (claim.text !== null) issues.push('unknown_text');
    if (claim.numbers.length) issues.push('unknown_numbers');
  } else if (claim.state === 'reported' && !claim.text?.trim())
    issues.push('reported_text_missing');
  return issues;
}

// The existing bounded lexical rule, not scientific or source authentication.
export function hasExplicitNotReportedEvidence(evidence) {
  return evidence.some((e) =>
    /not (?:explicitly )?reported|未报告|没有报告/i.test(e.quote),
  );
}
export function requiresReportedNumbers(kind, claim) {
  return (
    kind === 'D1' &&
    claim.state === 'reported' &&
    claim.nature === 'reported_fact'
  );
}

// The span/unit predicates below are moved verbatim from the existing validator.
// They check lexical support only, never scientific meaning or source authenticity.
function numericText(quote, raw) {
  const spans = [
    ...quote.matchAll(
      /[+\-−]?(?:\d+(?:,\d+)*(?:\.\d+)?|\.\d+)(?:[eE][+\-]?\d+)?/g,
    ),
  ]
    .filter((m) => !/[\p{L}]/u.test(quote[(m.index ?? 0) - 1] ?? ''))
    .map((m) => ({ start: m.index, end: m.index + m[0].length }));
  for (let at = quote.indexOf(raw); at >= 0; at = quote.indexOf(raw, at + 1)) {
    const end = at + raw.length,
      overlap = spans.filter((s) => s.start < end && s.end > at);
    if (overlap.length && overlap.every((s) => s.start >= at && s.end <= end))
      return true;
  }
  return false;
}
function unitText(quote, unit) {
  for (
    let start = quote.indexOf(unit);
    start >= 0;
    start = quote.indexOf(unit, start + 1)
  ) {
    if (
      !(
        /[\p{L}\p{N}]/u.test(unit[0] ?? '') &&
        /[\p{L}\p{N}]/u.test(quote[start - 1] ?? '')
      ) &&
      !(
        /[\p{L}\p{N}]/u.test(unit.at(-1) ?? '') &&
        /[\p{L}\p{N}]/u.test(quote[start + unit.length] ?? '')
      )
    )
      return true;
  }
  return false;
}
const normalizedNumber = /^[+\-−]?\d+(?:\.\d+)?(?:[eE][+\-]?\d+)?$/;
/** Candidate-local rules. Host separately authenticates every quote and block. */
export function numberRules(n, evidence) {
  const quotes = evidence
    .filter((e) => e.blockId === n.evidenceBlockId)
    .map((e) => e.quote);
  if (!quotes.length) return ['number_reference'];
  const issues = [];
  const matching = quotes.filter((q) => numericText(q, n.rawText));
  if (!matching.length) issues.push('number_raw_span');
  if (n.normalizedValue !== null) {
    if (!normalizedNumber.test(n.rawText))
      issues.push('number_normalized_syntax');
    else if (Number(n.rawText.replace('−', '-')) !== n.normalizedValue)
      issues.push('number_normalized_value');
  }
  // Failure categories are independent of citation order too. A tuple can only
  // pass when one *declared* same-block quote supports all three predicates.
  const pool = matching.length ? matching : quotes;
  const unit = (q) => n.unit === null || unitText(q, n.unit);
  const condition = (q) => n.condition === null || q.includes(n.condition);
  const hasUnit = pool.some(unit),
    hasCondition = pool.some(condition);
  if (!hasUnit) issues.push('number_unit');
  if (!hasCondition) issues.push('number_condition');
  if (
    matching.length &&
    hasUnit &&
    hasCondition &&
    !matching.some((q) => unit(q) && condition(q))
  )
    issues.push('number_same_excerpt');
  return issues;
}

// Compare decimal values as coefficient/exponent pairs, never approximate with
// epsilon or allocate a power proportional to an untrusted exponent.
function decimal(text) {
  const m = /^([+\-−]?)(\d+)(?:\.(\d+))?(?:[eE]([+\-]?\d+))?$/.exec(text);
  if (!m) return null;
  let digits = (m[2] + (m[3] ?? '')).replace(/^0+/, '');
  let exponent = Number(m[4] ?? 0) - (m[3]?.length ?? 0);
  if (!Number.isSafeInteger(exponent)) return null;
  if (!digits) return '0';
  const trailing = /0+$/.exec(digits)?.[0].length ?? 0;
  digits = digits.slice(0, digits.length - trailing);
  exponent += trailing;
  return (m[1] === '-' || m[1] === '−' ? '-' : '') + digits + 'e' + exponent;
}
export function normalizeRawNumber(rawText) {
  if (!normalizedNumber.test(rawText))
    return { normalizedValue: null, normalizationReason: 'unsupported_syntax' };
  const value = Number(rawText.replace('−', '-'));
  if (!Number.isFinite(value))
    return { normalizedValue: null, normalizationReason: 'non_finite' };
  if (
    (Number.isInteger(value) && !Number.isSafeInteger(value)) ||
    decimal(rawText) === null ||
    decimal(rawText) !== decimal(String(value))
  )
    return { normalizedValue: null, normalizationReason: 'precision_loss' };
  return { normalizedValue: value, normalizationReason: 'parsed' };
}
export function normalizeRawLabel(dimension, rawValue) {
  const raw = rawValue.normalize('NFKC').trim().toLowerCase();
  const key = raw.replace(/[ -]+/g, '_');
  const table = Object.hasOwn(aliases, dimension) ? aliases[dimension] : null;
  if (table && Object.hasOwn(table, key))
    return {
      normalizedValue: table[key],
      normalizationReason: key === table[key] ? 'canonical' : 'alias',
    };
  if (dimension === 'disciplines' || dimension === 'topics')
    return {
      normalizedValue: raw,
      normalizationReason: raw ? 'free_text' : 'unknown_mapping',
    };
  return { normalizedValue: 'unknown', normalizationReason: 'unknown_mapping' };
}
