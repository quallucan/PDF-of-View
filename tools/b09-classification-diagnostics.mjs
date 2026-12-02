import { types as nodeTypes } from 'node:util';

// Diagnostic output vocabulary only, NOT a second normalization/acceptance policy.
// Expected values and aliases always come from the unchanged host functions.
const vocabulary = Object.freeze({
  venueType: Object.freeze([
    'journal',
    'conference',
    'preprint',
    'book',
    'book_chapter',
    'thesis',
    'other',
    'unknown',
  ]),
  articleForm: Object.freeze([
    'letter',
    'review',
    'research_article',
    'editorial',
    'short_communication',
    'protocol',
    'other',
    'unknown',
  ]),
  researchTypes: Object.freeze([
    'experimental',
    'observational',
    'theoretical',
    'computational',
    'methodological',
    'review',
    'other',
    'unknown',
  ]),
});
const dimensions = Object.freeze([
  ...Object.keys(vocabulary),
  'disciplines',
  'topics',
]);
const base = Object.freeze({
  schemaVersion: 1,
  kind: 'pov-b09-classification-reason-observation-v1',
  scope: 'collector-only-non-content',
  notHostValidationOrFinancialReceipt: true,
});
const unavailable = (reason) =>
  Object.freeze({
    ...base,
    status: 'unavailable',
    reason,
    issueCount: null,
    issues: Object.freeze([]),
    truncated: false,
  });
const plain = (v) =>
  v !== null &&
  typeof v === 'object' &&
  !nodeTypes.isProxy(v) &&
  [Object.prototype, null].includes(Object.getPrototypeOf(v));
const own = (v, k) => {
  if (!v || typeof v !== 'object' || nodeTypes.isProxy(v)) return undefined;
  const d = Object.getOwnPropertyDescriptor(v, k);
  return d && Object.hasOwn(d, 'value') ? d.value : undefined;
};
const canonical = (dimension, value) => {
  const values = own(vocabulary, dimension);
  return values?.includes(value) ? values.find((v) => v === value) : null;
};
const form = (dimension, value) => {
  const s = value.normalize('NFKC').trim().toLowerCase();
  return own(vocabulary, dimension) ? s.replace(/[ -]+/g, '_') : s;
};

/**
 * Private, opt-in collector observation. Dependencies are the trusted host's
 * existing bounded inspector, normalizer and rule disclosure; no SDK/store/IO.
 * The inspector enforces depth16/nodes8192/1000 entries/24576 serialized bytes
 * and the original candidate shape before any field is inspected here. It is
 * not full host acceptance, source/evidence validation or financial settlement.
 * Only own data descriptors are read afterwards; no string coercion or raw value
 * is returned. Fixed output enums cannot be extended by model/policy input.
 * @param {unknown} input
 * @param {{inspect: Function, normalize: Function, rules: Function}} dependencies
 */
export function diagnoseClassificationReasons(input, dependencies) {
  try {
    if (!plain(dependencies) || Reflect.ownKeys(dependencies).length !== 3)
      return unavailable('policy_unavailable');
    const inspect = own(dependencies, 'inspect'),
      normalize = own(dependencies, 'normalize'),
      rules = own(dependencies, 'rules');
    if ([inspect, normalize, rules].some((f) => typeof f !== 'function'))
      return unavailable('policy_unavailable');
    if (typeof input === 'string') {
      if (input.length > 24576 || Buffer.byteLength(input) > 24576)
        return unavailable('input_invalid');
      try {
        input = JSON.parse(input);
      } catch {
        return unavailable('input_invalid');
      }
    }
    if (!plain(input)) return unavailable('input_invalid');
    const checked = inspect(input),
      status = own(checked, 'status');
    if (status !== 'inspected') {
      const reason = own(checked, 'reason');
      return unavailable(
        ['input_invalid', 'shape_invalid', 'schema_unavailable'].includes(
          reason,
        )
          ? reason
          : 'observation_failed',
      );
    }
    const disclosed = rules(),
      aliases = own(disclosed, 'aliases');
    if (!plain(aliases)) return unavailable('policy_unavailable');
    const labels = own(input, 'classification');
    if (!Array.isArray(labels) || nodeTypes.isProxy(labels))
      return unavailable('input_invalid');
    const length = own(labels, 'length');
    if (!Number.isSafeInteger(length) || length < 0 || length > 32)
      return unavailable('input_invalid');
    const issues = [];
    let issueCount = 0;
    for (let labelIndex = 0; labelIndex < length; labelIndex++) {
      const label = own(labels, String(labelIndex));
      if (!plain(label)) return unavailable('input_invalid');
      const dimension = own(label, 'dimension'),
        raw = own(label, 'rawValue'),
        provided = own(label, 'normalizedValue');
      if (
        !dimensions.includes(dimension) ||
        typeof raw !== 'string' ||
        typeof provided !== 'string' ||
        raw.length > 320 ||
        provided.length > 320
      )
        return unavailable('input_invalid');
      const expected = normalize(dimension, raw);
      if (expected === provided) continue;
      const fixed = Boolean(own(vocabulary, dimension)),
        key = form(dimension, raw);
      let rawLookupKind = 'free_text',
        expectedCanonical = null;
      if (fixed) {
        if (typeof expected !== 'string') {
          if (!['constructor', '__proto__'].includes(key))
            return unavailable('policy_unavailable');
          rawLookupKind = 'invalid_lookup';
        } else {
          expectedCanonical = canonical(dimension, expected);
          if (expectedCanonical === null)
            return unavailable('policy_unavailable');
          const aliasTable = own(aliases, dimension);
          if (!plain(aliasTable)) return unavailable('policy_unavailable');
          rawLookupKind =
            canonical(dimension, key) !== null
              ? 'canonical'
              : own(aliasTable, key) === expected
                ? 'alias'
                : 'unknown';
        }
      } else if (typeof expected !== 'string')
        return unavailable('policy_unavailable');
      const providedCanonical = canonical(dimension, provided),
        providedKind =
          providedCanonical !== null
            ? 'other_canonical'
            : typeof expected === 'string' &&
                form(dimension, provided) === expected
              ? 'matches_after_normalization'
              : 'other';
      issueCount++;
      if (issues.length < 4)
        issues.push(
          Object.freeze({
            dimension,
            labelIndex,
            rawLookupKind,
            expectedCanonical,
            providedCanonical,
            providedKind,
            rawCodeUnits: raw.length,
            rawBytes: Buffer.byteLength(raw),
            normalizedCodeUnits: provided.length,
            normalizedBytes: Buffer.byteLength(provided),
          }),
        );
    }
    const result = Object.freeze({
      ...base,
      status: 'inspected',
      reason: null,
      issueCount,
      issues: Object.freeze(issues),
      truncated: issueCount > issues.length,
    });
    return Buffer.byteLength(JSON.stringify(result)) <= 4096
      ? result
      : unavailable('observation_failed');
  } catch {
    return unavailable('observation_failed');
  }
}

/** Only the new optional artifact write is isolated; no retry, await or error log. */
export function saveClassificationReasonDiagnostic(save, prefix, observation) {
  try {
    const pending = save(
      prefix + '/candidate-classification-reasons.json',
      observation,
    );
    // Production save is synchronous; contain a caller's rejected promise too.
    if (pending && typeof pending.then === 'function')
      void Promise.resolve(pending).catch(() => {});
  } catch {
    /* An observation must never replace the original outcome. */
  }
}
