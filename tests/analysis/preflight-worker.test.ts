import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inspectPdf } from '../../services/host/src/import/pdf-inspect.js';
import { ImportService } from '../../services/host/src/import/import-service.js';
import { openLibrary } from '../../services/host/src/storage/database.js';
import { fixture } from '../storage/fixtures.js';
const root = fileURLToPath(new URL('../../', import.meta.url));
describe('B09 actual PDF preflight stage diagnostics, no model or paid API', () => {
  it('original5000ms path reports engine and document stages with valid native info', async () => {
    const events: any[] = [];
    const r = await inspectPdf(
      readFileSync(join(root, 'tests/fixtures/analysis/conference-review.pdf')),
      { onDiagnostic: (e: any) => events.push(e) } as any,
    );
    expect(r.pageCount).toBe(1);
    expect(
      events.filter((e) => e.event === 'progress').map((e) => e.phase),
    ).toEqual([
      'worker_started',
      'input_ready',
      'loading_engine',
      'engine_ready',
      'loading_document',
      'document_ready',
      'result_ready',
    ]);
    expect(events.at(-1)).toMatchObject({
      event: 'close',
      code: null,
      exitCode: 0,
    });
    expect(events.every((e) => e.elapsedMs < 5000)).toBe(true);
    expect(JSON.stringify(events)).not.toContain(root);
  });
  it('ImportService forwards host-only diagnostics without writing local paths into portable Job or Paper', async () => {
    const f = fixture(),
      db = await openLibrary(f.root),
      events: any[] = [];
    try {
      const r = await new ImportService({
        library: db,
        onInspectionDiagnostic: (v: any) => events.push(v),
      } as any).importFile(
        join(root, 'tests/fixtures/analysis/letter-experiment.pdf'),
      );
      expect(r.status).toBe('completed');
      expect(
        events.some(
          (e) => e.event === 'progress' && e.phase === 'engine_ready',
        ),
      ).toBe(true);
      expect(JSON.stringify(db.getJob(r.jobId))).not.toContain(f.root);
      expect(JSON.stringify(db.getPaper(r.paperId!))).not.toContain(f.root);
    } finally {
      db.close();
      f.dispose();
    }
  });
});

it('keeps original5s viable under per-module loading latency by using the already-shipped pinned single engine image', () => {
  const worker = readFileSync(
    join(root, 'services/host/src/import/pdf-inspect-worker.ts'),
    'utf8',
  );
  expect(worker).toContain('pdf-lib/dist/pdf-lib.min.js');
  expect(worker).not.toContain("await import('pdf-lib')");
  const metadata = JSON.parse(
    readFileSync(join(root, 'node_modules/pdf-lib/package.json'), 'utf8'),
  );
  expect(metadata).toMatchObject({ version: '1.17.1', license: 'MIT' });
});
