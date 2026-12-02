import { DatabaseSync } from 'node:sqlite';
import type { ParseCandidate } from '@pdf-of-view/contracts/parsing-types';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { openLibrary } from '../../services/host/src/storage/database.js';
import { fixture, paper, version, now } from '../storage/fixtures.js';
import { record } from '../library/fixtures.js';
import { texts, sha } from './fixtures.js';
export async function analysisLibrary({
  partialParse = false,
  sourceTexts = texts,
} = {}) {
  const f = fixture(),
    db = await openLibrary(f.root),
    bytes = Buffer.from(
      '%PDF-owned B09 storage fixture (not actual parser evidence)',
    ),
    a = paper(),
    v = version(a.id, bytes),
    b = record(a.id);
  b.documentVersionId = v.id;
  a.bibliographicRecordId = b.id as any;
  await db.importDocument({
    paper: a as any,
    version: v as any,
    content: bytes,
    bibliography: b,
    selectVersion: true,
  });
  const pages: ParseCandidate['pages'] = sourceTexts.map((text, i) => ({
    pageIndex: i,
    geometry: {
      viewBox: [0, 0, 600, 800],
      rotation: 0,
      userUnit: 1,
      width: 600,
      height: 800,
      origin: 'top_left',
      unit: 'pt',
    },
    layout: 'single_column',
    sourceItemCount: 1,
    blocks: [
      {
        sourceItemIndex: 0,
        order: 0,
        text,
        coordinateQuality: 'page_only',
        rect: null,
        coordinateReason: 'MISSING_GEOMETRY',
      },
    ],
    errorCode: null,
  }));
  if (partialParse)
    pages.push({
      pageIndex: pages.length,
      geometry: null,
      layout: 'no_text',
      sourceItemCount: 0,
      blocks: [],
      errorCode: 'NO_EXTRACTABLE_TEXT',
    });
  const parsed = await db.publishParse({
    createdAt: now,
    candidate: {
      schemaVersion: 1,
      documentVersionId: v.id,
      pdfSha256: v.pdfSha256,
      parserVersion: 'pdfjs-6.5.438/pov-text-1',
      configVersion: 'digital-text-v1',
      configSha256: sha('storage-fixture-config'),
      status: partialParse ? 'partial' : 'completed',
      pageCount: pages.length,
      pages,
    },
  });
  const note = {
    id: randomUUID(),
    paperId: a.id,
    text: 'Owned user note must survive AI rerun',
    createdAt: now,
  };
  db.transaction((w) => w.putNote(note));
  const read = () =>
    new DatabaseSync(join(f.root, 'library.sqlite'), {
      readOnly: true,
      allowExtension: false,
    });
  return {
    ...f,
    db,
    paperId: a.id,
    documentVersionId: v.id,
    parsed,
    note,
    read,
    close() {
      db.close();
      f.dispose();
    },
  };
}
