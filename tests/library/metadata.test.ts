import { describe, it, expect } from 'vitest';
import { metadataView } from '../../services/host/src/library/metadata.js';
import { record } from './fixtures.js';
describe('B06 sourced history metadata', () => {
  it('projects four known fields without inventing date precision or author order', () => {
    const b = record(),
      m = metadataView(b);
    expect(m.title.value).toBe(b.title);
    expect(m.authors.values).toEqual(b.authors);
    expect(m.publicationDate).toMatchObject({
      value: '2025',
      precision: 'year',
      kind: 'online',
      source: b.fieldSources.publicationDates,
    });
    expect(m.firstAffiliation.value).toEqual(b.affiliations[0]);
    expect(m.firstAffiliation.value).not.toEqual(b.affiliations[1]);
  });
  it('does not infer the first signed institution from author affiliations', () => {
    const b = { ...record(), firstAffiliationId: null };
    expect(metadataView(b).firstAffiliation).toMatchObject({
      value: null,
      state: 'needs_confirmation',
    });
  });
  it('keeps all four missing fields explicit rather than substituting import time', () => {
    expect(metadataView(null)).toMatchObject({
      title: { value: null, state: 'unknown' },
      authors: { values: [], state: 'unknown' },
      publicationDate: { value: null, precision: null, state: 'unknown' },
      firstAffiliation: { value: null, state: 'needs_confirmation' },
    });
  });
});

