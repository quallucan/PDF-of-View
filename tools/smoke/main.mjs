import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { randomBytes, randomUUID, createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { release } from 'node:os';
import {
  verifyBundle,
  shaFile,
  writeJson,
  cliOptions,
} from '../runtime-common.mjs';
const bundleRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
function systemNodeObservation() {
  if (process.platform !== 'win32') return null;
  const where = join(process.env.SystemRoot ?? '', 'System32/where.exe');
  const r = spawnSync(where, ['node.exe'], {
    encoding: 'utf8',
    shell: false,
    timeout: 5000,
    killSignal: 'SIGKILL',
  });
  return r.status === 0 ? true : r.status === 1 ? false : null;
}
function reaped(pid) {
  try {
    process.kill(pid, 0);
    return false;
  } catch (e) {
    return e.code === 'ESRCH';
  }
}
export async function smoke(options) {
  if (options.scenario !== 'runtime' || !options.report)
    throw new Error('INVALID_SMOKE_ARGUMENTS');
  const manifest = await verifyBundle(bundleRoot);
  if (manifest.target !== `${process.platform}-${process.arch}`)
    throw new Error('RUNTIME_TARGET_MISMATCH');
  const { runBundledProcess } = await import(
    pathToFileURL(
      join(bundleRoot, 'services/host/dist/platform/process-supervisor.js'),
    ).href
  );
  const node = {
    relativePath: manifest.nodeExecutable,
    sha256: manifest.files[manifest.nodeExecutable],
  };
  const launch = async (entry, input = '', role = 'isolated') =>
    runBundledProcess(
      bundleRoot,
      {
        node,
        entry: { relativePath: entry, sha256: manifest.files[entry] },
        role,
      },
      { input, timeoutMs: 30000, maxOutputBytes: 128 * 1024 },
    );
  const report = {
    schemaVersion: 1,
    scenario: 'runtime',
    target: manifest.target,
    bundleManifestSha256: await shaFile(
      join(bundleRoot, 'bundle-manifest.json'),
    ),
    sourceFingerprint: manifest.sourceFingerprint,
    head: manifest.head,
    dirty: manifest.dirty,
    processExecPath: process.execPath,
    platform: process.platform,
    arch: process.arch,
    osRelease: release(),
    runtimeHash: manifest.files[manifest.nodeExecutable],
    hostHash: manifest.files[manifest.hostEntry],
    machine: {
      role: options['machine-role'] ?? 'control',
      declaredNoSystemNode: options['declare-no-system-node'] === 'yes',
      systemNodeOnPath: systemNodeObservation(),
    },
    runtime: {
      passed: false,
      nodeVersion: process.versions.node,
      nodeInsideBundle:
        resolve(process.execPath) ===
        resolve(bundleRoot, manifest.nodeExecutable),
      hostPassed: false,
      sdkPassed: false,
      sqlitePassed: false,
      allOwnedChildrenClosed: false,
    },
    credentials: {
      passed: false,
      mode: 'not_run',
      crossProcessRead: false,
      fixtureDeleted: false,
      reason: 'SYNTHETIC_FIXTURE_NOT_AUTHORIZED',
    },
    platforms: { darwin: 'deferred_by_user', linux: 'deferred_by_user' },
    errors: [],
  };
  if (!['control', 'clean-target'].includes(report.machine.role))
    throw new Error('INVALID_MACHINE_ROLE');
  const pids = [];
  mkdirSync(join(bundleRoot, '.pov-state'), { recursive: true });
  const state = mkdtempSync(join(bundleRoot, '.pov-state/runtime-'));
  try {
    const host = await launch(
      manifest.hostEntry,
      JSON.stringify({
        protocolVersion: '1',
        requestId: 'smoke-hello',
        type: 'command',
        method: 'hello',
        payload: {},
      }) + '\n',
    );
    pids.push(host.pid);
    const hello = JSON.parse(host.stdout.trim());
    report.runtime.hostPassed =
      hello.type === 'result' &&
      hello.payload?.appName === 'PDF of View' &&
      hello.protocolVersion === '1';
    const sdk = await launch(manifest.workerEntry);
    pids.push(sdk.pid);
    const events = sdk.stdout
      .trim()
      .split(/\r?\n/)
      .map((s) => JSON.parse(s));
    report.runtime.sdkPassed =
      events[0]?.sessionCreated === true &&
      events[0]?.sdkVersion === '1.4.0' &&
      events[0]?.activeTools?.length === 0 &&
      events[0]?.networkAttempts === 0 &&
      events.at(-1)?.disposed === true;
    const database = join(state, 'sqlite-poc.sqlite');
    let sqlite = true;
    for (const operation of ['write', 'read']) {
      const child = await launch(
        'smoke/sqlite-probe.mjs',
        JSON.stringify({ operation, path: database }),
      );
      pids.push(child.pid);
      const value = JSON.parse(child.stdout);
      sqlite &&= value.passed === true;
      report.sqliteVersion = value.sqliteVersion;
    }
    report.runtime.sqlitePassed = sqlite;
    report.runtime.allOwnedChildrenClosed = pids.every(reaped);
    report.runtime.passed =
      report.runtime.nodeVersion === manifest.nodeVersion &&
      report.runtime.nodeInsideBundle &&
      report.runtime.hostPassed &&
      report.runtime.sdkPassed &&
      sqlite &&
      report.runtime.allOwnedChildrenClosed;
  } catch (e) {
    report.errors.push(e.code ?? 'RUNTIME_POC_FAILED');
  }
  if (options['allow-synthetic-credentials'] === 'yes') {
    const profileId = 'b02-fixture-' + randomUUID(),
      secret = randomBytes(32).toString('hex');
    const expectedSha256 = createHash('sha256').update(secret).digest('hex');
    const command = async (operation, extra = {}) => {
      const child = await launch(
        'smoke/credential-probe.mjs',
        JSON.stringify({
          allowSyntheticFixture: true,
          profileId,
          account: 'poc',
          operation,
          ...extra,
        }),
        'credential',
      );
      pids.push(child.pid);
      return JSON.parse(child.stdout);
    };
    try {
      const wrote = await command('write', { secret });
      const read = await command('read', { expectedSha256 });
      report.credentials = {
        passed: false,
        mode: wrote.mode,
        crossProcessRead: read.matches === true,
        fixtureDeleted: false,
        reason: read.reason ?? null,
      };
    } catch (e) {
      report.errors.push(e.code ?? 'CREDENTIAL_POC_FAILED');
    } finally {
      try {
        const deleted = await command('delete');
        report.credentials.fixtureDeleted = deleted.deleted === true;
      } catch {
        report.errors.push('SYNTHETIC_FIXTURE_CLEANUP_FAILED');
      }
    }
    report.credentials.passed =
      report.credentials.mode === 'system' &&
      report.credentials.crossProcessRead &&
      report.credentials.fixtureDeleted;
  }
  rmSync(state, { recursive: true, force: true });
  report.runtime.allOwnedChildrenClosed = pids.every(reaped);
  report.runtime.passed &&= report.runtime.allOwnedChildrenClosed;
  report.status =
    report.runtime.passed && report.credentials.passed
      ? 'component_pocs_passed'
      : 'partial_or_failed';
  writeJson(resolve(options.report), report);
  return report;
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    const o = cliOptions(process.argv.slice(2), [
      'scenario',
      'report',
      'machine-role',
      'declare-no-system-node',
      'allow-synthetic-credentials',
    ]);
    const report = await smoke(o);
    console.log(
      JSON.stringify({
        status: report.status,
        runtimePassed: report.runtime.passed,
        credentialsPassed: report.credentials.passed,
        report: resolve(o.report),
      }),
    );
    process.exitCode = report.status === 'component_pocs_passed' ? 0 : 2;
  } catch (e) {
    console.error(e.message);
    process.exitCode = 2;
  }
}
