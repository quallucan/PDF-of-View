import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import { gzipSync } from 'node:zlib';
import ts from 'typescript';
import { extractVerifiedArchive } from '../../tools/runtime-extraction.mjs';
import { productionClosure } from '../../tools/package-backend.mjs';
import {
  peImports,
  auditWindowsImports,
} from '../../tools/windows-imports.mjs';
import {
  captureBuildInputs,
  recordBuildReceipt,
  verifyBuildReceipt,
  verifyPackagedBuild,
} from '../../tools/build-provenance.mjs';
import { workerEnvironment } from '../../services/host/src/platform/process-supervisor.js';
import { secretToolEnvironment } from '../../services/host/src/platform/linux-secret-service.js';
import {
  windowsCredentialCommand,
  windowsCredentialEnvironment,
  windowsCredentialEntry,
} from '../../services/host/src/platform/windows-credential-manager.js';
import { sourceFingerprint, shaFile } from '../../tools/runtime-common.mjs';
const require = createRequire(import.meta.url);
function fixturePe() {
  const b = Buffer.alloc(2048);
  b.writeUInt16LE(0x5a4d, 0);
  b.writeUInt32LE(128, 60);
  b.writeUInt32LE(0x4550, 128);
  b.writeUInt16LE(0x8664, 132);
  b.writeUInt16LE(1, 134);
  b.writeUInt16LE(240, 148);
  b.writeUInt16LE(0x20b, 152);
  b.writeUInt32LE(1024, 212);
  b.writeUInt32LE(16, 260);
  b.writeUInt32LE(4096, 272);
  b.writeUInt32LE(40, 276);
  b.writeUInt32LE(1024, 400);
  b.writeUInt32LE(4096, 404);
  b.writeUInt32LE(1024, 408);
  b.writeUInt32LE(1024, 412);
  b.writeUInt32LE(4224, 1036);
  b.write('VCRUNTIME140.dll\0', 1152, 'ascii');
  return b;
}
let workspace: string;
const put = (path: string, text: string | Buffer) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
};
beforeAll(() => {
  workspace = mkdtempSync(join(tmpdir(), 'pov-b02-r1-'));
  const tsRoot = dirname(require.resolve('typescript/package.json'));
  for (const path of [
    'package.json',
    'bin/tsc',
    'lib/tsc.js',
    'lib/_tsc.js',
    'lib/typescript.js',
  ]) {
    mkdirSync(dirname(join(workspace, 'node_modules/typescript', path)), {
      recursive: true,
    });
    cpSync(
      join(tsRoot, path),
      join(workspace, 'node_modules/typescript', path),
    );
  }
});
afterAll(() => rmSync(workspace, { recursive: true, force: true }));
beforeEach(() => {
  for (const path of ['services', 'packages', 'tools', 'platform', 'tests'])
    rmSync(join(workspace, path), { recursive: true, force: true });
  for (const path of [
    'LICENSE',
    'package-lock.json',
    'vitest.config.ts',
    'vitest.live.config.ts',
  ])
    put(join(workspace, path), 'fixture\n');
  put(join(workspace, 'package.json'), '{"private":true,"type":"module"}');
  put(join(workspace, 'tsconfig.json'), '{}');
  put(join(workspace, 'tools/backend-cli.mjs'), 'export const fixture=true;');
  put(join(workspace, 'tsconfig.base.json'), '{}');
  for (const name of ['host', 'agent-worker', 'parser-worker']) {
    put(
      join(workspace, 'services', name, 'package.json'),
      JSON.stringify({ name, private: true, type: 'module' }),
    );
    put(
      join(workspace, 'services', name, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          noLib: true,
          types: [],
          target: 'ES2022',
          module: 'NodeNext',
          moduleResolution: 'NodeNext',
        },
        include: ['src/**/*.ts'],
      }),
    );
    const file = name === 'agent-worker' ? 'bootstrap' : 'main';
    const src = "export const version = 'A';\n";
    put(join(workspace, 'services', name, 'src', file + '.ts'), src);
    put(
      join(workspace, 'services', name, 'dist', file + '.js'),
      ts.transpileModule(src, {
        compilerOptions: {
          module: ts.ModuleKind.ESNext,
          target: ts.ScriptTarget.ES2022,
        },
      }).outputText,
    );
    put(join(workspace, 'services', name, 'dist/LICENSE'), 'fixture');
  }
  put(
    join(workspace, 'packages/contracts/package.json'),
    '{"name":"@pdf-of-view/contracts"}',
  );
  put(join(workspace, 'packages/contracts/schema/envelope.schema.json'), '{}');
  // Build-only synthetic asset bytes, not real B09 Harness/model acceptance.
  for (const file of [
    'packages/harness/manifest-v2.json',
    'packages/harness/prompts/overview-v2.md',
    'packages/harness/prompts/section-detail-v2.md',
    'packages/harness/manifest.json',
    'packages/harness/prompts/overview.md',
    'packages/harness/prompts/section-detail.md',
  ])
    put(join(workspace, file), 'fixture');
  for (const name of [
    'paper',
    'document-version',
    'parse-artifact',
    'evidence-block',
    'history-card',
    'classification',
    'analysis-result',
    'commands',
    'events',
  ])
    put(join(workspace, `packages/contracts/schema/${name}.schema.json`), '{}');
  // Synthetic compiler fixtures must include every current workspace/output;
  // these do not substitute for actual parsing or weaken production receipts.
  for (const path of [
    'services/parser-worker/coordinates',
    'services/parser-worker/pdfjs-text',
    'services/parser-worker/layout',
    'services/parser-worker/policy',
    'services/parser-worker/errors',
    'services/host/parsing/artifacts',
    'services/host/parsing/parser-service',
    'services/host/parsing/worker-client',
    'services/host/parsing/errors',
    'services/host/storage/parsing-contracts',
    'services/host/library/metadata',
    'services/host/library/history-query',
    'services/host/library/library-service',
    'services/host/ipc/server',
    'services/host/ipc/methods',
    'services/host/jobs/state-machine',
    'services/host/jobs/job-runner',
    'services/host/models/model-service',
    'services/host/models/credential-broker',
    'services/host/analysis/types',
    'services/host/analysis/context-builder',
    'services/host/analysis/candidate-rules',
    'services/host/analysis/validator',
    'services/host/analysis/validation-report',
    'services/host/analysis/result-v2',
    'services/host/analysis/orchestrator-v2',
    'services/host/analysis/repair-feedback',
    'services/host/analysis/budget',
    'services/host/analysis/classification',
    'services/host/analysis/orchestrator',
    'services/host/analysis/source',
    'services/host/analysis/service',
    'services/agent-worker/pi-adapter',
    'services/agent-worker/response-budget',
    'services/agent-worker/resource-loader',
    'services/agent-worker/tools',
  ]) {
    const slash = path.indexOf('/', path.indexOf('/') + 1),
      base = path.slice(0, slash),
      leaf = path.slice(slash + 1),
      source = "export const fixture = 'A';\n";
    put(join(workspace, base, 'src', leaf + '.ts'), source);
    put(
      join(workspace, base, 'dist', leaf + '.js'),
      ts.transpileModule(source, {
        compilerOptions: {
          module: ts.ModuleKind.ESNext,
          target: ts.ScriptTarget.ES2022,
        },
      }).outputText,
    );
  }
  put(
    join(workspace, 'services/parser-worker/dist/pdfjs-resource-manifest.json'),
    '{}',
  );
  const storageSource = "export const storageVersion = 'A';\n";
  put(join(workspace, 'services/host/src/storage/database.ts'), storageSource);
  put(
    join(workspace, 'services/host/dist/storage/database.js'),
    ts.transpileModule(storageSource, {
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText,
  );
  for (const dir of ['src', 'dist'])
    put(
      join(
        workspace,
        `services/host/${dir}/storage/migrations/001-initial.sql`,
      ),
      'CREATE TABLE fixture (id TEXT);',
    );
  for (const dir of ['src', 'dist'])
    put(
      join(
        workspace,
        'services/host',
        dir,
        'storage/migrations/002-library.sql',
      ),
      'CREATE TABLE fixture_library (id TEXT);',
    );
  put(join(workspace, 'packages/contracts/dist/LICENSE'), 'fixture');
  put(
    join(workspace, 'packages/contracts/src/model-security.mjs'),
    'export const fixture=true;',
  );
  put(
    join(workspace, 'packages/contracts/src/model-security.d.mts'),
    'export const fixture:boolean;',
  );
  // Current required contract bytes, not synthetic domain/SDK acceptance.
  for (const file of [
    'schema/analysis-candidate-v2.schema.json',
    'schema/analysis-result-v2.schema.json',
    'src/analysis-contract.mjs',
    'src/analysis-contract.d.mts',
    'schema/analysis-attempt-ledger-v1.schema.json',
    'src/analysis-attempt-ledger.mjs',
    'src/analysis-attempt-ledger.d.mts',
  ])
    put(
      join(workspace, 'packages/contracts', file),
      readFileSync(
        new URL('../../packages/contracts/' + file, import.meta.url),
      ),
    );
});

