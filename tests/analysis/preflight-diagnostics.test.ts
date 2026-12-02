import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { readFileSync } from 'node:fs';
import { inspectPdf } from '../../services/host/src/import/pdf-inspect.js';
const mocked = vi.hoisted(() => ({ spawn: vi.fn() }));
vi.mock('node:child_process', () => ({ spawn: mocked.spawn }));
const NL = String.fromCharCode(10),
  input = readFileSync(
    new URL('../fixtures/analysis/conference-review.pdf', import.meta.url),
  );
let chunks: string[],
  hung: boolean,
  invalidOutput: boolean,
  pageLimit: boolean,
  child: any;
const frame = (
  phase: string,
  seq: number,
  extra: Record<string, unknown> = {},
) =>
  JSON.stringify({
    kind: 'pdf-inspection-progress',
    schemaVersion: 1,
    seq,
    phase,
    elapsedMs: seq,
    ...extra,
  }) + NL;
beforeEach(() => {
  chunks = [];
  hung = false;
  invalidOutput = false;
  pageLimit = false;
  mocked.spawn.mockReset();
  mocked.spawn.mockImplementation(() => {
    child = new EventEmitter();
    child.pid = 4321;
    child.stdout = new PassThrough();
    child.stderr = new PassThrough();
    child.stdin = new EventEmitter();
    child.kill = vi.fn((signal: string) => {
      queueMicrotask(() => child.emit('close', null, signal));
      return true;
    });
    child.stdin.end = (s: string) => {
      const v = JSON.parse(s);
      queueMicrotask(() => {
        for (const x of chunks) child.stderr.write(x);
        if (child.kill.mock.calls.length || hung) return;
        if (pageLimit)
          child.stdout.write(
            JSON.stringify({ ok: false, code: 'PDF_PAGE_LIMIT' }),
          );
        else if (invalidOutput) child.stdout.write('not-json');
        else
          child.stdout.write(
            JSON.stringify({
              ok: true,
              info: {
                sha256: v.sha256,
                byteLength: v.byteLength,
                pageCount: 1,
                title: null,
                subject: null,
                keywords: null,
              },
            }),
          );
        child.emit('close', 0, null);
      });
    };
    return child;
  });
});
afterEach(() => vi.restoreAllMocks());
describe('B09 original PDF inspection host diagnostics, controlled child fixtures not native acceptance', () => {
  it('control preserves the old successful info and isolated worker limits', async () => {
    const r = await inspectPdf(input);
    expect(r.pageCount).toBe(1);
    const args = mocked.spawn.mock.calls[0]!;
    expect(args[1][0]).toBe('--max-old-space-size=128');
    expect(args[2].env.PATH).toBe('');
    expect(args[2].shell).toBe(false);
    expect(args[1].some((s: string) => s === '--import')).toBe(false);
  });
  it('emits bounded sanitized spawn, ordered phase and successful close diagnostics', async () => {
    chunks = [
      frame('worker_started', 1),
      frame('input_ready', 2),
      frame('loading_engine', 3),
      frame('engine_ready', 4),
      frame('loading_document', 5),
      frame('document_ready', 6),
      frame('result_ready', 7),
    ];
    const events: any[] = [];
    await inspectPdf(input, {
      onDiagnostic: (e: any) => events.push(e),
    } as any);
    expect(events[0]).toMatchObject({ event: 'spawn', pid: 4321 });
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
      phase: 'result_ready',
      code: null,
      exitCode: 0,
    });
    expect(
      events.every((e) => Number.isFinite(e.elapsedMs) && e.elapsedMs >= 0),
    ).toBe(true);
    expect(JSON.stringify(events)).not.toContain('pov-pdf-inspect-');
  });
  it('assembles fragmented phase lines without changing stdout JSON semantics', async () => {
    const s = frame('loading_engine', 1);
    chunks = [s.slice(0, 8), s.slice(8, 31), s.slice(31)];
    const e: any[] = [];
    expect(
      (await inspectPdf(input, { onDiagnostic: (v: any) => e.push(v) } as any))
        .pageCount,
    ).toBe(1);
    expect(e.filter((v) => v.event === 'progress')).toHaveLength(1);
    expect(e.at(-1).phase).toBe('loading_engine');
  });
  it('ignores warnings, arbitrary fields and unsafe values rather than leaking stderr', async () => {
    const secret = 'UNTRUSTED_DIAGNOSTIC_TEXT_DO_NOT_PERSIST';
    chunks = [
      secret + NL,
      frame('worker_started', 1),
      frame('loading_engine', 2, { rawText: secret, path: '/outside/private' }),
      frame(secret, 2),
    ];
    const e: any[] = [];
    await inspectPdf(input, { onDiagnostic: (v: any) => e.push(v) } as any);
    expect(e.at(-1)).toMatchObject({ event: 'close', phase: 'worker_started' });
    expect(JSON.stringify(e)).not.toContain(secret);
    expect(JSON.stringify(e)).not.toContain('outside');
  });
  it('rejects duplicate sequence and backwards phase or time reports', async () => {
    chunks = [
      frame('worker_started', 1),
      frame('loading_engine', 2),
      frame('input_ready', 3),
      frame('engine_ready', 2),
      frame('engine_ready', 3, { elapsedMs: 0 }),
    ];
    const e: any[] = [];
    await inspectPdf(input, { onDiagnostic: (v: any) => e.push(v) } as any);
    expect(e.filter((v) => v.event === 'progress').map((v) => v.phase)).toEqual(
      ['worker_started', 'loading_engine'],
    );
    expect(e.at(-1).phase).toBe('loading_engine');
  });
  it('keeps the original timeout code and hard kill while reporting the last known phase', async () => {
    chunks = [frame('worker_started', 1), frame('loading_engine', 2)];
    hung = true;
    const e: any[] = [];
    await expect(
      inspectPdf(input, {
        timeoutMs: 10,
        onDiagnostic: (v: any) => e.push(v),
      } as any),
    ).rejects.toThrow('PDF_INSPECTION_TIMEOUT');
    expect(child.kill).toHaveBeenCalledWith('SIGKILL');
    expect(e).toContainEqual(
      expect.objectContaining({
        event: 'timeout',
        phase: 'loading_engine',
        code: 'PDF_INSPECTION_TIMEOUT',
      }),
    );
    expect(e.at(-1)).toMatchObject({
      event: 'close',
      code: 'PDF_INSPECTION_TIMEOUT',
      phase: 'loading_engine',
    });
  });
  it('keeps original cancellation and reports cancellation without another child', async () => {
    chunks = [frame('worker_started', 1)];
    hung = true;
    const a = new AbortController(),
      e: any[] = [],
      promise = inspectPdf(input, {
        signal: a.signal,
        onDiagnostic: (v: any) => e.push(v),
      } as any);
    queueMicrotask(() => a.abort());
    await expect(promise).rejects.toThrow('PDF_INSPECTION_CANCELLED');
    expect(mocked.spawn).toHaveBeenCalledTimes(1);
    expect(e.at(-1)).toMatchObject({
      event: 'close',
      code: 'PDF_INSPECTION_CANCELLED',
    });
  });
  it('does not allow a throwing diagnostic consumer to change valid business results', async () => {
    chunks = [frame('worker_started', 1)];
    expect(
      (
        await inspectPdf(input, {
          onDiagnostic: () => {
            throw Error('PRIVATE_SINK_FAILURE');
          },
        } as any)
      ).pageCount,
    ).toBe(1);
  });
  it.each([null, 1, {}, 'not-a-function'])(
    'rejects an invalid internal diagnostic callback before any I/O or spawn: %j',
    async (value) => {
      await expect(
        inspectPdf(input, { onDiagnostic: value } as any),
      ).rejects.toThrow('INVALID_PDF_BUDGET');
      expect(mocked.spawn).not.toHaveBeenCalled();
    },
  );
  it('retains the16KiB stderr cap including diagnostic traffic', async () => {
    chunks = ['x'.repeat(16385)];
    const e: any[] = [];
    await expect(
      inspectPdf(input, { onDiagnostic: (v: any) => e.push(v) } as any),
    ).rejects.toThrow('PDF_OUTPUT_LIMIT');
    expect(child.kill).toHaveBeenCalledWith('SIGKILL');
    expect(e.at(-1)).toMatchObject({
      event: 'close',
      code: 'PDF_OUTPUT_LIMIT',
    });
  });
  it('retains failed final-stdout validation even after valid progress', async () => {
    chunks = [frame('worker_started', 1), frame('engine_ready', 2)];
    invalidOutput = true;
    const e: any[] = [];
    await expect(
      inspectPdf(input, { onDiagnostic: (v: any) => e.push(v) } as any),
    ).rejects.toThrow('PDF_INSPECTION_FAILED');
    expect(e.at(-1)).toMatchObject({
      event: 'close',
      code: 'PDF_INSPECTION_FAILED',
    });
  });
  it('retains real parser rejection codes independently of diagnostic phase', async () => {
    chunks = [frame('worker_started', 1), frame('loading_document', 2)];
    pageLimit = true;
    const e: any[] = [];
    await expect(
      inspectPdf(input, { onDiagnostic: (v: any) => e.push(v) } as any),
    ).rejects.toThrow('PDF_PAGE_LIMIT');
    expect(e.at(-1)).toMatchObject({
      event: 'close',
      phase: 'loading_document',
      code: 'PDF_PAGE_LIMIT',
    });
  });
  it('ignores an oversized single diagnostic line without retaining untrusted content', async () => {
    chunks = [
      JSON.stringify({
        kind: 'pdf-inspection-progress',
        phase: 'worker_started',
        data: 'X'.repeat(2048),
      }) + NL,
      frame('worker_started', 1),
    ];
    const e: any[] = [];
    await inspectPdf(input, { onDiagnostic: (v: any) => e.push(v) } as any);
    expect(e.at(-1)).toMatchObject({ event: 'close', phase: 'worker_started' });
    expect(JSON.stringify(e)).not.toContain('XXXX');
  });
});

