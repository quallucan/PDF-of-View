import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openLibrary } from '../../services/host/src/storage/database.js';
import { ImportService } from '../../services/host/src/import/import-service.js';
import { ParserService } from '../../services/host/src/parsing/parser-service.js';
import { snapshotAnalysisSource } from '../../services/host/src/analysis/service.js';
import { fixture } from '../storage/fixtures.js';
import { analysisDatasetIdentity } from '../../tools/b09-analysis-check.mjs';
const root = fileURLToPath(new URL('../../', import.meta.url));
describe('B09 actual synthetic PDF/import/parser/SQLite controls, not model quality', () => {
  for (const id of ['conference-review', 'letter-experiment'])
    it(
      'binds actual parser-owned evidence and four-metadata unknowns for ' + id,
      async () => {
        const f = fixture(),
          db = await openLibrary(f.root);
        try {
          const imported = await new ImportService({ library: db }).importFile(
            join(root, 'tests/fixtures/analysis', id + '.pdf'),
          );
          expect(imported.paperId).toBeTruthy();
          const doc = db.listDocumentVersions(imported.paperId!)[0]!,
            dataset = analysisDatasetIdentity(root);
          expect(doc.pdfSha256).toBe(
            dataset.manifest.files[id + '.pdf'].sha256,
          );
          await new ParserService({ library: db }).parse(doc.id);
          const s = snapshotAnalysisSource(db, doc.id),
            text = s.blocks.map((b) => b.text).join(' '),
            expected = dataset.annotation.cases.find(
              (c: any) => c.id === id,
            )!.expected;
          expect(text).toContain(expected.number.rawText);
          expect(text).toContain(expected.number.unit);
          expect(text).toContain(expected.number.condition);
          expect(
            s.blocks.every(
              (b) =>
                b.pdfSha256 === doc.pdfSha256 &&
                b.parseArtifactId === s.artifact.id &&
                b.pageIndex === 0,
            ),
          ).toBe(true);
          expect((s.metadata.firstAffiliation as any).state).toBe(
            'needs_confirmation',
          );
          expect((s.metadata.publicationDate as any).value).toBeNull();
        } finally {
          db.close();
          f.dispose();
        }
      },
    );
});
