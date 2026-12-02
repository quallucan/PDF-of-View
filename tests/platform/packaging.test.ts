import { describe, expect, it } from 'vitest';
import {
  targetConfig,
  launcherText,
  packageBackend,
} from '../../tools/package-backend.mjs';
import { validateWindowsReport } from '../../tools/verify-b02.mjs';

describe('B02 package and ADR002/ADR003 contracts (not native platform execution)', () => {
  it.each(['win32-x64', 'darwin-arm64', 'linux-x64'])(
    'pins complete build inputs and relative launchers for %s',
    (target) => {
      const c = targetConfig(target);
      expect(c.sha256).toMatch(/^[a-f0-9]{64}$/);
      expect(c.archive).toContain('24.22.2');
      const text = launcherText(target, 'smoke/main.mjs');
      expect(text).toContain(
        target === 'win32-x64' ? 'runtime\\node.exe' : 'runtime/node',
      );
      expect(text).toContain('smoke');
      expect(text).not.toContain('npm ');
      expect(text).not.toContain('npx ');
      expect(c.runtimeValidation).toBe(
        target === 'win32-x64' ? 'required' : 'deferred_by_user',
      );
    },
  );
  it('rejects unsupported targets and unsafe launcher entries', () => {
    expect(() => targetConfig('unknown')).toThrow('UNSUPPORTED_RUNTIME_TARGET');
    expect(() => launcherText('win32-x64', '../../bad')).toThrow(
      'INVALID_BUNDLE_ENTRY',
    );
  });
  it('does not cross-label a Windows native dependency graph as a Unix build', async () => {
    const other = process.platform === 'win32' ? 'linux-x64' : 'win32-x64';
    await expect(
      packageBackend({ target: other, output: 'unused', nodeHome: 'unused' }),
    ).rejects.toThrow('NATIVE_BUILD_TARGET_MISMATCH');
  });
  const expected = {
    manifestSha256: 'a'.repeat(64),
    sourceFingerprint: 'b'.repeat(64),
  };
  const good = () => ({
    schemaVersion: 1,
    scenario: 'runtime',
    target: 'win32-x64',
    bundleManifestSha256: expected.manifestSha256,
    sourceFingerprint: expected.sourceFingerprint,
    machine: {
      role: 'clean-target',
      declaredNoSystemNode: true,
      systemNodeOnPath: false as boolean | null,
    },
    runtime: {
      passed: true,
      nodeVersion: '24.22.2',
      nodeInsideBundle: true,
      hostPassed: true,
      sdkPassed: true,
      sqlitePassed: true,
      allOwnedChildrenClosed: true,
    },
    credentials: {
      passed: true,
      mode: 'system',
      crossProcessRead: true,
      fixtureDeleted: true,
    },
    platforms: { darwin: 'deferred_by_user', linux: 'deferred_by_user' },
  });
  it('does not require macOS/Debian native reports under ADR002', () => {
    expect(() => validateWindowsReport(good(), expected)).not.toThrow();
  });
  it.each([
    'runtime',
    'credentials',
    'machine',
    'bundleManifestSha256',
    'sourceFingerprint',
  ])('rejects missing Windows evidence component %s', (field) => {
    const r = good() as Record<string, unknown>;
    delete r[field];
    expect(() => validateWindowsReport(r, expected)).toThrow();
  });
  // Synthetic evidence tests the validator, not the Windows credential store.
  it.each([true, false, null])(
    'accepts control-machine component evidence with host Node observation %s under ADR003',
    (systemNodeOnPath) => {
      const r = good();
      r.machine = {
        role: 'control',
        declaredNoSystemNode: false,
        systemNodeOnPath,
      };
      expect(() => validateWindowsReport(r, expected)).not.toThrow();
      expect(r.machine.role).toBe('control');
      expect(r.machine.systemNodeOnPath).toBe(systemNodeOnPath);
    },
  );
  it.each([
    { role: 'unknown', declaredNoSystemNode: false, systemNodeOnPath: true },
    { role: 'control', declaredNoSystemNode: 'false', systemNodeOnPath: true },
    { role: 'control', declaredNoSystemNode: false, systemNodeOnPath: 'false' },
    { role: 'control', declaredNoSystemNode: false },
    {
      role: 'clean-target',
      declaredNoSystemNode: false,
      systemNodeOnPath: false,
    },
    {
      role: 'clean-target',
      declaredNoSystemNode: true,
      systemNodeOnPath: true,
    },
    {
      role: 'clean-target',
      declaredNoSystemNode: true,
      systemNodeOnPath: null,
    },
  ])('rejects malformed or contradictory machine evidence: %j', (machine) => {
    expect(() =>
      validateWindowsReport({ ...good(), machine }, expected),
    ).toThrow('WINDOWS_MACHINE_EVIDENCE_INVALID');
  });
  it.each([
    { passed: false },
    { mode: 'memory' },
    { mode: 'not_run' },
    { crossProcessRead: false },
    { fixtureDeleted: false },
  ])(
    'still requires real system credential evidence on a control machine: %j',
    (change) => {
      const r = good();
      r.machine = {
        role: 'control',
        declaredNoSystemNode: false,
        systemNodeOnPath: true,
      };
      Object.assign(r.credentials, change);
      expect(() => validateWindowsReport(r, expected)).toThrow(
        'WINDOWS_CREDENTIAL_EVIDENCE_REQUIRED',
      );
    },
  );
  it.each([
    'passed',
    'nodeInsideBundle',
    'hostPassed',
    'sdkPassed',
    'sqlitePassed',
    'allOwnedChildrenClosed',
  ])(
    'still rejects failed bundle runtime evidence on a control machine: %s',
    (field) => {
      const r = good();
      r.machine = {
        role: 'control',
        declaredNoSystemNode: false,
        systemNodeOnPath: true,
      };
      (r.runtime as Record<string, unknown>)[field] = false;
      expect(() => validateWindowsReport(r, expected)).toThrow(
        'WINDOWS_RUNTIME_EVIDENCE_INVALID',
      );
    },
  );
  it.each(['bundleManifestSha256', 'sourceFingerprint'] as const)(
    'does not relax %s binding for development machines',
    (field) => {
      const r = good();
      r.machine.role = 'control';
      r.machine.declaredNoSystemNode = false;
      r.machine.systemNodeOnPath = true;
      r[field] = 'c'.repeat(64);
      expect(() => validateWindowsReport(r, expected)).toThrow(
        field === 'bundleManifestSha256'
          ? 'WINDOWS_BUNDLE_HASH_MISMATCH'
          : 'WINDOWS_SOURCE_FINGERPRINT_MISMATCH',
      );
    },
  );
  it('rejects wrong versions and an unclosed worker', () => {
    const r = good();
    r.runtime.nodeVersion = '24.13.0';
    expect(() => validateWindowsReport(r, expected)).toThrow(
      'WINDOWS_RUNTIME_EVIDENCE_INVALID',
    );
    const p = good();
    p.runtime.allOwnedChildrenClosed = false;
    expect(() => validateWindowsReport(p, expected)).toThrow(
      'WINDOWS_RUNTIME_EVIDENCE_INVALID',
    );
  });
});