describe('B02 R1-02 gzip tool independence (controlled runner, not Debian native)', () => {
  it('uses Node gzip decoding and supplies an uncompressed archive to absolute tar with empty PATH', async () => {
    const archive = join(workspace, 'fixture.tar.gz');
    put(archive, gzipSync('TAR_PAYLOAD'));
    let called = false;
    let extracted = '';
    await extractVerifiedArchive(
      { archive, directory: workspace, platform: 'linux' },
      (exe, args, options) => {
        called = true;
        expect(exe).toBe('/usr/bin/tar');
        expect(options.env?.PATH).toBe('');
        extracted = args[1] ?? '';
        expect(readFileSync(extracted, 'utf8')).toBe('TAR_PAYLOAD');
        expect(extracted).not.toBe(archive);
        expect(args).not.toContain('--use-compress-program');
        return { status: 0 };
      },
    );
    expect(called).toBe(true);
    expect(existsSync(extracted)).toBe(false);
    expect(existsSync(archive)).toBe(true);
  });
  it('reports a missing/failed absolute tar without exposing subprocess output', async () => {
    const archive = join(workspace, 'fixture.tar.gz');
    put(archive, gzipSync('TAR'));
    await expect(
      extractVerifiedArchive(
        { archive, directory: workspace, platform: 'linux' },
        () => ({ status: null, error: Error('private diagnostic') }),
      ),
    ).rejects.toThrow(/^RUNTIME_EXTRACTION_FAILED$/);
  });
  it('rejects corrupt gzip before invoking any external program', async () => {
    const archive = join(workspace, 'bad.tar.gz');
    put(archive, 'bad-gzip');
    let calls = 0;
    await expect(
      extractVerifiedArchive(
        { archive, directory: workspace, platform: 'linux' },
        () => {
          calls++;
          return { status: 0 };
        },
      ),
    ).rejects.toThrow(/^RUNTIME_EXTRACTION_FAILED$/);
    expect(calls).toBe(0);
  });
});

