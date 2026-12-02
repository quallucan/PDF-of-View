import { afterEach, describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { verifyGroup, verifyRound } from '../../tools/harness/run-round.mjs';
import { verifyGate } from '../../tools/harness/gate.mjs';

const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0))
    rmSync(root, { recursive: true, force: true });
});

function put(root: string, path: string, text: string) {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
}
function fixture(
  options: {
    assertions?: string[];
    exit?: number;
    missingReport?: boolean;
    hang?: boolean;
    ignoreSigterm?: boolean;
    mutateSource?: boolean;
  } = {},
) {
  const root = mkdtempSync(join(tmpdir(), 'pov-测试 space-'));
  roots.push(root);
  put(root, 'tests/case.test.ts', '// fixture test file\n');
  const assertions = options.assertions ?? ['passed'];
  const report = {
    success: !assertions.includes('failed'),
    numTotalTests: assertions.length,
    numPassedTests: assertions.filter((s) => s === 'passed').length,
    numFailedTests: assertions.filter((s) => s === 'failed').length,
    numPendingTests: assertions.filter((s) => s === 'pending').length,
    numTodoTests: assertions.filter((s) => s === 'todo').length,
    testResults: [
      {
        name: join(root, 'tests/case.test.ts'),
        status: 'passed',
        assertionResults: assertions.map((status, i) => ({
          title: `case ${i}`,
          status,
        })),
      },
    ],
  };
  const source = `import {writeFileSync} from 'node:fs';
${options.ignoreSigterm ? "process.on('SIGTERM', () => {}); writeFileSync('term-handler-ready', String(process.pid));" : ''}
writeFileSync('child-ran', 'yes');
${options.mutateSource ? "writeFileSync('tests/case.test.ts', '// changed during verification');" : ''}
const file = process.argv[process.argv.indexOf('--outputFile') + 1];
${options.missingReport ? '' : `writeFileSync(file, ${JSON.stringify(JSON.stringify(report))});`}
${options.hang ? 'setInterval(() => {}, 1000);' : `process.exit(${options.exit ?? 0});`}
`;
  put(root, 'node_modules/vitest/vitest.mjs', source);
  const manifest = {
    schemaVersion: 1,
    rounds: {
      B01: {
        implemented: true,
        prerequisites: [] as string[],
        requiredGate: null as string | null,
        sourceFiles: [] as string[],
        testFiles: ['tests/case.test.ts'],
        checks: [] as { name: string; script: string; args?: string[] }[],
        postChecks: [] as { name: string; script: string; args?: string[] }[],
        timeoutMs: 5000,
      },
      B02: {
        implemented: false,
        prerequisites: ['B01'],
        testFiles: [],
        checks: [],
      },
    },
    groups: { backend: ['B01', 'B02'] },
    gates: { 'G-B': { implemented: false } },
  };
  return { root, manifest, report };
}

function expectObservedCounts(
  root: string,
  result: ReturnType<typeof verifyRound>,
  counts: { total: number; passed: number; failed: number; skipped: number },
) {
  const evidence = {
    schemaVersion: 2,
    countsAvailable: true,
    countsUnavailableReason: null,
    counts,
  };
  const saved = JSON.parse(
    readFileSync(join(root, result.artifactDir, 'result.json'), 'utf8'),
  );
  expect(result.counts).toEqual(counts);
  expect(saved.counts).toEqual(counts);
  expect(result).toMatchObject(evidence);
  expect(saved).toMatchObject(evidence);
}

function expectUnavailableCounts(
  root: string,
  result: ReturnType<typeof verifyRound>,
  reason: string,
) {
  const evidence = {
    schemaVersion: 2,
    countsAvailable: false,
    countsUnavailableReason: reason,
    counts: null,
  };
  const saved = JSON.parse(
    readFileSync(join(root, result.artifactDir, 'result.json'), 'utf8'),
  );
  expect(result.counts).toBe(null);
  expect(saved.counts).toBe(null);
  expect(result).toMatchObject(evidence);
  expect(saved).toMatchObject(evidence);
}

