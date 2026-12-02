import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { existsSync, mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { createOfflineSession } from '../../services/agent-worker/src/bootstrap.js';
import { normalizeModelPhaseDiagnostic } from '@pdf-of-view/contracts/model-security';
const stub = vi.hoisted(() => ({ failure: '', disposed: 0 }));
vi.mock(
  '../../node_modules/@earendil-works/pi-coding-agent/dist/bundle/index.js',
  () => ({
    VERSION: '1.4.0',
    ModelRuntime: {
      create: async () => {
        if (stub.failure === 'runtime') throw Error('PRIVATE-runtime');
        return { getModels: () => [{ id: 'fixture-model' }] };
      },
    },
    createExtensionRuntime: () => ({}),
    SettingsManager: { inMemory: (v: unknown) => v },
    SessionManager: { inMemory: () => ({}) },
    createAgentSession: async () => {
      if (stub.failure === 'session') throw Error('PRIVATE-session');
      return {
        session: {
          getActiveToolNames: () => [],
          messages: [],
          dispose: () => {
            stub.disposed++;
          },
        },
      };
    },
  }),
);
const helperURL = new URL(
  '../../tools/sdk-isolation-diagnostics.mjs',
  import.meta.url,
);
const helpers = existsSync(helperURL) ? await import(helperURL.href) : {};
const capture = (value: unknown, elapsed: unknown = 12.5): any =>
  helpers.captureSdkIsolationResult?.(value, elapsed) ?? null;
const prefix = 'POV_SDK_PHASE ';
const phase = (
  sequence = 1,
  name = 'sdk-import-start',
  elapsedMs = sequence,
) => ({
  schemaVersion: 1,
  origin: 'worker',
  sequence,
  elapsedMs,
  phase: name,
  requestIndex: 0,
});
const phaseLine = (v = phase()) => prefix + JSON.stringify(v) + '\n';
const ready = () =>
  JSON.stringify({
    event: 'sdk-ready',
    sdkVersion: '1.4.0',
    sessionCreated: true,
    activeTools: [],
    messageCount: 0,
    extensionCount: 0,
    contextFileCount: 0,
    networkAttempts: 0,
  });
const native = (patch: Record<string, unknown> = {}) => ({
  error: undefined,
  status: 0,
  signal: null,
  stdout:
    ready() +
    '\n' +
    JSON.stringify({ event: 'sdk-stopped', disposed: true }) +
    '\n',
  stderr: phaseLine(),
  ...patch,
});
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const bootstrapPhases = [
  'sdk-import-start',
  'sdk-import-ready',
  'model-runtime-start',
  'model-runtime-ready',
  'session-start',
  'summary-ready',
  'stdin-ended',
  'shutdown-wait',
  'dispose-start',
  'dispose-complete',
  'main-complete',
];
describe('B09 SDK isolation fixed-phase schema', () => {
  it.each(bootstrapPhases)(
    'accepts only the registered worker stage %s',
    (name) => {
      expect(normalizeModelPhaseDiagnostic(phase(1, name))).not.toBeNull();
      expect(
        normalizeModelPhaseDiagnostic({ ...phase(1, name), origin: 'host' }),
      ).toBeNull();
    },
  );
  it('does not accept arbitrary content or phase fields', () => {
    expect(normalizeModelPhaseDiagnostic(phase(1, 'PRIVATE'))).toBeNull();
    expect(
      normalizeModelPhaseDiagnostic({ ...phase(), body: 'PRIVATE' }),
    ).toBeNull();
  });
});
describe('bounded native SDK isolation result capture', () => {
  it('captures success metadata, lifecycle booleans and normalized phase without raw output', () => {
    const x = native(),
      r = capture(x);
    expect(r).toMatchObject({
      schemaVersion: 1,
      kind: 'pov-sdk-native-diagnostic-v1',
      available: true,
      errorState: 'none',
      errorCode: null,
      status: 0,
      signal: null,
      elapsedMs: 12.5,
    });
    expect(r.stdout).toMatchObject({
      readySeen: true,
      stoppedSeen: true,
      bytes: Buffer.byteLength(x.stdout),
      sha256: sha(x.stdout),
      hashScope: 'full',
      truncated: false,
    });
    expect(r.stderr.phases).toEqual([phase()]);
    expect(JSON.stringify(r)).not.toContain(x.stdout);
  });
  it.each(['ETIMEDOUT', 'ENOBUFS', 'ENOENT', 'EACCES', 'EPERM', 'ENOMEM'])(
    'preserves synthetic %s enum without copying native error text/path/args',
    (code) => {
      const error = Object.assign(Error('PRIVATE-key-body'), {
          code,
          errno: -110,
          path: 'PRIVATE-path',
          spawnargs: ['PRIVATE-key'],
        }),
        r = capture(native({ error, status: null, signal: 'SIGKILL' }));
      expect(r).toMatchObject({
        errorState: 'observed',
        errorCode: code,
        errno: -110,
        status: null,
        signal: 'SIGKILL',
      });
      expect(JSON.stringify(r)).not.toMatch(/PRIVATE|spawnargs|stack|message/);
    },
  );
  it('does not invent unknown native codes or invalid numbers', () => {
    const r = capture(
      native({
        error: { code: 'PRIVATE', errno: NaN },
        status: Infinity,
        signal: 'PRIVATE',
      }),
      Infinity,
    );
    expect(r).toMatchObject({
      errorCode: 'other',
      errno: null,
      status: null,
      signal: 'other',
      elapsedMs: null,
    });
    expect(JSON.stringify(r)).not.toContain('PRIVATE');
  });
  it('does not invoke child/error/output getters or proxy traps', () => {
    let calls = 0;
    const x = Object.defineProperty(native(), 'stdout', {
      get() {
        calls++;
        throw Error('PRIVATE');
      },
    });
    const error = Object.defineProperty({}, 'code', {
      get() {
        calls++;
        throw Error('PRIVATE');
      },
    });
    expect(() => capture(x)).not.toThrow();
    expect(() => capture(native({ error }))).not.toThrow();
    expect(capture(x).stdout.bytes).toBeNull();
    const proxy = new Proxy(
      {},
      {
        getPrototypeOf() {
          throw Error('PRIVATE');
        },
      },
    );
    expect(() => capture(proxy)).not.toThrow();
    expect(capture(proxy).available).toBe(false);
    expect(calls).toBe(0);
  });
  it('rejects inherited result fields rather than treating absence as success', () => {
    const r = capture(Object.create(native()));
    expect(r.available).toBe(false);
    expect(r.errorState).toBe('unavailable');
    expect(r.status).toBeNull();
  });
  it('hashes only a declared bounded prefix when stdout or stderr is large', () => {
    const text = 'PRIVATE'.repeat(20000),
      r = capture(native({ stdout: text, stderr: text }));
    expect(r.stdout).toMatchObject({
      truncated: true,
      hashScope: 'prefix_65536_bytes',
      bytes: Buffer.byteLength(text),
    });
    expect(r.stdout.sha256).toBe(sha(text.slice(0, 65536)));
    expect(r.stderr.truncated).toBe(true);
    expect(JSON.stringify(r).length).toBeLessThan(20000);
    expect(JSON.stringify(r)).not.toContain('PRIVATE');
  });
  it('retains last valid stage and rejects phase disorder/content without copying it', () => {
    const stderr =
        phaseLine(phase(1, 'sdk-import-start', 0)) +
        phaseLine(phase(2, 'sdk-import-ready', 2)) +
        phaseLine(phase(1, 'model-runtime-ready', 1)) +
        phaseLine({ ...phase(3, 'session-start', 3), body: 'PRIVATE' } as any),
      r = capture(native({ stderr }));
    expect(r.stderr.phases.map((x: any) => x.phase)).toEqual([
      'sdk-import-start',
      'sdk-import-ready',
    ]);
    expect(r.stderr.phaseRowsRejected).toBe(2);
    expect(r.stderr.lastPhase).toBe('sdk-import-ready');
    expect(JSON.stringify(r)).not.toContain('PRIVATE');
  });
  it('makes oversized phase input truncation explicit and bounded', () => {
    const stderr = Array.from({ length: 1000 }, (_, i) =>
        phaseLine(phase(i + 1)),
      ).join(''),
      r = capture(native({ stderr }));
    expect(r.stderr.phases.length).toBeLessThanOrEqual(64);
    expect(r.stderr.phaseScanTruncated).toBe(true);
  });
  it('does not accept content-bearing fake lifecycle output as a valid ready witness', () => {
    const stdout =
        JSON.stringify({ ...JSON.parse(ready()), body: 'PRIVATE' }) + '\n',
      r = capture(native({ stdout }));
    expect(r.stdout.readySeen).toBe(false);
    expect(JSON.stringify(r)).not.toContain('PRIVATE');
  });
  it('preserves a fixed failure marker without raw stderr', () => {
    const r = capture(native({ stderr: 'SDK_START_FAILED\nPRIVATE-error' }));
    expect(r.stderr.failureMarkerSeen).toBe(true);
    expect(JSON.stringify(r)).not.toContain('PRIVATE');
  });
});
const originalFetch = globalThis.fetch;
let cwd = '';
beforeEach(() => {
  stub.failure = '';
  stub.disposed = 0;
  cwd = mkdtempSync(join(tmpdir(), 'pov-sdk-stage-unit '));
});
afterEach(() => {
  globalThis.fetch = originalFetch;
  rmSync(cwd, { recursive: true, force: true });
});
describe('bootstrap phase sink using an explicit unit SDK fake, no native/provider calls', () => {
  it('emits import/runtime/session/summary/dispose milestones in order', async () => {
    const stages: string[] = [],
      session = await (createOfflineSession as any)(cwd, (name: string) =>
        stages.push(name),
      );
    expect(session.summary.networkAttempts).toBe(0);
    session.dispose();
    expect(stages).toEqual([
      'sdk-import-start',
      'sdk-import-ready',
      'model-runtime-start',
      'model-runtime-ready',
      'session-start',
      'session-ready',
      'summary-ready',
      'dispose-start',
      'dispose-complete',
    ]);
    expect(stub.disposed).toBe(1);
  });
  it.each(['throw', 'reject'])(
    'keeps original success and cleanup with %s sink',
    async (mode) => {
      let calls = 0;
      const sink = () => {
        calls++;
        if (mode === 'throw') throw Error('PRIVATE');
        return Promise.reject(Error('PRIVATE'));
      };
      const s = await (createOfflineSession as any)(cwd, sink);
      s.dispose();
      expect(s.summary.sessionCreated).toBe(true);
      expect(calls).toBeGreaterThan(0);
      expect(stub.disposed).toBe(1);
      await new Promise((resolve) => setImmediate(resolve));
    },
  );
  it.each(['runtime', 'session'])(
    'retains last stage and original generic failure at %s error',
    async (where) => {
      stub.failure = where;
      const stages: string[] = [];
      await expect(
        (createOfflineSession as any)(cwd, (name: string) => stages.push(name)),
      ).rejects.toThrow('SDK_SESSION_FAILED');
      expect(stages.at(-1)).toBe(
        where === 'runtime' ? 'model-runtime-start' : 'session-start',
      );
      expect(stages.join(' ')).not.toContain('PRIVATE');
      expect(globalThis.fetch).toBe(originalFetch);
    },
  );
  it('only enables CLI stderr phase output with a fixed nonsecret diagnostic flag', () => {
    const s = readFileSync(
      new URL('../../services/agent-worker/src/bootstrap.ts', import.meta.url),
      'utf8',
    );
    expect(s).toContain('--diagnostics');
    expect(s).toContain('POV_SDK_PHASE ');
    expect(s).toContain('writeSync(2');
  });
  it('original native test saves bounded evidence before original assertions without raising its deadline', () => {
    const s = readFileSync(
      new URL('./sdk-session.test.ts', import.meta.url),
      'utf8',
    );
    expect(s).toContain('captureSdkIsolationResult');
    expect(s).toContain('sdk-isolation-native');
    expect(s).toContain('SDK_ISOLATION_NATIVE_DIAGNOSTIC');
    expect(s).toContain('timeout: 15000');
    expect(s).toContain("killSignal: 'SIGKILL'");
    expect(s).toContain('expect(child.error');
    expect(s).toContain('networkAttempts: 0');
  });
});
