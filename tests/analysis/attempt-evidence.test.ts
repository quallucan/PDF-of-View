// Copyright (c) 2026 quallucan
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { collectorWrapper } from './collector-wrapper.js';
import { receipt } from './fixtures.js';
import { AnalysisBudget } from '../../services/host/src/analysis/budget.js';

const prefix = 'cases/owned/attempts/1/';
const receiptPath = prefix + 'model-receipt.json';
const required = [
  'attempt-diagnostics.json',
  'phase-diagnostics.json',
  'candidate-diagnostics.json',
  'candidate-numeric-diagnostics.json',
];
const optional = 'candidate-classification-reasons.json';
const ioError = () =>
  Object.assign(Error('owned sink denied'), { code: 'EACCES' });
const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0))
    rmSync(dir, { recursive: true, force: true });
});
const freshDirectory = () => {
  const d = mkdtempSync(join(tmpdir(), 'pov-attempt-evidence-'));
  dirs.push(d);
  return d;
};
const options = {
  inspect: () => null,
  numeric: () => null,
  observer: () => null,
};

describe('F03 receipt-first immutable attempt evidence through the production collector', () => {
  it.each([false, true])(
    'seals only after Host settlement and before candidate observers, callback=%s',
    async (callback) => {
      const order: string[] = [],
        r = receipt(),
        response = { candidate: {}, receipt: r };
      const model = {
        analyzeCandidate: vi.fn(async (_input: unknown, o: any) => {
          order.push('dispatch');
          if (callback) o.onReceipt(r);
          return response;
        }),
      };
      const w = collectorWrapper(model, {
        ...options,
        sink: (p) => {
          if (p === receiptPath) order.push('receipt-save');
        },
        observer: () => {
          order.push('candidate-observer');
          return null;
        },
      });
      expect(
        await w.wrapped.analyzeCandidate(
          {},
          { onReceipt: () => order.push('host-settlement') },
        ),
      ).toBe(response);
      expect(order).toEqual([
        'dispatch',
        'host-settlement',
        'receipt-save',
        'candidate-observer',
      ]);
      expect(w.saved.get(receiptPath)).toEqual(r);
      expect(model.analyzeCandidate).toHaveBeenCalledTimes(1);
    },
  );

  for (const denied of required) {
    it(`does not let required ${denied} failure suppress the receipt or unrelated diagnostics`, async () => {
      const r = receipt(),
        failure = ioError();
      const model = {
        analyzeCandidate: vi.fn(async () => ({ candidate: {}, receipt: r })),
      };
      const w = collectorWrapper(model, {
        ...options,
        sink: (p) => {
          if (p === prefix + denied) throw failure;
        },
      });
      await expect(w.wrapped.analyzeCandidate({}, {})).rejects.toBe(failure);
      expect(w.saved.get(receiptPath)).toEqual(r);
      for (const other of [...required, optional].filter((p) => p !== denied))
        expect(w.saved.has(prefix + other)).toBe(true);
      expect(w.receipts).toEqual([r]);
      expect(model.analyzeCandidate).toHaveBeenCalledTimes(1);
    });
    it(`retains an original model error while still attempting unrelated evidence after ${denied} fails`, async () => {
      const original = Object.assign(
        Error('not persisted private model detail'),
        { code: 'MODEL_NETWORK_ERROR' },
      );
      const model = {
        analyzeCandidate: vi.fn(async () => {
          throw original;
        }),
      };
      const w = collectorWrapper(model, {
        ...options,
        sink: (p) => {
          if (p === prefix + denied) throw ioError();
        },
      });
      await expect(w.wrapped.analyzeCandidate({}, {})).rejects.toBe(original);
      for (const other of [...required, optional].filter((p) => p !== denied))
        expect(w.saved.has(prefix + other)).toBe(true);
      expect(w.saved.has(receiptPath)).toBe(false);
      expect(w.receipts).toEqual([]);
      expect(JSON.stringify([...w.saved.values()])).not.toContain(
        'not persisted private model detail',
      );
      expect(model.analyzeCandidate).toHaveBeenCalledTimes(1);
    });
  }

  it('receipt-save failure preserves settled Host usage, blocks candidate observation and is never retried by finally', async () => {
    const r = receipt(),
      failure = ioError(),
      observer = vi.fn(() => null),
      writes: string[] = [];
    const budget = new AnalysisBudget();
    budget.begin();
    const model = {
      analyzeCandidate: vi.fn(async (_input: unknown, o: any) => {
        o.onReceipt(r);
        return { candidate: {}, receipt: r };
      }),
    };
    const w = collectorWrapper(model, {
      ...options,
      observer,
      sink: (p) => {
        writes.push(p);
        if (p === receiptPath) throw failure;
      },
    });
    await expect(
      w.wrapped.analyzeCandidate(
        {},
        { onReceipt: (v: any) => budget.finish(v) },
      ),
    ).rejects.toBe(failure);
    expect(budget.snapshot().usageKnown).toBe(true);
    expect(budget.snapshot().requests).toBe(r.modelRequests);
    expect(writes.filter((p) => p === receiptPath)).toHaveLength(1);
    expect(observer).not.toHaveBeenCalled();
    for (const p of [...required, optional])
      expect(w.saved.has(prefix + p)).toBe(true);
    expect(model.analyzeCandidate).toHaveBeenCalledTimes(1);
  });

  it('still preserves the unchanged returned receipt when Host rejects settlement and a later diagnostic write fails', async () => {
    // Deliberately malformed runtime receipt at the trust boundary, not a valid ModelReceipt.
    const r = receipt({ settled: false } as any),
      budget = new AnalysisBudget();
    budget.begin();
    const model = {
      analyzeCandidate: vi.fn(async (_input: unknown, o: any) => {
        o.onReceipt(r);
        return { candidate: {}, receipt: r };
      }),
    };
    const w = collectorWrapper(model, {
      ...options,
      sink: (p) => {
        if (p === prefix + required[0]) throw ioError();
      },
    });
    await expect(
      w.wrapped.analyzeCandidate(
        {},
        { onReceipt: (v: any) => budget.finish(v) },
      ),
    ).rejects.toThrowError('ANALYSIS_USAGE_INVALID');
    expect(budget.snapshot().usageKnown).toBe(false);
    expect(w.saved.get(receiptPath)).toEqual(r); // diagnostic receipt is NOT certified known/settled
    expect(w.saved.get(receiptPath).settled).toBe(false);
    expect(model.analyzeCandidate).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['false', false],
    ['zero', 0],
    ['empty-string', ''],
  ])('does not swallow a required sink throwing %s', async (_label, thrown) => {
    const r = receipt();
    const w = collectorWrapper(
      { analyzeCandidate: async () => ({ candidate: {}, receipt: r }) },
      {
        ...options,
        sink: (p) => {
          if (p === prefix + required[0]) throw thrown;
        },
      },
    );
    let rejected = false,
      caught: unknown = 'not-rejected';
    try {
      await w.wrapped.analyzeCandidate({}, {});
    } catch (e) {
      rejected = true;
      caught = e;
    }
    expect(rejected).toBe(true);
    expect(caught).toBe(thrown);
    expect(w.saved.get(receiptPath)).toEqual(r);
    for (const p of [...required.slice(1), optional])
      expect(w.saved.has(prefix + p)).toBe(true);
  });

  it('an optional classification reason write failure remains observational and cannot hide the required receipt', async () => {
    const r = receipt();
    const w = collectorWrapper(
      { analyzeCandidate: async () => ({ candidate: {}, receipt: r }) },
      {
        ...options,
        sink: (p) => {
          if (p === prefix + optional) throw ioError();
        },
      },
    );
    await expect(w.wrapped.analyzeCandidate({}, {})).resolves.toMatchObject({
      receipt: r,
    });
    expect(w.saved.get(receiptPath)).toEqual(r);
  });

  it('keeps both ordinary retry-attempt snapshots separate without storing candidate content or adding event artifacts', async () => {
    const r1 = receipt(),
      r2 = receipt({ responseId: 'owned-second-response' });
    let n = 0;
    const w = collectorWrapper(
      {
        analyzeCandidate: async () => ({
          candidate: { text: 'do-not-persist-raw-candidate-canary' },
          receipt: ++n === 1 ? r1 : r2,
        }),
      },
      options,
    );
    await w.wrapped.analyzeCandidate({}, {});
    await w.wrapped.analyzeCandidate({}, {});
    expect(w.saved.get(receiptPath)).toEqual(r1);
    expect(w.saved.get(receiptPath.replace('/1/', '/2/'))).toEqual(r2);
    expect(
      [...w.saved.keys()].filter((p) => p.endsWith('/model-receipt.json')),
    ).toHaveLength(2);
    expect([...w.saved.keys()].some((p) => p.endsWith('/events.json'))).toBe(
      false,
    );
    expect(JSON.stringify([...w.saved.values()])).not.toContain(
      'do-not-persist-raw-candidate-canary',
    );
  });

  it('real owned wx files retain receipt and other evidence despite observer and diagnostic failures', async () => {
    const dir = freshDirectory(),
      r = receipt(),
      original = Object.assign(Error('private observer detail'), {
        code: 'B09_EVAL_FAILED',
      });
    const w = collectorWrapper(
      { analyzeCandidate: async () => ({ candidate: {}, receipt: r }) },
      {
        ...options,
        directory: dir,
        observer: () => {
          throw original;
        },
        sink: (p) => {
          if (p === prefix + required[0]) throw ioError();
        },
      },
    );
    await expect(w.wrapped.analyzeCandidate({}, {})).rejects.toBe(original);
    expect(JSON.parse(readFileSync(join(dir, receiptPath), 'utf8'))).toEqual(r);
    expect(
      JSON.parse(
        readFileSync(join(dir, prefix + 'phase-diagnostics.json'), 'utf8'),
      ),
    ).toMatchObject({ schemaVersion: 1, kind: 'pov-model-phase-trace-v1' });
    expect(readFileSync(join(dir, receiptPath), 'utf8')).not.toContain(
      'private observer detail',
    );
  });

  it('real existing receipt bytes are not overwritten and collision blocks candidate observation after settlement', async () => {
    const dir = freshDirectory(),
      file = join(dir, receiptPath),
      original = '{"owned":"immutable-canary"}\n',
      observer = vi.fn(() => null),
      budget = new AnalysisBudget();
    budget.begin();
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, original, { flag: 'wx' });
    const r = receipt(),
      model = {
        analyzeCandidate: vi.fn(async (_input: unknown, o: any) => {
          o.onReceipt(r);
          return { candidate: {}, receipt: r };
        }),
      };
    const w = collectorWrapper(model, { ...options, directory: dir, observer });
    await expect(
      w.wrapped.analyzeCandidate(
        {},
        { onReceipt: (v: any) => budget.finish(v) },
      ),
    ).rejects.toMatchObject({ code: 'EEXIST' });
    expect(readFileSync(file, 'utf8')).toBe(original);
    expect(budget.snapshot().usageKnown).toBe(true);
    expect(observer).not.toHaveBeenCalled();
    expect(model.analyzeCandidate).toHaveBeenCalledTimes(1);
  });
});
