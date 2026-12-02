import { Ajv } from 'ajv';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import type {
  Classification,
  ClassificationDimension,
  HistoryMetadata,
  HistoryCard,
  MetadataSource,
  ClassificationCandidatePage,
} from '@pdf-of-view/contracts/library-types';
import {
  assertBibliography,
  validId,
  validTime,
  type BibliographicRecord,
} from '../storage/contracts.js';
import { normalizeDoi } from '../import/doi.js';
import { fail } from '../storage/safety.js';
export const dimensions = [
  'publicationVenue',
  'articleForm',
  'researchNature',
  'subject',
] as const;
export const dateKinds = ['online', 'issue', 'preprint', 'other'] as const;
export type ClassificationOverrides = Partial<
  Record<ClassificationDimension, string[]>
>;
export type LibrarySettings = {
  paperId: string;
  favorite: boolean;
  deletedAt: string | null;
  classificationOverrides: ClassificationOverrides;
};
export const metadataFields = [
  'title',
  'authors',
  'publicationDates',
  'affiliations',
  'authorAffiliationLinks',
  'firstAffiliationId',
  'doi',
] as const;
export type MetadataField = (typeof metadataFields)[number];
export type MetadataRevision = {
  id: string;
  paperId: string;
  beforeRecordId: string | null;
  afterRecordId: string;
  beforeDoi: string | null;
  afterDoi: string | null;
  changedFields: MetadataField[];
  createdAt: string;
};
const require = createRequire(import.meta.url),
  ajv = new Ajv({ strict: true, ownProperties: true });
for (const name of ['paper', 'classification', 'history-card'])
  ajv.addSchema(
    JSON.parse(
      readFileSync(
        require.resolve('@pdf-of-view/contracts/schema/' + name),
        'utf8',
      ),
    ),
  );
const classificationCheck = ajv.getSchema(
  'https://pdf-of-view.invalid/schema/classification',
)!;
const settingsCheck = ajv.compile({
  $ref: 'https://pdf-of-view.invalid/schema/classification#/$defs/librarySettings',
});
const historyCheck = ajv.getSchema(
  'https://pdf-of-view.invalid/schema/history-card',
)!;
export function exactObject(
  input: unknown,
  allowed: readonly string[],
  code: string,
): Record<string, unknown> {
  if (
    !input ||
    typeof input !== 'object' ||
    Array.isArray(input) ||
    (Object.getPrototypeOf(input) !== Object.prototype &&
      Object.getPrototypeOf(input) !== null) ||
    Object.keys(input).some((k) => !allowed.includes(k))
  )
    return fail(code);
  return input as Record<string, unknown>;
}
export function defaultSettings(paperId: string): LibrarySettings {
  return {
    paperId,
    favorite: false,
    deletedAt: null,
    classificationOverrides: {},
  };
}
/** Shared semantic constraint after the override array's shape is checked. */
export function manualClassificationValuesAreNonBlank(
  values: readonly string[],
): boolean {
  return values.every((v) => v.trim().length > 0);
}