describe('B02 R1-03 dedicated credential OS session (not Secret Service execution)', () => {
  const parent = {
    DBUS_SESSION_BUS_ADDRESS: 'unix:path=/owned/nondefault-bus',
    XDG_RUNTIME_DIR: '/run/user/fixture',
    DISPLAY: ':fixture',
    OPENAI_API_KEY: 'synthetic-not-a-provider-key',
    NODE_OPTIONS: '--require untrusted',
    NODE_PATH: '/untrusted',
    PI_CONFIG_DIR: '/private',
    HOME: '/real-home',
    PATH: '/developer-bin',
  };
  it('retains the three Linux session fields only for the trusted credential role', () => {
    const worker = workerEnvironment('/owned', 'credential', 'linux', parent);
    const env = secretToolEnvironment(worker);
    for (const key of [
      'DBUS_SESSION_BUS_ADDRESS',
      'XDG_RUNTIME_DIR',
      'DISPLAY',
    ] as const)
      expect(env[key]).toBe(parent[key]);
    for (const key of [
      'OPENAI_API_KEY',
      'NODE_OPTIONS',
      'NODE_PATH',
      'PI_CONFIG_DIR',
    ])
      expect(env[key]).toBeUndefined();
    expect(env.PATH).toBe('');
    expect(env.HOME).toBe('/owned');
  });
  it.each(['isolated', 'credential'] as const)(
    'does not invent a missing session for %s',
    (role) => {
      const env = workerEnvironment('/owned', role, 'linux', {});
      expect(env.DBUS_SESSION_BUS_ADDRESS).toBeUndefined();
      expect(env.XDG_RUNTIME_DIR).toBeUndefined();
    },
  );
  it('continues to remove OS sessions as well as provider/developer values from SDK workers', () => {
    const env = workerEnvironment('/owned', 'isolated', 'linux', parent);
    for (const key of Object.keys(parent).filter(
      (x) => !['HOME', 'PATH'].includes(x),
    ))
      expect(env[key]).toBeUndefined();
  });
  it('does not forward Linux session fields into Windows credential workers', () => {
    expect(
      workerEnvironment('/owned', 'credential', 'win32', parent)
        .DBUS_SESSION_BUS_ADDRESS,
    ).toBeUndefined();
  });
  it('rejects arbitrary roles instead of accepting an environment escape hatch', () => {
    expect(() =>
      workerEnvironment('/owned', 'unknown' as never, 'linux', parent),
    ).toThrow('INVALID_WORKER_ROLE');
  });
});

