import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createOfflineSession } from '../../services/agent-worker/src/bootstrap.js';
const state = vi.hoisted(() => ({
  version: '1.4.0' as unknown,
  versionThrows: false,
  runtime: [] as string[],
  session: [] as string[],
  runtimeOptions: null as any,
  sessionOptions: null as any,
  disposed: 0,
  network: false,
}));
function fakeSdk(origin: string) {
  return {
    get VERSION() {
      if (origin === 'bundle' && state.versionThrows)
        throw Error('PRIVATE-BUNDLE-FAILURE');
      return state.version;
    },
    ModelRuntime: {
      create: async (options: any) => {
        state.runtime.push(origin);
        state.runtimeOptions = options;
        if (state.network) {
          try {
            await globalThis.fetch('https://never-dispatched.invalid');
          } catch {}
        }
        return { getModels: () => [{ id: 'explicit-unit-model' }] };
      },
    },
    createExtensionRuntime: () => ({}),
    SettingsManager: { inMemory: (x: any) => x },
    SessionManager: { inMemory: () => ({}) },
    createAgentSession: async (options: any) => {
      state.session.push(origin);
      state.sessionOptions = options;
      return {
        session: {
          messages: [],
          getActiveToolNames: () => [],
          dispose: () => {
            state.disposed++;
          },
        },
      };
    },
  };
}
vi.mock('@earendil-works/pi-coding-agent', () => fakeSdk('public'));
vi.mock(
  '../../node_modules/@earendil-works/pi-coding-agent/dist/bundle/index.js',
  () => fakeSdk('bundle'),
);
let cwd: string;
const previousFetch = globalThis.fetch;
beforeEach(() => {
  cwd = mkdtempSync(join(tmpdir(), 'pov-entry-unit '));
  Object.assign(state, {
    version: '1.4.0',
    versionThrows: false,
    runtime: [],
    session: [],
    runtimeOptions: null,
    sessionOptions: null,
    disposed: 0,
    network: false,
  });
});
afterEach(() => {
  globalThis.fetch = previousFetch;
  rmSync(cwd, { recursive: true, force: true });
});
describe('approved bootstrap SDK API entry alignment, explicit fakes not native evidence', () => {
  it('uses only the pinned published bundle API, not public scatter-file execution', async () => {
    const result = await createOfflineSession(cwd);
    result.dispose();
    expect(state.runtime).toEqual(['bundle']);
    expect(state.session).toEqual(['bundle']);
    expect(state.disposed).toBe(1);
  });
  it.each([undefined, null, '', '1.4.1', '1.4.0 ', 140, {}])(
    'rejects an unpinned SDK VERSION %j before runtime/session, with no public fallback',
    async (version) => {
      state.version = version;
      await expect(createOfflineSession(cwd)).rejects.toThrow(
        'SDK_SESSION_FAILED',
      );
      expect(state.runtime).toEqual([]);
      expect(state.session).toEqual([]);
      expect(globalThis.fetch).toBe(previousFetch);
    },
  );
  it('does not fall back to the working public fake when bundle exports fail', async () => {
    state.versionThrows = true;
    await expect(createOfflineSession(cwd)).rejects.toThrow(
      'SDK_SESSION_FAILED',
    );
    expect(state.runtime).toEqual([]);
    expect(state.session).toEqual([]);
    expect(globalThis.fetch).toBe(previousFetch);
  });
  it('retains empty readonly credentials and all offline/resource isolation options', async () => {
    const result = await createOfflineSession(cwd);
    const o = state.runtimeOptions,
      c = o.credentials,
      a = state.sessionOptions;
    expect(o.modelsPath).toBeNull();
    expect(o.allowModelNetwork).toBe(false);
    expect(o.refreshOnCreate).toBe(false);
    expect(await c.read()).toBeUndefined();
    expect(await c.list()).toEqual([]);
    await expect(c.modify()).rejects.toThrow(
      'OFFLINE_CREDENTIAL_WRITE_DISABLED',
    );
    await expect(c.delete()).rejects.toThrow(
      'OFFLINE_CREDENTIAL_WRITE_DISABLED',
    );
    expect(a.tools).toEqual([]);
    expect(a.customTools).toEqual([]);
    expect(a.noTools).toBe('all');
    expect(a.thinkingLevel).toBe('off');
    expect(a.resourceLoader.getExtensions().extensions).toEqual([]);
    expect(a.resourceLoader.getAgentsFiles().agentsFiles).toEqual([]);
    expect(a.settingsManager.retry.enabled).toBe(false);
    expect(a.settingsManager.compaction.enabled).toBe(false);
    expect(a.settingsManager.cacheWarming).toBe('off');
    expect(a.settingsManager.enableAnalytics).toBe(false);
    expect(a.settingsManager.enableInstallTelemetry).toBe(false);
    expect(result.summary).toMatchObject({
      sdkVersion: '1.4.0',
      networkAttempts: 0,
      activeTools: [],
      messageCount: 0,
      extensionCount: 0,
      contextFileCount: 0,
    });
    result.dispose();
    result.dispose();
    expect(state.disposed).toBe(1);
    expect(globalThis.fetch).toBe(previousFetch);
  });
  it('still fails attempted network use and restores the caller fetch', async () => {
    state.network = true;
    const original = vi.fn(async () => {
      throw Error('must not dispatch');
    });
    globalThis.fetch = original;
    await expect(createOfflineSession(cwd)).rejects.toThrow(
      'SDK_SESSION_FAILED',
    );
    expect(original).not.toHaveBeenCalled();
    expect(globalThis.fetch).toBe(original);
    expect(state.disposed).toBe(1);
  });
  it('keeps the original native deadline, empty stdin, SIGKILL and safety assertions', () => {
    const s = readFileSync(
      new URL('./sdk-session.test.ts', import.meta.url),
      'utf8',
    );
    for (const text of [
      'timeout: 15000',
      "killSignal: 'SIGKILL'",
      "input: ''",
      'shell: false',
      'expect(child.error',
      'expect(child.status',
      'networkAttempts: 0',
      'extensionCount: 0',
      'contextFileCount: 0',
      'activeTools: []',
    ])
      expect(s).toContain(text);
  });
  it('resolves only the existing package-relative bundle with no CLI/RPC or preload entry', () => {
    const s = readFileSync(
      new URL('../../services/agent-worker/src/bootstrap.ts', import.meta.url),
      'utf8',
    );
    expect(s).toContain('./bundle/index.js');
    expect(s).toContain(
      "import.meta.resolve('@earendil-works/pi-coding-agent')",
    );
    expect(s).not.toContain("await import('@earendil-works/pi-coding-agent')");
    expect(s).not.toContain('rpc-entry');
    expect(s).not.toContain('bundle/cli');
  });
});
