import { createHash } from 'node:crypto';
import type {
  HistoryCard,
  HistoryPage,
  HistorySort,
} from '@pdf-of-view/contracts/library-types';
import type { LibraryDatabase } from '../storage/database.js';
import { validId, type Paper } from '../storage/contracts.js';
import { fail } from '../storage/safety.js';
import {
  classificationView,
  dimensions,
  dateKinds,
  exactObject,
  metadataView,
  validateHistoryCard,
} from './metadata.js';
export const searchFold = (value: string) =>
  value.normalize('NFKC').toLowerCase();
export type HistoryContext = { libraryId: string; revision: number };
type NormalizedQuery = {
  pageSize: number;
  sort: HistorySort;
  search: string;
  tag: string | null;
  favorite: boolean | null;
  readingState: string | null;
  deleted: 'exclude' | 'only' | 'include';
};
type Cursor = {
  v: 1;
  libraryId: string;
  revision: number;
  queryHash: string;
  key: string;
  id: string;
};
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
function decodeCursor(
  text: string,
  ctx: HistoryContext,
  queryHash: string,
): Cursor {
  try {
    if (!text || text.length > 2048 || !/^[A-Za-z0-9_-]+$/.test(text))
      throw Error();
    const bytes = Buffer.from(text, 'base64url');
    if (bytes.toString('base64url') !== text) throw Error();
    const parsed = exactObject(
      JSON.parse(bytes.toString('utf8')),
      ['v', 'libraryId', 'revision', 'queryHash', 'key', 'id', 'checksum'],
      'INVALID_HISTORY_CURSOR',
    );
    const { v, libraryId, revision, queryHash: scope, key, id } = parsed;
    if (
      Object.keys(parsed).length !== 7 ||
      v !== 1 ||
      typeof libraryId !== 'string' ||
      typeof revision !== 'number' ||
      !Number.isSafeInteger(revision) ||
      revision < 0 ||
      typeof scope !== 'string' ||
      typeof key !== 'string' ||
      key.length > 24 ||
      !validId(id)
    )
      throw Error();
    const cursor = {
      v: 1 as const,
      libraryId,
      revision,
      queryHash: scope,
      key,
      id,
    };
    if (
      parsed.checksum !== sha(JSON.stringify(cursor)) ||
      libraryId !== ctx.libraryId ||
      scope !== queryHash
    )
      throw Error();
    if (revision !== ctx.revision) return fail('HISTORY_CHANGED');
    return cursor;
  } catch (e) {
    if (e instanceof Error && e.message === 'HISTORY_CHANGED') throw e;
    return fail('INVALID_HISTORY_CURSOR');
  }
}
export function encodeHistoryCursor(
  ctx: HistoryContext,
  queryHash: string,
  key: string,
  id: string,
): string {
  const value: Cursor = { v: 1, ...ctx, queryHash, key, id };
  return Buffer.from(
    JSON.stringify({ ...value, checksum: sha(JSON.stringify(value)) }),
    'utf8',
  ).toString('base64url');
}
export function prepareHistoryQuery(input: unknown, ctx: HistoryContext) {
  const v = exactObject(
    input,
    [
      'pageSize',
      'sort',
      'search',
      'tag',
      'favorite',
      'readingState',
      'deleted',
      'cursor',
    ],
    'INVALID_HISTORY_QUERY',
  );
  const pageSize = v.pageSize === undefined ? 50 : v.pageSize,
    sort = v.sort === undefined ? 'opened' : v.sort,
    deleted = v.deleted === undefined ? 'exclude' : v.deleted;
  if (
    !Number.isInteger(pageSize) ||
    typeof pageSize !== 'number' ||
    pageSize < 1 ||
    pageSize > 200 ||
    !['opened', 'published', 'imported'].includes(sort as string) ||
    !['exclude', 'only', 'include'].includes(deleted as string) ||
    (v.search !== undefined &&
      (typeof v.search !== 'string' || v.search.length > 256)) ||
    (v.tag !== undefined &&
      (typeof v.tag !== 'string' || !v.tag.trim() || v.tag.length > 256)) ||
    (v.favorite !== undefined && typeof v.favorite !== 'boolean') ||
    (v.readingState !== undefined &&
      !['unread', 'reading', 'read'].includes(v.readingState as string)) ||
    (v.cursor !== undefined && typeof v.cursor !== 'string')
  )
    return fail('INVALID_HISTORY_QUERY');
  const q: NormalizedQuery = {
    pageSize,
    sort: sort as HistorySort,
    deleted: deleted as NormalizedQuery['deleted'],
    search: searchFold((v.search as string | undefined)?.trim() ?? ''),
    tag: (v.tag as string | undefined)?.trim().normalize('NFC') ?? null,
    favorite: (v.favorite as boolean | undefined) ?? null,
    readingState: (v.readingState as string | undefined) ?? null,
  };
  const queryHash = sha(JSON.stringify(q)),
    cursor =
      v.cursor === undefined
        ? null
        : decodeCursor(v.cursor as string, ctx, queryHash);
  const where: string[] = [],
    params: (string | number)[] = [];
  if (q.deleted === 'exclude') where.push('s.deleted_at IS NULL');
  if (q.deleted === 'only') where.push('s.deleted_at IS NOT NULL');
  if (q.favorite !== null) {
    where.push('COALESCE(s.favorite,0)=?');
    params.push(q.favorite ? 1 : 0);
  }
  if (q.readingState !== null) {
    where.push("json_extract(p.body,'$.readingState')=?");
    params.push(q.readingState);
  }
  if (q.tag !== null) {
    where.push(
      "EXISTS(SELECT 1 FROM json_each(p.body,'$.tags') tag WHERE tag.value=?)",
    );
    params.push(q.tag);
  }
  if (q.search) {
    where.push(
      "(instr(pov_library_fold(json_extract(b.body,'$.title')),?)>0 OR instr(pov_library_fold(p.doi),?)>0 OR EXISTS(SELECT 1 FROM json_each(b.body,'$.authors') author WHERE instr(pov_library_fold(json_extract(author.value,'$.name')),?)>0) OR EXISTS(SELECT 1 FROM json_each(p.body,'$.tags') tag WHERE instr(pov_library_fold(tag.value),?)>0))",
    );
    params.push(q.search, q.search, q.search, q.search);
  }
  const publication =
    "(SELECT json_extract(date.value,'$.value') FROM json_each(b.body,'$.publicationDates') date ORDER BY CASE json_extract(date.value,'$.kind') " +
    dateKinds.map((kind, i) => "WHEN '" + kind + "' THEN " + i).join(' ') +
    ' ELSE 4 END,CAST(date.key AS INTEGER) LIMIT 1)';
  const key =
    q.sort === 'published'
      ? publication
      : q.sort === 'opened'
        ? "json_extract(p.body,'$.lastOpenedAt')"
        : "json_extract(p.body,'$.importedAt')";
  let sql =
    'WITH entries AS (SELECT p.id,p.body,COALESCE(' +
    key +
    ",'') AS sort_key FROM papers p LEFT JOIN bibliographic_records b ON b.id=p.bibliographic_record_id AND b.paper_id=p.id LEFT JOIN library_settings s ON s.paper_id=p.id" +
    (where.length ? ' WHERE ' + where.join(' AND ') : '') +
    ') SELECT id,body,sort_key FROM entries';
  if (cursor) {
    sql += ' WHERE (sort_key<? OR (sort_key=? AND id>?))';
    params.push(cursor.key, cursor.key, cursor.id);
  }
  sql += ' ORDER BY sort_key DESC,id ASC LIMIT ?';
  params.push(pageSize + 1);
  return { sql, params, pageSize, queryHash };
}
export function historyCard(db: LibraryDatabase, paper: Paper): HistoryCard {
  const bibliography = paper.bibliographicRecordId
      ? db.getBibliographicRecord(paper.bibliographicRecordId)
      : null,
    settings = db.getLibrarySettings(paper.id),
    versions = db.listDocumentVersions(paper.id),
    selected =
      versions.find((v) => v.id === paper.selectedDocumentVersionId) ?? null;
  const value: HistoryCard = {
    schemaVersion: 1,
    paperId: paper.id,
    doi: paper.doi,
    ...metadataView(bibliography),
    tags: structuredClone(paper.tags),
    favorite: settings.favorite,
    readingState: paper.readingState,
    importedAt: paper.importedAt,
    lastOpenedAt: paper.lastOpenedAt,
    deletedAt: settings.deletedAt,
    selectedDocumentVersionId: paper.selectedDocumentVersionId,
    bibliographicRecordId: paper.bibliographicRecordId,
    manualRevision: bibliography?.manualRevision ?? false,
    documentState: versions.length ? 'attached_unchecked' : 'metadata_only',
    extractability: selected?.extractability ?? null,
    lastJobStatus: db.getLatestJob(paper.id)?.status ?? null,
    classification: classificationView(
      db.iterateBibliographicRecords(paper.id),
      settings.classificationOverrides,
    ),
  };
  if (!validateHistoryCard(value)) fail('INVALID_HISTORY_CARD');
  return value;
}
export function listHistory(
  db: LibraryDatabase,
  input: unknown = {},
): HistoryPage {
  const page = db.queryHistoryPapers(input);
  return {
    items: page.papers.map((p) => historyCard(db, p)),
    nextCursor: page.nextCursor,
  };
}