async function supervisedTimeout(
  root: string,
  manifest: ReturnType<typeof fixture>['manifest'],
) {
  const workerPath = join(root, 'timeout-worker.mjs');
  const runnerUrl = new URL(
    '../../tools/harness/run-round.mjs',
    import.meta.url,
  ).href;
  writeFileSync(
    workerPath,
    `import {verifyRound} from ${JSON.stringify(runnerUrl)};\nconsole.log(JSON.stringify(verifyRound(${JSON.stringify({ root, roundId: 'B01', manifest })})));\n`,
  );
  return await new Promise<{
    watchdogFired: boolean;
    code: number | null;
    stdout: string;
    stderr: string;
  }>((resolve, reject) => {
    const worker = spawn(process.execPath, [workerPath], {
      cwd: root,
      detached: process.platform !== 'win32',
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });
    let stdout = '';
    let stderr = '';
    let watchdogFired = false;
    const killOwnedProcesses = () => {
      if (worker.pid) {
        if (process.platform === 'win32') {
          spawnSync('taskkill.exe', ['/PID', String(worker.pid), '/T', '/F'], {
            encoding: 'utf8',
            timeout: 2000,
            killSignal: 'SIGKILL',
            windowsHide: true,
            shell: false,
          });
        } else {
          try {
            process.kill(-worker.pid, 'SIGKILL');
          } catch {
            /* Direct owned-PID fallback below. */
          }
        }
      }
      const marker = join(root, 'term-handler-ready');
      if (existsSync(marker)) {
        const pid = Number(readFileSync(marker, 'utf8'));
        if (Number.isSafeInteger(pid) && pid > 0) {
          try {
            process.kill(pid, 'SIGKILL');
          } catch {
            /* Already reaped. */
          }
        }
      }
      worker.kill('SIGKILL');
    };
    // The watchdog runs outside the synchronous Harness, so the RED cannot hang the test suite.
    const watchdog = setTimeout(() => {
      watchdogFired = true;
      killOwnedProcesses();
    }, 5000);
    worker.stdout.setEncoding('utf8');
    worker.stderr.setEncoding('utf8');
    worker.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });
    worker.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });
    worker.once('error', (error) => {
      clearTimeout(watchdog);
      killOwnedProcesses();
      reject(error);
    });
    worker.once('close', (code) => {
      clearTimeout(watchdog);
      resolve({ watchdogFired, code, stdout, stderr });
    });
  });
}

