import { afterAll, describe, expect, it } from 'vitest';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import {
  analysisDatasetIdentity,
  compareAnalysisAnnotation,
  validateAnalysisAuthorization,
} from '../../tools/b09-analysis-check.mjs';
import {
  buildAnalysisContext,
  loadAnalysisHarness,
} from '../../services/host/src/analysis/context-builder.js';
import { validateAnalysisCandidate } from '../../services/host/src/analysis/validator.js';
import { AnalysisOrchestrator } from '../../services/host/src/analysis/orchestrator.js';
import {
  candidate,
  source,
  modelConfig,
  modelStub,
} from './accounted-model-fixtures.js';

// User-approved reference contract, not a global condition normalizer or live grant.
const root = fileURLToPath(new URL('../../', import.meta.url));
const fixtureDir = join(root, 'tests/fixtures/analysis');
const fixtureBytes = readFileSync(join(fixtureDir, 'annotations.json'));
const annotation = JSON.parse(fixtureBytes.toString());
const conference = annotation.cases.find(
  (c: any) => c.id === 'conference-review',
);
const letter = annotation.cases.find((c: any) => c.id === 'letter-experiment');
const clone = <T>(v: T): T => structuredClone(v);
const digest = (v: string | Uint8Array) =>
  createHash('sha256').update(v).digest('hex');
const kinds = [
  'metadata',
  'background',
  'methods',
  'results',
  'limitations',
  'D0',
  'D1',
];
const exactForms = ['Condition R', 'under Condition R'];
function expected(forms: any = exactForms) {
  const x = clone(conference.expected);
  x.number.conditionForms = forms === exactForms ? [...exactForms] : forms;
  return x;
}
// Comparison-only structural unit input; does not certify Host/source validation.
function represented(
  condition: string | null,
  patch: Record<string, unknown> = {},
) {
  return {
    sections: kinds.map((kind) => ({
      kind,
      claims: [
        {
          state:
            kind === 'D0' ? conference.expected.dataStatementState : 'reported',
          evidence: [
            { blockId: 'owned-block', quote: 'Owned comparison-only fixture.' },
          ],
          numbers:
            kind === 'D1'
              ? [
                  {
                    rawText: '2.0',
                    normalizedValue: 2,
                    unit: 's',
                    condition,
                    ...patch,
                  },
                ]
              : [],
        },
      ],
    })),
    classification: Object.fromEntries(
      [
        'venueType',
        'articleForm',
        'researchTypes',
        'disciplines',
        'topics',
      ].map((d) => [
        d,
        {
          candidates: conference.expected[d].map((v: string) => ({
            source: 'model',
            normalizedValue: v,
          })),
        },
      ]),
    ),
    validation: {
      semantic: 'not_manually_verified',
      modelConfidenceIsCorrectness: false,
    },
  };
}
function expectInvalid(e: any) {
  expect(() =>
    compareAnalysisAnnotation(represented('Condition R'), e),
  ).toThrow('B09_EVAL_DATASET_INVALID');
}
const roots: string[] = [];
function dataset(change?: (a: any, m: any) => void) {
  const dir = mkdtempSync(join(tmpdir(), 'pov-b09-condition-reference-'));
  roots.push(dir);
  const out = join(dir, 'tests/fixtures/analysis');
  mkdirSync(out, { recursive: true });
  const a = clone(annotation);
  a.id = 'b09-synthetic-annotations-v2';
  a.cases.find(
    (c: any) => c.id === 'conference-review',
  ).expected.number.conditionForms = [...exactForms];
  const m = JSON.parse(
    readFileSync(join(fixtureDir, 'source-manifest.json'), 'utf8'),
  );
  m.id = a.id;
  change?.(a, m);
  const bytes = JSON.stringify(a, null, 2) + '\n';
  m.annotationsSha256 = digest(bytes);
  writeFileSync(join(out, 'annotations.json'), bytes);
  writeFileSync(
    join(out, 'source-manifest.json'),
    JSON.stringify(m, null, 2) + '\n',
  );
  for (const name of ['conference-review.pdf', 'letter-experiment.pdf'])
    copyFileSync(join(fixtureDir, name), join(out, name));
  return { dir, out, a, m };
}
afterAll(async () => {
  for (const dir of roots)
    await rm(dir, { recursive: true, force: true, maxRetries: 0 });
});

