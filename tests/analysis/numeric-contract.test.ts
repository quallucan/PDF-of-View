import { collectorWrapper as makeCollectorWrapper } from './collector-wrapper.js';
import * as classification from '../../services/host/src/analysis/classification.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as validation from '../../services/host/src/analysis/validator.js';
import {
  buildAnalysisContext,
  loadAnalysisHarness,
  analysisHash,
  analysisCanonical,
} from '../../services/host/src/analysis/context-builder.js';
import { createAnalysisSubmissionTool } from '../../services/agent-worker/src/tools.js';
import { AnalysisOrchestrator } from '../../services/host/src/analysis/orchestrator.js';
import {
  captureModelFailureDiagnostic,
  diagnoseClassificationReasons,
  saveClassificationReasonDiagnostic,
} from '../../tools/b09-analysis-check.mjs';
import {
  candidate,
  source,
  modelConfig,
  modelStub,
} from './accounted-model-fixtures.js';
import type { ReportedNumber } from '../../services/host/src/analysis/types.js';
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const full = 'Result 2.0 s under Condition R.';
const short = '2.0 s';
const conditionOnly = '2.0 under Condition R';
function setup(quotes = [full]) {
  const s = source();
  s.blocks[6]!.text = full + ' Separate ' + conditionOnly + '.';
  const v = candidate(s, 'D1'),
    c = v.sections[0]!.claims[0]!;
  c.evidence = quotes.map((quote) => ({ blockId: 'block-D1', quote }));
  c.numbers = [
    {
      rawText: '2.0',
      normalizedValue: 2,
      unit: 's',
      condition: 'under Condition R',
      evidenceBlockId: 'block-D1',
    },
  ];
  const context = buildAnalysisContext(s, modelConfig, 'D1');
  return {
    s: context.source,
    v,
    c,
    n: c.numbers[0]!,
    context,
    validate: () => validation.validateAnalysisCandidate(v, context),
  };
}
function diagnose(v: unknown): any {
  const fn = (validation as unknown as Record<string, any>)
    .diagnoseAnalysisCandidateNumbers;
  expect(
    fn,
    'bounded numeric observation must exist separately from representation-only diagnostics',
  ).toBeTypeOf('function');
  return fn(v);
}
const strip = (v: any): any =>
  Array.isArray(v)
    ? v.map(strip)
    : v && typeof v === 'object'
      ? Object.fromEntries(
          Object.entries(v)
            .filter(([k]) => k !== 'description')
            .map(([k, x]) => [k, strip(x)]),
        )
      : v;
const permutations = <T>(a: T[]): T[][] =>
  a.length
    ? a.flatMap((v, i) =>
        permutations(a.filter((_, j) => i !== j)).map((p) => [v, ...p]),
      )
    : [[]];
afterEach(() => vi.restoreAllMocks());