import { afterEach } from 'vitest';
import { classificationView } from '../../services/host/src/library/metadata.js';
import { LibraryService } from '../../services/host/src/library/library-service.js';
import { addPaper, setup } from './fixtures.js';
const cleanups: (() => void)[] = [];
afterEach(() => {
  while (cleanups.length) cleanups.pop()!();
});
async function saved() {
  const f = await setup();
  cleanups.push(f.close);
  const b = record(),
    p = addPaper(f.db, b);
  return {
    ...f,
    b,
    p,
    s: new LibraryService(f.db, () => '2026-11-04T17:06:00.000Z'),
  };
}
describe('B06 metadata precision, provenance and manual revisions', () => {
  it.each([
    [{ value: '2020', precision: 'year', kind: 'online' }, '2020'],
    [{ value: '2020-02', precision: 'month', kind: 'issue' }, '2020-02'],
    [{ value: '2020-02-29', precision: 'day', kind: 'preprint' }, '2020-02-29'],
    [{ value: '2020', precision: 'year', kind: 'other' }, '2020'],
  ])('preserves the original date and kind %j', (date, value) => {
    const b = record();
    b.publicationDates = [date as (typeof b.publicationDates)[number]];
    expect(metadataView(b).publicationDate).toMatchObject({ ...date, value });
  });
  it('prefers online, then issue, then preprint, without sorting away source order', () => {
    const b = record();
    b.publicationDates = [
      { value: '2019', precision: 'year', kind: 'preprint' },
      { value: '2021', precision: 'year', kind: 'issue' },
      { value: '2020', precision: 'year', kind: 'issue' },
    ];
    expect(metadataView(b).publicationDate.value).toBe('2021');
  });
  it('returns detached sourced arrays instead of lending mutable persistence objects', () => {
    const b = record(),
      original = structuredClone(b),
      m = metadataView(b);
    m.authors.values[0]!.name = 'changed';
    expect(b).toEqual(original);
  });
  it('preserves four independent classification dimensions and conflicting raw source labels', () => {
    const b = record(),
      c = {
        ...record(b.paperId),
        rawLabels: [
          {
            dimension: 'articleForm' as const,
            value: 'preprint',
            source: 'datacite',
          },
          { dimension: 'subject' as const, value: 'physics', source: 'pdf' },
        ],
      };
    const x = classificationView([b, c], { articleForm: ['review'] });
    expect(x.articleForm).toMatchObject({
      values: ['review'],
      manual: true,
      conflict: true,
    });
    expect(x.articleForm.candidates.map((t) => t.value)).toEqual([
      'journal-article',
      'preprint',
    ]);
    expect(x.subject.values).toEqual(['physics']);
    expect(x.researchNature.values).toEqual([]);
    expect(x.publicationVenue.values).toEqual([]);
    expect(b.rawLabels[0]!.value).toBe('journal-article');
  });
  it('appends a manual record, preserves original dates/author mappings/raw labels and records DOI provenance', async () => {
    const f = await saved(),
      original = structuredClone(f.b);
    const card = f.s.reviseMetadata(f.p.id, {
      title: '人工标题',
      doi: 'https://doi.org/10.5555/B06-New',
    });
    const p = f.db.getPaper(f.p.id)!,
      b = f.db.getBibliographicRecord(p.bibliographicRecordId!)!;
    expect(card.title.value).toBe('人工标题');
    expect(b.id).not.toBe(f.b.id);
    expect(b.manualRevision).toBe(true);
    expect(b.fieldSources.title).toEqual({ source: 'manual', verified: true });
    expect(b.authors).toEqual(original.authors);
    expect(b.publicationDates).toEqual(original.publicationDates);
    expect(b.rawLabels).toEqual(original.rawLabels);
    expect(f.db.getBibliographicRecord(original.id)).toEqual(original);
    expect(p.doi).toBe('10.5555/b06-new');
    const opened = await f.s.paper.open(f.p.id);
    expect(opened.metadataRevisions).toHaveLength(1);
    expect(opened.metadataRevisions[0]).toMatchObject({
      beforeDoi: null,
      afterDoi: '10.5555/b06-new',
      beforeRecordId: f.b.id,
      afterRecordId: b.id,
      changedFields: ['title', 'doi'],
    });
  });
  it('retains manual metadata/classification/tags/notes when a new source candidate is saved', async () => {
    const f = await saved();
    f.s.reviseMetadata(f.p.id, { title: 'Human title' });
    f.s.setClassification(f.p.id, {
      researchNature: ['experimental'],
      subject: ['optics'],
    });
    f.s.organize(f.p.id, {
      tags: ['notes'],
      favorite: true,
      readingState: 'reading',
    });
    const candidate = record(f.p.id);
    f.db.transaction((tx) => {
      tx.putBibliographicRecord(candidate);
    });
    const card = f.s.history.list().items[0]!;
    expect(card.title.value).toBe('Human title');
    expect(card.classification.researchNature).toMatchObject({
      values: ['experimental'],
      manual: true,
    });
    expect(card.tags).toEqual(['notes']);
    expect(card.favorite).toBe(true);
    expect(card.readingState).toBe('reading');
  });
  it('allows explicit unknown fields and keeps the manual verification source', async () => {
    const f = await saved();
    const card = f.s.reviseMetadata(f.p.id, {
      title: null,
      authors: [],
      publicationDates: [],
      affiliations: [],
      authorAffiliationLinks: [],
      firstAffiliationId: null,
    });
    expect(card.title).toMatchObject({
      value: null,
      state: 'unknown',
      source: { source: 'manual', verified: true },
    });
    expect(card.firstAffiliation.state).toBe('needs_confirmation');
  });
  it.each([
    {
      publicationDates: [
        { value: '2025-02-29', precision: 'day', kind: 'online' },
      ],
    },
    {
      publicationDates: [
        { value: '2025-01', precision: 'year', kind: 'online' },
      ],
    },
    { authorAffiliationLinks: [{ authorId: 'missing', affiliationId: 'u0' }] },
    { firstAffiliationId: 'u1' },
    { title: '   ' },
    { doi: 'not-a-doi' },
    { rawLabels: [] },
    { fieldSources: { title: { source: 'manual', verified: true } } },
    { manualRevision: false },
    {},
  ])(
    'rejects invalid or source-forging metadata atomically: %j',
    async (patch) => {
      const f = await saved(),
        before = f.db.getPaper(f.p.id);
      expect(() => f.s.reviseMetadata(f.p.id, patch)).toThrow();
      expect(f.db.getPaper(f.p.id)).toEqual(before);
      expect(f.db.getBibliographicRecord(f.b.id)).toEqual(f.b);
    },
  );
  it.each([
    { unknown: ['x'] },
    { articleForm: [''] },
    { subject: 'physics' },
    { subject: Array(1001).fill('a') },
    { subject: ['x', 'x'] },
  ])('rejects malformed classification: %j', async (patch) => {
    const f = await saved();
    expect(() => f.s.setClassification(f.p.id, patch)).toThrow();
    expect(f.s.history.list().items[0]!.classification.subject.values).toEqual(
      [],
    );
  });
});