export function assertLibrarySettings(
  value: unknown,
): asserts value is LibrarySettings {
  if (!settingsCheck(value)) fail('INVALID_LIBRARY_SETTINGS');
  const v = value as LibrarySettings;
  if (
    (v.deletedAt !== null && !validTime(v.deletedAt)) ||
    Object.values(v.classificationOverrides).some(
      (a) => !Array.isArray(a) || !manualClassificationValuesAreNonBlank(a),
    )
  )
    fail('INVALID_LIBRARY_SETTINGS');
}
export function assertMetadataRevision(
  value: unknown,
): asserts value is MetadataRevision {
  const x = exactObject(
    value,
    [
      'id',
      'paperId',
      'beforeRecordId',
      'afterRecordId',
      'beforeDoi',
      'afterDoi',
      'changedFields',
      'createdAt',
    ],
    'INVALID_METADATA_REVISION',
  );
  if (
    !validId(x.id) ||
    !validId(x.paperId) ||
    (x.beforeRecordId !== null && !validId(x.beforeRecordId)) ||
    !validId(x.afterRecordId) ||
    !validTime(x.createdAt) ||
    !Array.isArray(x.changedFields) ||
    !x.changedFields.length ||
    x.changedFields.length > metadataFields.length ||
    new Set(x.changedFields).size !== x.changedFields.length ||
    x.changedFields.some(
      (k) =>
        typeof k !== 'string' || !metadataFields.includes(k as MetadataField),
    )
  )
    fail('INVALID_METADATA_REVISION');
  if (
    x.beforeDoi !== null &&
    (typeof x.beforeDoi !== 'string' || x.beforeDoi.length > 2048)
  )
    fail('INVALID_METADATA_REVISION');
  if (!(x.changedFields as string[]).includes('doi')) {
    if (x.afterDoi !== x.beforeDoi) fail('INVALID_METADATA_REVISION');
  } else {
    try {
      if (
        x.afterDoi !== null &&
        (typeof x.afterDoi !== 'string' ||
          normalizeDoi(x.afterDoi) !== x.afterDoi)
      )
        fail('INVALID_METADATA_REVISION');
    } catch {
      return fail('INVALID_METADATA_REVISION');
    }
  }
}
export function metadataView(
  record: BibliographicRecord | null,
): HistoryMetadata {
  if (record !== null) assertBibliography(record);
  const b = record === null ? null : structuredClone(record);
  const source = (key: string): MetadataSource | null =>
    (b?.fieldSources[key] as MetadataSource | undefined) ?? null;
  const title = b?.title?.trim() ? b.title : null;
  const date =
    dateKinds.flatMap(
      (kind) => b?.publicationDates.filter((d) => d.kind === kind) ?? [],
    )[0] ?? null;
  const first = b?.firstAffiliationId
    ? (b.affiliations.find((x) => x.id === b.firstAffiliationId) ?? null)
    : null;
  const authors = b?.authors ?? [];
  return {
    title: {
      value: title,
      state: title === null ? 'unknown' : 'known',
      source: source('title'),
    },
    authors: {
      values: authors,
      state: authors.length ? 'known' : 'unknown',
      source: source('authors'),
    },
    publicationDate: {
      value: date?.value ?? null,
      precision: date?.precision ?? null,
      kind: date?.kind ?? null,
      state: date === null ? 'unknown' : 'known',
      source: source('publicationDates'),
    },
    firstAffiliation: {
      value: first,
      state: first === null ? 'needs_confirmation' : 'known',
      source: source('firstAffiliationId') ?? source('affiliations'),
    },
  };
}
export const CLASSIFICATION_VALUE_LIMIT = 1000;
export const CLASSIFICATION_CANDIDATE_LIMIT = 200;
// At most one validated legacy record's groups are retained, plus fixed-size previews.
// Different (recordId, source) groups are candidate assertions; a multi-label set is not itself a conflict.
export function classificationView(
  records: Iterable<BibliographicRecord>,
  overrides: ClassificationOverrides = {},
): Classification {
  assertLibrarySettings({
    paperId: '00000000-0000-4000-8000-000000000000',
    favorite: false,
    deletedAt: null,
    classificationOverrides: overrides,
  });
  const result = { schemaVersion: 1 } as Classification;
  const states = Object.fromEntries(
    dimensions.map((d) => [
      d,
      {
        values: new Set<string>(),
        count: 0,
        overflow: false,
        reference: null as string | null,
        conflict: false,
        candidates: [] as { recordId: string; value: string; source: string }[],
      },
    ]),
  ) as Record<
    (typeof dimensions)[number],
    {
      values: Set<string>;
      count: number;
      overflow: boolean;
      reference: string | null;
      conflict: boolean;
      candidates: { recordId: string; value: string; source: string }[];
    }
  >;
  for (const record of records) {
    assertBibliography(record);
    const groups = new Map<string, Map<string, Set<string>>>();
    for (const label of record.rawLabels) {
      const dimension = label.dimension as (typeof dimensions)[number],
        state = states[dimension];
      state.count++;
      if (!state.values.has(label.value)) {
        if (state.values.size < CLASSIFICATION_VALUE_LIMIT)
          state.values.add(label.value);
        else state.overflow = true;
      }
      if (state.candidates.length < CLASSIFICATION_CANDIDATE_LIMIT)
        state.candidates.push({
          recordId: record.id,
          value: label.value,
          source: label.source,
        });
      let sources = groups.get(dimension);
      if (!sources) {
        sources = new Map();
        groups.set(dimension, sources);
      }
      let values = sources.get(label.source);
      if (!values) {
        values = new Set();
        sources.set(label.source, values);
      }
      values.add(label.value);
    }
    for (const [dimension, sources] of groups) {
      const state = states[dimension as (typeof dimensions)[number]];
      for (const values of sources.values()) {
        const fingerprint = createHash('sha256')
          .update(JSON.stringify([...values].sort()))
          .digest('hex');
        if (state.reference === null) state.reference = fingerprint;
        else if (state.reference !== fingerprint) state.conflict = true;
      }
    }
  }
  for (const dimension of dimensions) {
    const state = states[dimension];
    result[dimension] = {
      values: structuredClone(overrides[dimension] ?? [...state.values]),
      manual: Object.hasOwn(overrides, dimension),
      conflict: state.conflict,
      candidates: state.candidates,
      summary: {
        candidateCount: state.count,
        candidatesTruncated: state.count > CLASSIFICATION_CANDIDATE_LIMIT,
        sourceValueCount: state.overflow ? null : state.values.size,
        sourceValuesTruncated: state.overflow,
        valueLimit: CLASSIFICATION_VALUE_LIMIT,
        candidateLimit: CLASSIFICATION_CANDIDATE_LIMIT,
      },
    };
  }
  if (!classificationCheck(result)) fail('INVALID_CLASSIFICATION');
  return result;
}
const candidatePageCheck = ajv.compile({
  $ref: 'https://pdf-of-view.invalid/schema/classification#/$defs/candidatePage',
});
export function validateCandidatePage(
  value: unknown,
): value is ClassificationCandidatePage {
  return Boolean(candidatePageCheck(value));
}
export function validateHistoryCard(value: unknown): value is HistoryCard {
  if (!historyCheck(value)) return false;
  const v = value as HistoryCard;
  const d = v.publicationDate;
  if (d.value !== null) {
    if (d.precision === null || d.kind === null) return false;
    const length = { year: 4, month: 7, day: 10 }[d.precision],
      full =
        d.value +
        (d.precision === 'year'
          ? '-01-01'
          : d.precision === 'month'
            ? '-01'
            : '');
    if (d.value.length !== length || !validTime(full + 'T00:00:00.000Z'))
      return false;
  }
  return (
    validTime(v.importedAt) &&
    (v.lastOpenedAt === null || validTime(v.lastOpenedAt)) &&
    (v.deletedAt === null || validTime(v.deletedAt)) &&
    (v.title.state === 'known') === (v.title.value !== null) &&
    (v.authors.state === 'known') === v.authors.values.length > 0 &&
    (v.firstAffiliation.state === 'known') ===
      (v.firstAffiliation.value !== null) &&
    (v.publicationDate.state === 'known') ===
      (v.publicationDate.value !== null) &&
    (v.publicationDate.value !== null ||
      (v.publicationDate.precision === null && v.publicationDate.kind === null))
  );
}