describe('B09 numeric tuple support is one complete declared quote, never first-match order', () => {
  it.each(
    permutations([short, conditionOnly, full]).map((quotes, i) => ({
      quotes,
      i,
    })),
  )(
    'accepts a complete same-block quote in permutation $i without mutating/reordering source or candidate',
    ({ quotes }) => {
      const x = setup(quotes),
        before = clone({ s: x.s, v: x.v });
      expect(x.validate()).toMatchObject({
        ok: true,
        codes: [],
        candidate: x.v,
      });
      expect({ s: x.s, v: x.v }).toEqual(before);
    },
  );
  it.each([
    { quotes: [short, conditionOnly] },
    { quotes: [conditionOnly, short] },
  ])('does not splice unit/condition from separate quotes %#', ({ quotes }) => {
    const x = setup(quotes),
      r = x.validate();
    expect(r.ok).toBe(false);
    expect(r.candidate).toBeNull();
    expect(r.usableSections).toEqual([]);
    expect(r.codes).toEqual([
      'ANALYSIS_UNIT_MISMATCH',
      'ANALYSIS_CONDITION_MISMATCH',
    ]);
  });
  it.each([short, '2.0', 'under Condition R'])(
    'does not use uncited remainder of an existing block: %s',
    (quote) => {
      const x = setup([quote]);
      expect(x.validate().ok).toBe(false);
    },
  );
  it.each([
    'foreign-block',
    'wrong-document',
    'wrong-parse',
    'wrong-pdf',
    'fabricated-quote',
    'candidate-version',
    'scope',
  ])('retains source binding and evidence rejection: %s', (mode) => {
    const x = setup([short, full]);
    if (mode === 'foreign-block') {
      x.c.evidence[1]!.blockId = 'block-results';
      x.s.blocks[3]!.text = full;
    }
    if (mode === 'wrong-document')
      x.s.blocks[6]!.documentVersionId = 'foreign-doc';
    if (mode === 'wrong-parse')
      x.s.blocks[6]!.parseArtifactId = 'foreign-parse';
    if (mode === 'wrong-pdf') x.s.blocks[6]!.pdfSha256 = 'a'.repeat(64);
    if (mode === 'fabricated-quote') x.s.blocks[6]!.text = short;
    if (mode === 'candidate-version') x.v.documentVersionId = 'foreign-doc';
    if (mode === 'scope') x.v.sections[0]!.kind = 'results';
    expect(x.validate().ok).toBe(false);
  });
  it('handles null optional fields without inventing a unit or condition', () => {
    const x = setup(['2.0']);
    x.n.unit = null;
    x.n.condition = null;
    expect(x.validate().ok).toBe(true);
    expect(x.n).toMatchObject({ unit: null, condition: null });
  });
  it('keeps one-tuple integrity for every number rather than accepting one good number for the claim', () => {
    const x = setup();
    x.c.numbers.push({ ...x.n, condition: 'invented condition' });
    expect(x.validate().codes).toContain('ANALYSIS_CONDITION_MISMATCH');
  });
  it('publishes the complete supported candidate through the existing orchestrator without a repair call', async () => {
    const x = setup([short, full]),
      m = modelStub([x.v], x.s);
    const outcome = await new AnalysisOrchestrator(m.model).run({
      source: x.s,
      config: modelConfig,
      credentialMode: 'memory',
      scope: 'D1',
      budget: {
        maxAttempts: 1,
        maxRequests: 4,
        maxTotalTokens: 65536,
        maxOutputTokens: 2048,
        maxCostUsd: 0.1,
        timeoutMs: 45000,
      },
    });
    expect(outcome.result.status).toBe('completed');
    expect(outcome.result.failureCodes).toEqual([]);
    expect(m.calls).toHaveLength(1);
    expect(outcome.result.sections[0]!.claims[0]!.numbers).toEqual(x.c.numbers);
  });
});

describe('B09 unchanged numeric span, normalization, unit and condition boundaries', () => {
  const cases: [string, number | null, boolean][] = [
    ['2.0', 2, true],
    ['+2.0', 2, true],
    ['−2.0', -2, true],
    ['-2.0', -2, true],
    ['2e+3', 2000, true],
    ['2E-3', 0.002, true],
    ['2.0', 20, false],
    ['2.0 s', 2, false],
    ['2.0 s', null, true],
    ['1,000', 1000, false],
    ['1,000', null, true],
    ['.5', 0.5, false],
    ['.5', null, true],
    [' 2.0 ', 2, false],
    [' 2.0 ', null, true],
    ['2e−3', 0.002, false],
  ];
  it.each(cases)(
    'checks raw %s / normalized %s / accepted %s',
    (rawText, normalizedValue, ok) => {
      const x = setup();
      x.n.rawText = rawText;
      x.n.normalizedValue = normalizedValue;
      x.s.blocks[6]!.text = `Value ${rawText} s under Condition R.`;
      x.c.evidence[0]!.quote = x.s.blocks[6]!.text;
      expect(x.validate().ok).toBe(ok);
      if (!ok) expect(x.validate().codes).toContain('ANALYSIS_NUMBER_MISMATCH');
    },
  );
  it.each(['2', '2.', '0', '0 s'])(
    'rejects a truncated numeric span %s',
    (raw) => {
      const x = setup();
      x.n.rawText = raw;
      x.n.normalizedValue = null;
      expect(x.validate().codes).toContain('ANALYSIS_NUMBER_MISMATCH');
    },
  );
  it.each([
    'during Condition R',
    'condition R',
    'Condition R ',
    'Condition R. ',
  ])('requires exact case-sensitive condition substring: %s', (condition) => {
    const x = setup();
    x.n.condition = condition;
    expect(x.validate().codes).toContain('ANALYSIS_CONDITION_MISMATCH');
  });
  it.each(['m', 'V', 'M'])(
    'does not accept unit as a substring of a different unit: %s',
    (unit) => {
      const x = setup();
      x.c.evidence[0]!.quote = '2.0 mV under Condition R.';
      x.s.blocks[6]!.text = x.c.evidence[0]!.quote;
      x.n.unit = unit;
      expect(x.validate().codes).toContain('ANALYSIS_UNIT_MISMATCH');
    },
  );
});

