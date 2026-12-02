import { describe, expect, it } from 'vitest';
import {
  mkdtempSync,
  writeFileSync,
  rmSync,
  mkdirSync,
  symlinkSync,
} from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { payloadHashes, verifyBundle } from '../../tools/runtime-common.mjs';
import { packageSmoke } from '../../tools/package-smoke.mjs';

describe('complete bundle integrity, no native execution', () => {
  it('refuses a hash-valid empty backend instead of producing a successful smoke shell', async () => {
    const base = mkdtempSync(join(tmpdir(), 'pov-empty-backend-')),
      root = join(base, 'backend');
    try {
      mkdirSync(join(root, 'bin'), { recursive: true });
      writeFileSync(join(root, 'fixture'), 'not a backend');
      const files = await payloadHashes(root);
      writeFileSync(
        join(root, 'bundle-manifest.json'),
        JSON.stringify({
          schemaVersion: 1,
          kind: 'backend',
          target: 'win32-x64',
          files,
        }),
      );
      await expect(
        packageSmoke({ backend: root, output: join(base, 'output') }),
      ).rejects.toThrow('INCOMPLETE_BACKEND_PACKAGE');
    } finally {
      rmSync(base, { recursive: true, force: true });
    }
  });
  it('hashes every payload byte and rejects tampering or undeclared files', async () => {
    const root = mkdtempSync(join(tmpdir(), 'pov-bundle-'));
    try {
      mkdirSync(join(root, 'data'));
      writeFileSync(join(root, 'data/a'), 'alpha');
      writeFileSync(join(root, 'data/b'), 'beta');
      const files = await payloadHashes(root);
      writeFileSync(
        join(root, 'bundle-manifest.json'),
        JSON.stringify({ schemaVersion: 1, files }),
      );
      await expect(verifyBundle(root)).resolves.toMatchObject({
        schemaVersion: 1,
      });
      writeFileSync(join(root, 'data/a'), 'tampered');
      await expect(verifyBundle(root)).rejects.toThrow('BUNDLE_HASH_MISMATCH');
      writeFileSync(join(root, 'data/a'), 'alpha');
      writeFileSync(join(root, 'data/new'), 'new');
      await expect(verifyBundle(root)).rejects.toThrow(
        'UNDECLARED_PAYLOAD_FILE',
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
  it('does not follow symlinks/junctions when hashing a bundle', async () => {
    const base = mkdtempSync(join(tmpdir(), 'pov-bundle-link-')),
      root = join(base, 'bundle'),
      outside = join(base, 'outside');
    try {
      mkdirSync(root);
      mkdirSync(outside);
      writeFileSync(join(outside, 'file'), 'owned fixture');
      symlinkSync(
        outside,
        join(root, 'link'),
        process.platform === 'win32' ? 'junction' : 'dir',
      );
      await expect(payloadHashes(root)).rejects.toThrow('SYMLINK_IN_PAYLOAD');
    } finally {
      rmSync(base, { recursive: true, force: true });
    }
  });
});
