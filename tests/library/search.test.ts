import { afterEach, describe, it, expect } from 'vitest';
import { LibraryService } from '../../services/host/src/library/library-service.js';
import { addPaper, record, setup, now } from './fixtures.js';
import type {
  Paper,
  BibliographicRecord,
} from '../../services/host/src/storage/contracts.js';
const close: (() => void)[] = [];
afterEach(() => {
  while (close.length) close.pop()!();
});
async function saved() {
  const f = await setup();
  close.push(f.close);
  const b = record(),
    p = addPaper(f.db, b, { doi: '10.5555/b06-target', tags: ['离线Tag'] }),
    s = new LibraryService(f.db);
  return { ...f, b, p, s };
}
describe('B06 literal bounded history search and cursors', () => {
  it.each([
    'sourced',
    'SOURCED',
    'Second Unit Author',
    '10.5555/b06-target',
    '离线tag',
    'ＳＯＵＲＣＥＤ',
  ])(
    'searches title/complete ordered authors/DOI/tags with Unicode folding: %s',
    async (query) => {
      const f = await saved();
      expect(
        f.s.history.list({ search: query }).items.map((x) => x.paperId),
      ).toEqual([f.p.id]);
    },
  );
  it.each(['%', '_', "' OR 1=1 --", 'does not exist'])(
    'treats SQL and wildcard characters literally: %s',
    async (search) => {
      const f = await saved();
      expect(f.s.history.list({ search }).items).toEqual([]);
      expect(f.db.integrityCheck()).toBe(true);
    },
  );
  it('filters exact tags, favorites, reading and trash separately', async () => {
    const f = await saved();
    f.s.organize(f.p.id, { favorite: true, readingState: 'reading' });
    addPaper(f.db, record(), { tags: ['离线Tag suffix'] });
    expect(
      f.s.history
        .list({ tag: '离线Tag', favorite: true, readingState: 'reading' })
        .items.map((x) => x.paperId),
    ).toEqual([f.p.id]);
    expect(f.s.history.list({ favorite: false }).items).toHaveLength(1);
  });
  it.each([
    { pageSize: 0 },
    { pageSize: 201 },
    { pageSize: 1.5 },
    { sort: 'random' },
    { search: 'x'.repeat(257) },
    { cursor: 'x'.repeat(2049) },
    { cursor: 'not-json' },
    { deleted: 'sometimes' },
    { favorite: 'true' },
    { extra: true },
    null,
    [],
  ])('rejects malformed query input: %j', async (input) => {
    const f = await saved();
    expect(() => f.s.history.list(input)).toThrow();
  });
  it('binds cursors to the exact query, sort, library identity and revision, including after restart', async () => {
    const f = await saved();
    addPaper(f.db);
    const first = f.s.history.list({ pageSize: 1, sort: 'imported' });
    expect(first.nextCursor).not.toBeNull();
    expect(() =>
      f.s.history.list({
        pageSize: 1,
        sort: 'published',
        cursor: first.nextCursor,
      }),
    ).toThrow('INVALID_HISTORY_CURSOR');
    const other = await setup();
    try {
      addPaper(other.db);
      addPaper(other.db);
      expect(() =>
        new LibraryService(other.db).history.list({
          pageSize: 1,
          sort: 'imported',
          cursor: first.nextCursor,
        }),
      ).toThrow('INVALID_HISTORY_CURSOR');
    } finally {
      other.close();
    }
    await f.s.paper.open(f.p.id);
    expect(() =>
      f.s.history.list({
        pageSize: 1,
        sort: 'imported',
        cursor: first.nextCursor,
      }),
    ).toThrow('HISTORY_CHANGED');
  });
  it('rejects corrupted cursor bytes rather than silently restarting the list', async () => {
    const f = await saved();
    addPaper(f.db);
    const c = f.s.history.list({ pageSize: 1 }).nextCursor!;
    expect(() =>
      f.s.history.list({ pageSize: 1, cursor: c.slice(0, -1) + '!' }),
    ).toThrow('INVALID_HISTORY_CURSOR');
  });
  it.each(['opened', 'published', 'imported'] as const)(
    'paginates 10,000 domain-fixture records with ties and unknown dates: %s',
    async (sort) => {
      const f = await setup();
      close.push(f.close);
      const s = new LibraryService(f.db),
        expected: { id: string; key: string }[] = [];
      f.db.transaction((tx) => {
        for (let i = 0; i < 10000; i++) {
          const id =
              '00000000-0000-4000-8000-' + i.toString(16).padStart(12, '0'),
            bid = '10000000-0000-4000-8000-' + i.toString(16).padStart(12, '0'),
            date = i % 5 === 0 ? null : String(2000 + (i % 25)),
            opened =
              i % 4 === 0
                ? null
                : '2026-11-' +
                  String(1 + (i % 3)).padStart(2, '0') +
                  'T00:00:00.000Z',
            p: Paper = {
              schemaVersion: 1,
              id,
              doi: null,
              normalizedTitle: 'fixture ' + i,
              tags: i % 2 === 0 ? ['even'] : [],
              readingState: 'unread',
              importedAt: now,
              lastOpenedAt: opened,
              selectedDocumentVersionId: null,
              bibliographicRecordId: bid,
            },
            b: BibliographicRecord = {
              id: bid,
              paperId: id,
              documentVersionId: null,
              title: 'Fixture ' + i,
              authors: [],
              publicationDates: date
                ? [{ value: date, precision: 'year', kind: 'online' }]
                : [],
              affiliations: [],
              authorAffiliationLinks: [],
              firstAffiliationId: null,
              rawLabels: [],
              fieldSources: {},
              manualRevision: false,
            };
          tx.putPaper(p);
          tx.putBibliographicRecord(b);
          expected.push({
            id,
            key:
              sort === 'opened'
                ? (opened ?? '')
                : sort === 'published'
                  ? (date ?? '')
                  : now,
          });
        }
      });
      expected.sort((a, b) =>
        a.key === b.key ? (a.id < b.id ? -1 : 1) : a.key > b.key ? -1 : 1,
      );
      const seen: string[] = [];
      let cursor: string | null = null,
        pages = 0;
      do {
        const page = s.history.list({
          pageSize: 137,
          sort,
          ...(cursor ? { cursor } : {}),
        });
        expect(page.items.length).toBeGreaterThan(0);
        expect(page.items.length).toBeLessThanOrEqual(137);
        seen.push(...page.items.map((x) => x.paperId));
        cursor = page.nextCursor;
        expect(++pages).toBeLessThan(75);
      } while (cursor);
      expect(seen).toEqual(expected.map((x) => x.id));
      expect(new Set(seen).size).toBe(10000);
      expect(pages).toBe(73);
      expect(f.db.integrityCheck()).toBe(true);
    },
    120000,
  );
});