describe('B02 R1-01 inbox Windows credentials, no external VC delivery', () => {
  it('excludes keyring/native VC closure from Windows while retaining macOS route', () => {
    expect(
      [...productionClosure('win32').values()].some(
        (x) => x.meta.name === '@napi-rs/keyring',
      ),
    ).toBe(false);
    expect(
      [...productionClosure('darwin').values()].some(
        (x) => x.meta.name === '@napi-rs/keyring',
      ),
    ).toBe(true);
  });
  it('contains inherited Windows profile and PowerShell startup caches in its owned mutable directory', () => {
    const temp = 'C:\\owned\\.pov-state\\credential-profile';
    const env = windowsCredentialEnvironment(temp, {
      SystemRoot: 'C:\\Windows',
      USERPROFILE: 'C:\\application-payload',
      LOCALAPPDATA: 'C:\\application-payload\\AppData\\Local',
      NODE_OPTIONS: '--require unwanted',
      OPENAI_API_KEY: 'synthetic-placeholder',
    });
    expect(env.USERPROFILE).toBe(temp);
    expect(env.HOME).toBe(temp);
    expect(env.APPDATA).toBe(temp + '\\AppData\\Roaming');
    expect(env.LOCALAPPDATA).toBe(temp + '\\AppData\\Local');
    expect(env.TEMP).toBe(temp);
    expect(env.TMP).toBe(temp);
    expect(env.PATH).toBe('');
    expect(env.NODE_OPTIONS).toBeUndefined();
    expect(env.OPENAI_API_KEY).toBeUndefined();
  });
  it.each(['relative-profile', 'C:\\bad\u0000profile'])(
    'rejects unsafe mutable Windows profile root %s',
    (path) => {
      expect(() => windowsCredentialEnvironment(path)).toThrow(
        'WINDOWS_CREDENTIAL_PROFILE_REQUIRED',
      );
    },
  );
  it('uses fixed inbox PowerShell, no profiles, policy bypass or secret interpolation', () => {
    const command = windowsCredentialCommand('C:\\Windows');
    expect(command.executable).toBe(
      'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe',
    );
    expect(command.args).toContain('-NoProfile');
    expect(command.args).toContain('-NonInteractive');
    expect(command.args.join(' ')).not.toMatch(
      /ExecutionPolicy|Invoke-Expression|Bypass/i,
    );
  });
  it('bootstraps encoding without module autoload or New-Object discovery', () => {
    const source = Buffer.from(
      windowsCredentialCommand('C:\\Windows').args.at(-1)!,
      'base64',
    ).toString('utf16le');
    expect(source).toContain("$PSModuleAutoLoadingPreference = 'None'");
    expect(source).toContain('[System.Text.UTF8Encoding]::new($false)');
    expect(source).not.toContain('New-Object');
    expect(source).toContain('[IO.Path]::Combine($PSHOME');
  });
  it('keeps request and secret handling inside typed C# instead of PowerShell cmdlet pipelines', () => {
    const source = Buffer.from(
      windowsCredentialCommand('C:\\Windows').args.at(-1)!,
      'base64',
    ).toString('utf16le');
    expect(source).not.toMatch(
      /ConvertFrom-Json|ConvertTo-Json|\$p\.(?:value|account|service)/,
    );
    expect(source).toContain('[PovCredentials]::Run()');
  });
  it('routes exact owned namespace/value to the controlled runner and handles absence', async () => {
    const requests: unknown[] = [];
    const entry = windowsCredentialEntry(
      'PDF of View:b02-fixture-owned',
      'poc',
      (request) => {
        requests.push(request);
        return {
          status: 0,
          stdout: JSON.stringify({
            ok: true,
            value: request.operation === 'get' ? 'synthetic-值' : undefined,
            deleted: true,
          }),
        };
      },
    );
    await entry.setPassword('synthetic-值');
    expect(await entry.getPassword()).toBe('synthetic-值');
    expect(await entry.deleteCredential()).toBe(true);
    expect(requests).toEqual([
      {
        operation: 'set',
        service: 'PDF of View:b02-fixture-owned',
        account: 'poc',
        value: 'synthetic-值',
      },
      {
        operation: 'get',
        service: 'PDF of View:b02-fixture-owned',
        account: 'poc',
      },
      {
        operation: 'delete',
        service: 'PDF of View:b02-fixture-owned',
        account: 'poc',
      },
    ]);
    const absent = windowsCredentialEntry(
      'PDF of View:b02-fixture-owned',
      'poc',
      () => ({ status: 0, stdout: '{"ok":true,"value":null,"deleted":false}' }),
    );
    expect(await absent.getPassword()).toBeNull();
    expect(await absent.deleteCredential()).toBe(false);
  });
  it('does not turn access denial or a failed/invalid helper response into an absent credential', async () => {
    const entry = windowsCredentialEntry(
      'PDF of View:b02-fixture-owned',
      'poc',
      () => ({ status: 0, stdout: '{"ok":false,"code":"ACCESS_DENIED"}' }),
    );
    await expect(entry.getPassword()).rejects.toMatchObject({
      code: 'AccessDenied',
    });
    const bad = windowsCredentialEntry(
      'PDF of View:b02-fixture-owned',
      'poc',
      () => ({ status: 1, stdout: 'private diagnostic' }),
    );
    await expect(bad.getPassword()).rejects.toThrow(
      /^WINDOWS_CREDENTIAL_HELPER_FAILED$/,
    );
  });
  it('parses a PE import descriptor from bytes without loading it', () => {
    expect(peImports(fixturePe())).toContain('vcruntime140.dll');
  });
  it('checks delay imports and rejects malformed PE bounds without executing them', () => {
    const b = fixturePe();
    b.writeUInt32LE(0, 272);
    b.writeUInt32LE(0, 276);
    b.writeUInt32LE(4352, 368);
    b.writeUInt32LE(64, 372);
    b.writeUInt32LE(1, 1280);
    b.writeUInt32LE(4480, 1284);
    b.write('VCRUNTIME140.dll\0', 1408, 'ascii');
    expect(peImports(b)).toContain('vcruntime140.dll');
    const invalid = Buffer.alloc(64);
    invalid.writeUInt16LE(0x5a4d, 0);
    invalid.writeUInt32LE(999999, 60);
    expect(() => peImports(invalid)).toThrow('INVALID_WINDOWS_PE');
  });
  it('rejects external VC runtime imports in a package before sealing it', async () => {
    put(join(workspace, 'native.node'), fixturePe());
    await expect(auditWindowsImports(workspace)).rejects.toThrow(
      'WINDOWS_EXTERNAL_DLL_REQUIRED:vcruntime140.dll',
    );
  });
});