type CandidateCursor = {
  v: 1;
  libraryId: string;
  revision: number;
  queryHash: string;
  rowId: number;
  labelIndex: number;
};
function decodeCandidateCursor(
  text: string,
  ctx: HistoryContext,
  scope: string,
): CandidateCursor {
  try {
    if (!text || text.length > 2048 || !/^[A-Za-z0-9_-]+$/.test(text))
      throw Error();
    const bytes = Buffer.from(text, 'base64url');
    if (bytes.toString('base64url') !== text) throw Error();
    const x = exactObject(
      JSON.parse(bytes.toString('utf8')),
      [
        'v',
        'libraryId',
        'revision',
        'queryHash',
        'rowId',
        'labelIndex',
        'checksum',
      ],
      'INVALID_CLASSIFICATION_CURSOR',
    );
    if (
      Object.keys(x).length !== 7 ||
      x.v !== 1 ||
      typeof x.libraryId !== 'string' ||
      typeof x.revision !== 'number' ||
      !Number.isSafeInteger(x.revision) ||
      x.revision < 0 ||
      typeof x.queryHash !== 'string' ||
      typeof x.rowId !== 'number' ||
      !Number.isSafeInteger(x.rowId) ||
      x.rowId < 1 ||
      typeof x.labelIndex !== 'number' ||
      !Number.isInteger(x.labelIndex) ||
      x.labelIndex < 0 ||
      x.labelIndex > 9999
    )
      throw Error();
    const value: CandidateCursor = {
      v: 1,
      libraryId: x.libraryId,
      revision: x.revision,
      queryHash: x.queryHash,
      rowId: x.rowId,
      labelIndex: x.labelIndex,
    };
    if (
      x.checksum !== sha(JSON.stringify(value)) ||
      value.libraryId !== ctx.libraryId ||
      value.queryHash !== scope
    )
      throw Error();
    if (value.revision !== ctx.revision) return fail('HISTORY_CHANGED');
    return value;
  } catch (error) {
    if (error instanceof Error && error.message === 'HISTORY_CHANGED')
      throw error;
    return fail('INVALID_CLASSIFICATION_CURSOR');
  }
}
export function encodeCandidateCursor(
  ctx: HistoryContext,
  queryHash: string,
  rowId: number,
  labelIndex: number,
): string {
  const value: CandidateCursor = { v: 1, ...ctx, queryHash, rowId, labelIndex };
  return Buffer.from(
    JSON.stringify({ ...value, checksum: sha(JSON.stringify(value)) }),
    'utf8',
  ).toString('base64url');
}
export function prepareCandidateQuery(
  paperId: string,
  input: unknown,
  ctx: HistoryContext,
) {
  const x = exactObject(
      input,
      ['dimension', 'pageSize', 'cursor'],
      'INVALID_CLASSIFICATION_QUERY',
    ),
    pageSize = x.pageSize === undefined ? 50 : x.pageSize,
    dimension = x.dimension === undefined ? null : x.dimension;
  if (
    typeof pageSize !== 'number' ||
    !Number.isInteger(pageSize) ||
    pageSize < 1 ||
    pageSize > 200 ||
    (x.dimension !== undefined &&
      !dimensions.includes(x.dimension as (typeof dimensions)[number])) ||
    (x.cursor !== undefined &&
      (typeof x.cursor !== 'string' || x.cursor.length > 2048))
  )
    return fail('INVALID_CLASSIFICATION_QUERY');
  const queryHash = sha(JSON.stringify({ paperId, pageSize, dimension })),
    cursor =
      x.cursor === undefined
        ? null
        : decodeCandidateCursor(x.cursor as string, ctx, queryHash),
    params: (string | number)[] = [paperId];
  let sql =
    "SELECT b.rowid AS row_id,b.id AS record_id,CAST(label.key AS INTEGER) AS label_index,json_extract(label.value,'$.dimension') AS dimension,json_extract(label.value,'$.value') AS label_value,json_extract(label.value,'$.source') AS label_source FROM bibliographic_records b,json_each(b.body,'$.rawLabels') label WHERE b.paper_id=?";
  if (dimension !== null) {
    sql += " AND json_extract(label.value,'$.dimension')=?";
    params.push(dimension as string);
  }
  if (cursor) {
    sql += ' AND (b.rowid>? OR (b.rowid=? AND CAST(label.key AS INTEGER)>?))';
    params.push(cursor.rowId, cursor.rowId, cursor.labelIndex);
  }
  sql += ' ORDER BY b.rowid ASC,CAST(label.key AS INTEGER) ASC LIMIT ?';
  params.push(pageSize + 1);
  return { sql, params, pageSize, queryHash };
}
