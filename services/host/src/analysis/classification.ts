// Copyright (c) 2026 quallucan
import {
  AnalysisError,
  type AnalysisLabel,
  type AnalysisSource,
} from './types.js';
import {
  analysisDimensions,
  normalizeAnalysisLabel,
  normalizeRawLabel,
} from '@pdf-of-view/contracts/analysis-contract';
export {
  analysisDimensions,
  analysisClassificationRules,
  normalizeAnalysisLabel,
} from '@pdf-of-view/contracts/analysis-contract';

const legacyAnalysisDimensions = new Map([
  ['publicationVenue', 'venueType'],
  ['articleForm', 'articleForm'],
  ['researchNature', 'researchTypes'],
]);
const legacyAnalysisTargets = new Set(legacyAnalysisDimensions.values());
// Distinct from inherited label provenance: these are the settings keys
// whose values the storage producer can use as analysis overrides.
const storedOverrideKeys = new Map([
  ['venueType', 'publicationVenue'],
  ['articleForm', 'articleForm'],
  ['researchTypes', 'researchNature'],
]);
export const LEGACY_SUBJECT_RETENTION_LIMIT = 1000;

/** Necessary source domain for a visible inherited candidate. Old subjects
 * are retained separately; an override changes display, not provenance. */
export function analysisCanInheritLegacyDimension(dimension: string): boolean {
  return legacyAnalysisTargets.has(dimension);
}

export function analysisCanApplyStoredOverride(dimension: string): boolean {
  return storedOverrideKeys.has(dimension);
}

export function normalizeFixtureInheritedLabel(
  dimension: string,
  rawValue: string,
): string {
  return normalizeRawLabel(dimension, rawValue).normalizedValue;
}

/** Each retained list is a projection of a single bibliography traversal.
 * Compare record IDs, not (record ID, source) pairs. Acyclic visible order
 * is necessary even if a list was capped or does not see every record. */
export function legacyRecordOrderIsPossible(
  lists: readonly (readonly string[])[],
): boolean {
  const incoming = new Map<string, number>();
  const successors = new Map<string, Set<string>>();
  for (const refs of lists) {
    let previous: string | undefined;
    for (const ref of refs) {
      if (ref === previous) continue;
      if (!incoming.has(ref)) incoming.set(ref, 0);
      if (previous !== undefined) {
        let next = successors.get(previous);
        if (!next) successors.set(previous, (next = new Set()));
        if (!next.has(ref)) {
          next.add(ref);
          incoming.set(ref, incoming.get(ref)! + 1);
        }
      }
      previous = ref;
    }
  }
  const ready = [...incoming.keys()].filter((id) => incoming.get(id) === 0);
  for (let i = 0; i < ready.length; i++) {
    for (const ref of successors.get(ready[i]!) ?? []) {
      const count = incoming.get(ref)! - 1;
      incoming.set(ref, count);
      if (count === 0) ready.push(ref);
    }
  }
  return ready.length === incoming.size;
}

// Both publication and historical snapshot checks use this grouping policy.
export function projectAnalysisClassificationDimension(
  list: ReadonlyArray<{
    source: string;
    sourceRef: string;
    normalizedValue: string;
  }>,
  override?: readonly string[],
) {
  const groups = new Map<string, Set<string>>();
  for (const c of list) {
    const k = c.source + ':' + c.sourceRef;
    if (!groups.has(k)) groups.set(k, new Set());
    groups.get(k)!.add(c.normalizedValue);
  }
  const choices = new Set(
    [...groups.values()].map((v) => JSON.stringify([...v].sort())),
  );
  return {
    values: override
      ? [...override]
      : [...new Set(list.map((c) => c.normalizedValue))].sort().slice(0, 1000),
    manual: override !== undefined,
    conflict: choices.size > 1,
    candidates: list.slice(0, 1000),
    truncated: list.length > 1000,
    candidateCount: list.length,
  };
}

export function reconcileAnalysisClassification(
  labels: AnalysisLabel[],
  source: Pick<AnalysisSource, 'labels' | 'overrides'>,
  runId: string,
  version: 1 | 2 = 1,
  fixtureW2 = false,
): any {
  const result: any = {
      unmappedLegacySubjects: [],
      legacySubjectsTruncated: false,
    },
    all: any = Object.fromEntries(analysisDimensions.map((d) => [d, []]));
  for (const label of labels) {
    if (
      !analysisDimensions.includes(label.dimension) ||
      (version === 2
        ? normalizeRawLabel(label.dimension, label.rawValue).normalizedValue
        : normalizeAnalysisLabel(label.dimension, label.rawValue)) !==
        label.normalizedValue
    )
      throw new AnalysisError('ANALYSIS_CLASSIFICATION_INVALID');
    all[label.dimension].push({
      rawValue: label.rawValue,
      normalizedValue: label.normalizedValue,
      source: 'model',
      sourceRef: runId,
      evidenceBlockIds: [...label.evidenceBlockIds],
      missingEvidenceReason: label.missingEvidenceReason,
      ...(version === 2
        ? {
            normalizationReason: (label as any).normalizationReason,
            provenance: (label as any).provenance,
          }
        : {}),
    });
  }
  for (const old of source.labels ?? []) {
    const target = legacyAnalysisDimensions.get(old.dimension),
      item = {
        rawValue: old.rawValue,
        normalizedValue: !target
          ? old.rawValue
          : fixtureW2
            ? normalizeFixtureInheritedLabel(target, old.rawValue)
            : normalizeAnalysisLabel(target, old.rawValue),
        source: old.source,
        sourceRef: old.recordId,
        evidenceBlockIds: [],
        missingEvidenceReason: null,
        ...(version === 2
          ? { normalizationReason: 'legacy', provenance: null }
          : {}),
      };
    if (target) all[target].push(item);
    else if (old.dimension === 'subject') {
      if (result.unmappedLegacySubjects.length < LEGACY_SUBJECT_RETENTION_LIMIT)
        result.unmappedLegacySubjects.push(item);
      else result.legacySubjectsTruncated = true;
    }
  }
  for (const d of analysisDimensions) {
    const storedKey = storedOverrideKeys.get(d);
    const override = fixtureW2
      ? storedKey === undefined
        ? undefined
        : source.overrides?.[storedKey]
      : (source.overrides?.[d] ?? source.overrides?.[storedKey ?? '']);
    result[d] = projectAnalysisClassificationDimension(all[d], override);
  }
  return result;
}
