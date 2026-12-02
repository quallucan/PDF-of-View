import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { ModelBoundaryError } from '@pdf-of-view/contracts/model-security';
const url = new URL('./managed-failure-evidence.ts', import.meta.url);
const helper = existsSync(url) ? await import(url.href) : {};
function create(): any {
  const h = helper.createManagedFailureEvidence?.() ?? null;
  expect(h).not.toBeNull();
  return h;
}
const phase = (
  origin: 'host' | 'worker' = 'host',
  sequence = 1,
  elapsedMs = sequence,
) => ({
  schemaVersion: 1,
  origin,
  sequence,
  elapsedMs,
  phase: origin === 'host' ? 'host-start' : 'run-start',
  requestIndex: 0,
});
describe('bounded managed failure evidence, test-side only', () => {
  it.each(['MODEL_TIMEOUT', 'MODEL_CANCELLED', 'MODEL_NETWORK_ERROR'])(
    'records %s before assertions without inventing worker exit or request success',
    (code) => {
      const h = create(),
        e = new ModelBoundaryError(code as any);
      h.onDiagnostic(phase());
      const r = h.capture(e, 0);
      expect(r.kind).toBe('pov-managed-test-evidence-v1');
      expect(r.failure.code).toBe(code);
      expect(r.failure.workerExited).toBe(false);
      expect(r.fixtureRequests).toBe(0);
      expect(r.failure.phases).toHaveLength(1);
      expect(r.notFormalAcceptanceOrReceipt).toBe(true);
    },
  );
  it('preserves actual close witness separately from unavailable error metadata', () => {
    const h = create();
    h.onDiagnostic({
      ...phase(),
      phase: 'worker-close',
      exitCode: 1,
      exitSignal: null,
    });
    const r = h.capture(new ModelBoundaryError('MODEL_TIMEOUT'), 1);
    expect(r.failure.workerExited).toBe(false);
    expect(r.failure.phases[0]).toMatchObject({
      phase: 'worker-close',
      exitCode: 1,
      exitSignal: null,
    });
    expect(r.fixtureRequests).toBe(1);
  });
  it('snapshots phases and never persists raw error, stack, cause, key or content', () => {
    const h = create(),
      p = phase();
    h.onDiagnostic(p);
    p.phase = 'PRIVATE-KEY';
    const e = Object.assign(new ModelBoundaryError('MODEL_TIMEOUT'), {
      message: 'PRIVATE-KEY',
      stack: 'PRIVATE-KEY',
      cause: 'PRIVATE-KEY',
      apiKey: 'PRIVATE-KEY',
      body: 'PRIVATE-KEY',
    });
    const r = h.capture(e, 1);
    h.onDiagnostic(phase('host', 2, 2));
    expect(r.failure.phases).toHaveLength(1);
    expect(JSON.stringify(r)).not.toContain('PRIVATE-KEY');
  });
  it('rejects phase getters without invoking them', () => {
    const h = create();
    let calls = 0;
    h.onDiagnostic(
      Object.defineProperty(phase(), 'phase', {
        enumerable: true,
        get() {
          calls++;
          throw Error('PRIVATE');
        },
      }),
    );
    const r = h.capture(null, 0);
    expect(calls).toBe(0);
    expect(r.phaseRowsRejected).toBe(1);
    expect(r.failure.phases).toHaveLength(0);
  });
  it('never probes hostile error proxies or invokes error getters', () => {
    const h = create();
    let calls = 0;
    const bad = new Proxy(
      {},
      {
        getOwnPropertyDescriptor() {
          calls++;
          throw Error('PRIVATE');
        },
      },
    );
    expect(() => h.capture(bad, 0)).not.toThrow();
    expect(calls).toBe(0);
    const e = Object.defineProperty({}, 'code', {
      get() {
        calls++;
        throw Error('PRIVATE');
      },
    });
    expect(() => h.capture(e, 0)).not.toThrow();
    expect(calls).toBe(0);
  });
  it('bounds storage at128 while retaining observed/drop counts', () => {
    const h = create();
    for (let i = 0; i < 130; i++) h.onDiagnostic(phase());
    const r = h.capture(null, 0);
    expect(r.phaseRowsSeen).toBe(130);
    expect(r.phaseRowsStored).toBe(128);
    expect(r.phaseRowsDropped).toBe(2);
    expect(r.failure.phases.length).toBeLessThanOrEqual(128);
  });
  it.each([-1, NaN, Infinity, 1.5, Number.MAX_SAFE_INTEGER + 1, '1', null, {}])(
    'does not coerce invalid fixture request counter %j',
    (value) => {
      const h = create();
      expect(h.capture(null, value).fixtureRequests).toBeNull();
    },
  );
  it('does not serialize the error or replace its original identity/code', () => {
    const h = create();
    let calls = 0;
    const e = Object.assign(new ModelBoundaryError('MODEL_TIMEOUT'), {
      toJSON() {
        calls++;
        throw Error('PRIVATE');
      },
    });
    const r = h.capture(e, 1);
    expect(calls).toBe(0);
    expect(e.code).toBe('MODEL_TIMEOUT');
    expect(r.failure.code).toBe(e.code);
  });
  it('wires bounded observation and durable safe evidence before the unchanged first native assertion', () => {
    const src = readFileSync(
      new URL('./output-diagnostics.test.ts', import.meta.url),
      'utf8',
    );
    const s = src.slice(src.indexOf("describe('B09 actual pinned managed SDK"));
    expect(s).toContain('createManagedFailureEvidence()');
    expect(s).toContain('onDiagnostic: evidence.onDiagnostic');
    const at = s.indexOf('evidence.capture(');
    expect(at).toBeGreaterThan(0);
    expect(at).toBeLessThan(s.indexOf('expect(error?.code'));
    expect(s.indexOf('writeFileSync(')).toBeLessThan(
      s.indexOf('expect(error?.code'),
    );
    expect(s).toContain('managed-limits-native');
    expect(s).toContain('timeoutMs: 10000');
    expect(s).toContain("toBe('MODEL_OUTPUT_LIMIT')");
    expect(s).toContain('expect(error?.workerExited).toBe(true)');
  });
});