// The nested child is an explicitly controlled reporter fixture, not live model or native-App evidence.
describe('round runner with real isolated Node child processes', () => {
  it('runs a declared child in a Unicode/space directory and saves positive test counts, without approving a round', () => {
    const { root, manifest } = fixture();
    const result = verifyRound({ root, roundId: 'B01', manifest });
    expect(result.status).toBe('passed');
    expect(result.exitCode).toBe(0);
    expect(result.counts).toEqual({
      total: 1,
      passed: 1,
      failed: 0,
      skipped: 0,
    });
    expect(readFileSync(join(root, 'child-ran'), 'utf8')).toBe('yes');
    expect(result.inputSha256).toMatchObject({
      'tests/case.test.ts': createHash('sha256')
        .update('// fixture test file\n')
        .digest('hex'),
    });
    expect(result.normalizedManifestSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(result.workingTreeDirty).toBe(null);
    const saved = JSON.parse(
      readFileSync(join(root, result.artifactDir, 'result.json'), 'utf8'),
    );
    expect(saved.status).toBe('passed');
    expect(existsSync(join(root, 'docs/harness/status.json'))).toBe(false);
  });
  it('rejects source drift during a child that otherwise reports success', () => {
    const { root, manifest } = fixture({ mutateSource: true });
    expect(verifyRound({ root, roundId: 'B01', manifest })).toMatchObject({
      status: 'failed',
      reason: 'SOURCE_CHANGED_DURING_VERIFICATION',
      exitCode: 1,
    });
  });
  it('refuses an empty expected-test list', () => {
    const { root, manifest } = fixture();
    manifest.rounds.B01.testFiles = [];
    expect(verifyRound({ root, roundId: 'B01', manifest })).toMatchObject({
      status: 'failed',
      reason: 'NO_TEST_FILES',
      exitCode: 1,
    });
    expect(existsSync(join(root, 'child-ran'))).toBe(false);
  });
  it('refuses a missing expected test before launching children', () => {
    const { root, manifest } = fixture();
    manifest.rounds.B01.testFiles = ['tests/missing.test.ts'];
    expect(verifyRound({ root, roundId: 'B01', manifest }).reason).toBe(
      'MISSING_TEST_FILE',
    );
    expect(existsSync(join(root, 'child-ran'))).toBe(false);
  });
  it('captures a real nonzero child exit even when its JSON claims success', () => {
    const { root, manifest } = fixture({ exit: 7 });
    const result = verifyRound({ root, roundId: 'B01', manifest });
    expect(result).toMatchObject({
      status: 'failed',
      reason: 'TEST_COMMAND_FAILED',
      exitCode: 1,
    });
    expect(result.steps.at(-1).exitCode).toBe(7);
    expectObservedCounts(root, result, {
      total: 1,
      passed: 1,
      failed: 0,
      skipped: 0,
    });
  });
  it('preserves failed assertion counts when the test command exits nonzero', () => {
    const { root, manifest } = fixture({ assertions: ['failed'], exit: 1 });
    const result = verifyRound({ root, roundId: 'B01', manifest });
    expect(result).toMatchObject({
      status: 'failed',
      reason: 'TEST_COMMAND_FAILED',
      exitCode: 1,
    });
    expectObservedCounts(root, result, {
      total: 1,
      passed: 0,
      failed: 1,
      skipped: 0,
    });
  });
  it('keeps counts unavailable when a nonzero test command produces no report', () => {
    const { root, manifest } = fixture({ missingReport: true, exit: 1 });
    const result = verifyRound({ root, roundId: 'B01', manifest });
    expect(result).toMatchObject({
      status: 'failed',
      reason: 'TEST_COMMAND_FAILED',
      exitCode: 1,
    });
    expectUnavailableCounts(root, result, 'REPORT_MISSING');
  });
  it('rejects zero executed tests even with process exit zero', () => {
    const { root, manifest } = fixture({ assertions: [] });
    const result = verifyRound({ root, roundId: 'B01', manifest });
    expect(result.reason).toBe('ZERO_TESTS');
    expectObservedCounts(root, result, {
      total: 0,
      passed: 0,
      failed: 0,
      skipped: 0,
    });
  });
  it.each(['pending', 'todo'])(
    'rejects required tests reported as %s',
    (status) => {
      const { root, manifest } = fixture({ assertions: ['passed', status] });
      const result = verifyRound({ root, roundId: 'B01', manifest });
      expect(result.reason).toBe('SKIPPED_REQUIRED_TESTS');
      expectObservedCounts(root, result, {
        total: 2,
        passed: 1,
        failed: 0,
        skipped: 1,
      });
    },
  );
  it('rejects failed assertions even with process exit zero', () => {
    const { root, manifest } = fixture({ assertions: ['failed'] });
    const result = verifyRound({ root, roundId: 'B01', manifest });
    expect(result.reason).toBe('TEST_FAILURE');
    expectObservedCounts(root, result, {
      total: 1,
      passed: 0,
      failed: 1,
      skipped: 0,
    });
  });
  it('does not infer success from stdout when the structured report is missing', () => {
    const { root, manifest } = fixture({ missingReport: true });
    const result = verifyRound({ root, roundId: 'B01', manifest });
    expect(result.reason).toBe('INVALID_TEST_REPORT');
    expectUnavailableCounts(root, result, 'REPORT_MISSING');
  });
  it('rejects malformed JSON reports', () => {
    const { root, manifest } = fixture();
    put(
      root,
      'node_modules/vitest/vitest.mjs',
      "import{writeFileSync}from'node:fs';writeFileSync(process.argv[process.argv.indexOf('--outputFile')+1],'{');",
    );
    expect(verifyRound({ root, roundId: 'B01', manifest }).reason).toBe(
      'INVALID_TEST_REPORT',
    );
  });
  it('cross-checks numeric totals against actual assertions', () => {
    const { root, manifest, report } = fixture();
    report.numTotalTests = 9;
    report.numPassedTests = 9;
    put(
      root,
      'node_modules/vitest/vitest.mjs',
      `import{writeFileSync}from'node:fs';writeFileSync(process.argv[process.argv.indexOf('--outputFile')+1],${JSON.stringify(JSON.stringify(report))});`,
    );
    expect(verifyRound({ root, roundId: 'B01', manifest }).reason).toBe(
      'INVALID_TEST_REPORT',
    );
  });
  it('requires results for every declared test file', () => {
    const { root, manifest } = fixture();
    put(root, 'tests/second.test.ts', '// second required fixture\n');
    manifest.rounds.B01.testFiles.push('tests/second.test.ts');
    expect(verifyRound({ root, roundId: 'B01', manifest }).reason).toBe(
      'MISSING_TEST_RESULT',
    );
  });
  it('captures failing static checks and stops before tests', () => {
    const { root, manifest } = fixture();
    put(root, 'check.mjs', 'process.exit(9);');
    manifest.rounds.B01.checks.push({
      name: 'negative-check',
      script: 'check.mjs',
    });
    const result = verifyRound({ root, roundId: 'B01', manifest });
    expect(result.reason).toBe('CHECK_FAILURE');
    expect(result.steps[0].exitCode).toBe(9);
    expect(existsSync(join(root, 'child-ran'))).toBe(false);
  });
  it('keeps known counts when a post-test acceptance report is missing', () => {
    const { root, manifest } = fixture();
    put(root, 'acceptance.mjs', 'process.exit(2);');
    manifest.rounds.B01.postChecks.push({
      name: 'acceptance',
      script: 'acceptance.mjs',
    });
    const result = verifyRound({ root, roundId: 'B01', manifest });
    expect(result).toMatchObject({
      status: 'blocked',
      reason: 'ACCEPTANCE_EVIDENCE_REQUIRED',
      exitCode: 2,
    });
    expectObservedCounts(root, result, {
      total: 1,
      passed: 1,
      failed: 0,
      skipped: 0,
    });
  });
  it('does not admit failed post-test acceptance even after local GREEN', () => {
    const { root, manifest } = fixture();
    put(root, 'acceptance.mjs', 'process.exit(1);');
    manifest.rounds.B01.postChecks.push({
      name: 'acceptance',
      script: 'acceptance.mjs',
    });
    expect(verifyRound({ root, roundId: 'B01', manifest })).toMatchObject({
      status: 'failed',
      reason: 'ACCEPTANCE_CHECK_FAILED',
    });
  });
  it('runs and fingerprints successful post-test acceptance', () => {
    const { root, manifest } = fixture();
    put(
      root,
      'acceptance.mjs',
      "import{writeFileSync}from'node:fs';writeFileSync('accepted','yes');",
    );
    manifest.rounds.B01.postChecks.push({
      name: 'acceptance',
      script: 'acceptance.mjs',
    });
    const result = verifyRound({ root, roundId: 'B01', manifest });
    expect(result.status).toBe('passed');
    expect(existsSync(join(root, 'accepted'))).toBe(true);
    expect(result.inputSha256['acceptance.mjs']).toMatch(/^[a-f0-9]{64}$/);
  });
  it('detects source drift caused by post-test acceptance', () => {
    const { root, manifest } = fixture();
    put(
      root,
      'acceptance.mjs',
      "import{writeFileSync}from'node:fs';writeFileSync('tests/case.test.ts','changed');",
    );
    manifest.rounds.B01.postChecks.push({
      name: 'acceptance',
      script: 'acceptance.mjs',
    });
    expect(verifyRound({ root, roundId: 'B01', manifest }).reason).toBe(
      'SOURCE_CHANGED_DURING_VERIFICATION',
    );
  });
  it('rejects recursive post-test acceptance checks', () => {
    const { root, manifest } = fixture();
    put(root, 'tools/harness/run-round.mjs', 'process.exit(0);');
    manifest.rounds.B01.postChecks.push({
      name: 'acceptance',
      script: 'tools/harness/run-round.mjs',
    });
    expect(verifyRound({ root, roundId: 'B01', manifest }).reason).toBe(
      'RECURSIVE_CHECK',
    );
  });
  it('rejects library-external paths before launching children', () => {
    const { root, manifest } = fixture();
    manifest.rounds.B01.testFiles = ['../escape.test.ts'];
    expect(verifyRound({ root, roundId: 'B01', manifest }).reason).toBe(
      'INVALID_PATH',
    );
  });
  it('rejects recursive verification checks', () => {
    const { root, manifest } = fixture();
    put(root, 'tools/harness/run-round.mjs', 'process.exit(0);');
    manifest.rounds.B01.checks.push({
      name: 'loop',
      script: 'tools/harness/run-round.mjs',
      args: ['B01'],
    });
    expect(verifyRound({ root, roundId: 'B01', manifest }).reason).toBe(
      'RECURSIVE_CHECK',
    );
  });
  it('bounds a hung real child and reports a timeout', () => {
    const { root, manifest } = fixture({ hang: true });
    manifest.rounds.B01.timeoutMs = 100;
    expect(verifyRound({ root, roundId: 'B01', manifest }).reason).toBe(
      'COMMAND_TIMEOUT',
    );
  });
  it('force-kills a SIGTERM-ignoring child under an independent hard watchdog', async () => {
    const { root, manifest } = fixture({
      hang: true,
      ignoreSigterm: true,
      missingReport: true,
    });
    manifest.rounds.B01.timeoutMs = 1000;
    const observed = await supervisedTimeout(root, manifest);
    expect(
      observed.watchdogFired,
      'Harness failed to finish before the external hard deadline',
    ).toBe(false);
    expect(observed.code, observed.stderr).toBe(0);
    const result = JSON.parse(observed.stdout);
    expect(result).toMatchObject({
      status: 'failed',
      reason: 'COMMAND_TIMEOUT',
      exitCode: 1,
    });
    expect(result.steps.at(-1)).toMatchObject({
      timedOut: true,
      signal: 'SIGKILL',
    });
    expect(existsSync(join(root, 'term-handler-ready'))).toBe(true);
    const pid = Number(readFileSync(join(root, 'term-handler-ready'), 'utf8'));
    let alive = true;
    try {
      process.kill(pid, 0);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ESRCH') alive = false;
    }
    expect(alive, 'Managed child must already be reaped').toBe(false);
    expectUnavailableCounts(root, result, 'REPORT_MISSING');
  });
  it('cleans up its owned worker and child if the external watchdog fires', async () => {
    const { root, manifest } = fixture({
      hang: true,
      ignoreSigterm: true,
      missingReport: true,
    });
    manifest.rounds.B01.timeoutMs = 20000;
    const observed = await supervisedTimeout(root, manifest);
    expect(observed.watchdogFired).toBe(true);
    expect(observed.stdout).toBe('');
    expect(existsSync(join(root, 'term-handler-ready'))).toBe(true);
    const pid = Number(readFileSync(join(root, 'term-handler-ready'), 'utf8'));
    let alive = true;
    try {
      process.kill(pid, 0);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ESRCH') alive = false;
    }
    expect(alive, 'Watchdog must clean its own managed child').toBe(false);
  });
  it('refuses a missing passed prerequisite', () => {
    const { root, manifest } = fixture();
    manifest.rounds.B01.prerequisites = ['00'];
    put(
      root,
      'docs/harness/status.json',
      JSON.stringify({ rounds: { '00': { status: 'not_started' } } }),
    );
    expect(verifyRound({ root, roundId: 'B01', manifest }).reason).toBe(
      'PRECONDITION_NOT_PASSED',
    );
  });
  it('requires explicit gate approval when a round declares a stage gate', () => {
    const { root, manifest } = fixture();
    manifest.rounds.B01.requiredGate = 'G-B';
    put(
      root,
      'docs/harness/status.json',
      JSON.stringify({ rounds: {}, gates: { 'G-B': 'ready_for_approval' } }),
    );
    expect(verifyRound({ root, roundId: 'B01', manifest })).toMatchObject({
      status: 'blocked',
      reason: 'GATE_NOT_APPROVED',
      exitCode: 2,
    });
    expect(existsSync(join(root, 'child-ran'))).toBe(false);
  });
  it('keeps an unimplemented round not_started and returns nonzero', () => {
    const { root, manifest } = fixture();
    expect(verifyRound({ root, roundId: 'B02', manifest })).toMatchObject({
      status: 'not_started',
      reason: 'ROUND_NOT_IMPLEMENTED',
      exitCode: 2,
    });
    expect(existsSync(join(root, 'child-ran'))).toBe(false);
  });
  it('does not choose a default for an unknown round', () => {
    const { root, manifest } = fixture();
    expect(verifyRound({ root, roundId: 'UNKNOWN', manifest }).reason).toBe(
      'UNKNOWN_ROUND',
    );
  });
  it('does not run a partial backend aggregate as if it were complete', () => {
    const { root, manifest } = fixture();
    expect(verifyGroup({ root, group: 'backend', manifest })).toMatchObject({
      status: 'blocked',
      reason: 'UNIMPLEMENTED_ROUNDS',
      exitCode: 2,
    });
    expect(existsSync(join(root, 'child-ran'))).toBe(false);
  });
});

describe('stage gates fail closed', () => {
  it('refuses an unimplemented gate without changing approval state', () => {
    const { root, manifest } = fixture();
    const state = JSON.stringify({ gates: { 'G-B': 'not_started' } });
    put(root, 'docs/harness/status.json', state);
    expect(verifyGate({ root, gateId: 'G-B', manifest })).toMatchObject({
      status: 'blocked',
      reason: 'GATE_NOT_IMPLEMENTED',
      exitCode: 2,
    });
    expect(readFileSync(join(root, 'docs/harness/status.json'), 'utf8')).toBe(
      state,
    );
  });
  it('cannot promote a gate by changing only its implementation flag', () => {
    const { root, manifest } = fixture();
    manifest.gates['G-B'].implemented = true;
    expect(verifyGate({ root, gateId: 'G-B', manifest }).status).toBe(
      'blocked',
    );
  });
  it('rejects an unknown gate', () => {
    const { root, manifest } = fixture();
    expect(verifyGate({ root, gateId: 'G-UNKNOWN', manifest }).reason).toBe(
      'UNKNOWN_GATE',
    );
  });
});
