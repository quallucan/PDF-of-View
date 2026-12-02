import { Ajv } from 'ajv';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { objectReference } from './blob-store.js';
import { fail } from './safety.js';
export type Paper = {
  schemaVersion: 1;
  id: string;
  doi: string | null;
  normalizedTitle: string | null;
  tags: string[];
  readingState: 'unread' | 'reading' | 'read';
  importedAt: string;
  lastOpenedAt: string | null;
  selectedDocumentVersionId: string | null;
  bibliographicRecordId: string | null;
};
export type DocumentVersion = {
  schemaVersion: 1;
  id: string;
  paperId: string;
  pdfSha256: string;
  objectRef: string;
  byteLength: number;
  source: {
    kind: 'local' | 'doi' | 'url';
    uri: string | null;
    license: string | null;
  };
  manuscript: 'submitted' | 'accepted' | 'published' | 'preprint' | 'unknown';
  pageCount: number | null;
  extractability:
    'unknown' | 'extractable' | 'not_extractable' | 'partial' | 'failed';
  createdAt: string;
};
export type BibliographicRecord = {
  id: string;
  paperId: string;
  documentVersionId: string | null;
  title: string | null;
  authors: { id: string; name: string }[];
  publicationDates: {
    value: string;
    precision: 'year' | 'month' | 'day';
    kind: 'online' | 'issue' | 'preprint' | 'other';
  }[];
  affiliations: { id: string; name: string }[];
  authorAffiliationLinks: { authorId: string; affiliationId: string }[];
  firstAffiliationId: string | null;
  rawLabels: { dimension: string; value: string; source: string }[];
  fieldSources: Record<string, unknown>;
  manualRevision: boolean;
};
export type UserNote = {
  id: string;
  paperId: string;
  text: string;
  createdAt: string;
};
export type Job = {
  id: string;
  paperId: string | null;
  status:
    | 'queued'
    | 'running'
    | 'completed'
    | 'failed'
    | 'cancelled'
    | 'interrupted'
    | 'partial';
  idempotencyKey: string;
  checkpoint: unknown;
  cancelRequested: boolean;
  failureCode: string | null;
  retryCount: number;
};
const require = createRequire(import.meta.url),
  ajv = new Ajv({ strict: true, ownProperties: true });
const paperSchema = JSON.parse(
  readFileSync(require.resolve('@pdf-of-view/contracts/schema/paper'), 'utf8'),
);
const documentSchema = JSON.parse(
  readFileSync(
    require.resolve('@pdf-of-view/contracts/schema/document-version'),
    'utf8',
  ),
);
const paperCheck = ajv.compile(paperSchema),
  versionCheck = ajv.compile(documentSchema);
const bibliographyCheck = ajv.compile({
  $ref: 'https://pdf-of-view.invalid/schema/paper#/$defs/bibliographicRecord',
});
export const validId = (v: unknown): v is string =>
  typeof v === 'string' &&
  /^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(
    v,
  );
export const validTime = (v: unknown): v is string =>
  typeof v === 'string' &&
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v) &&
  Number.isFinite(Date.parse(v)) &&
  new Date(v).toISOString() === v;
export function validatePaper(value: unknown): value is Paper {
  if (!paperCheck(value)) return false;
  const v = value as Paper;
  return (
    validTime(v.importedAt) &&
    (v.lastOpenedAt === null || validTime(v.lastOpenedAt))
  );
}
export function validateDocumentVersion(
  value: unknown,
): value is DocumentVersion {
  if (!versionCheck(value)) return false;
  const v = value as DocumentVersion;
  return (
    v.objectRef === objectReference(v.pdfSha256) &&
    validTime(v.createdAt) &&
    (v.source.kind !== 'local' || v.source.uri === null)
  );
}
export function assertBibliography(
  value: unknown,
): asserts value is BibliographicRecord {
  if (!bibliographyCheck(value)) fail('INVALID_BIBLIOGRAPHIC_RECORD');
  const v = value as BibliographicRecord;
  const authors = new Set(v.authors.map((x) => x.id)),
    units = new Set(v.affiliations.map((x) => x.id));
  if (
    authors.size !== v.authors.length ||
    units.size !== v.affiliations.length ||
    (v.firstAffiliationId !== null &&
      v.firstAffiliationId !== v.affiliations[0]?.id) ||
    v.authorAffiliationLinks.some(
      (x) => !authors.has(x.authorId) || !units.has(x.affiliationId),
    )
  )
    fail('INVALID_BIBLIOGRAPHIC_RECORD');
  for (const d of v.publicationDates) {
    const n = { year: 4, month: 7, day: 10 }[d.precision],
      full =
        d.value +
        (d.precision === 'year'
          ? '-01-01'
          : d.precision === 'month'
            ? '-01'
            : '');
    if (d.value.length !== n || !validTime(full + 'T00:00:00.000Z'))
      fail('INVALID_PUBLICATION_DATE');
  }
}
export function assertNote(v: UserNote): void {
  if (
    !v ||
    !validId(v.id) ||
    !validId(v.paperId) ||
    typeof v.text !== 'string' ||
    v.text.length > 1000000 ||
    !validTime(v.createdAt) ||
    Object.keys(v).some(
      (k) => !['id', 'paperId', 'text', 'createdAt'].includes(k),
    )
  )
    fail('INVALID_NOTE');
}
function portableJson(
  value: unknown,
  seen = new Set<object>(),
  depth = 0,
): boolean {
  if (depth > 32) return false;
  if (value === null || typeof value === 'boolean') return true;
  if (typeof value === 'string')
    return !/^(?:[a-z]:|[\\/]|file:)/i.test(value) && !/[\x00]/.test(value);
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value !== 'object' || seen.has(value)) return false;
  if (
    !Array.isArray(value) &&
    Object.getPrototypeOf(value) !== Object.prototype &&
    Object.getPrototypeOf(value) !== null
  )
    return false;
  seen.add(value);
  const ok = (Array.isArray(value) ? value : Object.values(value)).every((x) =>
    portableJson(x, seen, depth + 1),
  );
  seen.delete(value);
  return ok;
}
export function assertJob(v: Job): void {
  if (
    !v ||
    !validId(v.id) ||
    (v.paperId !== null && !validId(v.paperId)) ||
    ![
      'queued',
      'running',
      'completed',
      'failed',
      'cancelled',
      'interrupted',
      'partial',
    ].includes(v.status) ||
    typeof v.idempotencyKey !== 'string' ||
    !/^[A-Za-z0-9._:-]{1,128}$/.test(v.idempotencyKey) ||
    typeof v.cancelRequested !== 'boolean' ||
    !Number.isSafeInteger(v.retryCount) ||
    v.retryCount < 0 ||
    (v.failureCode !== null &&
      (typeof v.failureCode !== 'string' ||
        !/^[A-Z0-9_]{1,128}$/.test(v.failureCode))) ||
    Object.keys(v).some(
      (k) =>
        ![
          'id',
          'paperId',
          'status',
          'idempotencyKey',
          'checkpoint',
          'cancelRequested',
          'failureCode',
          'retryCount',
        ].includes(k),
    )
  )
    fail('INVALID_JOB');
  if (Object.keys(v).length !== 8 || !portableJson(v.checkpoint))
    fail('INVALID_JOB');
  let encoded: string;
  try {
    encoded = JSON.stringify(v);
  } catch {
    return fail('INVALID_JOB');
  }
  if (!encoded || encoded.length > 1000000) fail('INVALID_JOB');
}
