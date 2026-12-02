import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  normalizeAnalysisLabel,
  analysisClassificationRules,
  reconcileAnalysisClassification,
} from '../../services/host/src/analysis/classification.js';
import {
  buildAnalysisContext,
  loadAnalysisHarness,
  analysisHash,
  analysisCanonical,
} from '../../services/host/src/analysis/context-builder.js';
import {
  validateAnalysisCandidate,
  validateAnalysisResultStructure,
  diagnoseAnalysisCandidateRules,
} from '../../services/host/src/analysis/validator.js';
import { AnalysisOrchestrator } from '../../services/host/src/analysis/orchestrator.js';
import { createAnalysisSubmissionTool } from '../../services/agent-worker/src/tools.js';
import { diagnoseClassificationReasons } from '../../tools/b09-classification-diagnostics.mjs';
import { compareAnalysisAnnotation } from '../../tools/b09-analysis-check.mjs';
import {
  source,
  candidate,
  modelConfig,
  modelStub,
} from './accounted-model-fixtures.js';
import type { AnalysisLabel } from '../../services/host/src/analysis/types.js';
// User2026-11-12 approved ONE exact alias, not arbitrary semantic normalization.
// These strings are public/synthetic controls, NOT recovery of any real raw label.
const previousRules = {
  normalize: ['NFKC', 'trim', 'lowercase'],
  canonical: {
    venueType: [
      'journal',
      'conference',
      'preprint',
      'book',
      'book_chapter',
      'thesis',
      'other',
      'unknown',
    ],
    articleForm: [
      'letter',
      'review',
      'research_article',
      'editorial',
      'short_communication',
      'protocol',
      'other',
      'unknown',
    ],
    researchTypes: [
      'experimental',
      'observational',
      'theoretical',
      'computational',
      'methodological',
      'review',
      'other',
      'unknown',
    ],
  },
  aliases: {
    venueType: {
      proceedings: 'conference',
    },
    articleForm: {
      systematic_review: 'review',
      journal_article: 'research_article',
      article: 'research_article',
    },
    researchTypes: {
      experiment: 'experimental',
      experimental_study: 'experimental',
    },
  },
  lookup: '[ -]+ -> _; canonical/alias, else unknown',
  invalidLookup: ['constructor', '__proto__'],
  freeText: {
    dimensions: ['disciplines', 'topics'],
    rule: 'preprocess only; keep internal spaces/hyphens; nonempty',
  },
};
const previousDescriptions = {
  state:
    'reported:paper-stated, not scientific verification. Metadata gaps do not negate facts. D0:declaration,not URL test. not_reported:absence excerpt.',
  text: 'unknown:null; reported:nonblank; exact quotes.',
  numbers:
    'unknown:[]; keep all. rawText:full numeric span; normalizedValue:null or equal rawText value, digits syntax ^[+\\-−]?\\d+(?:\\.\\d+)?(?:[eE][+\\-]?\\d+)?$. one quote same-block supports rawText,whole unit,exact condition; absent unit/condition:null.',
};
const previousSchemaSha =
  '8ba2a10a1f99c768663f061bd66d84820f72b793adc288b964b27e37000d2fe7';
