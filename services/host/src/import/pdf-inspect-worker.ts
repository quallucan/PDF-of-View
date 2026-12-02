import { readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolvePackageFile } from '../platform/paths.js';
// Page/metadata preflight only. No rendering, text extraction, scripts, model,
// tools, source discovery or network; an owned bounded process, not an OS sandbox.
// The pinned package already ships this self-contained image. Avoid the
// high-fanout CJS barrel graph inside the same hard inspection deadline.
const loadEngine = createRequire(import.meta.url);
const started = process.hrtime.bigint();
let sequence = 0;
const progress = (phase: string) =>
  process.stderr.write(
    JSON.stringify({
      kind: 'pdf-inspection-progress',
      schemaVersion: 1,
      seq: ++sequence,
      phase,
      elapsedMs: Number(process.hrtime.bigint() - started) / 1e6,
    }) + String.fromCharCode(10),
  );
const emit = (value: unknown) => {
  progress('result_ready');
  process.stdout.write(JSON.stringify(value) + String.fromCharCode(10));
};
async function main(): Promise<void> {
  progress('worker_started');
  let source = '',
    size = 0;
  for await (const part of process.stdin) {
    size += Buffer.byteLength(part);
    if (size > 8192) throw Error('input');
    source += String(part);
  }
  const value = JSON.parse(source);
  if (
    typeof value.root !== 'string' ||
    value.root.length > 4096 ||
    value.relativePath !== 'input.pdf' ||
    !/^[a-f0-9]{64}$/.test(value.sha256) ||
    !Number.isSafeInteger(value.byteLength) ||
    !Number.isSafeInteger(value.maxBytes) ||
    value.maxBytes < 1 ||
    value.maxBytes > 64 * 1024 * 1024 ||
    !Number.isInteger(value.maxPages) ||
    value.maxPages < 1 ||
    value.maxPages > 10000
  )
    throw Error('input');
  progress('input_ready');
  const path = await resolvePackageFile(value.root, 'input.pdf', value.sha256);
  if (
    statSync(path).size !== value.byteLength ||
    value.byteLength > value.maxBytes
  ) {
    emit({ ok: false, code: 'PDF_BYTE_LIMIT' });
    return;
  }
  progress('loading_engine');
  let engine: typeof import('pdf-lib');
  try {
    engine = loadEngine(
      'pdf-lib/dist/pdf-lib.min.js',
    ) as typeof import('pdf-lib');
  } catch {
    emit({ ok: false, code: 'PDF_INSPECTION_FAILED' });
    process.exitCode = 1;
    return;
  }
  progress('engine_ready');
  const { PDFDocument, EncryptedPDFError } = engine;
  try {
    progress('loading_document');
    const pdf = await PDFDocument.load(new Uint8Array(readFileSync(path)), {
        updateMetadata: false,
        ignoreEncryption: false,
        throwOnInvalidObject: true,
      }),
      pageCount = pdf.getPageCount();
    progress('document_ready');
    if (pageCount < 1 || pageCount > value.maxPages) {
      emit({ ok: false, code: 'PDF_PAGE_LIMIT' });
      return;
    }
    const trim = (s: string | undefined) =>
      typeof s === 'string' ? s.slice(0, 4096).trim() || null : null;
    emit({
      ok: true,
      info: {
        sha256: value.sha256,
        byteLength: value.byteLength,
        pageCount,
        title: trim(pdf.getTitle()),
        subject: trim(pdf.getSubject()),
        keywords: trim(pdf.getKeywords()),
      },
    });
  } catch (error) {
    emit({
      ok: false,
      code:
        error instanceof EncryptedPDFError ? 'ENCRYPTED_PDF' : 'INVALID_PDF',
    });
  }
}
main().catch(() => {
  emit({ ok: false, code: 'PDF_INSPECTION_FAILED' });
  process.exitCode = 1;
});
