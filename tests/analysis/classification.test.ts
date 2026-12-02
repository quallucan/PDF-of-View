import { describe, it, expect } from 'vitest';
import { reconcileAnalysisClassification } from '../../services/host/src/analysis/classification.js';
import type { AnalysisLabel } from '../../services/host/src/analysis/types.js';
import { source } from './fixtures.js';
const label = (
  dimension: AnalysisLabel['dimension'],
  rawValue: string,
  normalizedValue = rawValue,
): AnalysisLabel => ({
  dimension,
  rawValue,
  normalizedValue,
  evidenceBlockIds: ['block-metadata'],
  missingEvidenceReason: null,
});
describe('B09 multidimensional classification raw normalized provenance and conflicts', () => {
  it('keeps a conference review across venue/form/research rather than a single type', () => {
    const r = reconcileAnalysisClassification(
      [
        label('venueType', 'Conference', 'conference'),
        label('articleForm', 'Review', 'review'),
        label('researchTypes', 'Review', 'review'),
      ],
      source(),
      'run-owned',
    );
    expect(r.venueType.values).toEqual(['conference']);
    expect(r.articleForm.values).toEqual(['review']);
    expect(r.researchTypes.values).toEqual(['review']);
    expect(r.venueType.candidates[0]).toMatchObject({
      rawValue: 'Conference',
      normalizedValue: 'conference',
      source: 'model',
      sourceRef: 'run-owned',
    });
  });
  it('keeps Letter form and experimental research independently', () => {
    const r = reconcileAnalysisClassification(
      [
        label('articleForm', 'Letter', 'letter'),
        label('researchTypes', 'Experimental', 'experimental'),
      ],
      source(),
      'run-owned',
    );
    expect(r.articleForm.values).toEqual(['letter']);
    expect(r.researchTypes.values).toEqual(['experimental']);
  });
  it('does not turn multidisciplinary labels into conflicts or merge subjects with topics', () => {
    const r = reconcileAnalysisClassification(
      [
        label('disciplines', 'Physics', 'physics'),
        label('disciplines', 'Biology', 'biology'),
        label('topics', 'Ion channels', 'ion channels'),
      ],
      source(),
      'run-owned',
    );
    expect(r.disciplines.values).toEqual(['biology', 'physics']);
    expect(r.disciplines.conflict).toBe(false);
    expect(r.topics.values).toEqual(['ion channels']);
  });
  it('preserves publisher/model disagreement and provenance', () => {
    const s = source();
    s.labels = [
      {
        dimension: 'publicationVenue',
        rawValue: 'journal',
        source: 'crossref',
        recordId: 'publisher',
      },
    ];
    const r = reconcileAnalysisClassification(
      [label('venueType', 'Conference', 'conference')],
      s,
      'run-owned',
    );
    expect(r.venueType.conflict).toBe(true);
    expect(r.venueType.candidates.map((x: any) => x.source)).toEqual(
      expect.arrayContaining(['model', 'crossref']),
    );
  });
  it('manual correction wins visibly without deleting source conflicts', () => {
    const s = source();
    s.overrides = { articleForm: ['manual form'] };
    const r = reconcileAnalysisClassification(
      [label('articleForm', 'Letter', 'letter')],
      s,
      'run-owned',
    );
    expect(r.articleForm.values).toEqual(['manual form']);
    expect(r.articleForm.manual).toBe(true);
    expect(r.articleForm.candidates).toHaveLength(1);
  });
  it('preserves legacy unsplit subject labels without guessing discipline versus topic', () => {
    const s = source();
    s.labels = [
      {
        dimension: 'subject',
        rawValue: 'Legacy mixed label',
        source: 'crossref',
        recordId: 'publisher',
      },
    ];
    const r = reconcileAnalysisClassification([], s, 'run-owned');
    expect(r.unmappedLegacySubjects).toHaveLength(1);
    expect(r.disciplines.values).toEqual([]);
    expect(r.topics.values).toEqual([]);
  });
});

it('B09 retains the reason for an explicitly unsupported model classification', () => {
  const r = reconcileAnalysisClassification(
    [
      {
        dimension: 'topics',
        rawValue: 'unknown topic',
        normalizedValue: 'unknown topic',
        evidenceBlockIds: [],
        missingEvidenceReason: 'not_found',
      },
    ],
    source(),
    'run-owned',
  );
  expect(r.topics.candidates[0].missingEvidenceReason).toBe('not_found');
});
