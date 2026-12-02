import {
  cpSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  rmSync,
  writeFileSync,
  chmodSync,
} from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launcherText, finalizeBundle } from './package-backend.mjs';
import {
  projectRoot,
  verifyBundle,
  cliOptions,
  sourceFingerprint,
} from './runtime-common.mjs';
import {
  verifyBuildReceipt,
  verifyPackagedBuild,
} from './build-provenance.mjs';
export async function packageSmoke({ backend, output }) {
  if (!backend || !output || existsSync(output))
    throw new Error('SMOKE_OUTPUT_MUST_BE_NEW');
  const input = resolve(backend),
    out = resolve(output);
  const manifest = await verifyBundle(input);
  if (
    manifest.kind !== 'backend' ||
    ![manifest.nodeExecutable, manifest.hostEntry, manifest.workerEntry].every(
      (p) => typeof p === 'string' && Object.hasOwn(manifest.files, p),
    )
  )
    throw new Error('INCOMPLETE_BACKEND_PACKAGE');
  const current = await verifyBuildReceipt(projectRoot);
  if (manifest.sourceFingerprint !== current.source.fingerprint)
    throw new Error('BACKEND_SOURCE_MISMATCH');
  await verifyPackagedBuild(input, manifest);
  cpSync(input, out, {
    recursive: true,
    dereference: false,
    filter: (p) =>
      relative(input, p).replaceAll('\\', '/') !== 'bundle-manifest.json' &&
      !relative(input, p)
        .replaceAll('\\', '/')
        .split('/')
        .some((x) => ['evidence', '.pov-state'].includes(x)),
  });
  mkdirSync(join(out, 'smoke'));
  copyFileSync(
    join(projectRoot, 'tools/runtime-common.mjs'),
    join(out, 'runtime-common.mjs'),
  );
  for (const f of ['main.mjs', 'credential-probe.mjs', 'sqlite-probe.mjs'])
    copyFileSync(join(projectRoot, 'tools/smoke', f), join(out, 'smoke', f));
  const name = manifest.target.startsWith('win32-')
    ? 'backend-smoke.cmd'
    : 'backend-smoke';
  writeFileSync(
    join(out, 'bin', name),
    launcherText(manifest.target, 'smoke/main.mjs'),
  );
  if (!manifest.target.startsWith('win32-'))
    chmodSync(join(out, 'bin', name), 0o755);
  const { files, ...metadata } = manifest;
  if ((await sourceFingerprint()).fingerprint !== manifest.sourceFingerprint)
    throw new Error('BUILD_INPUTS_CHANGED');
  return finalizeBundle(out, { ...metadata, kind: 'backend-with-smoke' });
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    await packageSmoke(
      cliOptions(process.argv.slice(2), ['backend', 'output']),
    );
    console.log('SMOKE_PACKAGE_CREATED');
  } catch (e) {
    console.error(e.message);
    process.exitCode = 2;
  }
}
