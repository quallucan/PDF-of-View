// Copyright (c) 2026 quallucan
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  rmSync,
  existsSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { finalizeAnalysisEvaluation } from '../../tools/b09-analysis-check.mjs';
import { filesBelow } from '../../tools/runtime-common.mjs';
const roots: string[] = [];
afterEach(() => {
  vi.restoreAllMocks();
  for (const root of roots.splice(0))
    rmSync(root, { recursive: true, force: true });
});
const err = (code: string) =>
  Object.assign(Error('PRIVATE_TERMINAL_ERROR_BODY'), { code });
const hash = (bytes: string | Uint8Array) =>
  createHash('sha256').update(bytes).digest('hex');
type Options = {
  first?: string;
  modelError?: unknown;
  libraryError?: unknown;
  projectionError?: unknown;
  collision?: string;
  writeError?: string;
  enumerateError?: boolean;
  hashError?: string;
  invalidHash?: boolean;
  enumeration?: string[];
  unknown?: boolean;
};
async function exercise(options: Options = {}) {
  const output = mkdtempSync(join(tmpdir(), 'pov-c3-owned-'));
  roots.push(output);
  const events: string[] = [],
    writes: string[] = [],
    hashedPaths: string[] = [];
  const save = (file: string, value: any) => {
    writes.push(file);
    if (options.writeError === file) throw err('EACCES');
    mkdirSync(dirname(join(output, file)), { recursive: true });
    writeFileSync(join(output, file), JSON.stringify(value, null, 2) + '\n', {
      flag: 'wx',
    });
  };
  save('a-owned.json', { owned: true });
  save('z-owned.json', { owned: true });
  if (options.collision) save(options.collision, { priorOwnedBytes: true });
  writes.length = 0;
  const report: any = {
    schemaVersion: 1,
    mock: true,
    status: options.first ? 'failed' : 'passed',
    permissionsClosedAfterOperation: true,
    totalsKnown: !options.unknown,
    totals: options.unknown
      ? { requests: null, tokens: null, costUsd: null }
      : { requests: 2, tokens: 100, costUsd: 0.001 },
    files: {},
    cases: [],
  };
  const originalTotals = structuredClone(report.totals),
    controller = new AbortController();
  let returned: unknown,
    thrown: unknown,
    projectionCalls = 0;
  try {
    returned = await finalizeAnalysisEvaluation({
      controller,
      timer: undefined,
      output,
      report,
      failure: options.first ?? null,
      models: {
        async close() {
          events.push('model-close');
          if (Object.hasOwn(options, 'modelError')) throw options.modelError;
        },
      },
      library: {
        close() {
          events.push('library-close');
          if (Object.hasOwn(options, 'libraryError'))
            throw options.libraryError;
        },
      },
      refreshAccounting: () => {
        projectionCalls++;
        if (Object.hasOwn(options, 'projectionError'))
          throw options.projectionError;
        return {
          known: !options.unknown,
          complete: options.unknown
            ? null
            : { ...originalTotals, toolCalls: 1 },
          knownSubtotal: {
            requests: 2,
            tokens: 100,
            toolCalls: 1,
            costUsd: 0.001,
          },
          reservations: { requests: 0, toolCalls: 0, tokens: 0, costUsd: 0 },
          dispatchWitnesses: 1,
        };
      },
      save,
      filesBelow: () => {
        events.push('enumerate');
        if (options.enumerateError) throw err('EACCES');
        return options.enumeration ?? filesBelow(output);
      },
      shaFile: async (path: string) => {
        hashedPaths.push(path);
        if (options.hashError && path === join(output, options.hashError))
          throw err('EACCES');
        if (options.invalidHash) return 'not-a-sha256';
        return hash(readFileSync(path));
      },
    });
  } catch (e) {
    thrown = e;
  }
  const parsed = (name: string) =>
    existsSync(join(output, name))
      ? JSON.parse(readFileSync(join(output, name), 'utf8'))
      : undefined;
  return {
    output,
    hashedPaths,
    report,
    returned,
    thrown,
    events,
    writes,
    parsed,
    controller,
    projectionCalls,
    originalTotals,
  };
}
describe('F03-C3 real production terminal sealing, owned wx files and explicit resource faults', () => {
  it.each(['modelError', 'libraryError'] as const)(
    'preserves the original operation failure after %s and still seals remaining evidence',
    async (key) => {
      const x = await exercise({
        first: 'MODEL_NETWORK_ERROR',
        [key]: err('EACCES'),
      });
      expect(x.thrown).toBeUndefined();
      expect(x.returned).toBe('MODEL_NETWORK_ERROR');
      expect(x.events.slice(0, 2)).toEqual(['model-close', 'library-close']);
      expect(x.controller.signal.aborted).toBe(true);
      expect(x.parsed('report.json').status).toBe('failed');
      expect(x.parsed('report.json').permissionsClosedAfterOperation).toBe(
        false,
      );
      expect(x.report.totals).toEqual(x.originalTotals);
      expect(x.report.totalsKnown).toBe(true);
      expect(x.parsed('failure.json').code).toBe('MODEL_NETWORK_ERROR');
      expect(x.parsed('attempt-accounting-index.json').totals.known).toBe(true);
    },
  );
  it('latches the first cleanup error while independently trying both resources once', async () => {
    const x = await exercise({
      modelError: err('EACCES'),
      libraryError: err('EPERM'),
    });
    expect(x.thrown).toBeUndefined();
    expect(x.returned).toBe('EACCES');
    expect(x.events.filter((s) => s.endsWith('close'))).toEqual([
      'model-close',
      'library-close',
    ]);
    expect(x.parsed('report.json').status).toBe('failed');
    expect(x.report.permissionsClosedAfterOperation).toBe(false);
    expect(x.parsed('evaluation-finalization.json')).toMatchObject({
      kind: 'pov-analysis-evaluation-finalization-1',
      notReportV2OrFinancialReceipt: true,
      resources: { models: 'failed', library: 'failed' },
    });
  });
  it.each([null, undefined, false, 0, ''])(
    'does not turn falsy close throw %s into success or erase a previous cause',
    async (value) => {
      const x = await exercise({
        modelError: value,
        first: 'MODEL_TOOL_FAILED',
      });
      expect(x.thrown).toBeUndefined();
      expect(x.returned).toBe('MODEL_TOOL_FAILED');
      expect(x.report.permissionsClosedAfterOperation).toBe(false);
      expect(x.parsed('evaluation-finalization.json').resources.models).toBe(
        'failed',
      );
      expect(x.parsed('report.json').status).toBe('failed');
    },
  );
  it('keeps the original failure when Host projection throws, seals its diagnostic and refuses invented zero totals', async () => {
    const x = await exercise({
      first: 'MODEL_TOOL_FAILED',
      projectionError: err('EACCES'),
    });
    expect(x.thrown).toBeUndefined();
    expect(x.returned).toBe('MODEL_TOOL_FAILED');
    expect(x.projectionCalls).toBe(1);
    expect(x.report.totalsKnown).toBe(false);
    expect(x.report.totals).toEqual({
      requests: null,
      tokens: null,
      costUsd: null,
    });
    expect(x.parsed('accounting-seal-failure.json').firstFailure).toBe(
      'MODEL_TOOL_FAILED',
    );
    expect(x.parsed('report.json').status).toBe('failed');
  });
  it('fails closed on a first projection failure rather than certify the old report subtotal', async () => {
    const x = await exercise({ projectionError: err('EACCES') });
    expect(x.thrown).toBeUndefined();
    expect(x.returned).toBe('EACCES');
    expect(x.report.totalsKnown).toBe(false);
    expect(x.parsed('report.json').status).toBe('failed');
  });
  it('retains known consumption and first cause across a real accounting-index wx collision', async () => {
    const x = await exercise({
      first: 'MODEL_NETWORK_ERROR',
      collision: 'attempt-accounting-index.json',
    });
    expect(x.thrown).toBeUndefined();
    expect(x.returned).toBe('MODEL_NETWORK_ERROR');
    expect(x.parsed('attempt-accounting-index.json')).toEqual({
      priorOwnedBytes: true,
    });
    expect(
      x.writes.filter((s) => s === 'attempt-accounting-index.json'),
    ).toHaveLength(1);
    expect(x.report.totalsKnown).toBe(true);
    expect(x.report.totals).toEqual(x.originalTotals);
    expect(x.parsed('report.json').status).toBe('failed');
  });
  it('does not let an existing failure file replace the operation cause or get overwritten', async () => {
    const x = await exercise({
      first: 'MODEL_TOOL_FAILED',
      collision: 'failure.json',
    });
    expect(x.thrown).toBeUndefined();
    expect(x.returned).toBe('MODEL_TOOL_FAILED');
    expect(x.parsed('failure.json')).toEqual({ priorOwnedBytes: true });
    expect(x.writes.filter((s) => s === 'failure.json')).toHaveLength(1);
    expect(x.parsed('report.json').status).toBe('failed');
  });
  it('required finalization observation save failure cannot suppress final report or original cause', async () => {
    const x = await exercise({
      first: 'MODEL_TOOL_FAILED',
      writeError: 'evaluation-finalization.json',
    });
    expect(x.thrown).toBeUndefined();
    expect(x.returned).toBe('MODEL_TOOL_FAILED');
    expect(
      x.writes.filter((s) => s === 'evaluation-finalization.json'),
    ).toHaveLength(1);
    expect(x.parsed('report.json').status).toBe('failed');
  });
  it('file enumeration failure still permits one failed report/failure-file write', async () => {
    const x = await exercise({ enumerateError: true });
    expect(x.thrown).toBeUndefined();
    expect(x.returned).toBe('EACCES');
    expect(x.events.filter((s) => s === 'enumerate')).toHaveLength(1);
    expect(x.parsed('report.json').status).toBe('failed');
    expect(x.parsed('failure.json').code).toBe('EACCES');
  });
  it('one failed file hash does not suppress hashes of independent remaining files or the failed report', async () => {
    const x = await exercise({ hashError: 'a-owned.json' });
    expect(x.thrown).toBeUndefined();
    expect(x.returned).toBe('EACCES');
    expect(x.report.files['a-owned.json']).toBeUndefined();
    expect(x.report.files['z-owned.json']).toBe(
      hash(readFileSync(join(x.output, 'z-owned.json'))),
    );
    expect(x.parsed('report.json').status).toBe('failed');
  });
  it('a real report wx collision returns a failure without retrying, replacing prior bytes or pretending the report was saved', async () => {
    const x = await exercise({ collision: 'report.json' });
    expect(x.thrown).toBeUndefined();
    expect(x.returned).toBe('EEXIST');
    expect(x.parsed('report.json')).toEqual({ priorOwnedBytes: true });
    expect(x.writes.filter((s) => s === 'report.json')).toHaveLength(1);
    expect(x.report.status).toBe('failed');
    expect(x.report.files['report.json']).toBeUndefined();
  });
  it.each(['getter', 'proxy'])(
    'does not invoke %s error traps while latching a bounded cleanup code',
    async (mode) => {
      let invoked = 0;
      const value =
        mode === 'getter'
          ? Object.defineProperty({}, 'code', {
              get() {
                invoked++;
                throw Error('PRIVATE_GETTER');
              },
            })
          : new Proxy(
              {},
              {
                get() {
                  invoked++;
                  throw Error('PRIVATE_PROXY');
                },
                getOwnPropertyDescriptor() {
                  invoked++;
                  throw Error('PRIVATE_PROXY');
                },
              },
            );
      const x = await exercise({ modelError: value });
      expect(invoked).toBe(0);
      // Never give a hostile thrown value to the assertion formatter itself.
      expect(x.thrown === undefined).toBe(true);
      expect(x.returned).toBe('B09_EVAL_RESOURCE_CLEANUP_FAILED');
      expect(x.parsed('report.json').status).toBe('failed');
      expect(readFileSync(join(x.output, 'report.json'), 'utf8')).not.toContain(
        'PRIVATE_',
      );
    },
  );
  it('never calls the hash boundary for a library-external enumerated path', async () => {
    const x = await exercise({ enumeration: ['../pov-c3-never-read-outside'] });
    expect(x.thrown).toBeUndefined();
    expect(x.returned).toBe('B09_EVAL_FILE_INVALID');
    expect(x.hashedPaths.every((path) => path.startsWith(x.output))).toBe(true);
    expect(x.parsed('report.json').status).toBe('failed');
  });
  it('a duplicate enumerated file is refused without a second hash or failed-file retry', async () => {
    const x = await exercise({
      enumeration: ['a-owned.json', 'a-owned.json', 'z-owned.json'],
    });
    expect(x.returned).toBe('B09_EVAL_FILE_INVALID');
    expect(
      x.hashedPaths.filter((path) => path === join(x.output, 'a-owned.json')),
    ).toHaveLength(1);
    expect(x.report.files['z-owned.json']).toBe(
      hash(readFileSync(join(x.output, 'z-owned.json'))),
    );
    expect(x.parsed('report.json').status).toBe('failed');
  });
  it('an oversized index fails closed rather than silently treating a truncated list as complete', async () => {
    const x = await exercise({ enumeration: Array(1025).fill('a-owned.json') });
    expect(x.returned).toBe('B09_EVAL_FILE_INVALID');
    expect(x.hashedPaths).not.toContain(join(x.output, 'a-owned.json'));
    expect(x.parsed('report.json').status).toBe('failed');
  });
  it('a malformed hash result cannot enter report.files or certify success', async () => {
    const x = await exercise({ invalidHash: true });
    expect(x.returned).toBe('B09_EVAL_FILE_INVALID');
    expect(Object.values(x.report.files)).not.toContain('not-a-sha256');
    expect(x.parsed('report.json').status).toBe('failed');
  });
  it('a first required terminal observation save failure rejects an otherwise known successful operation', async () => {
    const x = await exercise({ writeError: 'evaluation-finalization.json' });
    expect(x.returned).toBe('EACCES');
    expect(x.parsed('report.json')).toMatchObject({
      status: 'failed',
      totalsKnown: true,
    });
    expect(x.report.totals).toEqual(x.originalTotals);
  });
  it('normal cleanup keeps known consumption, operations-stop order and exactly one final report', async () => {
    const x = await exercise();
    expect(x.thrown).toBeUndefined();
    expect(x.returned).toBeNull();
    expect(x.report.status).toBe('passed');
    expect(x.report.totals).toEqual(x.originalTotals);
    expect(x.events.slice(0, 2)).toEqual(['model-close', 'library-close']);
    expect(x.writes.filter((s) => s === 'report.json')).toHaveLength(1);
    expect(x.parsed('evaluation-finalization.json')).toMatchObject({
      resources: { models: 'closed', library: 'closed' },
    });
    expect(
      readFileSync(join(x.output, 'evaluation-finalization.json')).length,
    ).toBeLessThan(4096);
  });
});