describe('B02 R1-04 compilation input/output provenance', () => {
  async function receipt() {
    const before = await captureBuildInputs(workspace);
    const value = await recordBuildReceipt(workspace, before);
    return { before, value };
  }
  it('accepts same-input outputs with a versioned receipt and compiler byte bindings', async () => {
    const { before, value } = await receipt();
    expect(value.schemaVersion).toBe(2);
    expect(Object.keys(before.compilerInputs).length).toBeGreaterThan(0);
    expect(value.source.fingerprint).toBe(
      (await sourceFingerprint(workspace)).fingerprint,
    );
    await expect(verifyBuildReceipt(workspace)).resolves.toEqual(value);
  });
  it('binds explicit live-suite configuration bytes in the functional source fingerprint', async () => {
    const before = await sourceFingerprint(workspace);
    put(join(workspace, 'vitest.live.config.ts'), 'changed live selection');
    expect((await sourceFingerprint(workspace)).fingerprint).not.toBe(
      before.fingerprint,
    );
  });
  it('rejects A dist after source changed to B without compilation', async () => {
    await receipt();
    put(
      join(workspace, 'services/host/src/main.ts'),
      "export const version = 'B';",
    );
    await expect(verifyBuildReceipt(workspace)).rejects.toThrow(
      'STALE_BUILD_INPUTS',
    );
  });
  it('rejects changed compiler bytes independently of application source', async () => {
    await receipt();
    const path = join(workspace, 'node_modules/typescript/lib/tsc.js'),
      original = readFileSync(path);
    try {
      put(
        path,
        Buffer.concat([
          original,
          Buffer.from('\n// controlled compiler drift'),
        ]),
      );
      await expect(verifyBuildReceipt(workspace)).rejects.toThrow(
        'STALE_BUILD_INPUTS',
      );
    } finally {
      put(path, original);
    }
  });
  it('accepts a package only when its declared output bytes match its compilation receipt', async () => {
    const { before, value } = await receipt();
    const files: Record<string, string> = {};
    for (const [p, h] of Object.entries(value.files))
      files[
        p.replace(
          /^packages\/contracts\//,
          'node_modules/@pdf-of-view/contracts/',
        )
      ] = h as string;
    files['services/host/dist/build-manifest.json'] = await shaFile(
      join(workspace, 'services/host/dist/build-manifest.json'),
    );
    await expect(
      verifyPackagedBuild(workspace, {
        sourceFingerprint: before.source.fingerprint,
        files,
      }),
    ).resolves.toEqual(value);
    files['services/host/dist/main.js'] = '0'.repeat(64);
    await expect(
      verifyPackagedBuild(workspace, {
        sourceFingerprint: before.source.fingerprint,
        files,
      }),
    ).rejects.toThrow('BUILD_OUTPUT_MISMATCH');
  });
  it('rejects altered output even if source did not change', async () => {
    await receipt();
    put(join(workspace, 'services/host/dist/main.js'), 'wrong output');
    await expect(verifyBuildReceipt(workspace)).rejects.toThrow(
      'BUILD_OUTPUT_MISMATCH',
    );
  });
  it.each([
    'services/host/dist/analysis/types.js',
    'services/host/dist/analysis/context-builder.js',
    'services/host/dist/analysis/candidate-rules.js',
    'services/host/dist/analysis/validator.js',
    'services/host/dist/analysis/budget.js',
    'services/host/dist/analysis/classification.js',
    'services/host/dist/analysis/orchestrator.js',
    'services/host/dist/analysis/source.js',
    'services/host/dist/analysis/service.js',
    'tools/backend-cli.mjs',
    'packages/harness/manifest.json',
    'packages/harness/prompts/overview.md',
    'packages/harness/prompts/section-detail.md',
    'packages/contracts/schema/analysis-result.schema.json',
    'services/agent-worker/dist/bootstrap.js',
    'services/host/dist/storage/database.js',
    'services/host/dist/storage/migrations/001-initial.sql',
    'packages/contracts/schema/paper.schema.json',
    'packages/contracts/schema/document-version.schema.json',
    'services/host/dist/ipc/server.js',
    'services/host/dist/ipc/methods.js',
    'services/host/dist/jobs/state-machine.js',
    'services/host/dist/jobs/job-runner.js',
    'packages/contracts/schema/commands.schema.json',
    'packages/contracts/schema/events.schema.json',
    'services/host/dist/models/model-service.js',
    'services/host/dist/models/credential-broker.js',
    'services/agent-worker/dist/pi-adapter.js',
    'services/agent-worker/dist/response-budget.js',
    'services/agent-worker/dist/resource-loader.js',
    'services/agent-worker/dist/tools.js',
    'packages/contracts/src/model-security.mjs',
    'packages/contracts/src/model-security.d.mts',
  ])('rejects omitted required build entry %s', async (entry) => {
    rmSync(join(workspace, entry));
    const before = await captureBuildInputs(workspace);
    await expect(recordBuildReceipt(workspace, before)).rejects.toThrow(
      'MISSING_BUILD_ENTRY',
    );
  });
  it('rejects an input changing between compilation start and receipt creation', async () => {
    const before = await captureBuildInputs(workspace);
    put(
      join(workspace, 'services/host/src/main.ts'),
      "export const version = 'B';",
    );
    await expect(recordBuildReceipt(workspace, before)).rejects.toThrow(
      'BUILD_INPUTS_CHANGED',
    );
  });
  it('rejects legacy output-only manifests rather than blessing stale output', async () => {
    put(
      join(workspace, 'services/host/dist/build-manifest.json'),
      '{"schemaVersion":1,"files":{}}',
    );
    await expect(verifyBuildReceipt(workspace)).rejects.toThrow(
      'BUILD_PROVENANCE_REQUIRED',
    );
  });
  it('rejects a packaged manifest whose source does not match its own compilation receipt', async () => {
    const { before, value } = await receipt();
    const files = {
      ...value.files,
      'services/host/dist/build-manifest.json': await shaFile(
        join(workspace, 'services/host/dist/build-manifest.json'),
      ),
    };
    await expect(
      verifyPackagedBuild(workspace, {
        sourceFingerprint: '0'.repeat(64),
        files,
      }),
    ).rejects.toThrow('PACKAGED_BUILD_SOURCE_MISMATCH');
  });
});