it('collector persists bounded import diagnostics before the missing-paper guard without a provider call', () => {
  const source = readFileSync(
      new URL('../../tools/b09-analysis-check.mjs', import.meta.url),
      'utf8',
    ),
    save = source.indexOf('import-diagnostics.json'),
    guard = source.indexOf('if (!imported.paperId)');
  expect(save).toBeGreaterThan(-1);
  expect(save).toBeLessThan(guard);
  expect(source).toContain('onInspectionDiagnostic');
});

it('still hard-kills a child at deadline after an earlier process error and preserves first failure', async () => {
  hung = true;
  const events: any[] = [],
    pending = inspectPdf(input, {
      timeoutMs: 10,
      onDiagnostic: (e: any) => events.push(e),
    } as any).catch((e) => e);
  queueMicrotask(() =>
    child.emit(
      'error',
      Object.assign(new Error('owned synthetic child error'), {
        code: 'SYNTHETIC_CHILD_ERROR',
      }),
    ),
  );
  await new Promise((r) => setTimeout(r, 35));
  try {
    expect(child.kill).toHaveBeenCalledWith('SIGKILL');
  } finally {
    child.emit('close', null, 'SIGKILL');
  }
  const error = await pending;
  expect(error.code).toBe('PDF_INSPECTION_FAILED');
  expect(events.at(-1)).toMatchObject({
    event: 'close',
    code: 'PDF_INSPECTION_FAILED',
  });
});