import { validateHistoryCard } from '../../services/host/src/library/metadata.js';
describe('B06 output contract and legacy DOI provenance guards', () => {
  it('rejects an impossible publication day even if it matches the JSON date pattern', async () => {
    const f = await saved(),
      card = f.s.history.list().items[0]!;
    card.publicationDate = {
      ...card.publicationDate,
      value: '2025-02-29',
      precision: 'day',
      kind: 'online',
      state: 'known',
    };
    expect(validateHistoryCard(card)).toBe(false);
  });
  it('preserves a pre-existing non-normalized DOI in the manual revision event while normalizing the replacement', async () => {
    const f = await saved();
    f.db.transaction((tx) => tx.putPaper({ ...f.p, doi: '10.5555/BEFORE' }));
    f.s.reviseMetadata(f.p.id, { doi: '10.5555/AFTER' });
    const opened = await f.s.paper.open(f.p.id);
    expect(opened.metadataRevisions[0]).toMatchObject({
      beforeDoi: '10.5555/BEFORE',
      afterDoi: '10.5555/after',
    });
  });
});

import { randomUUID } from 'node:crypto';
import { openLibrary } from '../../services/host/src/storage/database.js';
import { assertMetadataRevision } from '../../services/host/src/library/metadata.js';
import type { BibliographicRecord } from '../../services/host/src/storage/contracts.js';
function labels(
  count: number,
  prefix = 'subject-',
  source = 'fixture',
): BibliographicRecord['rawLabels'] {
  return Array.from({ length: count }, (_, i) => ({
    dimension: 'subject',
    value: prefix + i,
    source,
  }));
}
async function richPaper(rawLabels: BibliographicRecord['rawLabels']) {
  const f = await setup();
  cleanups.push(f.close);
  const b = { ...record(), rawLabels },
    p = addPaper(f.db, b);
  return {
    ...f,
    b,
    p,
    s: new LibraryService(f.db, () => '2026-11-05T00:00:00.000Z'),
  };
}
describe('B06 R1-01 unchanged legacy DOI does not block unrelated manual metadata', () => {
  it.each([
    '10.5555/BEFORE',
    'https://doi.org/10.5555/BEFORE',
    'doi:10.5555/BEFORE',
    'legacy unresolved DOI',
  ])(
    'preserves raw DOI %s when only title/date change and after reopening',
    async (raw) => {
      const f = await saved();
      f.db.transaction((tx) => tx.putPaper({ ...f.p, doi: raw }));
      const original = structuredClone(f.b);
      f.s.reviseMetadata(f.p.id, { title: '人工修正标题' });
      f.s.reviseMetadata(f.p.id, {
        publicationDates: [
          { value: '2020', precision: 'year', kind: 'online' },
        ],
      });
      expect(f.db.getPaper(f.p.id)!.doi).toBe(raw);
      const events = f.db.listMetadataRevisions(f.p.id);
      expect(events).toHaveLength(2);
      expect(
        events.every(
          (e) =>
            e.beforeDoi === raw &&
            e.afterDoi === raw &&
            !e.changedFields.includes('doi'),
        ),
      ).toBe(true);
      expect(f.db.getBibliographicRecord(original.id)).toEqual(original);
      f.db.close();
      const db = await openLibrary(f.root);
      try {
        const opened = await new LibraryService(db).paper.open(f.p.id);
        expect(opened.paper.doi).toBe(raw);
        expect(opened.card.title.value).toBe('人工修正标题');
        expect(opened.card.publicationDate).toMatchObject({
          value: '2020',
          precision: 'year',
        });
        expect(opened.metadataRevisions).toEqual(events);
      } finally {
        db.close();
      }
    },
  );
  it('rejects a DOI change hidden in an audit event that does not declare doi', () => {
    const b = record();
    expect(() =>
      assertMetadataRevision({
        id: randomUUID(),
        paperId: b.paperId,
        beforeRecordId: b.id,
        afterRecordId: b.id,
        beforeDoi: '10.5555/BEFORE',
        afterDoi: '10.5555/after',
        changedFields: ['title'],
        createdAt: '2026-11-05T00:00:00.000Z',
      }),
    ).toThrow('INVALID_METADATA_REVISION');
  });
  it.each(['not-a-doi', 'https://example.invalid/no-doi', 42])(
    'still rejects explicit invalid new DOI %j atomically',
    async (doi) => {
      const f = await saved();
      f.db.transaction((tx) => tx.putPaper({ ...f.p, doi: '10.5555/BEFORE' }));
      const before = f.db.getPaper(f.p.id);
      expect(() =>
        f.s.reviseMetadata(f.p.id, { title: 'Must rollback', doi }),
      ).toThrow();
      expect(f.db.getPaper(f.p.id)).toEqual(before);
      expect(f.db.getBibliographicRecord(f.b.id)).toEqual(f.b);
      expect(f.db.listMetadataRevisions(f.p.id)).toEqual([]);
    },
  );
});
describe('B06 R1-02 classification compares source candidate sets, not number of labels', () => {
  it.each(['researchNature', 'subject'] as const)(
    'accepts a single source multi-label %s without a conflict',
    (dimension) => {
      const b = record();
      b.rawLabels = [
        { dimension, value: 'experimental', source: 'pdf' },
        { dimension, value: 'computational', source: 'pdf' },
      ];
      const x = classificationView([b]);
      expect(x[dimension].values).toEqual(['experimental', 'computational']);
      expect(x[dimension].conflict).toBe(false);
    },
  );
  it.each(['researchNature', 'subject'] as const)(
    'accepts identical multi-label %s sets across sources despite order/duplicate labels',
    (dimension) => {
      const a = record(),
        b = record(a.paperId);
      a.rawLabels = [
        { dimension, value: 'optics', source: 'pdf' },
        { dimension, value: 'materials', source: 'pdf' },
      ];
      b.rawLabels = [
        { dimension, value: 'materials', source: 'crossref' },
        { dimension, value: 'optics', source: 'crossref' },
        { dimension, value: 'optics', source: 'crossref' },
      ];
      const x = classificationView([a, b]);
      expect(x[dimension].conflict).toBe(false);
      expect(x[dimension].candidates).toHaveLength(5);
    },
  );
  it('retains a real source-set discrepancy through manual override and revocation', async () => {
    const f = await richPaper(labels(2, 'tag-', 'pdf')),
      b = { ...record(f.p.id), rawLabels: labels(1, 'tag-', 'crossref') };
    f.db.transaction((tx) => tx.putBibliographicRecord(b));
    const manual = f.s.setClassification(f.p.id, { subject: ['human'] });
    expect(manual.classification.subject).toMatchObject({
      values: ['human'],
      manual: true,
      conflict: true,
    });
    const restored = f.s.setClassification(f.p.id, { subject: null })
      .classification.subject;
    expect(restored.values).toEqual(['tag-0', 'tag-1']);
    expect(restored).toMatchObject({ manual: false, conflict: true });
    expect(restored.candidates).toHaveLength(3);
    expect(f.db.getBibliographicRecord(f.b.id)).toEqual(f.b);
    expect(f.db.getBibliographicRecord(b.id)).toEqual(b);
  });
});
describe('B06 R1-03 legal stored labels cannot break history/open/trash', () => {
  it('projects one legal 10,000-label record as an explicitly bounded summary', async () => {
    const f = await richPaper(labels(10000));
    const page = f.s.history.list();
    expect(page.items).toHaveLength(1);
    const x = page.items[0]!.classification.subject;
    expect(x.values).toHaveLength(1000);
    expect(x.candidates).toHaveLength(200);
    expect(x.summary).toMatchObject({
      candidateCount: 10000,
      candidatesTruncated: true,
      sourceValuesTruncated: true,
      sourceValueCount: null,
    });
    expect(x.conflict).toBe(false);
    expect((await f.s.paper.open(f.p.id)).card.title.value).toBe(f.b.title);
    expect(f.db.getBibliographicRecord(f.b.id)).toEqual(f.b);
  });
  it('keeps a normal same-page paper, a 1,200-value two-source paper and soft delete/restore readable', async () => {
    const f = await richPaper(labels(600, 'a-', 'pdf')),
      b = { ...record(f.p.id), rawLabels: labels(600, 'b-', 'crossref') },
      normal = addPaper(f.db, record());
    f.db.transaction((tx) => tx.putBibliographicRecord(b));
    const cards = f.s.history.list().items;
    expect(cards).toHaveLength(2);
    expect(cards.find((x) => x.paperId === normal.id)!.title.value).toBe(
      'A sourced article',
    );
    const x = cards.find((x) => x.paperId === f.p.id)!.classification.subject;
    expect(x.summary).toMatchObject({
      candidateCount: 1200,
      sourceValuesTruncated: true,
      candidatesTruncated: true,
    });
    expect(x.conflict).toBe(true);
    expect((await f.s.paper.open(f.p.id)).fileState).toBe('metadata_only');
    f.s.deletePaper(f.p.id);
    expect(f.s.history.list().items.map((x) => x.paperId)).toEqual([normal.id]);
    expect(f.s.history.list({ deleted: 'only' }).items[0]!.paperId).toBe(
      f.p.id,
    );
    f.s.restorePaper(f.p.id);
    expect(f.db.getBibliographicRecord(f.b.id)).toEqual(f.b);
    expect(f.db.getBibliographicRecord(b.id)).toEqual(b);
  });
  it('preserves original candidates and ten manual events beyond 100,000 accumulated label references', async () => {
    const raw = Array.from({ length: 10000 }, (_, i) => ({
        dimension: 'subject' as const,
        value: 'tag-' + (i % 500),
        source: 'pdf',
      })),
      f = await richPaper(raw);
    f.s.setClassification(f.p.id, { subject: ['human'] });
    for (let i = 0; i < 10; i++)
      f.s.reviseMetadata(f.p.id, { title: 'Human revision ' + i });
    const x = f.s.history.list().items[0]!.classification.subject;
    expect(x).toMatchObject({
      values: ['human'],
      manual: true,
      conflict: false,
    });
    expect(x.summary).toMatchObject({
      candidateCount: 110000,
      candidatesTruncated: true,
      sourceValuesTruncated: false,
      sourceValueCount: 500,
    });
    expect(x.candidates.length).toBeLessThanOrEqual(200);
    expect(f.db.listMetadataRevisions(f.p.id)).toHaveLength(10);
    expect(f.db.listBibliographicRecords(f.p.id)).toHaveLength(11);
    expect(f.db.getBibliographicRecord(f.b.id)).toEqual(f.b);
    expect((await f.s.paper.open(f.p.id)).card.title.value).toBe(
      'Human revision 9',
    );
    expect(f.db.integrityCheck()).toBe(true);
  }, 60000);
});