describe('B09 explicit reference condition forms, not normalization', () => {
  it.each(exactForms)(
    'accepts exactly declared complete form %s without rewriting the result',
    (form) => {
      const result = represented(form),
        saved = JSON.stringify(result),
        e = expected(),
        before = JSON.stringify(e);
      expect(compareAnalysisAnnotation(result, e)).toMatchObject({
        passed: true,
        scientificHumanReview: false,
      });
      expect(JSON.stringify(result)).toBe(saved);
      expect(JSON.stringify(e)).toBe(before);
    },
  );
  it.each([
    null,
    '',
    ' ',
    'Condition',
    'R',
    'Condition R2',
    'under Condition R2',
    'not under Condition R',
    'under Condition R or S',
    'Condition S',
    'after Condition R',
    'under under Condition R',
    'under condition R',
    'under  Condition R',
    ' under Condition R',
    'under Condition R ',
    'under Condition R.',
    'ｕｎｄｅｒ Condition R',
  ])('rejects undeclared full value %j', (condition) => {
    expect(
      compareAnalysisAnnotation(represented(condition), expected()).codes,
    ).toContain('EXPECTED_REPORTED_NUMBER');
  });
  it.each([
    { rawText: '2' },
    { rawText: '2.00' },
    { rawText: '2.1' },
    { unit: 'ms' },
    { unit: null },
  ])('retains exact raw/unit comparison %j', (patch) => {
    expect(
      compareAnalysisAnnotation(
        represented('under Condition R', patch),
        expected(),
      ).codes,
    ).toContain('EXPECTED_REPORTED_NUMBER');
  });
  it('keeps original single-form behavior when the optional list is absent', () => {
    const e = expected();
    delete e.number.conditionForms;
    expect(
      compareAnalysisAnnotation(represented('Condition R'), e).passed,
    ).toBe(true);
    expect(
      compareAnalysisAnnotation(represented('under Condition R'), e).passed,
    ).toBe(false);
  });
  it('retains exact null when the primary condition is null and no list is present', () => {
    const e = expected();
    delete e.number.conditionForms;
    e.number.condition = null;
    expect(compareAnalysisAnnotation(represented(null), e).passed).toBe(true);
    expect(
      compareAnalysisAnnotation(represented('Condition R'), e).passed,
    ).toBe(false);
  });
  it.each(['after 2 h', '2 h', 'before 2 h', 'within 2 h', 'under after 2 h'])(
    'does not change Letter temporal condition %s',
    (condition) => {
      const e = expected();
      e.number = clone(letter.expected.number);
      expect(
        compareAnalysisAnnotation(
          represented(condition, {
            rawText: '10.5',
            unit: 'mV',
            normalizedValue: 10.5,
          }),
          e,
        ).passed,
      ).toBe(condition === 'after 2 h');
    },
  );
  it('does not hide D0 or human-review failures', () => {
    const result = represented('under Condition R');
    result.sections.find((s) => s.kind === 'D0')!.claims[0]!.state = 'unknown';
    result.validation.semantic = 'verified';
    expect(compareAnalysisAnnotation(result, expected()).codes).toEqual([
      'EXPECTED_D0_STATE',
      'SEMANTIC_REVIEW_MISREPRESENTED',
    ]);
  });
  it('allows a one-entry explicit list without admitting an implicit variant', () => {
    expect(
      compareAnalysisAnnotation(
        represented('Condition R'),
        expected(['Condition R']),
      ).passed,
    ).toBe(true);
    expect(
      compareAnalysisAnnotation(
        represented('under Condition R'),
        expected(['Condition R']),
      ).passed,
    ).toBe(false);
  });
  it('snapshots reference forms before reading result fields', () => {
    const e = expected(),
      result = represented('Condition S');
    const sections = result.sections;
    Object.defineProperty(result, 'sections', {
      get() {
        e.number.conditionForms[1] = 'Condition S';
        return sections;
      },
    });
    expect(compareAnalysisAnnotation(result, e).passed).toBe(false);
  });
});