describe('B09 numeric guidance is transmitted through candidate schema and actual cache identity', () => {
  it.each(['overview', 'D1'] as const)(
    'discloses rawText/normalizedValue/unit/condition and joint support in %s',
    (scope) => {
      const s = source(),
        c = buildAnalysisContext(s, modelConfig, scope),
        tool = createAnalysisSubmissionTool(
          {
            paperId: s.paperId,
            documentVersionId: s.documentVersionId,
            parseArtifactId: s.artifact.id,
            pdfSha256: s.pdfSha256,
          },
          async () => null,
          c.candidateSchema,
        );
      const claims = (tool.parameters as any).properties.candidate.properties
        .sections.items.properties.claims.items.properties;
      const guidance = claims.numbers.description;
      for (const term of [
        'rawText',
        'normalizedValue',
        'unit',
        'condition',
        'same-block',
        'one quote',
        'null',
        'span',
        'digits',
      ])
        expect(guidance).toContain(term);
      const delta =
        Buffer.byteLength(JSON.stringify(tool.parameters)) -
        Buffer.byteLength(JSON.stringify(strip(tool.parameters)));
      expect(delta).toBeLessThanOrEqual(1536);
    },
  );
  it('changes the actual described-schema digest, not the persistent schema or Harness3 resource identity', () => {
    const h = loadAnalysisHarness(),
      old = clone(h.candidateSchema) as any;
    // Recreate the exact five public description values at the ac1 entry baseline.
    const claim = old.$defs.claim.properties,
      label = old.$defs.label.properties;
    claim.state.description =
      'reported:paper states it, not scientific verification. Missing metadata does not negate it. unknown:text=null,numbers=[]; reported:nonblank text. D0 is an evidenced declaration, not URL testing. not_reported needs its excerpt.';
    claim.text.description =
      'unknown:null; reported:nonblank text. Keep exact quotes.';
    claim.numbers.description =
      'unknown:[]; retain numbers/units/conditions and same-excerpt evidence.';
    label.rawValue.description =
      'Preserve rawValue verbatim. Prefer evidenced canonical labels for your proposal.';
    const rules = label.normalizedValue.description.split('\nRules: ')[1];
    label.normalizedValue.description =
      'Exact normalization; no guessed aliases.\nRules: ' + rules;
    expect(h.candidateSchemaSha256).not.toBe(
      analysisHash(analysisCanonical(old)),
    );
    expect(h.candidateSchemaSha256).toBe(
      analysisHash(analysisCanonical(h.candidateSchema)),
    );
    expect(strip(old)).toEqual(strip(h.candidateSchema));
    expect(h.version).toBe('b09-analysis-3');
    expect(h.schemaSha256).toBe(
      '5eeefa6c3f4e3fa652a6babff27000a9aa3deb8e31c3e10e4118dcdcb3b4bee6',
    );
  });
});