describe('B06 classification full candidates are read through bounded explicit pages', () => {
  it('returns every stored candidate and record/label index without truncating persisted data', async () => {
    const f = await richPaper(labels(600, 'a-', 'pdf')),
      b = { ...record(f.p.id), rawLabels: labels(600, 'b-', 'crossref') };
    f.db.transaction((tx) => tx.putBibliographicRecord(b));
    const seen: {
      recordId: string;
      labelIndex: number;
      dimension: string;
      value: string;
      source: string;
    }[] = [];
    let cursor: string | null = null,
      pages = 0;
    do {
      const page = f.s.classification.listCandidates(f.p.id, {
        dimension: 'subject',
        pageSize: 137,
        ...(cursor ? { cursor } : {}),
      });
      expect(page.items.length).toBeGreaterThan(0);
      expect(page.items.length).toBeLessThanOrEqual(137);
      seen.push(...page.items);
      cursor = page.nextCursor;
      expect(++pages).toBeLessThan(10);
    } while (cursor);
    expect(pages).toBe(9);
    expect(seen).toEqual(
      [f.b, b].flatMap((r) =>
        r.rawLabels.map((label, labelIndex) => ({
          recordId: r.id,
          labelIndex,
          ...label,
        })),
      ),
    );
    expect(f.db.getBibliographicRecord(b.id)).toEqual(b);
  });
  it('binds candidate cursors to paper, query, library and current revision', async () => {
    const f = await richPaper(labels(3)),
      other = addPaper(f.db, record()),
      page = f.s.classification.listCandidates(f.p.id, {
        pageSize: 1,
        dimension: 'subject',
      });
    expect(page.nextCursor).not.toBeNull();
    expect(() =>
      f.s.classification.listCandidates(other.id, {
        pageSize: 1,
        dimension: 'subject',
        cursor: page.nextCursor,
      }),
    ).toThrow('INVALID_CLASSIFICATION_CURSOR');
    expect(() =>
      f.s.classification.listCandidates(f.p.id, {
        pageSize: 1,
        dimension: 'researchNature',
        cursor: page.nextCursor,
      }),
    ).toThrow('INVALID_CLASSIFICATION_CURSOR');
    f.s.reviseMetadata(f.p.id, { title: 'changed' });
    expect(() =>
      f.s.classification.listCandidates(f.p.id, {
        pageSize: 1,
        dimension: 'subject',
        cursor: page.nextCursor,
      }),
    ).toThrow('HISTORY_CHANGED');
  });
  it.each([
    { pageSize: 0 },
    { pageSize: 201 },
    { pageSize: null },
    { dimension: 'unknown' },
    { dimension: null },
    { cursor: 'bad' },
    { cursor: 'x'.repeat(2049) },
    { arbitrarySql: 'select' },
  ])('rejects invalid candidate page input %j', async (query) => {
    const f = await saved();
    expect(() => f.s.classification.listCandidates(f.p.id, query)).toThrow();
  });
});

