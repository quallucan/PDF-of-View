import { randomUUID } from 'node:crypto';
import {
  openLibrary,
  type LibraryDatabase,
} from '../../services/host/src/storage/database.js';
import type {
  Paper,
  BibliographicRecord,
} from '../../services/host/src/storage/contracts.js';
import { fixture, now } from '../storage/fixtures.js';
export { now };
export function record(paperId: string = randomUUID()): BibliographicRecord {
  return {
    id: randomUUID(),
    paperId,
    documentVersionId: null,
    title: 'A sourced article',
    authors: [
      { id: 'a0', name: 'Second Unit Author' },
      { id: 'a1', name: 'First Unit Author' },
    ],
    publicationDates: [
      { value: '2025-12-31', precision: 'day', kind: 'issue' },
      { value: '2025', precision: 'year', kind: 'online' },
      { value: '2024-07', precision: 'month', kind: 'preprint' },
    ],
    affiliations: [
      { id: 'u0', name: 'First signed institute' },
      { id: 'u1', name: 'Other institute' },
    ],
    authorAffiliationLinks: [
      { authorId: 'a0', affiliationId: 'u1' },
      { authorId: 'a1', affiliationId: 'u0' },
    ],
    firstAffiliationId: 'u0',
    rawLabels: [
      {
        dimension: 'articleForm',
        value: 'journal-article',
        source: 'crossref',
      },
    ],
    fieldSources: {
      title: {
        source: 'crossref',
        verified: false,
        url: 'https://example.invalid/metadata',
      },
      authors: { source: 'pdf', verified: true },
      publicationDates: { source: 'crossref', verified: false },
      affiliations: { source: 'pdf', verified: true },
    },
    manualRevision: false,
  };
}
export function addPaper(
  db: LibraryDatabase,
  b: BibliographicRecord | null = record(),
  patch: Partial<Paper> = {},
) {
  const p: Paper = {
    schemaVersion: 1,
    id: b?.paperId ?? randomUUID(),
    doi: null,
    normalizedTitle: b?.title?.toLowerCase() ?? null,
    tags: [],
    readingState: 'unread',
    importedAt: now,
    lastOpenedAt: null,
    selectedDocumentVersionId: null,
    bibliographicRecordId: b?.id ?? null,
    ...patch,
  };
  db.transaction((tx) => {
    tx.putPaper(p);
    if (b) tx.putBibliographicRecord(b);
  });
  return p;
}
export async function setup() {
  const f = fixture();
  const db = await openLibrary(f.root);
  return {
    ...f,
    db,
    close: () => {
      db.close();
      f.dispose();
    },
  };
}