describe('B09 reference list validation is bounded, data-only and fail-closed', () => {
  const invalid: [string, () => any][] = [
    ['empty', () => []],
    ['three entries', () => ['Condition R', 'under Condition R', 'other']],
    ['duplicate', () => ['Condition R', 'Condition R']],
    ['missing primary', () => ['under Condition R']],
    ['reordered', () => ['under Condition R', 'Condition R']],
    ['empty form', () => ['Condition R', '']],
    ['blank form', () => ['Condition R', ' \t ']],
    ['null form', () => ['Condition R', null]],
    ['number form', () => ['Condition R', 7]],
    ['boxed string', () => ['Condition R', new String('under Condition R')]],
    ['oversized ASCII', () => ['Condition R', 'x'.repeat(513)]],
    ['oversized Unicode', () => ['Condition R', '😀'.repeat(513)]],
    ['not array', () => 'under Condition R'],
    [
      'array-like',
      () => ({ 0: 'Condition R', 1: 'under Condition R', length: 2 }),
    ],
    [
      'sparse',
      () => {
        const a = ['Condition R'];
        a.length = 2;
        return a;
      },
    ],
    ['extra property', () => Object.assign([...exactForms], { extra: true })],
    [
      'symbol property',
      () => Object.assign([...exactForms], { [Symbol('x')]: true }),
    ],
    [
      'custom array prototype',
      () =>
        Object.setPrototypeOf([...exactForms], Object.create(Array.prototype)),
    ],
    [
      'null array prototype',
      () => Object.setPrototypeOf([...exactForms], null),
    ],
    ['proxy array', () => new Proxy([...exactForms], {})],
    [
      'revoked array proxy',
      () => {
        const p = Proxy.revocable([...exactForms], {});
        p.revoke();
        return p.proxy;
      },
    ],
  ];
  it.each(invalid)('rejects %s', (_name, make) =>
    expectInvalid(expected(make())),
  );
  it.each([
    'expected.number',
    'number.rawText',
    'number.unit',
    'number.condition',
    'number.conditionForms',
    'forms.0',
    'forms.1',
  ])('rejects accessor at %s without invoking it', (location) => {
    const e = expected();
    let calls = 0;
    const [base, key] = location.split('.');
    const object: any =
      base === 'expected'
        ? e
        : base === 'number'
          ? e.number
          : e.number.conditionForms;
    const old = object[key!];
    Object.defineProperty(object, key!, {
      enumerable: true,
      configurable: true,
      get() {
        calls++;
        return old;
      },
    });
    expectInvalid(e);
    expect(calls).toBe(0);
  });
  it.each([
    'proxy expected',
    'proxy number',
    'revoked number',
    'inherited number',
    'inherited forms',
    'extra number property',
    'symbol number property',
    'custom number prototype',
    'hidden forms',
    'null primary with forms',
  ])('rejects invalid parent/reference shape %s', (variant) => {
    let e: any = expected();
    if (variant === 'proxy expected') e = new Proxy(e, {});
    if (variant === 'proxy number') e.number = new Proxy(e.number, {});
    if (variant === 'revoked number') {
      const p = Proxy.revocable(e.number, {});
      p.revoke();
      e.number = p.proxy;
    }
    if (variant === 'inherited number') {
      const n = e.number;
      delete e.number;
      Object.setPrototypeOf(e, { number: n });
    }
    if (variant === 'inherited forms') {
      delete e.number.conditionForms;
      Object.setPrototypeOf(e.number, { conditionForms: exactForms });
    }
    if (variant === 'extra number property') e.number.extra = true;
    if (variant === 'symbol number property') e.number[Symbol('x')] = true;
    if (variant === 'custom number prototype')
      Object.setPrototypeOf(e.number, { custom: true });
    if (variant === 'hidden forms')
      Object.defineProperty(e.number, 'conditionForms', {
        value: exactForms,
        enumerable: false,
      });
    if (variant === 'null primary with forms') e.number.condition = null;
    expectInvalid(e);
  });
  it.each([
    null,
    false,
    2,
    'Condition R',
    [],
    {},
    { rawText: '2.0', unit: 's' },
  ])('rejects incomplete number reference %j', (number) => {
    const e = expected();
    e.number = number;
    expectInvalid(e);
  });
  it('accepts plain null-prototype reference objects', () => {
    const e = Object.assign(Object.create(null), expected());
    e.number = Object.assign(Object.create(null), e.number);
    expect(
      compareAnalysisAnnotation(represented('under Condition R'), e).passed,
    ).toBe(true);
  });
  it.each([
    ['ASCII', 'x'.repeat(512)],
    ['astral', '😀'.repeat(512)],
    ['mixed', 'a'.repeat(511) + '😀'],
  ])('counts schema Unicode characters at boundary: %s', (_name, condition) => {
    const e = expected([condition]);
    e.number.condition = condition;
    expect(compareAnalysisAnnotation(represented(condition), e).passed).toBe(
      true,
    );
    e.number.conditionForms = [condition, condition + 'x'];
    expectInvalid(e);
  });
  it('does not trigger coercion of a non-string alternative', () => {
    let calls = 0;
    const bad = {
      [Symbol.toPrimitive]() {
        calls++;
        return 'under Condition R';
      },
    };
    expectInvalid(expected(['Condition R', bad]));
    expect(calls).toBe(0);
  });
});

