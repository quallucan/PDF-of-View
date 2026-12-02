import { createWriteStream, existsSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { targetConfig } from './package-backend.mjs';
import { extractVerifiedArchive } from './runtime-extraction.mjs';
import {
  projectRoot,
  jsonFile,
  shaFile,
  writeJson,
  cliOptions,
} from './runtime-common.mjs';
export async function prepareRuntime({
  target = `${process.platform}-${process.arch}`,
  cache,
}) {
  const c = targetConfig(target),
    manifest = jsonFile(join(projectRoot, 'platform/runtime/manifest.json'));
  if (c.platform !== process.platform || c.arch !== process.arch)
    throw new Error('NATIVE_BUILD_TARGET_MISMATCH');
  if (!cache) throw new Error('RUNTIME_CACHE_REQUIRED');
  const dir = resolve(cache);
  if (existsSync(dir)) throw new Error('RUNTIME_CACHE_MUST_BE_NEW');
  mkdirSync(dir, { recursive: true });
  const url = manifest.node.source + c.archive;
  if (
    !url.startsWith('https://nodejs.org/dist/v' + manifest.node.version + '/')
  )
    throw new Error('UNAPPROVED_RUNTIME_URL');
  const response = await fetch(url, {
    signal: AbortSignal.timeout(120000),
    redirect: 'error',
  });
  if (!response.ok || !response.body)
    throw new Error('RUNTIME_DOWNLOAD_FAILED');
  const archive = join(dir, c.archive);
  await pipeline(
    Readable.fromWeb(response.body),
    createWriteStream(archive, { flags: 'wx' }),
  );
  if ((await shaFile(archive)) !== c.sha256)
    throw new Error('RUNTIME_ARCHIVE_HASH_MISMATCH');
  const env = {
    PATH: '',
    TEMP: dir,
    TMP: dir,
    ...(process.env.SystemRoot ? { SystemRoot: process.env.SystemRoot } : {}),
  };
  await extractVerifiedArchive({ archive, directory: dir });
  const home = join(dir, c.archive.replace(/\.tar\.gz$|\.zip$/, ''));
  const node = join(home, c.executable);
  const version = spawnSync(node, ['--version'], {
    env,
    encoding: 'utf8',
    shell: false,
    timeout: 5000,
    killSignal: 'SIGKILL',
  });
  if (
    version.status !== 0 ||
    version.stdout.trim() !== 'v' + manifest.node.version
  )
    throw new Error('RUNTIME_VERSION_MISMATCH');
  writeJson(join(home, 'runtime-receipt.json'), {
    schemaVersion: 1,
    target,
    nodeVersion: manifest.node.version,
    sourceUrl: url,
    archiveSha256: c.sha256,
    binarySha256: await shaFile(node),
    licenseSha256: await shaFile(join(home, 'LICENSE')),
    verification:
      'HTTPS and official pinned SHA256; not PGP signature verification',
  });
  return home;
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    const o = cliOptions(process.argv.slice(2), ['target', 'cache']);
    console.log(await prepareRuntime(o));
  } catch (e) {
    console.error(e.message);
    process.exitCode = 2;
  }
}