const previousCacheKey =
  '6ae4b5fc964b913e355debe29e5b0402b703e1061c88361a892afc7ad882987b';
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));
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
const dependencies = {
  inspect: diagnoseAnalysisCandidateRules,
  normalize: normalizeAnalysisLabel,
  rules: analysisClassificationRules,
};
const label = (
  raw: string,
  normal = 'conference',
  dimension: AnalysisLabel['dimension'] = 'venueType',
): AnalysisLabel => ({
  dimension,
  rawValue: raw,
  normalizedValue: normal,
  evidenceBlockIds: ['block-background'],
  missingEvidenceReason: null,
});
const sample = (raw: string, normal = 'conference') => {
  const s = source(),
    v = candidate(s);
  v.classification = [label(raw, normal)];
  return { s, v, ctx: buildAnalysisContext(s, modelConfig) };
};
function previousSchema() {
  const schema: any = clone(loadAnalysisHarness().candidateSchema);
  for (const [k, text] of Object.entries(previousDescriptions))
    schema.$defs.claim.properties[k].description = text;
  schema.$defs.label.properties.rawValue.description = 'verbatim';
  schema.$defs.label.properties.normalizedValue.description =
    'No guessed aliases.\nRules: ' + JSON.stringify(previousRules);
  return schema;
}
const oldPairs = Object.entries(previousRules.canonical).flatMap(
  ([dimension, values]) =>
    Object.entries({
      ...Object.fromEntries(values.map((v) => [v, v])),
      ...(previousRules.aliases as Record<string, Record<string, string>>)[
        dimension
      ],
    }).map(([raw, normal]) => ({ dimension, raw, normal })),
);
describe('B09 approved exact conference-paper venue alias, not unknown-label inference', () => {
  it.each(oldPairs)(
    'retains prior mapping $dimension / $raw -> $normal',
    ({ dimension, raw, normal }) => {
      for (const value of [raw, raw.toUpperCase(), raw.replaceAll('_', ' ')])
        expect(normalizeAnalysisLabel(dimension, value)).toBe(normal);
    },
  );
  it('adds exactly one shared disclosed mapping and keeps all other rule semantics', () => {
    expect(oldPairs).toHaveLength(30);
    const rules: any = analysisClassificationRules();
    expect(rules.aliases.venueType.conference_paper).toBe('conference');
    const without = clone(rules);
    delete without.aliases.venueType.conference_paper;
    expect(without).toEqual(previousRules);
    expect(Object.isFrozen(rules.aliases.venueType)).toBe(true);
  });
  it.each([
    'conference paper',
    'Conference Paper',
    'CONFERENCE PAPER',
    'conference-paper',
    'conference_paper',
    '  conference -- paper  ',
    'Ｃｏｎｆｅｒｅｎｃｅ　Ｐａｐｅｒ',
    'conference\u00a0paper',
    'conference\u202fpaper',
  ])('accepts existing preprocessing of approved exact key: %s', (raw) => {
    const { v, ctx } = sample(raw),
      before = clone(v);
    expect(normalizeAnalysisLabel('venueType', raw)).toBe('conference');
    expect(validateAnalysisCandidate(v, ctx).ok).toBe(true);
    expect(diagnoseAnalysisCandidateRules(v)).toMatchObject({
      status: 'inspected',
      issueCount: 0,
    });
    expect(diagnoseClassificationReasons(v, dependencies)).toMatchObject({
      status: 'inspected',
      issueCount: 0,
      truncated: false,
    });
    expect(v).toEqual(before);
  });
  it.each([
    'conference papers',
    'conference proceedings',
    'conference paper review',
    'not a conference paper',
    'conference.paper',
    'conference\tpaper',
    'conference\npaper',
    'conference—paper',
    'conference–paper',
    'fixture_venue_00',
    '会议论文',
    'ConferencePaper',
  ])('leaves other phrases unknown without fuzzy matching: %s', (raw) => {
    expect(normalizeAnalysisLabel('venueType', raw)).toBe('unknown');
    const invalid = sample(raw);
    expect(validateAnalysisCandidate(invalid.v, invalid.ctx).codes).toContain(
      'ANALYSIS_CLASSIFICATION_INVALID',
    );
    const explicit = sample(raw, 'unknown');
    expect(validateAnalysisCandidate(explicit.v, explicit.ctx).ok).toBe(true);
  });
  it.each([
    ['journal', 'conference'],
    ['conference paper', 'unknown'],
    ['conference paper', 'journal'],
    ['conference', 'CONFERENCE'],
    ['constructor', 'unknown'],
    ['__proto__', 'unknown'],
  ])('keeps known mismatch/prototype rejection: %s -> %s', (raw, normal) => {
    const { v, ctx } = sample(raw!, normal!);
    expect(validateAnalysisCandidate(v, ctx).codes).toContain(
      'ANALYSIS_CLASSIFICATION_INVALID',
    );
  });
  it.each([
    ['articleForm', 'Conference Paper', 'unknown'],
    ['researchTypes', 'Conference Paper', 'unknown'],
    ['disciplines', 'Conference Paper', 'conference paper'],
    ['topics', 'Conference-Paper', 'conference-paper'],
  ])('does not change dimension %s', (dimension, raw, expected) =>
    expect(normalizeAnalysisLabel(dimension!, raw!)).toBe(expected),
  );
  it('diagnoses the new alias with the shared host lookup, without adding raw-string output', () => {
    const { v } = sample('Conference Paper', 'unknown'),
      r: any = diagnoseClassificationReasons(v, dependencies);
    expect(r).toMatchObject({
      status: 'inspected',
      issueCount: 1,
      truncated: false,
    });
    expect(r.issues).toEqual([
      {
        dimension: 'venueType',
        labelIndex: 0,
        rawLookupKind: 'alias',
        expectedCanonical: 'conference',
        providedCanonical: 'unknown',
        providedKind: 'other_canonical',
        rawCodeUnits: 16,
        rawBytes: 16,
        normalizedCodeUnits: 7,
        normalizedBytes: 7,
      },
    ]);
    expect(JSON.stringify(r)).not.toContain('Conference Paper');
    expect(Buffer.byteLength(JSON.stringify(r))).toBeLessThanOrEqual(4096);
  });
  it('retains raw/provenance/conflicts and manual choice without modifying source', () => {
    const s = source();
    s.labels = [
      {
        dimension: 'publicationVenue',
        rawValue: 'journal',
        source: 'crossref',
        recordId: 'owned-publisher',
      },
    ];
    s.overrides = { venueType: ['manual venue'] };
    const before = clone(s);
    const r = reconcileAnalysisClassification(
      [label('Conference Paper')],
      s,
      'owned-run',
    );
    expect(r.venueType).toMatchObject({
      values: ['manual venue'],
      manual: true,
      conflict: true,
      candidateCount: 2,
    });
    expect(r.venueType.candidates[0]).toMatchObject({
      rawValue: 'Conference Paper',
      normalizedValue: 'conference',
      source: 'model',
      sourceRef: 'owned-run',
      evidenceBlockIds: ['block-background'],
    });
    expect(r.venueType.candidates[1]).toMatchObject({
      rawValue: 'journal',
      normalizedValue: 'journal',
      source: 'crossref',
    });
    expect(s).toEqual(before);
  });
  it('never makes the new alias bypass document-bound evidence validation', () => {
    const { v, ctx } = sample('conference paper');
    v.classification[0]!.evidenceBlockIds = ['block-from-another-document'];
    const checked = validateAnalysisCandidate(v, ctx);
    expect(checked.ok).toBe(false);
    expect(checked.codes).toContain('ANALYSIS_EVIDENCE_UNKNOWN');
  });
});
describe('B09 alias guidance is lossless inside original1536 wire bytes and real schema cache identity', () => {
  it.each(['overview', 'methods'] as const)(
    'retains every state/numeric/raw/free-text rule in %s',
    (scope) => {
      const c = buildAnalysisContext(source(), modelConfig, scope),
        s = c.source,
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
      const fields = (tool.parameters as any).properties.candidate.properties,
        claim = fields.sections.items.properties.claims.items.properties,
        label = fields.classification.items.properties;
      for (const term of [
        'reported:paper-stated',
        'not scientific verification',
        'D0:declaration,not URL test',
        'not_reported:absence excerpt',
      ])
        expect(claim.state.description).toContain(term);
      expect(claim.state.description).toMatch(
        /Metadata gaps do not negate facts|Missing metadata≠no facts/,
      );
      for (const term of ['unknown:null', 'reported:nonblank', 'exact quotes'])
        expect(claim.text.description).toContain(term);
      for (const term of [
        'unknown:[]',
        'keep all',
        'rawText:full numeric span',
        'normalizedValue:null',
        'digits',
        'one quote',
        'same-block',
        'supports rawText,whole unit,exact condition',
      ])
        expect(claim.numbers.description).toContain(term);
      expect(claim.numbers.description).toMatch(
        /(?:equal|=)rawText value|equal rawText value/,
      );
      expect(claim.numbers.description).toContain(
        /^[+\-−]?\d+(?:\.\d+)?(?:[eE][+\-]?\d+)?$/.source,
      );
      expect(claim.numbers.description).toMatch(
        /(?:absent|no) unit\/condition:null/,
      );
      expect(label.rawValue.description).toBe('verbatim');
      expect(
        label.normalizedValue.description.startsWith(
          'No guessed aliases.\nRules: ',
        ),
      ).toBe(true);
      const rules = JSON.parse(
        label.normalizedValue.description.split('\nRules: ')[1],
      );
      expect(rules).toEqual(analysisClassificationRules());
      expect(rules.aliases.venueType.conference_paper).toBe('conference');
      expect(
        Buffer.byteLength(JSON.stringify(tool.parameters)) -
          Buffer.byteLength(JSON.stringify(strip(tool.parameters))),
      ).toBeLessThanOrEqual(1536);
      expect(strip(c.candidateSchema)).toEqual(strip(previousSchema()));
    },
  );
  it('changes the described schema and unsalted cache identity, preserving old schema/Harness', () => {
    const h = loadAnalysisHarness(),
      old = previousSchema(),
      c = buildAnalysisContext(source(), modelConfig);
    expect(
      analysisHash(
        readFileSync(fileURLToPath(new URL('./fixtures.ts', import.meta.url))),
      ),
    ).toBe('b56febea7d6b1c8ab53da21c8459f9447ce0222bf2a5330541eab61a8ec69dd3');
    expect(analysisHash(analysisCanonical(old))).toBe(previousSchemaSha);
    expect(h.candidateSchemaSha256).not.toBe(previousSchemaSha);
    expect(h.candidateSchemaSha256).toBe(
      analysisHash(analysisCanonical(h.candidateSchema)),
    );
    expect(c.cacheKey).not.toBe(previousCacheKey);
    expect(buildAnalysisContext(source(), modelConfig).cacheKey).toBe(
      c.cacheKey,
    );
    expect(h.version).toBe('b09-analysis-3');
    expect(h.schemaSha256).toBe(
      '5eeefa6c3f4e3fa652a6babff27000a9aa3deb8e31c3e10e4118dcdcb3b4bee6',
    );
    expect(strip(old)).toEqual(strip(h.candidateSchema));
  });
  it('accepts a public synthetic compound label in one attempt without changing the annotation', async () => {
    const file = fileURLToPath(
        new URL('../fixtures/analysis/annotations.json', import.meta.url),
      ),
      bytes = readFileSync(file),
      item = JSON.parse(bytes.toString()).cases.find(
        (c: any) => c.id === 'conference-review',
      );
    const s = source();
    s.blocks.forEach((b, i) => {
      b.text = item.paragraphs[i][1];
    });
    s.metadata.title = { value: item.title };
    s.labels = [
      {
        dimension: 'publicationVenue',
        rawValue: 'journal',
        source: 'synthetic-publisher-fixture',
        recordId: 'owned-publisher',
      },
    ];
    const v = candidate(s);
    v.sections.find((x) => x.kind === 'D1')!.claims[0]!.numbers = [
      {
        rawText: '2.0',
        normalizedValue: 2,
        unit: 's',
        condition: 'Condition R',
        evidenceBlockId: 'block-D1',
      },
    ];
    v.classification = [
      label('conference paper'),
      label('review', 'review', 'articleForm'),
      label('review', 'review', 'researchTypes'),
    ];
    const prior = clone(v),
      m = modelStub([v], s),
      out = await new AnalysisOrchestrator(m.model).run({
        source: s,
        config: modelConfig,
        credentialMode: 'memory',
        budget: {
          maxAttempts: 1,
          maxRequests: 8,
          maxOutputTokens: 2048,
          maxTotalTokens: 65536,
          maxToolCalls: 32,
          maxCostUsd: 0.1,
          timeoutMs: 45000,
        },
      });
    expect(m.calls).toHaveLength(1);
    expect(out.result.status).toBe('completed');
    expect(out.result.failureCodes).toEqual([]);
    expect(compareAnalysisAnnotation(out.result, item.expected)).toMatchObject({
      passed: true,
      scientificHumanReview: false,
    });
    expect(out.result.classification.venueType.conflict).toBe(true);
    expect(out.result.classification.venueType.candidates[0].rawValue).toBe(
      'conference paper',
    );
    expect(v).toEqual(prior);
    expect(readFileSync(file)).toEqual(bytes);
    const oldResult = clone(out.result);
    oldResult.cacheKey = previousCacheKey;
    oldResult.classification.venueType.values = ['journal', 'unknown'];
    oldResult.classification.venueType.candidates[0].normalizedValue =
      'unknown';
    expect(validateAnalysisResultStructure(oldResult)).toBe(true);
    expect(oldResult.classification.venueType.candidates[0].rawValue).toBe(
      'conference paper',
    );
  });
});
