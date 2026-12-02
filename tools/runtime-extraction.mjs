import { createReadStream, createWriteStream, rmSync } from 'node:fs';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { createGunzip } from 'node:zlib';
import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';

// Build-control operation only; caller has already checked the pinned archive.
// Decode gzip in Node so GNU tar never has to find an external gzip on PATH.
/**
 * @param {{archive: string, directory: string, platform?: string, systemRoot?: string}} options
 * @param {(executable: string, args: string[], options: import('node:child_process').SpawnSyncOptionsWithStringEncoding) => {status: number|null, error?: Error}} [runner]
 */
export async function extractVerifiedArchive(options, runner = spawnSync) {
  const {
    archive,
    directory,
    platform = process.platform,
    systemRoot = process.env.SystemRoot,
  } = options;
  const plain = archive.endsWith('.tar.gz')
    ? join(directory, `uncompressed-${randomUUID()}.tar`)
    : undefined;
  const env = {
    PATH: '',
    TEMP: directory,
    TMP: directory,
    ...(systemRoot ? { SystemRoot: systemRoot } : {}),
  };
  try {
    if (plain)
      await pipeline(
        createReadStream(archive),
        createGunzip(),
        createWriteStream(plain, { flags: 'wx' }),
      );
    const executable =
      platform === 'win32'
        ? join(systemRoot ?? '', 'System32/tar.exe')
        : '/usr/bin/tar';
    const result = runner(
      executable,
      ['-xf', plain ?? archive, '-C', directory],
      {
        env,
        encoding: 'utf8',
        shell: false,
        timeout: 120000,
        killSignal: 'SIGKILL',
        maxBuffer: 64 * 1024,
      },
    );
    if (result.status !== 0 || result.error)
      throw new Error('RUNTIME_EXTRACTION_FAILED');
  } catch {
    throw new Error('RUNTIME_EXTRACTION_FAILED');
  } finally {
    if (plain) rmSync(plain, { force: true });
  }
}