describe('B09 bounded numeric observation is candidate-local, not host acceptance or a financial receipt', () => {
  it.each([
    [
      'raw_span',
      (n: ReportedNumber) => {
        n.rawText = '2';
        n.normalizedValue = null;
      },
    ],
    [
      'normalized_syntax',
      (n: ReportedNumber) => {
        n.rawText = '2.0 s';
      },
    ],
    [
      'normalized_value',
      (n: ReportedNumber) => {
        n.normalizedValue = 20;
      },
    ],
    [
      'unit',
      (n: ReportedNumber) => {
        n.unit = 'kg';
      },
    ],
    [
      'condition',
      (n: ReportedNumber) => {
        n.condition = 'during Condition R';
      },
    ],
    [
      'reference',
      (n: ReportedNumber) => {
        n.evidenceBlockId = 'non-content-marker';
      },
    ],
  ] as const)(
    'distinguishes number_%s with only fixed rule/location fields',
    (suffix, mutate) => {
      const x = setup();
      mutate(x.n);
      const d = diagnose(x.v);
      expect(d).toMatchObject({
        schemaVersion: 1,
        kind: 'pov-analysis-candidate-number-observation-v1',
        scope: 'candidate-numeric-consistency-only',
        status: 'inspected',
        reason: null,
        issueCount: 1,
        truncated: false,
        notHostValidationOrFinancialReceipt: true,
      });
      expect(d.issues).toEqual([
        {
          rule: 'number_' + suffix,
          section: 'D1',
          sectionIndex: 0,
          claimIndex: 0,
          numberIndex: 0,
        },
      ]);
      expect(Object.keys(d).sort()).toEqual(
        [
          'schemaVersion',
          'kind',
          'scope',
          'status',
          'reason',
          'issueCount',
          'issues',
          'truncated',
          'notHostValidationOrFinancialReceipt',
        ].sort(),
      );
      expect(Object.isFrozen(d)).toBe(true);
      expect(Object.isFrozen(d.issues)).toBe(true);
      expect(Object.isFrozen(d.issues[0])).toBe(true);
      const text = JSON.stringify(d);
      for (const value of [
        x.v.pdfSha256,
        x.n.evidenceBlockId,
        x.c.text!,
        full,
        'during Condition R',
      ])
        expect(text).not.toContain(value);
      expect(validation.diagnoseAnalysisCandidateRules(x.v).issueCount).toBe(0);
    },
  );
  it('distinguishes split support and does not silently merge two quotes', () => {
    const x = setup([short, conditionOnly]);
    expect(diagnose(x.v).issues).toEqual([
      {
        rule: 'number_same_excerpt',
        section: 'D1',
        sectionIndex: 0,
        claimIndex: 0,
        numberIndex: 0,
      },
    ]);
    x.c.evidence.reverse();
    expect(diagnose(x.v).issues).toEqual([
      {
        rule: 'number_same_excerpt',
        section: 'D1',
        sectionIndex: 0,
        claimIndex: 0,
        numberIndex: 0,
      },
    ]);
  });
  it.each([63, 64, 65, 72])(
    'counts %i failures but emits at most 64 bounded immutable locations',
    (count) => {
      const x = setup();
      x.n.rawText = '2.0 s';
      x.c.numbers = [];
      x.v.sections[0]!.claims = Array.from(
        { length: Math.ceil(count / 12) },
        (_, i) => ({
          ...clone(x.c),
          numbers: Array.from({ length: Math.min(12, count - i * 12) }, () =>
            clone(x.n),
          ),
        }),
      );
      const d = diagnose(x.v);
      expect(d.issueCount).toBe(count);
      expect(d.issues).toHaveLength(Math.min(count, 64));
      expect(d.truncated).toBe(count > 64);
      for (const issue of d.issues) {
        expect(issue.sectionIndex).toBe(0);
        expect(issue.claimIndex).toBeGreaterThanOrEqual(0);
        expect(issue.claimIndex).toBeLessThan(8);
        expect(issue.numberIndex).toBeGreaterThanOrEqual(0);
        expect(issue.numberIndex).toBeLessThan(12);
      }
    },
  );
  it('does not authenticate a fabricated quote or document even with zero local numeric issues', () => {
    const x = setup();
    x.s.blocks[6]!.text = 'unrelated';
    x.v.documentVersionId = 'unbound-doc';
    expect(diagnose(x.v)).toMatchObject({
      status: 'inspected',
      issueCount: 0,
      scope: 'candidate-numeric-consistency-only',
    });
    expect(x.validate().ok).toBe(false);
  });
  it('returns the same detached summary for an object and its bounded JSON serialization', () => {
    const x = setup();
    x.n.normalizedValue = 20;
    const d = diagnose(x.v);
    expect(diagnose(JSON.stringify(x.v))).toEqual(d);
    x.n.normalizedValue = 2;
    expect(d.issueCount).toBe(1);
    expect(diagnose(x.v).issueCount).toBe(0);
  });
  it.each([
    'getter',
    'proxy',
    'revoked-proxy',
    'toJSON',
    'prototype',
    'cycle',
    'extra-field',
    'nonfinite',
    'oversized',
  ])(
    'rejects hostile/invalid numeric candidate without invoking user code: %s',
    (mode) => {
      const x = setup();
      let calls = 0;
      if (mode === 'getter')
        Object.defineProperty(x.n, 'rawText', {
          get() {
            calls++;
            throw Error('private');
          },
          enumerable: true,
        });
      if (mode === 'proxy')
        x.c.numbers[0] = new Proxy(x.n, {
          getPrototypeOf() {
            calls++;
            throw Error('private');
          },
        });
      if (mode === 'revoked-proxy') {
        const p = Proxy.revocable(x.n, {});
        p.revoke();
        x.c.numbers[0] = p.proxy;
      }
      if (mode === 'toJSON')
        (x.n as any).toJSON = () => {
          calls++;
          throw Error('private');
        };
      if (mode === 'prototype')
        Object.setPrototypeOf(x.n, { private: 'not allowed' });
      if (mode === 'cycle') (x.n as any).cycle = x.n;
      if (mode === 'extra-field') (x.n as any).unexpected = 'do not echo';
      if (mode === 'nonfinite') x.n.normalizedValue = NaN;
      if (mode === 'oversized') x.c.text = 'x'.repeat(24577);
      expect(diagnose(x.v)).toMatchObject({
        status: 'unavailable',
        issueCount: null,
        issues: [],
        truncated: false,
      });
      expect(calls).toBe(0);
    },
  );
  it('rejects over-budget input before aggregate serialization', () => {
    const x = setup();
    x.c.text = 'x'.repeat(24577);
    const original = JSON.stringify;
    let calls = 0;
    vi.spyOn(JSON, 'stringify').mockImplementation(((
      v: any,
      ...args: any[]
    ) => {
      if (v === x.v) calls++;
      return (original as any)(v, ...args);
    }) as typeof JSON.stringify);
    expect(diagnose(x.v).status).toBe('unavailable');
    expect(calls).toBe(0);
  });
});

