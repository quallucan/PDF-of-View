import { collectorWrapper as makeCollectorWrapper } from './collector-wrapper.js';
import { describe, expect, it, vi } from 'vitest';
import * as collector from '../../tools/b09-analysis-check.mjs';
import {
  diagnoseAnalysisCandidateRules,
  diagnoseAnalysisCandidateNumbers,
} from '../../services/host/src/analysis/validator.js';
import {
  normalizeAnalysisLabel,
  analysisClassificationRules,
} from '../../services/host/src/analysis/classification.js';
import { candidate } from './fixtures.js';
const api = collector as unknown as Record<string, any>;
const dependencies = {
  inspect: diagnoseAnalysisCandidateRules,
  normalize: normalizeAnalysisLabel,
  rules: analysisClassificationRules,
};
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const observation = (v: unknown, deps: any = dependencies): any => {
  expect(
    api.diagnoseClassificationReasons,
    'collector-only non-content reason observer must exist',
  ).toBeTypeOf('function');
  return api.diagnoseClassificationReasons(v, deps);
};
function value(
  raw = 'conference',
  normal = 'conference',
  dimension = 'venueType',
) {
  const v = candidate();
  v.classification = [
    {
      dimension,
      rawValue: raw,
      normalizedValue: normal,
      evidenceBlockIds: ['block-metadata'],
      missingEvidenceReason: null,
    } as any,
  ];
  return v;
}
const safeEnums = [
  'venueType',
  'articleForm',
  'researchTypes',
  'disciplines',
  'topics',
  'canonical',
  'alias',
  'unknown',
  'invalid_lookup',
  'free_text',
  'other_canonical',
  'matches_after_normalization',
  'other',
  ...Object.values(analysisClassificationRules().canonical).flat(),
];
function safe(r: any) {
  expect(Object.keys(r).sort()).toEqual(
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
  expect(r).toMatchObject({
    schemaVersion: 1,
    kind: 'pov-b09-classification-reason-observation-v1',
    scope: 'collector-only-non-content',
    notHostValidationOrFinancialReceipt: true,
  });
  expect(Buffer.byteLength(JSON.stringify(r))).toBeLessThanOrEqual(4096);
  expect(r.issues.length).toBeLessThanOrEqual(4);
  expect(Object.isFrozen(r)).toBe(true);
  expect(Object.isFrozen(r.issues)).toBe(true);
  for (const row of r.issues) {
    expect(Object.isFrozen(row)).toBe(true);
    expect(Object.keys(row).sort()).toEqual(
      [
        'dimension',
        'labelIndex',
        'rawLookupKind',
        'expectedCanonical',
        'providedCanonical',
        'providedKind',
        'rawCodeUnits',
        'rawBytes',
        'normalizedCodeUnits',
        'normalizedBytes',
      ].sort(),
    );
    for (const x of Object.values(row)) {
      if (typeof x === 'string') expect(safeEnums).toContain(x);
      else if (x !== null)
        expect(Number.isSafeInteger(x) && Number(x) >= 0).toBe(true);
    }
  }
}
const matrix = [
  [
    'compound',
    'conference proceedings',
    'conference',
    'venueType',
    'unknown',
    'unknown',
    'conference',
    'other_canonical',
  ],
  [
    'wrong canonical',
    'conference',
    'journal',
    'venueType',
    'canonical',
    'conference',
    'journal',
    'other_canonical',
  ],
  [
    'upper normalized',
    'CONFERENCE',
    'CONFERENCE',
    'venueType',
    'canonical',
    'conference',
    null,
    'matches_after_normalization',
  ],
  [
    'another phrase',
    // The singular is now an approved alias; plural remains an unknown control.
    'conference papers',
    'conference',
    'venueType',
    'unknown',
    'unknown',
    'conference',
    'other_canonical',
  ],
  [
    'Chinese unknown',
    '会议论文',
    'conference',
    'venueType',
    'unknown',
    'unknown',
    'conference',
    'other_canonical',
  ],
  [
    'internal tab',
    'conference\tproceedings',
    'conference',
    'venueType',
    'unknown',
    'unknown',
    'conference',
    'other_canonical',
  ],
  [
    'constructor',
    'constructor',
    'unknown',
    'venueType',
    'invalid_lookup',
    null,
    'unknown',
    'other_canonical',
  ],
  [
    'prototype lookup',
    '__proto__',
    'unknown',
    'venueType',
    'invalid_lookup',
    null,
    'unknown',
    'other_canonical',
  ],
  [
    'alias wrong',
    'Proceedings',
    'journal',
    'venueType',
    'alias',
    'conference',
    'journal',
    'other_canonical',
  ],
  [
    'Unicode normalized',
    'conference',
    'ＣＯＮＦＥＲＥＮＣＥ',
    'venueType',
    'canonical',
    'conference',
    null,
    'matches_after_normalization',
  ],
  [
    'unknown not canonical',
    'unmapped secret marker',
    'private_value',
    'venueType',
    'unknown',
    'unknown',
    null,
    'other',
  ],
  [
    'space hyphen',
    'Book-Chapter',
    'book chapter',
    'venueType',
    'canonical',
    'book_chapter',
    null,
    'matches_after_normalization',
  ],
  [
    'free text wrong',
    'secret topic label',
    'secret_topic_label',
    'topics',
    'free_text',
    null,
    null,
    'other',
  ],
  [
    'free text form',
    'private field',
    ' PRIVATE FIELD ',
    'disciplines',
    'free_text',
    null,
    null,
    'matches_after_normalization',
  ],
] as const;
describe('B09 collector bounded classification reason signatures', () => {
  it.each(matrix)(
    '%s does not disclose either original label',
    (
      _name,
      raw,
      normal,
      dimension,
      rawLookupKind,
      expectedCanonical,
      providedCanonical,
      providedKind,
    ) => {
      const v = value(raw, normal, dimension),
        before = clone(v);
      const r = observation(v);
      safe(r);
      expect(r).toMatchObject({
        status: 'inspected',
        reason: null,
        issueCount: 1,
        truncated: false,
        issues: [
          {
            dimension,
            labelIndex: 0,
            rawLookupKind,
            expectedCanonical,
            providedCanonical,
            providedKind,
            rawCodeUnits: raw.length,
            rawBytes: Buffer.byteLength(raw),
            normalizedCodeUnits: normal.length,
            normalizedBytes: Buffer.byteLength(normal),
          },
        ],
      });
      expect(v).toEqual(before);
    },
  );
  const rules = analysisClassificationRules();
  const pairs = Object.entries(rules.canonical)
    .flatMap(([d, vs]) => vs.map((v) => [d, v, v]))
    .concat(
      Object.entries(rules.aliases).flatMap(([d, vs]) =>
        Object.entries(vs).map(([k, v]) => [d, k, v]),
      ),
    );
  it.each(pairs)(
    'existing %s %s → %s is not manufactured into a failure',
    (d, raw, normal) => {
      const r = observation(value(raw, normal, d));
      safe(r);
      expect(r).toMatchObject({
        status: 'inspected',
        issueCount: 0,
        issues: [],
        truncated: false,
      });
    },
  );
  it('accepts equivalent JSON and immutable data without mutation', () => {
    const v = value('conference', 'journal'),
      wire = JSON.stringify(v);
    Object.freeze(v.classification[0]);
    Object.freeze(v.classification);
    Object.freeze(v);
    expect(observation(v)).toEqual(observation(wire));
    expect(JSON.stringify(v)).toBe(wire);
  });
  it('counts all 32 classification failures but exposes only four bounded locations', () => {
    const v = value('private label', 'conference');
    v.classification = Array.from({ length: 32 }, () =>
      clone(v.classification[0]!),
    );
    const r = observation(v);
    safe(r);
    expect(r).toMatchObject({
      status: 'inspected',
      issueCount: 32,
      truncated: true,
    });
    expect(r.issues.map((i: any) => i.labelIndex)).toEqual([0, 1, 2, 3]);
  });
  it('ignores earlier 64 generic claim-state issues without losing classification count', () => {
    const v = value('unknown compound', 'conference');
    for (const s of v.sections)
      s.claims = Array.from({ length: 8 }, () => ({
        ...clone(s.claims[0]!),
        text: 'x',
        evidence: [{ blockId: 'b', quote: 'q' }],
        numbers: [
          {
            rawText: '1',
            normalizedValue: 1,
            unit: null,
            condition: null,
            evidenceBlockId: 'b',
          },
        ],
        state: 'unknown' as const,
      }));
    const old = diagnoseAnalysisCandidateRules(v);
    expect(old).toMatchObject({
      status: 'inspected',
      issueCount: 113,
      truncated: true,
    });
    expect(old.issues).toHaveLength(64);
    expect(old.issues.some((i) => i.rule === 'label_normalization')).toBe(
      false,
    );
    const r = observation(v);
    safe(r);
    expect(r.issueCount).toBe(1);
  });
  it('does not publish arbitrary free-text expected or supplied values, fake keys, or error messages', () => {
    const r = observation(
      value(
        'private-key-canary-MARKER-917',
        'ANOTHER_PRIVATE_MARKER',
        'topics',
      ),
    );
    safe(r);
    expect(JSON.stringify(r)).not.toMatch(/MARKER|canary|PRIVATE|private|917/);
  });
  it('retains exact Unicode byte/code-unit accounting rather than token estimates', () => {
    const r = observation(value('😀\u0001', 'conference'));
    safe(r);
    expect(r.issues[0]).toMatchObject({
      rawCodeUnits: 3,
      rawBytes: 5,
      rawLookupKind: 'unknown',
    });
  });
  it.each(['inspect', 'normalize', 'rules'])(
    'contains a throwing %s dependency without raw error or input leakage',
    (key) => {
      const r = observation(value('conference', 'journal'), {
        ...dependencies,
        [key]: () => {
          throw Error('PRIVATE_MARKER E:/secret');
        },
      });
      safe(r);
      expect(r).toMatchObject({ status: 'unavailable', issueCount: null });
      expect(JSON.stringify(r)).not.toContain('PRIVATE_MARKER');
    },
  );
  it('does not treat a future arbitrary canonical string as an allowed diagnostic value', () => {
    const r = observation(value('conference', 'journal'), {
      ...dependencies,
      normalize: () => 'PRIVATE_MARKER',
    });
    safe(r);
    expect(r).toMatchObject({ status: 'unavailable', issueCount: null });
    expect(JSON.stringify(r)).not.toContain('PRIVATE_MARKER');
  });
  const bad: [string, () => unknown][] = [
    ['null', () => null],
    ['undefined', () => undefined],
    ['number', () => 1],
    ['bad JSON', () => '{'],
    ['root array', () => []],
    ['extra field', () => ({ ...value(), extra: 'PRIVATE_MARKER' })],
    [
      'custom prototype',
      () => Object.assign(Object.create({ hidden: 'private' }), value()),
    ],
    ['extra symbol', () => Object.assign(value(), { [Symbol('private')]: 1 })],
    [
      'array extra',
      () => {
        const v = value();
        Object.assign(v.classification, { extra: 1 });
        return v;
      },
    ],
    [
      'sparse',
      () => {
        const v = value();
        delete (v.classification as any)[0];
        return v;
      },
    ],
    [
      'too many items',
      () => {
        const v = value();
        v.classification = Array.from({ length: 1001 }, () =>
          clone(v.classification[0]!),
        );
        return v;
      },
    ],
    ['oversize raw JSON', () => ' '.repeat(24577)],
    ['oversize string', () => value('x'.repeat(24577), 'unknown')],
    [
      'cycle',
      () => {
        const v: any = value();
        v.cycle = v;
        return v;
      },
    ],
    [
      'deep',
      () => {
        const v: any = value();
        let a = v;
        for (let i = 0; i < 20; i++) {
          a.extra = {};
          a = a.extra;
        }
        return v;
      },
    ],
    [
      'wrong label shape',
      () => {
        const v: any = value();
        v.classification[0].rawValue = 42;
        return v;
      },
    ],
  ];
  it.each(bad)('unavailable is not zero issues for %s', (_n, make) => {
    const r = observation(make());
    safe(r);
    expect(r).toMatchObject({
      status: 'unavailable',
      issueCount: null,
      issues: [],
      truncated: false,
    });
  });
  it.each(['root', 'array', 'label', 'raw', 'unrelated'])(
    'does not invoke %s getters',
    (where) => {
      let calls = 0;
      const v: any = value();
      const target =
        where === 'array'
          ? v.classification
          : where === 'label' || where === 'raw'
            ? v.classification[0]
            : v;
      const key =
        where === 'root'
          ? 'classification'
          : where === 'array'
            ? '0'
            : where === 'raw'
              ? 'rawValue'
              : where === 'label'
                ? 'dimension'
                : 'unrelated';
      Object.defineProperty(target, key, {
        enumerable: true,
        configurable: true,
        get() {
          calls++;
          throw Error('PRIVATE_MARKER');
        },
      });
      const r = observation(v);
      safe(r);
      expect(r.issueCount).toBeNull();
      expect(calls).toBe(0);
    },
  );
  it.each(['root', 'label', 'revoked'])(
    'does not invoke %s proxy traps',
    (where) => {
      let calls = 0;
      const v: any = value();
      const h = new Proxy(where === 'root' ? v : v.classification[0], {
        get() {
          calls++;
          throw Error('private');
        },
        ownKeys() {
          calls++;
          throw Error('private');
        },
        getPrototypeOf() {
          calls++;
          throw Error('private');
        },
      });
      let x: any = h;
      if (where === 'label') {
        v.classification[0] = h;
        x = v;
      }
      if (where === 'revoked') {
        const p = Proxy.revocable(v, {});
        p.revoke();
        x = p.proxy;
      }
      const r = observation(x);
      safe(r);
      expect(r.issueCount).toBeNull();
      expect(calls).toBe(0);
    },
  );
});
function wrapper(model: any, active = () => {}, sink?: any, observer?: any) {
  return makeCollectorWrapper(model, { active, sink, observer });
}
const path = 'cases/owned/attempts/1/candidate-classification-reasons.json';
describe('trusted collector integration is observational only', () => {
  it('adds a separate reason artifact without changing result, receipt, arguments, call count or current diagnostics', async () => {
    const v = value('conference proceedings', 'conference'),
      response = { candidate: v, receipt: { synthetic: true } };
    const model = {
        analyzeCandidate: vi.fn(
          async (_input?: unknown, _options?: unknown) => response,
        ),
      },
      w = wrapper(model);
    expect(await w.wrapped.analyzeCandidate({ ownedInput: 1 }, {})).toBe(
      response,
    );
    expect(model.analyzeCandidate).toHaveBeenCalledTimes(1);
    expect(w.receipts).toEqual([response.receipt]);
    expect(w.saved.get(path)).toMatchObject({
      status: 'inspected',
      issueCount: 1,
      issues: [
        {
          rawLookupKind: 'unknown',
          expectedCanonical: 'unknown',
          providedCanonical: 'conference',
        },
      ],
    });
    expect([...w.saved.keys()]).toEqual([
      'cases/owned/attempts/1/model-receipt.json',
      'cases/owned/attempts/1/attempt-diagnostics.json',
      'cases/owned/attempts/1/phase-diagnostics.json',
      'cases/owned/attempts/1/candidate-diagnostics.json',
      'cases/owned/attempts/1/candidate-numeric-diagnostics.json',
      path,
    ]);
    expect(w.saved.get('cases/owned/attempts/1/model-receipt.json')).toEqual(
      response.receipt,
    );
    expect(model.analyzeCandidate.mock.calls[0]?.[0]).toEqual({
      ownedInput: 1,
    });
  });
  it.each([
    'MODEL_CANCELLED',
    'MODEL_DEADLINE_EXCEEDED',
    'MODEL_NETWORK_ERROR',
    'MODEL_OUTPUT_LIMIT',
  ])(
    'keeps %s as the first error and null, not zero, when there is no candidate',
    (code) => {
      const error = Object.assign(Error('PRIVATE_MARKER'), { code }),
        model = {
          analyzeCandidate: vi.fn(async () => {
            throw error;
          }),
        },
        w = wrapper(model);
      return expect(w.wrapped.analyzeCandidate({}, {}))
        .rejects.toBe(error)
        .then(() => {
          expect(w.saved.has(path)).toBe(true);
          expect(w.saved.get(path)).toBeNull();
          expect(model.analyzeCandidate).toHaveBeenCalledTimes(1);
        });
    },
  );
  it.each(['return', 'throw'])(
    'new artifact write failure does not replace the original %s',
    async (mode) => {
      const error = Object.assign(Error('original'), {
          code: 'MODEL_CANCELLED',
        }),
        response = {
          candidate: value('conference', 'journal'),
          receipt: { synthetic: true },
        },
        model = {
          analyzeCandidate: vi.fn(async () => {
            if (mode === 'throw') throw error;
            return response;
          }),
        };
      let newWrites = 0;
      const w = wrapper(
        model,
        () => {},
        (p: string) => {
          if (p === path) {
            newWrites++;
            throw Error('PRIVATE_IO_ERROR');
          }
        },
      );
      if (mode === 'return')
        expect(await w.wrapped.analyzeCandidate({}, {})).toBe(response);
      else await expect(w.wrapped.analyzeCandidate({}, {})).rejects.toBe(error);
      expect(model.analyzeCandidate).toHaveBeenCalledTimes(1);
      expect(newWrites).toBe(1);
    },
  );
  it('does not inspect or capture receipt after post-response activity rejection', async () => {
    let calls = 0;
    const error = Object.assign(Error('deadline'), {
        code: 'B09_ANALYSIS_AUTH_EXPIRED',
      }),
      spy = vi.fn(),
      w = wrapper(
        { analyzeCandidate: async () => ({ candidate: value(), receipt: {} }) },
        () => {
          if (++calls === 2) throw error;
        },
        undefined,
        spy,
      );
    await expect(w.wrapped.analyzeCandidate({}, {})).rejects.toBe(error);
    expect(spy).not.toHaveBeenCalled();
    expect(w.receipts).toEqual([]);
    expect(w.saved.get(path)).toBeNull();
  });
  it('never inserts the new observer before dispatch or the existing post-response active check', async () => {
    const order: string[] = [];
    const w = wrapper(
      {
        analyzeCandidate: async () => {
          order.push('dispatch');
          return { candidate: value(), receipt: { synthetic: true } };
        },
      },
      () => {
        order.push('active');
      },
      undefined,
      (candidate: unknown, deps: any) => {
        order.push('observer');
        return collector.diagnoseClassificationReasons(candidate, deps);
      },
    );
    await w.wrapped.analyzeCandidate({}, {});
    expect(order).toEqual(['active', 'dispatch', 'active', 'observer']);
  });
  it('does not carry a previous invocation signature into a failure before candidate return', async () => {
    let calls = 0;
    const error = Object.assign(Error('second'), { code: 'MODEL_CANCELLED' }),
      w = wrapper({
        analyzeCandidate: async () => {
          if (++calls === 2) throw error;
          return {
            candidate: value('conference', 'journal'),
            receipt: { synthetic: true },
          };
        },
      });
    await w.wrapped.analyzeCandidate({}, {});
    await expect(w.wrapped.analyzeCandidate({}, {})).rejects.toBe(error);
    expect(w.saved.get(path)).toMatchObject({ issueCount: 1 });
    expect(
      w.saved.get(path.replace('/attempts/1/', '/attempts/2/')),
    ).toBeNull();
  });
  it('contains rejected async writer promises without awaiting or replacing an outcome', async () => {
    expect(api.saveClassificationReasonDiagnostic).toBeTypeOf('function');
    const sink = vi.fn(() => Promise.reject(Error('PRIVATE_IO_ERROR')));
    expect(
      api.saveClassificationReasonDiagnostic(
        sink,
        'cases/owned/attempts/1',
        null,
      ),
    ).toBeUndefined();
    await Promise.resolve();
    expect(sink).toHaveBeenCalledWith(path, null);
  });
});
