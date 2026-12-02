import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { verifyPackagedBuild } from './build-provenance.mjs';
import {
  jsonFile,
  shaFile,
  verifyBundle,
  sourceFingerprint,
  cliOptions,
} from './runtime-common.mjs';
export function validateWindowsReport(report, expected) {
  if (
    !report ||
    report.schemaVersion !== 1 ||
    report.scenario !== 'runtime' ||
    report.target !== 'win32-x64'
  )
    throw new Error('WINDOWS_RUNTIME_EVIDENCE_INVALID');
  if (report.bundleManifestSha256 !== expected.manifestSha256)
    throw new Error('WINDOWS_BUNDLE_HASH_MISMATCH');
  if (report.sourceFingerprint !== expected.sourceFingerprint)
    throw new Error('WINDOWS_SOURCE_FINGERPRINT_MISMATCH');
  const machine = report.machine;
  if (
    !machine ||
    !['control', 'clean-target'].includes(machine.role) ||
    typeof machine.declaredNoSystemNode !== 'boolean' ||
    ![true, false, null].includes(machine.systemNodeOnPath) ||
    (machine.role === 'clean-target' &&
      (machine.declaredNoSystemNode !== true ||
        machine.systemNodeOnPath !== false))
  )
    throw new Error('WINDOWS_MACHINE_EVIDENCE_INVALID');
  // ADR003: host Node and machine cleanliness are not B02 prerequisites.
  // Preserve truthful observations; bundled runtime and system credentials
  // remain mandatory below. Clean-machine compatibility belongs to V01/V02.
  const r = report.runtime;
  if (
    !r ||
    r.passed !== true ||
    r.nodeVersion !== '24.22.2' ||
    r.nodeInsideBundle !== true ||
    r.hostPassed !== true ||
    r.sdkPassed !== true ||
    r.sqlitePassed !== true ||
    r.allOwnedChildrenClosed !== true
  )
    throw new Error('WINDOWS_RUNTIME_EVIDENCE_INVALID');
  const c = report.credentials;
  if (
    !c ||
    c.passed !== true ||
    c.mode !== 'system' ||
    c.crossProcessRead !== true ||
    c.fixtureDeleted !== true
  )
    throw new Error('WINDOWS_CREDENTIAL_EVIDENCE_REQUIRED');
  if (
    report.platforms?.darwin !== 'deferred_by_user' ||
    report.platforms?.linux !== 'deferred_by_user'
  )
    throw new Error('INVALID_DEFERRED_PLATFORM_STATUS');
}
export async function verifyWindowsAcceptance({ report, bundle }) {
  if (
    !report ||
    !bundle ||
    !existsSync(report) ||
    !existsSync(join(bundle, 'bundle-manifest.json'))
  )
    throw new Error('WINDOWS_RUNTIME_EVIDENCE_REQUIRED');
  const manifest = await verifyBundle(resolve(bundle));
  if (manifest.target !== 'win32-x64' || manifest.kind !== 'backend-with-smoke')
    throw new Error('WINDOWS_BUNDLE_REQUIRED');
  const source = await sourceFingerprint();
  if (source.fingerprint !== manifest.sourceFingerprint)
    throw new Error('CURRENT_SOURCE_DIFFERS_FROM_WINDOWS_BUNDLE');
  await verifyPackagedBuild(resolve(bundle), manifest);
  const manifestSha256 = await shaFile(join(bundle, 'bundle-manifest.json'));
  const evidence = jsonFile(resolve(report));
  validateWindowsReport(evidence, {
    manifestSha256,
    sourceFingerprint: source.fingerprint,
  });
  return {
    acceptanceScope: 'b02_development',
    cleanWindowsValidation: 'deferred_to_V01_V02',
    machineRole: evidence.machine.role,
    reportSha256: await shaFile(resolve(report)),
    bundleManifestSha256: manifestSha256,
    sourceFingerprint: source.fingerprint,
  };
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    const o = cliOptions(process.argv.slice(2), ['report', 'bundle']);
    const receipt = await verifyWindowsAcceptance({
      report: o.report ?? process.env.POV_B02_WINDOWS_REPORT,
      bundle: o.bundle ?? process.env.POV_B02_WINDOWS_BUNDLE,
    });
    console.log(
      'WINDOWS_B02_DEVELOPMENT_EVIDENCE_VALID ' +
        JSON.stringify(receipt) +
        '; clean Windows compatibility deferred to V01/V02; macOS/Debian native validation deferred_by_user; no release or gate approval',
    );
  } catch (e) {
    console.error(e.message);
    process.exitCode = 2;
  }
}