describe('B06 explicit optional values remain fail-closed', () => {
  it.each([
    { pageSize: null },
    { sort: null },
    { deleted: null },
    { search: null },
    { tag: null },
    { favorite: null },
    { readingState: null },
    { cursor: null },
  ])(
    'rejects explicit null instead of replacing it with a success default: %j',
    async (query) => {
      const f = await saved();
      expect(() => f.s.history.list(query)).toThrow();
    },
  );
});

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
it('B06 leaf declares actual library tests, migration and DTO inputs rather than enabling an empty round', () => {
  const m = JSON.parse(
    readFileSync(resolve('tools/harness/rounds.json'), 'utf8'),
  ).rounds.B06;
  expect(m.implemented).toBe(true);
  expect(m.prerequisites).toEqual(['B05']);
  expect(m.testFiles).toEqual([
    'tests/library/history.test.ts',
    'tests/library/metadata.test.ts',
    'tests/library/search.test.ts',
  ]);
  for (const f of [
    'services/host/src/library/metadata.ts',
    'services/host/src/library/history-query.ts',
    'services/host/src/library/library-service.ts',
    'services/host/src/storage/migrations/002-library.sql',
    'packages/contracts/schema/history-card.schema.json',
    'packages/contracts/schema/classification.schema.json',
    'packages/contracts/src/library.d.ts',
  ])
    expect(m.sourceFiles).toContain(f);
  expect(m.checks.map((c: { name: string }) => c.name)).toEqual([
    'build',
    'types',
    'format',
    'secrets',
    'build-repro',
  ]);
});