import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
describe('B06 R1 additional readback and additive-contract guards', () => {
  it('reads an unchanged DOI URL audit through a separate real Node using the current built modules', async () => {
    const f = await saved(),
      raw = 'https://doi.org/10.5555/BEFORE';
    f.db.transaction((tx) => tx.putPaper({ ...f.p, doi: raw }));
    f.s.reviseMetadata(f.p.id, { title: 'Native old DOI title' });
    const expected = f.db.listMetadataRevisions(f.p.id);
    f.db.close();
    const code =
      'import {openLibrary} from ' +
      JSON.stringify(
        pathToFileURL(resolve('services/host/dist/storage/database.js')).href,
      ) +
      ';import {LibraryService} from ' +
      JSON.stringify(
        pathToFileURL(resolve('services/host/dist/library/library-service.js'))
          .href,
      ) +
      ';const db=await openLibrary(process.argv[1]);try{const p=db.getPaper(process.argv[2]);console.log(JSON.stringify({doi:p.doi,title:new LibraryService(db).history.list().items[0].title.value,events:db.listMetadataRevisions(p.id),integrity:db.integrityCheck()}));}finally{db.close();}';
    const child = spawnSync(
      process.execPath,
      ['--input-type=module', '-e', code, f.root, f.p.id],
      { encoding: 'utf8', shell: false, timeout: 15000 },
    );
    expect(child.status, child.stderr).toBe(0);
    expect(JSON.parse(child.stdout)).toEqual({
      doi: raw,
      title: 'Native old DOI title',
      events: expected,
      integrity: true,
    });
  });
  it('accepts a previous card shape without optional classification summary fields', async () => {
    const f = await saved(),
      card = f.s.history.list().items[0]!;
    for (const d of [
      'publicationVenue',
      'articleForm',
      'researchNature',
      'subject',
    ] as const)
      delete card.classification[d].summary;
    expect(validateHistoryCard(card)).toBe(true);
  });
  it('rejects candidate cursor corruption and an otherwise matching paper/query in a different library', async () => {
    const f = await richPaper(labels(3)),
      page = f.s.classification.listCandidates(f.p.id, { pageSize: 1 }),
      cursor = page.nextCursor!;
    expect(() =>
      f.s.classification.listCandidates(f.p.id, {
        pageSize: 1,
        cursor: cursor + '!',
      }),
    ).toThrow('INVALID_CLASSIFICATION_CURSOR');
    const other = await setup();
    try {
      const b = { ...record(f.p.id), rawLabels: labels(3) };
      addPaper(other.db, b);
      expect(() =>
        new LibraryService(other.db).classification.listCandidates(f.p.id, {
          pageSize: 1,
          cursor,
        }),
      ).toThrow('INVALID_CLASSIFICATION_CURSOR');
    } finally {
      other.close();
    }
  });
  it('continues a read-only candidate cursor after close/reopen without opening or mutating the paper', async () => {
    const f = await richPaper(labels(3)),
      first = f.s.classification.listCandidates(f.p.id, { pageSize: 1 });
    f.db.close();
    const db = await openLibrary(f.root);
    try {
      const next = new LibraryService(db).classification.listCandidates(
        f.p.id,
        { pageSize: 1, cursor: first.nextCursor! },
      );
      expect(next.items).toMatchObject([
        { recordId: f.b.id, labelIndex: 1, value: 'subject-1' },
      ]);
      expect(db.getPaper(f.p.id)!.lastOpenedAt).toBeNull();
    } finally {
      db.close();
    }
  });
});
