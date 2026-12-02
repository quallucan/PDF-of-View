import { resolve, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync, writeSync } from 'node:fs';
import {
  createModelPhaseEmitter,
  type ModelPhaseDiagnostic,
} from '@pdf-of-view/contracts/model-security';
import type { ResourceLoader } from '@earendil-works/pi-coding-agent';
export type OfflineSessionSummary = {
  event: 'sdk-ready';
  sdkVersion: string;
  sessionCreated: true;
  activeTools: string[];
  messageCount: number;
  extensionCount: number;
  contextFileCount: number;
  networkAttempts: number;
};
// This API is used only inside the managed, environment-filtered worker.
// It returns no prompt/tool mutation surface. B08 adds the audited domain API.
export async function createOfflineSession(
  cwd: string,
  onPhase?: (phase: ModelPhaseDiagnostic['phase']) => unknown,
): Promise<{ summary: OfflineSessionSummary; dispose: () => void }> {
  const phase = (name: ModelPhaseDiagnostic['phase']) => {
    if (!onPhase) return;
    try {
      Promise.resolve(onPhase(name)).catch(() => {});
    } catch {}
  };
  const previousFetch = globalThis.fetch;
  let networkAttempts = 0;
  let disposeOnError: (() => void) | undefined;
  globalThis.fetch = async () => {
    networkAttempts++;
    throw new Error('OFFLINE_NETWORK_DISABLED');
  };
  try {
    phase('sdk-import-start');
    // Approved alignment with the product adapter's pinned published SDK API image.
    // This is a version-bound package layout, not a new public package export.
    // No public-root fallback, path discovery or prewarmed process is accepted.
    const sdk = (await import(
      new URL(
        './bundle/index.js',
        import.meta.resolve('@earendil-works/pi-coding-agent'),
      ).href
    )) as typeof import('@earendil-works/pi-coding-agent');
    if (sdk.VERSION !== '1.4.0') throw new Error('SDK_VERSION_MISMATCH');
    phase('sdk-import-ready');
    // Intentionally empty, read-only credential storage for the no-request PoC.
    // The public SDK 1.4 API does not export its legacy AuthStorage class.
    const credentials = {
      read: async () => undefined,
      list: async () => [],
      modify: async () => {
        throw new Error('OFFLINE_CREDENTIAL_WRITE_DISABLED');
      },
      delete: async () => {
        throw new Error('OFFLINE_CREDENTIAL_WRITE_DISABLED');
      },
    };
    phase('model-runtime-start');
    const modelRuntime = await sdk.ModelRuntime.create({
      credentials,
      modelsPath: null,
      modelsStorePath: join(cwd, '.pov-offline-model-cache.json'),
      allowModelNetwork: false,
      refreshOnCreate: false,
    });
    phase('model-runtime-ready');
    const model = modelRuntime.getModels()[0];
    if (!model) throw new Error('SDK_CATALOG_EMPTY');
    const extensions = {
      extensions: [],
      errors: [],
      runtime: sdk.createExtensionRuntime(),
    };
    const resourceLoader: ResourceLoader = {
      getExtensions: () => extensions,
      getSkills: () => ({ skills: [], diagnostics: [] }),
      getPrompts: () => ({ prompts: [], diagnostics: [] }),
      getThemes: () => ({ themes: [], diagnostics: [] }),
      getAgentsFiles: () => ({ agentsFiles: [] }),
      getSystemPrompt: () =>
        'PDF of View offline lifecycle PoC. No model requests or tools are permitted.',
      getSystemPromptSource: () => undefined,
      getAppendSystemPrompt: () => [],
      getAppendSystemPromptSources: () => [],
      extendResources: () => {},
      reload: async () => {},
    };
    const settingsManager = sdk.SettingsManager.inMemory({
      defaultTools: [],
      compaction: { enabled: false },
      retry: { enabled: false },
      cacheWarming: 'off',
      enableInstallTelemetry: false,
      enableAnalytics: false,
    });
    phase('session-start');
    const { session } = await sdk.createAgentSession({
      cwd,
      agentDir: join(cwd, '.pov-sdk-owned'),
      modelRuntime,
      model,
      thinkingLevel: 'off',
      resourceLoader,
      tools: [],
      noTools: 'all',
      customTools: [],
      settingsManager,
      sessionManager: sdk.SessionManager.inMemory(cwd),
    });
    phase('session-ready');
    disposeOnError = () => {
      phase('dispose-start');
      session.dispose();
      phase('dispose-complete');
    };
    const entry = fileURLToPath(
      import.meta.resolve('@earendil-works/pi-coding-agent'),
    );
    const meta = JSON.parse(
      readFileSync(join(dirname(entry), '../package.json'), 'utf8'),
    );
    const summary: OfflineSessionSummary = {
      event: 'sdk-ready',
      sdkVersion: meta.version,
      sessionCreated: true,
      activeTools: session.getActiveToolNames(),
      messageCount: session.messages.length,
      extensionCount: resourceLoader.getExtensions().extensions.length,
      contextFileCount: resourceLoader.getAgentsFiles().agentsFiles.length,
      networkAttempts,
    };
    if (summary.activeTools.length || summary.messageCount || networkAttempts)
      throw new Error('SDK_ISOLATION_FAILED');
    phase('summary-ready');
    let disposed = false;
    return {
      summary,
      dispose: () => {
        if (!disposed) {
          disposed = true;
          phase('dispose-start');
          session.dispose();
          globalThis.fetch = previousFetch;
          phase('dispose-complete');
        }
      },
    };
  } catch (cause) {
    disposeOnError?.();
    globalThis.fetch = previousFetch;
    throw new Error('SDK_SESSION_FAILED', { cause });
  }
}
async function main() {
  // Explicit developer diagnostic mode; default stdout/stderr contract stays unchanged.
  const phase = createModelPhaseEmitter(
    'worker',
    process.argv.slice(2).includes('--diagnostics')
      ? (event) => {
          writeSync(2, 'POV_SDK_PHASE ' + JSON.stringify(event) + '\n');
        }
      : undefined,
  );
  phase('run-start');
  let inputBytes = 0;
  const ended = new Promise<void>((done, reject) => {
    process.stdin.on('data', (chunk: Buffer) => {
      inputBytes += chunk.length;
      if (inputBytes > 0) reject(new Error('SDK_POC_ACCEPTS_NO_COMMANDS'));
    });
    process.stdin.on('end', () => {
      phase('stdin-ended');
      done();
    });
    process.stdin.on('error', () => reject(new Error('WORKER_INPUT_ERROR')));
    process.stdin.resume();
  });
  // Attach rejection handling before the asynchronous SDK import.
  const shutdown = ended.then(
    () => true,
    () => false,
  );
  const worker = await createOfflineSession(process.cwd(), phase);
  try {
    console.log(JSON.stringify(worker.summary));
    phase('shutdown-wait');
    if (!(await shutdown)) throw new Error('INVALID_POC_INPUT');
  } finally {
    worker.dispose();
  }
  phase('main-complete');
  console.log(JSON.stringify({ event: 'sdk-stopped', disposed: true }));
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  main().catch(() => {
    process.stderr.write('SDK_START_FAILED\n');
    process.exitCode = 1;
  });
