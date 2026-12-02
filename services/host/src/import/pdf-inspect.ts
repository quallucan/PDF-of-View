import { createHash } from 'node:crypto';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { workerEnvironment } from '../platform/process-supervisor.js';
import { ImportError, importFailure } from './errors.js';
export type PdfInfo = {
  sha256: string;
  byteLength: number;
  pageCount: number;
  title: string | null;
  subject: string | null;
  keywords: string | null;
};
export const PDF_INSPECTION_PHASES = [
  'worker_started',
  'input_ready',
  'loading_engine',
  'engine_ready',
  'loading_document',
  'document_ready',
  'result_ready',
] as const;
export type PdfInspectionPhase = (typeof PDF_INSPECTION_PHASES)[number];
export type PdfInspectionDiagnostic = Readonly<{
  event:
    | 'spawn'
    | 'progress'
    | 'output'
    | 'timeout'
    | 'cancelled'
    | 'output_limit'
    | 'error'
    | 'close';
  phase: PdfInspectionPhase | null;
  elapsedMs: number;
  workerElapsedMs: number | null;
  pid: number | null;
  code: string | null;
  exitCode: number | null;
  signal: NodeJS.Signals | null;
}>;
export type PdfBudget = {
  maxBytes?: number;
  maxPages?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
  onDiagnostic?: (event: PdfInspectionDiagnostic) => void;
};
export async function inspectPdf(
  input: Uint8Array,
  budget: PdfBudget = {},
): Promise<PdfInfo> {
  if (
    (budget.signal !== undefined && !(budget.signal instanceof AbortSignal)) ||
    (budget.onDiagnostic !== undefined &&
      typeof budget.onDiagnostic !== 'function')
  )
    return importFailure('INVALID_PDF_BUDGET');
  if (budget.signal?.aborted) return importFailure('PDF_INSPECTION_CANCELLED');
  const maximum = budget.maxBytes ?? 32 * 1024 * 1024,
    pages = budget.maxPages ?? 1000,
    timeout = budget.timeoutMs ?? 5000;
  if (
    !Number.isSafeInteger(maximum) ||
    maximum < 1 ||
    maximum > 64 * 1024 * 1024 ||
    !Number.isInteger(pages) ||
    pages < 1 ||
    pages > 10000 ||
    !Number.isInteger(timeout) ||
    timeout < 1 ||
    timeout > 30000
  )
    return importFailure('INVALID_PDF_BUDGET');
  if (!(input instanceof Uint8Array) || input.byteLength > maximum)
    return importFailure('PDF_BYTE_LIMIT');
  const bytes = Buffer.from(input);
  if (!/^%PDF-(?:1\.[0-7]|2\.0)/.test(bytes.subarray(0, 9).toString('ascii')))
    return importFailure('INVALID_PDF_HEADER');
  const root = mkdtempSync(join(tmpdir(), 'pov-pdf-inspect-')),
    sha256 = createHash('sha256').update(bytes).digest('hex');
  try {
    writeFileSync(join(root, 'input.pdf'), bytes, { flag: 'wx', mode: 0o600 });
    return await new Promise<PdfInfo>((resolve, reject) => {
      const started = process.hrtime.bigint(),
        child = spawn(
          process.execPath,
          [
            '--max-old-space-size=128',
            fileURLToPath(
              new URL(
                '../../dist/import/pdf-inspect-worker.js',
                import.meta.url,
              ),
            ),
          ],
          {
            cwd: root,
            env: workerEnvironment(root),
            shell: false,
            windowsHide: true,
            stdio: ['pipe', 'pipe', 'pipe'],
          },
        );
      const output: Buffer[] = [];
      let outputSize = 0,
        stderrSize = 0,
        failure: string | undefined,
        phase: PdfInspectionPhase | null = null,
        workerElapsedMs: number | null = null,
        lastSeq = 0,
        lastPhase = -1,
        stderrPending = '',
        discardLine = false,
        terminationRequested = false,
        closed = false,
        firstOutput = false;
      const report = (
        event: PdfInspectionDiagnostic['event'],
        code: string | null = null,
        exitCode: number | null = null,
        signal: NodeJS.Signals | null = null,
      ) => {
        try {
          budget.onDiagnostic?.(
            Object.freeze({
              event,
              phase,
              elapsedMs: Number(process.hrtime.bigint() - started) / 1e6,
              workerElapsedMs,
              pid: child.pid ?? null,
              code,
              exitCode,
              signal,
            }),
          );
        } catch {
          /* A trusted diagnostic sink must not change a domain result. */
        }
      };
      const stop = (code: string) => {
        if (closed || terminationRequested) return;
        terminationRequested = true;
        failure ??= code;
        child.kill('SIGKILL');
        report(
          code === 'PDF_INSPECTION_TIMEOUT'
            ? 'timeout'
            : code === 'PDF_INSPECTION_CANCELLED'
              ? 'cancelled'
              : 'output_limit',
          failure,
        );
      };
      const timer = setTimeout(() => stop('PDF_INSPECTION_TIMEOUT'), timeout),
        abort = () => stop('PDF_INSPECTION_CANCELLED');
      report('spawn');
      budget.signal?.addEventListener('abort', abort, { once: true });
      if (budget.signal?.aborted) abort();
      const progress = (line: string) => {
        if (line.length > 512) return;
        try {
          const v = JSON.parse(line);
          if (
            !v ||
            typeof v !== 'object' ||
            Array.isArray(v) ||
            Object.keys(v).sort().join(',') !==
              'elapsedMs,kind,phase,schemaVersion,seq' ||
            v.kind !== 'pdf-inspection-progress' ||
            v.schemaVersion !== 1 ||
            !Number.isInteger(v.seq) ||
            v.seq !== lastSeq + 1 ||
            typeof v.phase !== 'string' ||
            !Number.isFinite(v.elapsedMs) ||
            v.elapsedMs < 0 ||
            v.elapsedMs > 30000 ||
            (workerElapsedMs !== null && v.elapsedMs < workerElapsedMs)
          )
            return;
          const index = PDF_INSPECTION_PHASES.indexOf(
            v.phase as PdfInspectionPhase,
          );
          if (index <= lastPhase) return;
          lastSeq = v.seq;
          lastPhase = index;
          phase = PDF_INSPECTION_PHASES[index]!;
          workerElapsedMs = v.elapsedMs;
          report('progress');
        } catch {
          /* Non-protocol stderr is counted, never retained or exposed. */
        }
      };
      child.stdout.on('data', (data: Buffer) => {
        outputSize += data.length;
        if (outputSize > 64 * 1024) {
          stop('PDF_OUTPUT_LIMIT');
          return;
        }
        output.push(Buffer.from(data));
        if (!firstOutput) {
          firstOutput = true;
          report('output');
        }
      });
      child.stderr.on('data', (data: Buffer) => {
        stderrSize += data.length;
        if (stderrSize > 16 * 1024) {
          stop('PDF_OUTPUT_LIMIT');
          return;
        }
        const text = data.toString('utf8');
        for (const ch of text) {
          if (ch === String.fromCharCode(10)) {
            if (!discardLine) progress(stderrPending);
            stderrPending = '';
            discardLine = false;
          } else if (!discardLine) {
            stderrPending += ch;
            if (stderrPending.length > 512) {
              stderrPending = '';
              discardLine = true;
            }
          }
        }
      });
      child.on('error', () => {
        failure ??= 'PDF_INSPECTION_FAILED';
        report('error', failure);
      });
      child.stdin.on('error', () => {});
      child.on('close', (status, signal) => {
        if (closed) return;
        closed = true;
        clearTimeout(timer);
        budget.signal?.removeEventListener('abort', abort);
        let info: PdfInfo | undefined;
        if (!failure) {
          try {
            const value = JSON.parse(
              new TextDecoder('utf-8', { fatal: true }).decode(
                Buffer.concat(output),
              ),
            );
            if (!value || typeof value !== 'object') throw Error();
            if (value.ok === false) {
              const allowed = [
                'PDF_PAGE_LIMIT',
                'PDF_BYTE_LIMIT',
                'INVALID_PDF',
                'ENCRYPTED_PDF',
              ];
              failure = allowed.includes(value.code)
                ? value.code
                : 'PDF_INSPECTION_FAILED';
            } else {
              info = value.info as PdfInfo;
              if (
                status !== 0 ||
                value.ok !== true ||
                !info ||
                info.sha256 !== sha256 ||
                info.byteLength !== bytes.length ||
                !Number.isInteger(info.pageCount) ||
                info.pageCount < 1 ||
                info.pageCount > pages ||
                ['title', 'subject', 'keywords'].some((k) => {
                  const s = info![k as 'title' | 'subject' | 'keywords'];
                  return (
                    s !== null && (typeof s !== 'string' || s.length > 4096)
                  );
                })
              )
                throw Error();
            }
          } catch {
            failure = 'PDF_INSPECTION_FAILED';
          }
        }
        report('close', failure ?? null, status, signal ?? null);
        if (failure) reject(new ImportError(failure));
        else resolve(info!);
      });
      child.stdin.end(
        JSON.stringify({
          root,
          relativePath: 'input.pdf',
          sha256,
          byteLength: bytes.length,
          maxBytes: maximum,
          maxPages: pages,
        }),
      );
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}
