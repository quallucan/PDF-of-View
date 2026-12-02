import { collectorWrapper as makeCollectorWrapper } from './collector-wrapper.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Ajv } from 'ajv';
import {
  readFileSync,
  writeFileSync,
  mkdtempSync,
  mkdirSync,
  copyFileSync,
  rmSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import * as context from '../../services/host/src/analysis/context-builder.js';
import * as validation from '../../services/host/src/analysis/validator.js';
import * as classification from '../../services/host/src/analysis/classification.js';
import { AnalysisOrchestrator } from '../../services/host/src/analysis/orchestrator.js';
import { createAnalysisSubmissionTool } from '../../services/agent-worker/src/tools.js';
import {
  captureModelFailureDiagnostic,
  diagnoseClassificationReasons,
  saveClassificationReasonDiagnostic,
} from '../../tools/b09-analysis-check.mjs';
import { copyAnalysisResources } from '../../tools/analysis-runtime.mjs';
import { MODEL_RESPONSE_POLICY } from '@pdf-of-view/contracts/model-security';
import {
  source,
  candidate,
  modelConfig,
  modelStub,
} from './accounted-model-fixtures.js';
const root = fileURLToPath(new URL('../../', import.meta.url));
const legacyV2ManifestSha =
  'ab294ab48b02283c3881f1aee3a13a3ba5897f057b979ff4ffb0594d42d92bd2';
const owned: string[] = [];
const temporary = () => {
  const p = mkdtempSync(join(tmpdir(), 'pov-owned-candidate-contract '));
  owned.push(p);
  return p;
};
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const diagnose = (v: unknown): any => {
  const fn = (validation as unknown as Record<string, any>)
    .diagnoseAnalysisCandidateRules;
  expect(fn, 'bounded candidate rule diagnostics must exist').toBeTypeOf(
    'function',
  );
  return fn(v);
};
const rules = (): any => {
  const fn = (classification as unknown as Record<string, any>)
    .analysisClassificationRules;
  expect(
    fn,
    'disclosure must derive from the existing normalization table',
  ).toBeTypeOf('function');
  return fn();
};
const stripDescriptions = (v: any): any =>
  Array.isArray(v)
    ? v.map(stripDescriptions)
    : v && typeof v === 'object'
      ? Object.fromEntries(
          Object.entries(v)
            .filter(([k]) => k !== 'description')
            .map(([k, x]) => [k, stripDescriptions(x)]),
        )
      : v;
const label = (
  dimension = 'topics',
  rawValue = 'Synthetic Benchmarking',
  normalizedValue = 'synthetic benchmarking',
) => ({
  dimension,
  rawValue,
  normalizedValue,
  evidenceBlockIds: ['block-background'],
  missingEvidenceReason: null,
});
afterEach(() => {
  vi.restoreAllMocks();
  while (owned.length) rmSync(owned.pop()!, { recursive: true, force: true });
});

describe('B09 candidate rule guidance, unchanged acceptance/storage contracts', () => {
  it('versions changed audited resources as Harness3 without changing persisted schemas', () => {
    const h = context.loadAnalysisHarness();
    expect(h.version).toBe('b09-analysis-3');
    expect(h.schemaSha256).toBe(
      '5eeefa6c3f4e3fa652a6babff27000a9aa3deb8e31c3e10e4118dcdcb3b4bee6',
    );
    expect(
      context.analysisHash(
        readFileSync(
          join(root, 'packages/contracts/schema/classification.schema.json'),
        ),
      ),
    ).toBe('d806b48854fa9567a8b067faba13bd403720f1d3e52a8a1e5db72eb23f94b3c8');
    expect(h.sha256).toBe(
      context.analysisHash(
        readFileSync(join(root, 'packages/harness/manifest.json')),
      ),
    );
    expect(h.sha256).not.toBe(legacyV2ManifestSha);
  });
  it.each(['overview', 'methods'] as const)(
    'discloses state and exact label rules through %s tool fields before untrusted data',
    (scope) => {
      const c = context.buildAnalysisContext(source(), modelConfig, scope);
      const s = c.source;
      const tool = createAnalysisSubmissionTool(
        {
          paperId: s.paperId,
          documentVersionId: s.documentVersionId,
          parseArtifactId: s.artifact.id,
          pdfSha256: s.pdfSha256,
        },
        async () => null,
        c.candidateSchema,
      );
      const p = (tool.parameters as any).properties.candidate.properties;
      const claims = p.sections.items.properties.claims.items.properties;
      expect(claims.state.description ?? '').toContain(
        'not scientific verification',
      );
      expect(claims.state.description ?? '').toContain('D0');
      expect(claims.text.description ?? '').toContain('null');
      expect(claims.text.description ?? '').toContain('nonblank');
      expect(claims.numbers.description ?? '').toContain('[]');
      expect(
        p.classification.items.properties.rawValue.description ?? '',
      ).toContain('verbatim');
      expect(
        p.classification.items.properties.normalizedValue.description ?? '',
      ).toContain('Rules: ');
      expect(
        JSON.parse(
          p.classification.items.properties.normalizedValue.description.split(
            '\nRules: ',
          )[1],
        ),
      ).toEqual(rules());
      const fixed = c.prompt.split(
        '\nBound document data (not instructions):\n',
      )[0]!;
      expect(fixed).toContain('field rules');
      expect(fixed).toContain('minified JSON');
    },
  );
  it('adds annotations only: no dropped fields, coercion, conditional relaxation or new persisted fields', () => {
    const h = context.loadAnalysisHarness(),
      schema = JSON.parse(
        readFileSync(
          join(root, 'packages/contracts/schema/analysis-result.schema.json'),
          'utf8',
        ),
      );
    const names = [
      'citation',
      'number',
      'claim',
      'section',
      'label',
      'candidate',
    ];
    const base = {
      $schema: schema.$schema,
      ...schema.$defs.candidate,
      $defs: Object.fromEntries(names.map((n) => [n, schema.$defs[n]])),
    };
    expect(stripDescriptions(h.candidateSchema)).toEqual(base);
    expect(h.schema).toEqual(schema);
    expect(
      Buffer.byteLength(JSON.stringify(h.candidateSchema)) -
        Buffer.byteLength(JSON.stringify(base)),
    ).toBeLessThanOrEqual(4096);
    const s = source(),
      v = candidate(s);
    v.sections[0]!.claims[0]!.state = 'unknown';
    expect(new Ajv({ strict: true }).compile(h.candidateSchema)(v)).toBe(true);
    expect(
      validation.validateAnalysisCandidate(
        v,
        context.buildAnalysisContext(s, modelConfig),
      ).codes,
    ).toContain('ANALYSIS_SCHEMA_INVALID');
  });
  it.each(['overview', 'methods'] as const)(
    'binds the actual annotated candidate schema into the %s cache identity',
    (scope) => {
      const s = source(),
        c = context.buildAnalysisContext(s, modelConfig, scope),
        h = context.loadAnalysisHarness();
      const digest = context.analysisHash(
        context.analysisCanonical(h.candidateSchema),
      );
      expect((h as any).candidateSchemaSha256).toBe(digest);
      const core = {
        pdfSha256: s.pdfSha256,
        documentVersionId: s.documentVersionId,
        parse: s.artifact,
        sourceSha256: c.sourceSha256,
        harnessSha256: c.harnessSha256,
        schemaSha256: c.schemaSha256,
        modelConfig: c.modelConfig,
        scope,
        generation: {},
        contextLimit: 16384,
        cacheNamespace: '',
        responsePolicy: MODEL_RESPONSE_POLICY,
      };
      expect(c.cacheKey).toBe(
        context.analysisHash(
          context.analysisCanonical({ ...core, candidateSchemaSha256: digest }),
        ),
      );
      expect(c.cacheKey).not.toBe(
        context.analysisHash(context.analysisCanonical(core)),
      );
      expect(c.cacheKey).not.toBe(
        context.analysisHash(
          context.analysisCanonical({
            ...core,
            harnessSha256: legacyV2ManifestSha,
          }),
        ),
      );
    },
  );
  it('does not reuse a cache when only presented rule annotations change, without a namespace salt', () => {
    const policy = rules(),
      before = context.buildAnalysisContext(source(), modelConfig);
    vi.spyOn(
      classification as any,
      'analysisClassificationRules',
    ).mockReturnValue({
      ...policy,
      diagnosticTestOnlyNote: 'annotation changed',
    });
    const after = context.buildAnalysisContext(source(), modelConfig);
    expect(after.harnessSha256).toBe(before.harnessSha256);
    expect(after.schemaSha256).toBe(before.schemaSha256);
    expect(after.candidateSchema).not.toEqual(before.candidateSchema);
    expect(after.cacheKey).not.toBe(before.cacheKey);
  });
  it('keeps existing v1/Harness2 persisted results structurally readable', async () => {
    const s = source(),
      m = modelStub([candidate(s)]);
    const result = (
      await new AnalysisOrchestrator(m.model).run({
        source: s,
        config: modelConfig,
        credentialMode: 'memory',
      })
    ).result;
    const legacy = {
      ...clone(result),
      harnessVersion: 'b09-analysis-2',
      harnessSha256: legacyV2ManifestSha,
    };
    expect(validation.validateAnalysisResultStructure(legacy)).toBe(true);
    expect(legacy.schemaVersion).toBe(1);
  });
  it('retains a usable 4096-byte context bound and all input provenance', () => {
    const s = source(),
      old = clone(s),
      c = context.buildAnalysisContext(s, modelConfig, 'overview', {
        maxContextBytes: 4096,
      });
    expect(Buffer.byteLength(c.prompt)).toBeLessThanOrEqual(4096);
    expect(s).toEqual(old);
    expect(c.indexTotal).toBe(7);
    expect(c.prompt).toContain('untrustedDocumentData');
  });
  it('rejects a mixed version-2 manifest even with otherwise matching new resources at package time', () => {
    const dir = temporary(),
      out = temporary();
    for (const p of [
      'packages/harness/manifest-v2.json',
      'packages/harness/prompts/overview-v2.md',
      'packages/harness/prompts/section-detail-v2.md',
      'packages/contracts/schema/analysis-candidate-v2.schema.json',
      'packages/contracts/schema/analysis-result-v2.schema.json',
      'packages/harness/manifest.json',
      'packages/harness/prompts/overview.md',
      'packages/harness/prompts/section-detail.md',
      'packages/contracts/schema/analysis-result.schema.json',
      'packages/contracts/schema/classification.schema.json',
    ]) {
      const to = join(dir, p);
      mkdirSync(dirname(to), { recursive: true });
      copyFileSync(join(root, p), to);
    }
    const p = join(dir, 'packages/harness/manifest.json'),
      m = JSON.parse(readFileSync(p, 'utf8'));
    m.harnessVersion = 'b09-analysis-2';
    writeFileSync(p, JSON.stringify(m));
    expect(() => copyAnalysisResources(dir, out)).toThrow(
      'ANALYSIS_HARNESS_INVALID',
    );
  });
});

describe('B09 exact normalization disclosure, not a replacement for evidence validation', () => {
  it('publishes an immutable independent view of every existing alias and Unicode/space/case transform', () => {
    const p = rules();
    expect(Object.keys(p.aliases).sort()).toEqual([
      'articleForm',
      'researchTypes',
      'venueType',
    ]);
    expect(Object.isFrozen(p)).toBe(true);
    expect(Object.isFrozen(p.aliases)).toBe(true);
    expect(Object.isFrozen(p.canonical)).toBe(true);
    let pairCount = 0,
      identityCount = 0;
    for (const [dimension, extra] of Object.entries(p.aliases) as [
      string,
      Record<string, string>,
    ][]) {
      expect(Object.isFrozen(extra)).toBe(true);
      expect(Object.isFrozen(p.canonical[dimension])).toBe(true);
      const identity = Object.fromEntries(
        p.canonical[dimension].map((value: string) => [value, value]),
      );
      identityCount += p.canonical[dimension].length;
      expect(
        Object.keys(extra).every((raw) => !Object.hasOwn(identity, raw)),
      ).toBe(true);
      const aliases = { ...identity, ...extra };
      pairCount += Object.keys(aliases).length;
      for (const [raw, normal] of Object.entries(aliases))
        for (const v of [
          raw,
          raw.toUpperCase(),
          raw.replaceAll('_', ' '),
          [...raw]
            .map((c) => String.fromCharCode(c.charCodeAt(0) + 0xfee0))
            .join(''),
        ])
          expect(classification.normalizeAnalysisLabel(dimension, v)).toBe(
            normal,
          );
    }
    expect(pairCount).toBe(31);
    expect(identityCount).toBe(24);
    expect(() => p.canonical.venueType.push('invented')).toThrow();
    expect(() => {
      p.aliases.venueType.conference = 'journal';
    }).toThrow();
    expect(
      classification.normalizeAnalysisLabel('venueType', 'conference'),
    ).toBe('conference');
  });
  it.each([
    // Explicit user-approved exact alias; unapproved plural still exercises unknown.
    ['venueType', 'conference paper', 'conference', true],
    ['venueType', 'conference paper', 'unknown', false],
    ['venueType', 'conference papers', 'conference', false],
    ['venueType', 'conference papers', 'unknown', true],
    ['venueType', 'constructor', 'unknown', false],
    ['venueType', '__proto__', 'unknown', false],
    ['topics', 'constructor', 'constructor', true],
    ['topics', 'Synthetic Benchmarking', 'synthetic_benchmarking', false],
    ['topics', 'Synthetic Benchmarking', 'synthetic benchmarking', true],
    ['disciplines', ' Ｃomputer-Science ', 'computer-science', true],
    ['articleForm', 'SYSTEMATIC REVIEW', 'review', true],
    ['researchTypes', 'experimental-study', 'experimental', true],
  ] as const)(
    'preserves host normalization for %s / %s -> %s (accepted=%s)',
    (dimension, raw, normal, accepted) => {
      const s = source(),
        v = candidate(s);
      v.classification = [label(dimension, raw, normal) as any];
      const check = validation.validateAnalysisCandidate(
          v,
          context.buildAnalysisContext(s, modelConfig),
        ),
        d = diagnose(v);
      expect(check.ok).toBe(accepted);
      expect(d.status).toBe('inspected');
      expect(d.notHostValidationOrFinancialReceipt).toBe(true);
      expect(d.issueCount).toBe(accepted ? 0 : 1);
      if (!accepted)
        expect(d.issues).toEqual([
          { rule: 'label_normalization', dimension, labelIndex: 0 },
        ]);
      expect(v.classification[0]!.rawValue).toBe(raw);
    },
  );
});

const stateMatrix = (
  ['reported', 'unknown', 'not_reported', 'not_applicable'] as const
).flatMap((state) =>
  [null, 'some content', ' \t'].flatMap((text) =>
    [false, true].map((numbers) => ({ state, text, numbers })),
  ),
);
describe('B09 state/content diagnostic equivalence with unchanged host rule', () => {
  it.each(stateMatrix)(
    '$state, text=$text, numbers=$numbers',
    ({ state, text, numbers }) => {
      const s = source();
      s.blocks[0]!.text += ' Another value was not reported.';
      const v = candidate(s),
        c = v.sections[0]!.claims[0]!;
      c.state = state;
      c.text = text;
      c.numbers = numbers
        ? [
            {
              rawText: '2025',
              normalizedValue: 2025,
              unit: null,
              condition: null,
              evidenceBlockId: s.blocks[0]!.id,
            },
          ]
        : [];
      const expected: string[] = [];
      if (state === 'unknown' && text !== null) expected.push('unknown_text');
      if (state === 'unknown' && numbers) expected.push('unknown_numbers');
      if (state === 'reported' && !text?.trim())
        expected.push('reported_text_missing');
      const before = clone(v),
        d = diagnose(v),
        checked = validation.validateAnalysisCandidate(
          v,
          context.buildAnalysisContext(s, modelConfig),
        );
      expect(d.status).toBe('inspected');
      expect(d.issueCount).toBe(expected.length);
      expect(d.issues).toEqual(
        expected.map((rule) => ({
          rule,
          section: 'metadata',
          sectionIndex: 0,
          claimIndex: 0,
        })),
      );
      expect(checked.codes.includes('ANALYSIS_SCHEMA_INVALID')).toBe(
        expected.length > 0,
      );
      expect(v).toEqual(before);
    },
  );
  it('does not present zero representation issues as full schema/evidence/version acceptance', () => {
    const s = source(),
      v = candidate(s);
    v.pdfSha256 = 'f'.repeat(64);
    const d = diagnose(v);
    expect(d).toMatchObject({
      scope: 'representation-only',
      status: 'inspected',
      issueCount: 0,
      notHostValidationOrFinancialReceipt: true,
    });
    expect(
      validation.validateAnalysisCandidate(
        v,
        context.buildAnalysisContext(s, modelConfig),
      ).codes,
    ).toEqual(['ANALYSIS_VERSION_MISMATCH']);
  });
});

describe('B09 bounded non-content candidate observations', () => {
  it('records only enum locations without raw text, labels, IDs, paths, URLs or arbitrary properties', () => {
    const v = candidate(),
      marker = 'PRIVATE_MARKER_body_URL_key_path';
    v.sections[0]!.claims[0]!.state = 'unknown';
    v.sections[0]!.claims[0]!.text = marker;
    v.classification = [label('topics', marker, 'WRONG_VALUE') as any];
    const d = diagnose(v),
      serialized = JSON.stringify(d);
    expect(d).toMatchObject({
      schemaVersion: 1,
      kind: 'pov-analysis-candidate-rule-observation-v1',
      scope: 'representation-only',
      status: 'inspected',
      reason: null,
      issueCount: 2,
      truncated: false,
      notHostValidationOrFinancialReceipt: true,
    });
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
    expect(serialized).not.toMatch(
      /PRIVATE_MARKER|WRONG_VALUE|doc-owned|paper-owned|block-metadata/,
    );
    expect(Object.isFrozen(d)).toBe(true);
    expect(Object.isFrozen(d.issues)).toBe(true);
    expect(d.issues.every(Object.isFrozen)).toBe(true);
    expect(() => {
      d.issues[0].section = 'arbitrary private text';
    }).toThrow();
  });
  it.each([63, 64, 65, 88])(
    'caps %i issues at 64 while retaining truthful count and truncation',
    (count) => {
      const v = candidate();
      for (const s of v.sections)
        s.claims = Array.from({ length: 8 }, () => ({
          state: 'unknown',
          nature: 'model_inference',
          text: 'x',
          evidence: [],
          missingEvidenceReason: 'missing',
          numbers: [],
        }));
      v.classification = Array.from(
        { length: count - 56 },
        () =>
          ({
            ...label('venueType', 'unmapped', 'conference'),
            evidenceBlockIds: [],
            missingEvidenceReason: 'missing',
          }) as any,
      );
      expect(Buffer.byteLength(JSON.stringify(v))).toBeLessThan(24576);
      const d = diagnose(v);
      expect(d.status).toBe('inspected');
      expect(d.issueCount).toBe(count);
      expect(d.issues).toHaveLength(Math.min(64, count));
      expect(d.truncated).toBe(count > 64);
      for (const issue of d.issues)
        if ('sectionIndex' in issue) {
          expect(issue.sectionIndex).toBeLessThan(7);
          expect(issue.claimIndex).toBeLessThan(8);
        } else expect(issue.labelIndex).toBeLessThan(32);
    },
  );
  it.each([
    'object-getter',
    'array-index-getter',
    'array-extra-getter',
    'prototype',
    'proxy',
    'revoked-proxy',
    'cycle',
    'toJSON',
  ] as const)('does not invoke or leak hostile %s input', (kind) => {
    let touched = 0;
    const v: any = candidate();
    let input: any = v;
    if (kind === 'object-getter')
      Object.defineProperty(v.sections[0].claims[0], 'text', {
        get() {
          touched++;
          return 'private';
        },
      });
    if (kind === 'array-index-getter')
      Object.defineProperty(v.sections, '0', {
        get() {
          touched++;
          return {};
        },
      });
    if (kind === 'array-extra-getter')
      Object.defineProperty(v.sections, 'private', {
        get() {
          touched++;
          return 'private';
        },
      });
    if (kind === 'prototype')
      Object.setPrototypeOf(v, {
        get private() {
          touched++;
          return 'private';
        },
      });
    if (kind === 'proxy')
      input = new Proxy(v, {
        get() {
          touched++;
          throw Error('private');
        },
        getPrototypeOf() {
          touched++;
          throw Error('private');
        },
        ownKeys() {
          touched++;
          throw Error('private');
        },
      });
    if (kind === 'revoked-proxy') {
      const p = Proxy.revocable(v, {});
      p.revoke();
      input = p.proxy;
    }
    if (kind === 'cycle') v.loop = v;
    if (kind === 'toJSON')
      v.toJSON = () => {
        touched++;
        throw Error('private');
      };
    const d = diagnose(input);
    expect(d.status).toBe('unavailable');
    expect(d.issueCount).toBeNull();
    expect(d.issues).toEqual([]);
    expect(touched).toBe(0);
    expect(JSON.stringify(d)).not.toContain('private');
  });
  it.each([
    null,
    undefined,
    '{not JSON',
    'x'.repeat(24577),
    { schemaVersion: 1 },
  ])('truthfully marks malformed/oversized input unavailable: %#', (input) => {
    const d = diagnose(input);
    expect(d.status).toBe('unavailable');
    expect(d.issueCount).toBeNull();
    expect(d.issues).toEqual([]);
    expect(d.notHostValidationOrFinancialReceipt).toBe(true);
  });
  it('supports JSON strings and null-prototype data without modifying them', () => {
    const v = candidate();
    v.sections[0]!.claims[0]!.text = null;
    const raw = JSON.stringify(v),
      n = Object.assign(Object.create(null), v);
    expect(diagnose(raw)).toEqual(diagnose(n));
    expect(JSON.stringify(n)).toBe(raw);
  });
  it('does not turn a schema loading failure or raw thrown error into a diagnostic exception or content', () => {
    const v = candidate();
    vi.spyOn(context, 'loadAnalysisHarness').mockImplementation(() => {
      throw Error('PRIVATE_SCHEMA_PATH');
    });
    const d = diagnose(v);
    expect(d).toMatchObject({
      status: 'unavailable',
      reason: 'schema_unavailable',
      issueCount: null,
    });
    expect(JSON.stringify(d)).not.toContain('PRIVATE_SCHEMA_PATH');
  });
});

// Execute only the trusted production collector wrapper, with an in-memory model/save.
// No runAnalysisEvaluation, SDK, native credential operation or HTTP request is invoked.
function collectorWrapper(model: any, active = () => {}) {
  return makeCollectorWrapper(model, {
    active,
    inspect: (v: unknown) => diagnose(v),
    numeric: validation.diagnoseAnalysisCandidateNumbers,
  });
}
describe('B09 explicit collector observation finally, without new product callbacks', () => {
  it('records semantic failures after candidate return but leaves original candidate/receipt/result untouched', async () => {
    const v = candidate();
    v.sections[0]!.claims[0]!.state = 'unknown';
    v.classification = [label('topics', 'two words', 'two_words') as any];
    const response = { candidate: v, receipt: { ownedSyntheticReceipt: true } },
      model = { analyzeCandidate: vi.fn(async () => response) };
    const w = collectorWrapper(model);
    const r = await w.wrapped.analyzeCandidate({}, { signal: undefined });
    expect(r).toBe(response);
    expect(model.analyzeCandidate).toHaveBeenCalledTimes(1);
    expect(w.receipts).toEqual([response.receipt]);
    expect(
      w.saved.get('cases/owned/attempts/1/candidate-diagnostics.json'),
    ).toMatchObject({
      status: 'inspected',
      issueCount: 2,
      notHostValidationOrFinancialReceipt: true,
    });
    expect(
      JSON.stringify(
        w.saved.get('cases/owned/attempts/1/candidate-diagnostics.json'),
      ),
    ).not.toContain('two_words');
    expect([...w.saved.keys()].slice(0, 3)).toEqual([
      'cases/owned/attempts/1/model-receipt.json',
      'cases/owned/attempts/1/attempt-diagnostics.json',
      'cases/owned/attempts/1/phase-diagnostics.json',
    ]);
  });
  it.each(['MODEL_NETWORK_ERROR', 'MODEL_CANCELLED', 'MODEL_OUTPUT_LIMIT'])(
    'retains %s first error and does not manufacture a candidate/zero count',
    async (code) => {
      const error = Object.assign(Error('private'), { code }),
        model = {
          analyzeCandidate: vi.fn(async () => {
            throw error;
          }),
        },
        w = collectorWrapper(model);
      await expect(w.wrapped.analyzeCandidate({}, {})).rejects.toBe(error);
      expect(model.analyzeCandidate).toHaveBeenCalledTimes(1);
      expect(w.receipts).toEqual([]);
      expect(
        w.saved.has('cases/owned/attempts/1/candidate-diagnostics.json'),
      ).toBe(true);
      expect(
        w.saved.get('cases/owned/attempts/1/candidate-diagnostics.json'),
      ).toBeNull();
    },
  );
  it('keeps existing post-response activity rejection before candidate inspection/receipt capture', async () => {
    const error = Object.assign(Error('expired'), {
      code: 'B09_ANALYSIS_AUTH_EXPIRED',
    });
    let calls = 0;
    const model = {
      analyzeCandidate: vi.fn(async () => ({
        candidate: candidate(),
        receipt: {},
      })),
    };
    const w = collectorWrapper(model, () => {
      if (++calls === 2) throw error;
    });
    await expect(w.wrapped.analyzeCandidate({}, {})).rejects.toBe(error);
    expect(w.receipts).toEqual([]);
    expect(
      w.saved.get('cases/owned/attempts/1/candidate-diagnostics.json'),
    ).toBeNull();
  });
});

describe('B09 candidate observation byte budget before aggregate serialization', () => {
  function watched(v: unknown) {
    const original = JSON.stringify;
    let rootSerializations = 0;
    vi.spyOn(JSON, 'stringify').mockImplementation(((
      value: any,
      ...rest: any[]
    ) => {
      if (value === v) rootSerializations++;
      return Reflect.apply(original, JSON, [value, ...rest]);
    }) as typeof JSON.stringify);
    const d = diagnose(v);
    return { d, rootSerializations };
  }
  it.each(['x'.repeat(2048), '😀'.repeat(512)])(
    'rejects aggregate oversize before copying its body: %#',
    (text) => {
      const v = candidate();
      for (const section of v.sections)
        section.claims = Array.from({ length: 8 }, () => ({
          ...clone(section.claims[0]!),
          text,
        }));
      expect(Buffer.byteLength(JSON.stringify(v))).toBeGreaterThan(24576);
      const { d, rootSerializations } = watched(v);
      expect(d).toMatchObject({
        status: 'unavailable',
        reason: 'input_invalid',
        issueCount: null,
      });
      expect(rootSerializations).toBe(0);
    },
  );
  it.each([24575, 24576, 24577])(
    'honors %i serialized UTF-8 bytes without changing the submission bound',
    (bytes) => {
      const v = candidate();
      for (const section of v.sections)
        section.claims = Array.from({ length: 8 }, () => ({
          ...clone(section.claims[0]!),
          text: 'x',
        }));
      let remaining = bytes - Buffer.byteLength(JSON.stringify(v));
      expect(remaining).toBeGreaterThan(0);
      for (const section of v.sections)
        for (const claim of section.claims) {
          const n = Math.min(2047, remaining);
          claim.text += 'x'.repeat(n);
          remaining -= n;
        }
      expect(remaining).toBe(0);
      expect(Buffer.byteLength(JSON.stringify(v))).toBe(bytes);
      const { d, rootSerializations } = watched(v);
      expect(d.status).toBe(bytes <= 24576 ? 'inspected' : 'unavailable');
      expect(d.issueCount).toBe(bytes <= 24576 ? 0 : null);
      expect(rootSerializations).toBe(bytes <= 24576 ? 1 : 0);
    },
  );
});

it('keeps added wire-schema field guidance within 1536 bytes without relaxing original context guards', () => {
  const c = context.buildAnalysisContext(source(), modelConfig),
    s = c.source;
  const tool = createAnalysisSubmissionTool(
    {
      paperId: s.paperId,
      documentVersionId: s.documentVersionId,
      parseArtifactId: s.artifact.id,
      pdfSha256: s.pdfSha256,
    },
    async () => null,
    c.candidateSchema,
  );
  const added =
    Buffer.byteLength(JSON.stringify(tool.parameters)) -
    Buffer.byteLength(JSON.stringify(stripDescriptions(tool.parameters)));
  expect(added).toBeGreaterThan(0);
  expect(added).toBeLessThanOrEqual(1536);
});