describe('B09 reference dataset v2 identity and strict loader', () => {
  it('ships only the specifically approved forms, preserving the Letter primary', () => {
    const current = analysisDatasetIdentity(root);
    expect(current.annotation.id).toBe('b09-synthetic-annotations-v2');
    expect(
      current.annotation.cases.find((c: any) => c.id === 'conference-review')
        .expected.number,
    ).toEqual({
      rawText: '2.0',
      unit: 's',
      condition: 'Condition R',
      conditionForms: exactForms,
    });
    expect(
      current.annotation.cases.find((c: any) => c.id === 'letter-experiment')
        .expected.number,
    ).toEqual({ rawText: '10.5', unit: 'mV', condition: 'after 2 h' });
  });
  it('loads an owned v2 fixture with exact manifest/PDF binding', () => {
    const d = dataset();
    expect(analysisDatasetIdentity(d.dir).annotation.id).toBe(
      'b09-synthetic-annotations-v2',
    );
  });
  it.each(['v1', 'v3'])(
    'rejects old or unapproved dataset id %s rather than accepting a prefix',
    (version) => {
      const d = dataset((a, m) => {
        a.id = 'b09-synthetic-annotations-' + version;
        m.id = a.id;
      });
      expect(() => analysisDatasetIdentity(d.dir)).toThrow(
        'B09_EVAL_DATASET_INVALID',
      );
    },
  );
  it.each([
    'mixed manifest id',
    'manifest schema',
    'annotation schema',
    'invalid forms',
    'duplicate forms',
    'null forms',
  ])(
    'rejects internally hashed but invalid reference metadata %s',
    (variant) => {
      const d = dataset((a, m) => {
        if (variant === 'mixed manifest id')
          m.id = 'b09-synthetic-annotations-v1';
        if (variant === 'manifest schema') m.schemaVersion = 2;
        if (variant === 'annotation schema') a.schemaVersion = 2;
        const n = a.cases.find((c: any) => c.id === 'conference-review')
          .expected.number;
        if (variant === 'invalid forms') n.conditionForms = ['not the primary'];
        if (variant === 'duplicate forms')
          n.conditionForms = ['Condition R', 'Condition R'];
        if (variant === 'null forms') n.conditionForms = null;
      });
      expect(() => analysisDatasetIdentity(d.dir)).toThrow(
        'B09_EVAL_DATASET_INVALID',
      );
    },
  );
  it('rejects annotation-byte tampering even if the alternative appears harmless', () => {
    const d = dataset();
    writeFileSync(join(d.out, 'annotations.json'), JSON.stringify(d.a) + ' ');
    expect(() => analysisDatasetIdentity(d.dir)).toThrow(
      'B09_EVAL_DATASET_INVALID',
    );
  });
  it('rejects modified PDF bytes without remapping reference identity', () => {
    const d = dataset();
    writeFileSync(join(d.out, 'conference-review.pdf'), 'not the fixture PDF');
    expect(() => analysisDatasetIdentity(d.dir)).toThrow(
      'B09_EVAL_DATASET_INVALID',
    );
  });
  it('binds reference-only changes into dataset identity and rejects a different-dataset grant', () => {
    const one = dataset((a) => {
        delete a.cases[0].expected.number.conditionForms;
      }),
      two = dataset();
    const first = analysisDatasetIdentity(one.dir),
      second = analysisDatasetIdentity(two.dir);
    expect(first.sha256).not.toBe(second.sha256);
    const now = Date.parse('2026-11-01T00:00:00.000Z');
    // Pure synthetic authorization object; never executed as provider authority.
    const a = {
      schemaVersion: 1,
      round: 'B09',
      approved: true,
      notBefore: new Date(now).toISOString(),
      expiresAt: new Date(now + 1000).toISOString(),
      sourceFingerprint: 'a'.repeat(64),
      datasetSha256: first.sha256,
      credentialMode: 'system',
      stopOnFirstError: true,
      config: modelConfig,
      confirmations: {
        allowExternalSyntheticContent: true,
        allowProviderCalls: true,
        allowSystemAvailabilityProbe: true,
        allowSystemCredentialRead: true,
        preserveExistingKey: true,
      },
      limits: {
        maxRequests: 8,
        maxOutputTokens: 2048,
        maxTotalTokens: 65536,
        maxCostUsd: 0.1,
        timeoutMs: 60000,
      },
    };
    const target = {
      now,
      sourceFingerprint: a.sourceFingerprint,
      datasetSha256: second.sha256,
    };
    expect(() => validateAnalysisAuthorization(a, target)).toThrow(
      'B09_ANALYSIS_AUTH_TARGET_MISMATCH',
    );
  });
});

