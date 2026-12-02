// Copyright (c) 2026 quallucan
// Actual Host budget/producer -> production collector -> owned wx files.
// Synthetic model boundary only: no SDK, managed child, provider or credentials.
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { createAnalysisAttemptCollector } from '../../tools/b09-analysis-check.mjs';
import { validateModelConfig } from '@pdf-of-view/contracts/model-security';
import {
  analysisContractDigest,
  readAnalysisAttemptLedger,
} from '@pdf-of-view/contracts/analysis-attempt-ledger';
import { AnalysisBudget } from '../../services/host/src/analysis/budget.js';
import { modelConfig, receipt, sha } from './accounted-model-fixtures.js';
const H = 'a'.repeat(64),
  prefix = 'cases/owned';
const path = (i: number, name: string) => `${prefix}/attempts/${i}/${name}`;
const rawPath = (i = 1) => path(i, 'domain-model-receipt.json');
const boundaryPath = (i = 1) => path(i, 'receipt-boundary-ledger.json');
const legacyPath = (i = 1) => path(i, 'model-receipt.json');
const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0))
    rmSync(dir, { recursive: true, force: true });
});
const denied = () =>
  Object.assign(Error('owned sink denied'), { code: 'EACCES' });
function setup(config: any = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'pov-domain-receipt-'));
  dirs.push(dir);
  const budget = new AnalysisBudget(
    { maxAttempts: 2, maxRequests: 4, timeoutMs: 45000 },
    undefined,
    () => 1000,
  );
  const normalized = validateModelConfig(modelConfig),
    binding = {
      parentRunId: 'owned-domain-run',
      paperId: 'owned-paper',
      documentVersionId: 'owned-doc',
      parseArtifactId: 'owned-parse',
      pdfSha256: H,
      provider: normalized.provider,
      model: normalized.model,
      api: normalized.api,
      receiptConfigSha256: sha(JSON.stringify(normalized)),
    };
  budget.bindAccounting(binding, 45000, {
    config: normalized,
    identity: {
      documentBinding: {
        paperId: binding.paperId,
        documentVersionId: binding.documentVersionId,
        parseArtifactId: binding.parseArtifactId,
        pdfSha256: H,
      },
      sourceSha256: H,
      harnessSha256: H,
      candidateSchemaSha256: H,
      rulesSha256: H,
      configSha256: analysisContractDigest(normalized),
      datasetSha256: H,
      budgetSha256: analysisContractDigest(budget.policy),
    },
  });
  const legacyCalls: string[] = [],
    rawCalls: string[] = [],
    order: string[] = [];
  const observer = vi.fn(() => {
    order.push('candidate-observer');
    return null;
  });
  let modelCalls = 0;
  const model = {
    analyzeCandidate: vi.fn(async (_input: unknown, options: any) => {
      modelCalls++;
      order.push('model');
      const r = receipt({
        responseId: `owned-response-${modelCalls}`,
        ...config.receiptPatch,
      });
      options.onReceipt(r);
      config.mutateAfterReceipt?.(r);
      if (Object.hasOwn(config, 'modelFailure')) throw config.modelFailure;
      return {
        candidate: { privateCandidate: 'not-a-persisted-candidate' },
        receipt: r,
      };
    }),
  };
  const write = (p: string, text: string) => {
    const file = join(dir, p);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text, { flag: 'wx' });
  };
  const domain = {
    snapshot: () =>
      config.snapshot ? config.snapshot(budget) : budget.domainSnapshot(),
    receipt: (i: number) => {
      const r = budget.domainReceiptEvidence(i);
      return config.evidence ? config.evidence(r) : r;
    },
    saveText: (p: string, text: string) => {
      rawCalls.push(p);
      order.push(
        p.endsWith('domain-model-receipt.json')
          ? 'domain-receipt-write'
          : 'boundary-write',
      );
      if (config.rawSink) config.rawSink(p, text);
      write(p, text);
    },
  };
  const options: any = {
    active: () => {},
    prefix,
    inspect: () => null,
    numeric: () => null,
    normalize: () => null,
    rules: {},
    observer,
    save: (p: string, value: unknown) => {
      legacyCalls.push(p);
      if (p.endsWith('/model-receipt.json')) order.push('legacy-receipt-write');
      if (config.legacySink) config.legacySink(p, value);
      write(p, JSON.stringify(value, null, 2) + '\n');
    },
    ...(config.enabled === false ? {} : { domainEvidence: domain }),
  };
  config.transformOptions?.(options, domain);
  const collection: any = createAnalysisAttemptCollector(model, options);
  const call = (withHost = true) => {
    budget.begin();
    const runtime: any = withHost
      ? {
          onReceipt: (r: any) => {
            order.push('host-settlement');
            budget.finish(r);
            if (Object.hasOwn(config, 'hostFailure')) throw config.hostFailure;
          },
        }
      : {};
    config.transformCallOptions?.(runtime, budget);
    return collection.wrapped.analyzeCandidate({}, runtime);
  };
  return {
    dir,
    budget,
    collection,
    model,
    observer,
    call,
    rawCalls,
    legacyCalls,
    order,
    read: (p: string) => readFileSync(join(dir, p), 'utf8'),
  };
}
describe('C6 actual production collector binds Host fixed receipt bytes at a non-final boundary', () => {
  it('keeps default v1 files and original receipt-before-observer order when opt-in is absent', async () => {
    const s = setup({ enabled: false });
    await s.call();
    expect(s.rawCalls).toEqual([]);
    expect(s.order).toEqual([
      'model',
      'host-settlement',
      'legacy-receipt-write',
      'candidate-observer',
    ]);
    expect(s.legacyCalls).toHaveLength(6);
    expect(s.budget.accountingSnapshot().totals.known).toBe(true);
  });
  it('writes exact Host receipt and a shared-reader-valid receipt-boundary Ledger before observing candidate', async () => {
    const s = setup();
    await s.call();
    expect(s.rawCalls).toEqual([rawPath(), boundaryPath()]);
    const evidence = s.budget.domainReceiptEvidence(1),
      raw = s.read(rawPath()),
      ledgerText = s.read(boundaryPath());
    expect(raw).toBe(evidence.text);
    expect(sha(raw)).toBe(evidence.sha256);
    expect(sha(s.read(legacyPath()))).not.toBe(evidence.sha256);
    const read = readAnalysisAttemptLedger(ledgerText);
    expect(read.ledger.attempts[0]!.receiptDigest).toBe(sha(raw));
    expect(read.ledger.attempts[0]!.attemptId).toBe(evidence.attemptId);
    expect(s.order).toEqual([
      'model',
      'host-settlement',
      'legacy-receipt-write',
      'domain-receipt-write',
      'boundary-write',
      'candidate-observer',
    ]);
    expect(s.collection.domainArtifacts).toMatchObject([
      {
        attemptIndex: 1,
        attemptId: evidence.attemptId,
        scope: 'receipt_boundary_not_final_domain_ledger',
        receiptWrite: 'returned',
        ledgerWrite: 'returned',
      },
    ]);
  });
  it('keeps one independent raw receipt and boundary snapshot for each of two Host attempts', async () => {
    const s = setup();
    await s.call();
    await s.call();
    expect(s.rawCalls).toEqual([
      rawPath(1),
      boundaryPath(1),
      rawPath(2),
      boundaryPath(2),
    ]);
    for (const i of [1, 2]) {
      const r = readAnalysisAttemptLedger(s.read(boundaryPath(i)));
      expect(r.ledger.attempts).toHaveLength(i);
      expect(r.ledger.attempts[i - 1]!.receiptDigest).toBe(
        sha(s.read(rawPath(i))),
      );
    }
    expect(s.budget.accountingSnapshot().totals.known).toBe(true);
  });
  it('still attempts both domain side-evidence writes when original receipt sink fails after settlement', async () => {
    const failure = denied(),
      s = setup({
        legacySink: (p: string) => {
          if (p === legacyPath()) throw failure;
        },
      });
    await expect(s.call()).rejects.toBe(failure);
    expect(s.rawCalls).toEqual([rawPath(), boundaryPath()]);
    expect(s.observer).not.toHaveBeenCalled();
    expect(s.legacyCalls.filter((p) => p === legacyPath())).toHaveLength(1);
    expect(s.budget.accountingSnapshot().totals.known).toBe(true);
  });
  it('does not retry a denied domain receipt or suppress its independent boundary and old diagnostics', async () => {
    const failure = denied(),
      s = setup({
        rawSink: (p: string) => {
          if (p === rawPath()) throw failure;
        },
      });
    await expect(s.call()).rejects.toBe(failure);
    expect(s.rawCalls).toEqual([rawPath(), boundaryPath()]);
    expect(s.observer).not.toHaveBeenCalled();
    expect(s.legacyCalls).toContain(path(1, 'attempt-diagnostics.json'));
    expect(s.budget.accountingSnapshot().totals.known).toBe(true);
  });
  it('preserves the raw receipt when only boundary writer fails', async () => {
    const failure = denied(),
      s = setup({
        rawSink: (p: string) => {
          if (p === boundaryPath()) throw failure;
        },
      });
    await expect(s.call()).rejects.toBe(failure);
    expect(s.rawCalls).toEqual([rawPath(), boundaryPath()]);
    expect(s.read(rawPath())).toBe(s.budget.domainReceiptEvidence(1).text);
  });
  it('keeps a Host callback error after known settlement while sealing independent boundary evidence', async () => {
    const failure = denied(),
      s = setup({ hostFailure: failure });
    await expect(s.call()).rejects.toBe(failure);
    expect(s.rawCalls).toEqual([rawPath(), boundaryPath()]);
    expect(s.budget.accountingSnapshot().totals.known).toBe(true);
  });
  it('keeps an original model error after receipt instead of replacing it with a boundary sink error', async () => {
    const original = Object.assign(Error('not persisted model message'), {
      code: 'MODEL_NETWORK_ERROR',
    });
    const s = setup({
      modelFailure: original,
      rawSink: (p: string) => {
        if (p === boundaryPath()) throw denied();
      },
    });
    await expect(s.call()).rejects.toBe(original);
    expect(s.rawCalls).toEqual([rawPath(), boundaryPath()]);
  });
  it('refuses unknown settlement rather than creating a domain known receipt from notification alone', async () => {
    const s = setup({ receiptPatch: { usage: null } });
    await expect(s.call()).rejects.toBeDefined();
    expect(s.rawCalls).toEqual([]);
    expect(s.budget.accountingSnapshot().totals.known).toBe(false);
    expect(s.budget.accountingSnapshot().totals.complete).toBeNull();
  });
  it('does not downgrade a present null opt-in to legacy mode', () => {
    expect(() =>
      setup({
        transformOptions: (o: any) => {
          o.domainEvidence = null;
        },
      }),
    ).toThrowError('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
  });
  it('rejects an incomplete callback option before model dispatch', () => {
    expect(() =>
      setup({
        transformOptions: (o: any) => {
          o.domainEvidence = {};
        },
      }),
    ).toThrowError('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
  });
  it('rejects an option getter before factory spread invokes it', () => {
    let calls = 0;
    expect(() =>
      setup({
        transformOptions: (o: any, d: any) => {
          Object.defineProperty(o, 'domainEvidence', {
            enumerable: true,
            get() {
              calls++;
              return d;
            },
          });
        },
      }),
    ).toThrowError('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
    expect(calls).toBe(0);
  });
  it('requires a Host settlement callback before starting the model', async () => {
    const s = setup();
    await expect(s.call(false)).rejects.toThrowError(
      'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
    );
    expect(s.model.analyzeCandidate).not.toHaveBeenCalled();
  });
  it('refuses mismatched Host attempt metadata without writing misleading raw files', async () => {
    const s = setup({
      evidence: (r: any) => ({ ...r, attemptId: 'another-attempt' }),
    });
    await expect(s.call()).rejects.toThrowError(
      'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
    );
    expect(s.rawCalls).toEqual([]);
    expect(s.budget.accountingSnapshot().totals.known).toBe(true);
  });
});

const falsy = [undefined, null, false, 0, ''];
describe('C6 bounded evidence, isolated once sinks and readonly authority controls', () => {
  it.each([
    ['undefined', undefined],
    ['false', false],
    ['array', []],
  ])(
    'rejects present %s rather than silently losing requested evidence',
    (_name, value) => {
      expect(() =>
        setup({
          transformOptions: (o: any) => {
            o.domainEvidence = value;
          },
        }),
      ).toThrowError('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
    },
  );
  it('rejects a callback getter without executing its private body', () => {
    let reads = 0;
    expect(() =>
      setup({
        transformOptions: (_o: any, d: any) => {
          Object.defineProperty(d, 'snapshot', {
            enumerable: true,
            get() {
              reads++;
              return () => null;
            },
          });
        },
      }),
    ).toThrowError('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
    expect(reads).toBe(0);
  });
  it('rejects a Proxy callback group before its traps run', () => {
    let traps = 0;
    expect(() =>
      setup({
        transformOptions: (o: any, d: any) => {
          o.domainEvidence = new Proxy(d, {
            ownKeys() {
              traps++;
              return [];
            },
            get() {
              traps++;
              return null;
            },
            getPrototypeOf() {
              traps++;
              return Object.prototype;
            },
          });
        },
      }),
    ).toThrowError('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
    expect(traps).toBe(0);
  });
  it('rejects unknown or symbol option keys rather than treating them as callback permissions', () => {
    for (const key of ['extra', Symbol('owned')])
      expect(() =>
        setup({
          transformOptions: (_o: any, d: any) => {
            d[key] = () => null;
          },
        }),
      ).toThrowError('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
  });
  it('rejects asynchronous evidence callbacks at preflight', () => {
    let called = 0;
    expect(() =>
      setup({
        transformOptions: (_o: any, d: any) => {
          d.snapshot = async () => {
            called++;
            return null;
          };
        },
      }),
    ).toThrowError('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
    expect(called).toBe(0);
  });
  it('permits an ordinary null-prototype callback group without changing the Host identity', async () => {
    const s = setup({
      transformOptions: (o: any, d: any) => {
        o.domainEvidence = Object.assign(Object.create(null), d);
      },
    });
    await s.call();
    expect(s.rawCalls).toEqual([rawPath(), boundaryPath()]);
  });
  for (const value of falsy) {
    it(`preserves a falsy Host error after settlement while attempting both side artifacts: ${String(value)}`, async () => {
      const s = setup({ hostFailure: value });
      await expect(s.call()).rejects.toBe(value);
      expect(s.rawCalls).toEqual([rawPath(), boundaryPath()]);
      expect(s.budget.accountingSnapshot().totals.known).toBe(true);
    });
    it(`preserves a falsy original model error over a later boundary failure: ${String(value)}`, async () => {
      const s = setup({
        modelFailure: value,
        rawSink: (p: string) => {
          if (p === boundaryPath()) throw denied();
        },
      });
      await expect(s.call()).rejects.toBe(value);
      expect(s.rawCalls).toEqual([rawPath(), boundaryPath()]);
    });
    it(`does not retry Host preparation after a falsy callback error: ${String(value)}`, async () => {
      let reads = 0;
      const s = setup({
        snapshot: () => {
          reads++;
          throw value;
        },
      });
      await expect(s.call()).rejects.toBe(value);
      expect(reads).toBe(1);
      expect(s.rawCalls).toEqual([]);
      expect(s.collection.domainArtifacts[0]).toMatchObject({
        preparation: 'failed',
        receiptWrite: 'failed',
        ledgerWrite: 'failed',
      });
    });
    it(`keeps the original falsy legacy receipt write error and attempts both domain artifacts: ${String(value)}`, async () => {
      const s = setup({
        legacySink: (p: string) => {
          if (p === legacyPath()) throw value;
        },
      });
      await expect(s.call()).rejects.toBe(value);
      expect(s.rawCalls).toEqual([rawPath(), boundaryPath()]);
      expect(s.legacyCalls.filter((p) => p === legacyPath())).toHaveLength(1);
    });
    it(`does not retry a falsy domain boundary sink failure: ${String(value)}`, async () => {
      const s = setup({
        rawSink: (p: string) => {
          if (p === boundaryPath()) throw value;
        },
      });
      await expect(s.call()).rejects.toBe(value);
      expect(s.rawCalls).toEqual([rawPath(), boundaryPath()]);
      expect(s.collection.domainArtifacts[0]).toMatchObject({
        receiptWrite: 'returned',
        ledgerWrite: 'failed',
      });
    });
  }
  it('retains an existing raw file after EEXIST and still attempts the boundary file', async () => {
    const s = setup();
    const file = join(s.dir, rawPath());
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, 'owned-existing', { flag: 'wx' });
    await expect(s.call()).rejects.toMatchObject({ code: 'EEXIST' });
    expect(s.read(rawPath())).toBe('owned-existing');
    expect(s.rawCalls).toEqual([rawPath(), boundaryPath()]);
    expect(s.budget.accountingSnapshot().totals.known).toBe(true);
  });
  it('keeps the exact 24576-byte Host raw receipt including LF without truncation', async () => {
    const size =
      24576 -
      Buffer.byteLength(JSON.stringify(receipt({ responseId: '' })) + '\n');
    const s = setup({ receiptPatch: { responseId: 'x'.repeat(size) } });
    await s.call();
    expect(Buffer.byteLength(s.read(rawPath()))).toBe(24576);
    expect(s.read(rawPath())).toBe(s.budget.domainReceiptEvidence(1).text);
  });
  it('retains known finance when one extra LF byte makes the Host domain representation unavailable', async () => {
    const size =
      24577 -
      Buffer.byteLength(JSON.stringify(receipt({ responseId: '' })) + '\n');
    const s = setup({ receiptPatch: { responseId: 'x'.repeat(size) } });
    await expect(s.call()).rejects.toThrowError('ANALYSIS_RESULT_LIMIT');
    expect(s.rawCalls).toEqual([]);
    expect(s.budget.accountingSnapshot().totals.known).toBe(true);
  });
  it('does not allow callers to mutate artifact observations or the Host book through the returned projection', async () => {
    const s = setup();
    await s.call();
    const seen = s.collection.domainArtifacts;
    seen[0].receiptSha256 = H;
    seen.push({});
    expect(s.collection.domainArtifacts).toHaveLength(1);
    expect(s.collection.domainArtifacts[0].receiptSha256).toBe(
      s.budget.domainReceiptEvidence(1).sha256,
    );
    expect(s.budget.domainSnapshot().attempts[0]!.receiptDigest).toBe(
      s.budget.domainReceiptEvidence(1).sha256,
    );
  });
  it('labels a stable receipt boundary rather than pretending later Host failures are in that final Ledger', async () => {
    const s = setup();
    await s.call();
    const bytes = s.read(boundaryPath());
    s.budget.noteFailure('MODEL_TOOL_FAILED');
    expect(s.budget.domainSnapshot().attempts[0]!.firstFailure).toBe(
      'MODEL_TOOL_FAILED',
    );
    expect(
      readAnalysisAttemptLedger(bytes).ledger.attempts[0]!.firstFailure,
    ).toBeNull();
    expect(s.read(boundaryPath())).toBe(bytes);
    expect(s.collection.domainArtifacts[0].scope).toBe(
      'receipt_boundary_not_final_domain_ledger',
    );
  });
  it('never stores full candidate content in raw receipt or boundary side-evidence', async () => {
    const s = setup();
    await s.call();
    for (const p of s.rawCalls)
      expect(s.read(p)).not.toContain('not-a-persisted-candidate');
    const l = readAnalysisAttemptLedger(s.read(boundaryPath())).ledger;
    expect(l.attempts[0]!.candidate).toBe('absent');
    expect(l.attempts[0]!.validationReportDigest).toBeNull();
  });
  it('keeps the case attempt cap at two, with no third model dispatch', async () => {
    const s = setup();
    await s.call();
    await s.call();
    await expect(
      s.collection.wrapped.analyzeCandidate({}, { onReceipt: () => {} }),
    ).rejects.toThrowError('B09_EVAL_ATTEMPT_LIMIT');
    expect(s.model.analyzeCandidate).toHaveBeenCalledTimes(2);
    expect(s.collection.domainArtifacts).toHaveLength(2);
  });
  it('refuses receipt mutation between Host notification and model return without erasing consumption', async () => {
    const s = setup({
      mutateAfterReceipt: (r: any) => {
        r.responseId = 'changed-after-Host';
      },
    });
    await expect(s.call()).rejects.toThrowError(
      'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
    );
    expect(s.rawCalls).toEqual([]);
    expect(s.budget.accountingSnapshot().totals.known).toBe(true);
  });
  it('refuses a claimed raw digest that differs from its actual bytes', async () => {
    const s = setup({ evidence: (r: any) => ({ ...r, sha256: H }) });
    await expect(s.call()).rejects.toThrowError(
      'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
    );
    expect(s.rawCalls).toEqual([]);
  });
  for (const [name, change] of [
    [
      'duplicate JSON key',
      (text: string) => '{"status":"completed",' + text.slice(1),
    ],
    [
      'pretty JSON substituted for fixed bytes',
      (text: string) => JSON.stringify(JSON.parse(text), null, 2) + '\n',
    ],
    ['extra LF', (text: string) => text + '\n'],
    [
      'changed metadata',
      (text: string) => {
        const value = JSON.parse(text);
        value.responseId = 'different';
        return JSON.stringify(value) + '\n';
      },
    ],
  ] as const)
    it(`refuses ${name} even with a self-consistent supplied Ledger digest`, async () => {
      const s = setup({
        snapshot: (budget: AnalysisBudget) => {
          const l = budget.domainSnapshot();
          l.attempts[0]!.receiptDigest = sha(
            change(budget.domainReceiptEvidence(1).text),
          );
          return l;
        },
        evidence: (r: any) => {
          const text = change(r.text);
          return { ...r, text, sha256: sha(text) };
        },
      });
      await expect(s.call()).rejects.toThrowError(
        'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
      );
      expect(s.rawCalls).toEqual([]);
      expect(s.budget.accountingSnapshot().totals.known).toBe(true);
    });
  it('rejects an asynchronous Host callback before the model can run', async () => {
    let called = 0;
    const s = setup({
      transformCallOptions: (o: any) => {
        o.onReceipt = async () => {
          called++;
        };
      },
    });
    await expect(s.call()).rejects.toThrowError(
      'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
    );
    expect(called).toBe(0);
    expect(s.model.analyzeCandidate).not.toHaveBeenCalled();
  });
  it('rejects a Host callback getter before dispatch or accessor evaluation', async () => {
    let calls = 0;
    const s = setup({
      transformCallOptions: (o: any) => {
        Object.defineProperty(o, 'onReceipt', {
          enumerable: true,
          get() {
            calls++;
            return () => {};
          },
        });
      },
    });
    await expect(s.call()).rejects.toThrowError(
      'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
    );
    expect(calls).toBe(0);
    expect(s.model.analyzeCandidate).not.toHaveBeenCalled();
  });
  it('rejects a Proxy Host callback before its application trap', async () => {
    let called = 0;
    const s = setup({
      transformCallOptions: (o: any) => {
        o.onReceipt = new Proxy(() => {}, {
          apply() {
            called++;
          },
        });
      },
    });
    await expect(s.call()).rejects.toThrowError(
      'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
    );
    expect(called).toBe(0);
    expect(s.model.analyzeCandidate).not.toHaveBeenCalled();
  });
  it('does not treat a non-void Host callback result as completed synchronous notification', async () => {
    const s = setup({
      transformCallOptions: (o: any, budget: AnalysisBudget) => {
        o.onReceipt = (r: any) => {
          budget.finish(r);
          return Promise.resolve();
        };
      },
    });
    await expect(s.call()).rejects.toThrowError(
      'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
    );
    expect(s.observer).not.toHaveBeenCalled();
    expect(s.budget.accountingSnapshot().totals.known).toBe(true);
  });
});
