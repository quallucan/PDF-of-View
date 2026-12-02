import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { ModelService } from '../../services/host/src/models/model-service.js';
const mocks = vi.hoisted(() => ({ spawn: vi.fn() }));
vi.mock('node:child_process', async (original) => ({
  ...(await original<typeof import('node:child_process')>()),
  spawn: mocks.spawn,
}));
const config = {
  provider: 'd3-host-fixture',
  model: 'fixture',
  api: 'openai-completions' as const,
  baseUrl: 'https://d3.invalid',
};
const scope = {
  paperId: 'paper-owned',
  documentVersionId: 'doc-owned',
  parseArtifactId: 'parse-owned',
  pdfSha256: 'a'.repeat(64),
};
const diag = () => ({
  schemaVersion: 1,
  kind: 'pov-model-budget-diagnostic-v1',
  boundary: 'cumulative_reservation',
  requestIndex: 4,
  observed: 70000,
  limit: 65536,
  reportedTokens: 360,
  reservedTokens: 51537,
});
let target = 0,
  mode = 'count',
  patch: any = {},
  child: any,
  toolIndex = 0,
  blockReads = 0;
const cleanup: ModelService[] = [];
beforeEach(() => {
  target = 0;
  mode = 'count';
  patch = {};
  toolIndex = 0;
  blockReads = 0;
  mocks.spawn.mockReset();
  mocks.spawn.mockImplementation(() => {
    child = new EventEmitter();
    child.pid = 4567;
    child.connected = true;
    child.stdout = new PassThrough();
    child.stderr = new PassThrough();
    let closing = false;
    const close = (code = 0) => {
      if (closing) return;
      closing = true;
      queueMicrotask(() => {
        child.connected = false;
        child.emit('close', code, null);
      });
    };
    const finish = () => {
      child.emit('message', {
        kind: 'result',
        result: {
          status: 'completed',
          settled: true,
          sdkVersion: '1.4.0',
          provider: config.provider,
          model: config.model,
          api: config.api,
          modelRequests: 1,
          toolCalls: target,
          ...patch,
        },
      });
      close();
    };
    const next = () => {
      if (closing) return;
      if (toolIndex >= target) {
        finish();
        return;
      }
      toolIndex++;
      child.emit('message', {
        kind: 'tool',
        id: 'tool-' + toolIndex,
        call: {
          scope,
          name: 'list_sections',
          args: { documentVersionId: scope.documentVersionId },
        },
      });
    };
    child.kill = () => {
      close(1);
      return true;
    };
    child.send = (value: any, callback: any) => {
      callback?.(null);
      if (value.kind === 'abort') close(1);
      else if (value.kind === 'run')
        queueMicrotask(() => {
          if (mode === 'failure') {
            child.emit('message', {
              kind: 'failure',
              error: { code: 'MODEL_BUDGET_LIMIT' },
              budgetDiagnostic: { ...diag(), ...patch },
            });
            close(1);
          } else next();
        });
      else if (value.kind === 'tool-result') queueMicrotask(next);
      return true;
    };
    queueMicrotask(() => child.emit('message', { kind: 'boot' }));
    return child;
  });
});
afterEach(async () => {
  while (cleanup.length) await cleanup.pop()!.close();
  vi.restoreAllMocks();
});
async function run(maxToolCalls: number) {
  // A controlled read-only domain fake, not SQLite or a real paper.
  const db: any = {
    getPaper: () => ({ id: scope.paperId }),
    getDocumentVersion: () => ({
      id: scope.documentVersionId,
      paperId: scope.paperId,
      pdfSha256: scope.pdfSha256,
    }),
    getLibrarySettings: () => ({ deletedAt: null }),
    listParseArtifacts: () => [
      {
        id: scope.parseArtifactId,
        status: 'completed',
        pdfSha256: scope.pdfSha256,
      },
    ],
    getParseArtifact: () => ({
      id: scope.parseArtifactId,
      documentVersionId: scope.documentVersionId,
      pdfSha256: scope.pdfSha256,
    }),
    listEvidenceBlocks: () => {
      blockReads++;
      return [];
    },
  };
  const m = new ModelService(db);
  cleanup.push(m);
  await m.setCredential(config.provider, 'd3-owned-memory-dummy', 'memory');
  return m.connectionTest({
    config,
    credentialMode: 'memory',
    scope: {
      paperId: scope.paperId,
      documentVersionId: scope.documentVersionId,
    },
    limits: { maxToolCalls } as any,
  });
}
describe('D3 independent host guard and failure transport with controlled child/memory key', () => {
  it('accepts twenty bounded domain calls without a hidden host16 cap', async () => {
    target = 20;
    const r = await run(32);
    expect(r.workerExited).toBe(true);
    expect(blockReads).toBe(20);
  });
  it('enforces the caller smaller tool limit before the third domain read', async () => {
    target = 4;
    const e: any = await run(2).catch((e) => e);
    expect(e.code).toBe('MODEL_TOOL_FAILED');
    expect(blockReads).toBe(2);
    expect(e.budgetDiagnostic).toMatchObject({
      boundary: 'tool_calls',
      observed: 3,
      limit: 2,
    });
    expect(e.workerExited).toBe(true);
  });
  it('preserves safe worker budget diagnostics through the broker only after close', async () => {
    mode = 'failure';
    const e: any = await run(16).catch((e) => e);
    expect(e.code).toBe('MODEL_BUDGET_LIMIT');
    expect(e.budgetDiagnostic).toEqual(diag());
    expect(e.workerExited).toBe(true);
    expect(child.connected).toBe(false);
  });
  it.each([
    { body: 'not allowed' },
    { observed: Infinity },
    { requestIndex: 34 },
    { boundary: 'context_estimate' },
  ])('rejects malformed/incompatible worker budget evidence %j', async (p) => {
    mode = 'failure';
    patch = p;
    const e: any = await run(16).catch((e) => e);
    expect(e.code).toBe('MODEL_WORKER_FAILED');
    expect(e.budgetDiagnostic).toBeUndefined();
  });
  it.each([
    { modelRequests: 33 },
    { toolCalls: 65 },
    { toolCalls: 1 },
    { modelRequests: 0 },
  ])(
    'rejects receipt counts outside the grant or observed domain work %j',
    async (p) => {
      patch = p;
      await expect(run(16)).rejects.toMatchObject({
        code: 'MODEL_WORKER_FAILED',
      });
    },
  );
});