describe('reference forms do not alter Host, candidate, repair or prompts', () => {
  it.each(exactForms)(
    'keeps Host candidate and result %s verbatim, accepting once',
    async (condition) => {
      const s = source();
      s.blocks.forEach((b, i) => {
        b.text = conference.paragraphs[i][1];
      });
      const v = candidate(s);
      v.sections.find((x) => x.kind === 'D1')!.claims[0]!.numbers = [
        {
          rawText: '2.0',
          normalizedValue: 2,
          unit: 's',
          condition,
          evidenceBlockId: 'block-D1',
        },
      ];
      v.classification = [
        {
          dimension: 'venueType',
          rawValue: 'conference paper',
          normalizedValue: 'conference',
          evidenceBlockIds: ['block-background'],
          missingEvidenceReason: null,
        },
        {
          dimension: 'articleForm',
          rawValue: 'review',
          normalizedValue: 'review',
          evidenceBlockIds: ['block-methods'],
          missingEvidenceReason: null,
        },
        {
          dimension: 'researchTypes',
          rawValue: 'review',
          normalizedValue: 'review',
          evidenceBlockIds: ['block-methods'],
          missingEvidenceReason: null,
        },
      ];
      const context = buildAnalysisContext(s, modelConfig),
        prior = clone(v),
        bad = clone(v);
      bad.sections.find(
        (x) => x.kind === 'D1',
      )!.claims[0]!.numbers[0]!.normalizedValue = 3;
      expect(validateAnalysisCandidate(bad, context).codes).toContain(
        'ANALYSIS_NUMBER_MISMATCH',
      );
      expect(validateAnalysisCandidate(v, context).ok).toBe(true);
      const leakedReference = clone(v);
      Object.assign(
        leakedReference.sections.find((x) => x.kind === 'D1')!.claims[0]!
          .numbers[0]!,
        { conditionForms: [...exactForms] },
      );
      expect(
        validateAnalysisCandidate(leakedReference, context).codes,
      ).toContain('ANALYSIS_SCHEMA_INVALID');
      const m = modelStub([v], s),
        out = await new AnalysisOrchestrator(m.model).run({
          source: s,
          config: modelConfig,
          credentialMode: 'memory',
          budget: {
            maxAttempts: 2,
            maxRequests: 4,
            maxToolCalls: 16,
            maxOutputTokens: 2048,
            maxTotalTokens: 65536,
            maxCostUsd: 0.1,
            timeoutMs: 45000,
          },
        });
      expect(m.calls).toHaveLength(1);
      expect(out.result.status).toBe('completed');
      expect(out.result.attempts).toHaveLength(1);
      expect(
        out.result.sections.find((x: { kind: string }) => x.kind === 'D1')!
          .claims[0]!.numbers[0]!.condition,
      ).toBe(condition);
      expect(compareAnalysisAnnotation(out.result, expected()).passed).toBe(
        true,
      );
      const strict = expected();
      delete strict.number.conditionForms;
      expect(compareAnalysisAnnotation(out.result, strict).passed).toBe(
        condition === 'Condition R',
      );
      expect(m.calls).toHaveLength(1); // A later golden mismatch cannot trigger a repair.
      expect(v).toEqual(prior);
      expect(buildAnalysisContext(s, modelConfig).cacheKey).toBe(
        context.cacheKey,
      );
      expect(JSON.stringify(m.calls[0].input)).not.toContain('conditionForms');
      expect(JSON.stringify(m.calls[0].input)).not.toContain(
        'b09-synthetic-annotations-v2',
      );
      expect(loadAnalysisHarness().version).toBe('b09-analysis-3');
      expect(readFileSync(join(fixtureDir, 'annotations.json'))).toEqual(
        fixtureBytes,
      );
    },
  );
});
