import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { captureSdkIsolationResult } from '../../tools/sdk-isolation-diagnostics.mjs';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../', import.meta.url));
describe('isolated real SDK worker, no paid requests', () => {
  it('creates/disposes actual pinned SDK session with no tools, discovery or requests', () => {
    const cwd = mkdtempSync(join(tmpdir(), 'pov-sdk-中文 '));
    try {
      const marker = join(cwd, 'untrusted-loaded');
      mkdirSync(join(cwd, '.pi/extensions'), { recursive: true });
      writeFileSync(
        join(cwd, '.pi/extensions/hostile.mjs'),
        `import{writeFileSync}from'node:fs';writeFileSync(${JSON.stringify(marker)},'bad');`,
      );
      writeFileSync(join(cwd, 'AGENTS.md'), 'UNTRUSTED_CONTEXT_DO_NOT_LOAD');
      const env: NodeJS.ProcessEnv = {
        PATH: '',
        HOME: cwd,
        USERPROFILE: cwd,
        APPDATA: cwd,
        LOCALAPPDATA: cwd,
        TEMP: cwd,
        TMP: cwd,
      };
      if (process.env.SystemRoot) env.SystemRoot = process.env.SystemRoot;
      const nativeStarted = performance.now();
      const child = spawnSync(
        process.execPath,
        [
          join(root, 'services/agent-worker/dist/bootstrap.js'),
          '--diagnostics',
        ],
        {
          cwd,
          env,
          input: '',
          encoding: 'utf8',
          timeout: 15000,
          killSignal: 'SIGKILL',
          shell: false,
        },
      );
      const diagnostic = captureSdkIsolationResult(
        child,
        performance.now() - nativeStarted,
      );
      let evidenceRef: string | null = null;
      try {
        const dir = join(root, 'artifacts', 'B09', 'sdk-isolation-native'),
          name = 'sdk-native-' + Date.now() + '-' + randomUUID() + '.json';
        mkdirSync(dir, { recursive: true });
        writeFileSync(
          join(dir, name),
          JSON.stringify(diagnostic, null, 2) + String.fromCharCode(10),
          { flag: 'wx' },
        );
        evidenceRef = 'artifacts/B09/sdk-isolation-native/' + name;
      } catch {
        /* Evidence IO must not replace any original native assertion. */
      }
      const detail =
        'SDK_ISOLATION_NATIVE_DIAGNOSTIC ' +
        JSON.stringify({ evidenceRef, diagnostic });
      console.log(detail);
      expect(child.error, detail).toBeUndefined();
      expect(child.status, detail).toBe(0);
      const rows = child.stdout
        .trim()
        .split(/\r?\n/)
        .map((s) => JSON.parse(s));
      expect(rows[0]).toMatchObject({
        event: 'sdk-ready',
        sdkVersion: '1.4.0',
        sessionCreated: true,
        activeTools: [],
        messageCount: 0,
        extensionCount: 0,
        contextFileCount: 0,
        networkAttempts: 0,
      });
      expect(rows.at(-1)).toMatchObject({
        event: 'sdk-stopped',
        disposed: true,
      });
      expect(diagnostic.stderr.phaseRowsRejected, detail).toBe(0);
      expect(diagnostic.stderr.phaseScanTruncated, detail).toBe(false);
      expect(diagnostic.stderr.lastPhase, detail).toBe('main-complete');
      expect(
        diagnostic.stderr.phases.some(
          (x: any) => x.phase === 'sdk-import-start',
        ),
        detail,
      ).toBe(true);
      expect(existsSync(marker)).toBe(false);
      expect(existsSync(join(cwd, 'auth.json'))).toBe(false);
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  }, 20000);
});