// Executes only the trusted collector wrapper with pure local model/receipt and save.
// No collector/native credential, SDK or HTTP invocation is performed by these controls.
function wrapper(model: any, active = () => {}) {
  return makeCollectorWrapper(model, { active, numeric: diagnose });
}
describe('B09 explicit collector persists separate non-content numeric observation', () => {
  it('keeps return/receipt and existing diagnostic files while appending numeric local failures', async () => {
    const x = setup();
    x.n.normalizedValue = 20;
    const response = { candidate: x.v, receipt: { syntheticReceipt: true } },
      model = { analyzeCandidate: vi.fn(async () => response) },
      w = wrapper(model);
    expect(await w.wrapped.analyzeCandidate({}, {})).toBe(response);
    expect(model.analyzeCandidate).toHaveBeenCalledTimes(1);
    expect(w.receipts).toEqual([response.receipt]);
    expect(
      w.saved.get('cases/owned/attempts/1/candidate-numeric-diagnostics.json'),
    ).toMatchObject({
      scope: 'candidate-numeric-consistency-only',
      issueCount: 1,
    });
    expect([...w.saved.keys()]).toEqual([
      'cases/owned/attempts/1/model-receipt.json',
      'cases/owned/attempts/1/attempt-diagnostics.json',
      'cases/owned/attempts/1/phase-diagnostics.json',
      'cases/owned/attempts/1/candidate-diagnostics.json',
      'cases/owned/attempts/1/candidate-numeric-diagnostics.json',
      'cases/owned/attempts/1/candidate-classification-reasons.json',
    ]);
    expect(w.saved.get('cases/owned/attempts/1/model-receipt.json')).toEqual(
      response.receipt,
    );
    expect(
      w.saved.get('cases/owned/attempts/1/candidate-diagnostics.json'),
    ).toMatchObject({ scope: 'representation-only', issueCount: 0 });
  });
  it.each(['MODEL_NETWORK_ERROR', 'MODEL_CANCELLED', 'MODEL_OUTPUT_LIMIT'])(
    'retains first error and unavailable null numeric evidence for %s',
    (code) => {
      const error = Object.assign(Error(code), { code }),
        model = {
          analyzeCandidate: vi.fn(async () => {
            throw error;
          }),
        },
        w = wrapper(model);
      return expect(w.wrapped.analyzeCandidate({}, {}))
        .rejects.toBe(error)
        .then(() => {
          expect(model.analyzeCandidate).toHaveBeenCalledTimes(1);
          expect(w.receipts).toEqual([]);
          expect(
            w.saved.get(
              'cases/owned/attempts/1/candidate-numeric-diagnostics.json',
            ),
          ).toBeNull();
        });
    },
  );
  it('checks original activity after return before receipt capture or numeric observation', async () => {
    const error = Object.assign(Error('expired'), {
      code: 'B09_ANALYSIS_AUTH_EXPIRED',
    });
    let n = 0;
    const w = wrapper(
      { analyzeCandidate: async () => ({ candidate: setup().v, receipt: {} }) },
      () => {
        if (++n === 2) throw error;
      },
    );
    await expect(w.wrapped.analyzeCandidate({}, {})).rejects.toBe(error);
    expect(w.receipts).toEqual([]);
    expect(
      w.saved.get('cases/owned/attempts/1/candidate-numeric-diagnostics.json'),
    ).toBeNull();
  });
});
