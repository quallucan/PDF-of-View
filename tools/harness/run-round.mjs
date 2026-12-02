import { spawnSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repositoryRoot = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../..',
);
const emptyCounts = () => ({ total: 0, passed: 0, failed: 0, skipped: 0 });
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const canonical = (path) =>
  process.platform === 'win32' ? resolve(path).toLowerCase() : resolve(path);

export function readManifest(root) {
  return JSON.parse(
    readFileSync(join(root, 'tools/harness/rounds.json'), 'utf8'),
  );
}

function fail(reason) {
  const error = new Error(reason);
  error.code = reason;
  throw error;
}

// This is a trusted development manifest, never a paper-supplied configuration.
// Still reject traversal, absolute paths, and symlinks escaping the checkout.
function checkedPath(root, name, mustExist = true) {
  if (
    typeof name !== 'string' ||
    !name ||
    name.includes('\\') ||
    name.includes('\0') ||
    isAbsolute(name) ||
    /^[a-zA-Z]:/.test(name) ||
    name.split('/').some((p) => p === '..' || p === '.' || p === '')
  )
    fail('INVALID_PATH');
  const absolute = resolve(root, name);
  let ancestor = absolute;
  while (!existsSync(ancestor) && ancestor !== dirname(ancestor))
    ancestor = dirname(ancestor);
  const escaped = relative(realpathSync(root), realpathSync(ancestor));
  if (
    escaped === '..' ||
    escaped.startsWith('..' + (process.platform === 'win32' ? '\\' : '/')) ||
    isAbsolute(escaped)
  )
    fail('INVALID_PATH');
  if (mustExist && (!existsSync(absolute) || !statSync(absolute).isFile()))
    fail('MISSING_TEST_FILE');
  return absolute;
}

function gitMetadata(root) {
  const top = spawnSync(
    'git',
    ['--no-optional-locks', 'rev-parse', '--show-toplevel'],
    { cwd: root, encoding: 'utf8', shell: false },
  );
  if (top.status !== 0 || canonical(top.stdout.trim()) !== canonical(root))
    return { head: null, dirty: null };
  const head = spawnSync('git', ['--no-optional-locks', 'rev-parse', 'HEAD'], {
    cwd: root,
    encoding: 'utf8',
    shell: false,
  });
  const status = spawnSync(
    'git',
    [
      '--no-optional-locks',
      'status',
      '--porcelain',
      '--untracked-files=normal',
    ],
    { cwd: root, encoding: 'utf8', shell: false },
  );
  return {
    head: head.status === 0 ? head.stdout.trim() : null,
    dirty: status.status === 0 ? status.stdout.trim().length > 0 : null,
  };
}

function execute(root, script, args, timeoutMs, directory, index, name) {
  const child = spawnSync(process.execPath, [script, ...args], {
    cwd: root,
    encoding: 'utf8',
    shell: false,
    timeout: timeoutMs,
    // SIGTERM can be caught/ignored on POSIX while spawnSync keeps waiting.
    // This development check is already past its deadline; do not use a grace signal.
    killSignal: 'SIGKILL',
    maxBuffer: 8 * 1024 * 1024,
    windowsHide: true,
  });
  writeFileSync(
    join(directory, `${index}-${name}.stdout.log`),
    child.stdout ?? '',
  );
  writeFileSync(
    join(directory, `${index}-${name}.stderr.log`),
    child.stderr ?? '',
  );
  return {
    name,
    script: relative(root, script).replaceAll('\\', '/'),
    args,
    exitCode: child.status,
    signal: child.signal,
    timedOut: child.error?.code === 'ETIMEDOUT',
    errorCode: child.error?.code ?? null,
  };
}

// First establish complete, internally consistent reported counts; a failure verdict
// must not throw those observed facts away. Process success is checked separately.
function inspectReport(report, root, testFiles) {
  if (
    !report ||
    typeof report.success !== 'boolean' ||
    !Array.isArray(report.testResults)
  )
    fail('INVALID_TEST_REPORT');
  const fields = [
    'numTotalTests',
    'numPassedTests',
    'numFailedTests',
    'numPendingTests',
  ];
  if (fields.some((f) => !Number.isSafeInteger(report[f]) || report[f] < 0))
    fail('INVALID_TEST_REPORT');
  const todo = report.numTodoTests ?? 0;
  if (!Number.isSafeInteger(todo) || todo < 0) fail('INVALID_TEST_REPORT');
  const expected = new Set(
    testFiles.map((p) => canonical(checkedPath(root, p))),
  );
  const found = new Set();
  const counts = emptyCounts();
  for (const file of report.testResults) {
    if (
      !file ||
      typeof file.name !== 'string' ||
      !Array.isArray(file.assertionResults)
    )
      fail('INVALID_TEST_REPORT');
    const name = canonical(resolve(root, file.name));
    if (!expected.has(name) || found.has(name)) fail('INVALID_TEST_REPORT');
    found.add(name);
    if (!file.assertionResults.length && report.numTotalTests > 0)
      fail('MISSING_TEST_RESULT');
    for (const assertion of file.assertionResults) {
      counts.total++;
      if (assertion.status === 'passed') counts.passed++;
      else if (assertion.status === 'failed') counts.failed++;
      else if (
        ['pending', 'todo', 'skipped', 'disabled'].includes(assertion.status)
      )
        counts.skipped++;
      else fail('INVALID_TEST_REPORT');
    }
  }
  if (found.size !== expected.size) fail('MISSING_TEST_RESULT');
  if (
    counts.total !== report.numTotalTests ||
    counts.passed !== report.numPassedTests ||
    counts.failed !== report.numFailedTests
  )
    fail('INVALID_TEST_REPORT');
  // Reporters may include todo in pending or report it separately. The assertion
  // records determine the normalized skipped count; headers must cover that count.
  if (
    report.numPendingTests > counts.skipped ||
    todo > counts.skipped ||
    report.numPendingTests + todo < counts.skipped
  )
    fail('INVALID_TEST_REPORT');
  const reason =
    counts.total === 0
      ? 'ZERO_TESTS'
      : counts.skipped > 0
        ? 'SKIPPED_REQUIRED_TESTS'
        : counts.failed > 0 ||
            report.success !== true ||
            report.testResults.some((f) => f.status !== 'passed')
          ? 'TEST_FAILURE'
          : null;
  return { counts, reason };
}

/**
 * Verification evidence only. Never writes round status or gate approval.
 * @param {{root?: string, roundId?: string, manifest?: any}} [options]
 * @returns {any}
 */
export function verifyRound({
  root = repositoryRoot,
  roundId,
  manifest: suppliedManifest,
} = {}) {
  const result = {
    schemaVersion: 2,
    roundId: roundId ?? null,
    status: 'blocked',
    reason: null,
    exitCode: 2,
    counts: null,
    countsAvailable: false,
    countsUnavailableReason: 'TESTS_NOT_RUN',
    steps: [],
    artifactDir: null,
    head: null,
    workingTreeDirty: null,
    normalizedManifestSha256: null,
    inputSha256: {},
    platform: process.platform,
    arch: process.arch,
    node: process.version,
    startedAt: new Date().toISOString(),
  };
  let directory;
  const finish = (status, reason, exitCode) => {
    Object.assign(result, {
      status,
      reason,
      exitCode,
      finishedAt: new Date().toISOString(),
    });
    if (directory)
      writeFileSync(
        join(directory, 'result.json'),
        JSON.stringify(result, null, 2) + '\n',
      );
    return result;
  };
  try {
    const manifest = suppliedManifest ?? readManifest(root);
    if (
      manifest.schemaVersion !== 1 ||
      !manifest.rounds ||
      typeof manifest.rounds !== 'object'
    )
      return finish('failed', 'INVALID_MANIFEST', 1);
    if (
      typeof roundId !== 'string' ||
      !Object.hasOwn(manifest.rounds, roundId) ||
      !/^(00|[BFV]\d{2})$/.test(roundId)
    )
      return finish('blocked', 'UNKNOWN_ROUND', 2);
    const definition = manifest.rounds[roundId];
    if (definition.kind === 'manual')
      return finish('blocked', 'MANUAL_VERIFICATION_REQUIRED', 2);
    if (definition.implemented !== true)
      return finish('not_started', 'ROUND_NOT_IMPLEMENTED', 2);
    if (
      !Array.isArray(definition.testFiles) ||
      definition.testFiles.length === 0
    )
      return finish('failed', 'NO_TEST_FILES', 1);
    if (
      new Set(definition.testFiles).size !== definition.testFiles.length ||
      !Array.isArray(definition.checks) ||
      !Array.isArray(definition.postChecks ?? []) ||
      !Array.isArray(definition.prerequisites ?? [])
    )
      return finish('failed', 'INVALID_MANIFEST', 1);
    for (const file of definition.testFiles) checkedPath(root, file);
    const timeoutMs = definition.timeoutMs ?? 180000;
    if (
      !Number.isSafeInteger(timeoutMs) ||
      timeoutMs < 20 ||
      timeoutMs > 600000
    )
      return finish('failed', 'INVALID_MANIFEST', 1);
    const checks = [
      ...definition.checks.map((check) => ({ check, phase: 'before' })),
      ...(definition.postChecks ?? []).map((check) => ({
        check,
        phase: 'after',
      })),
    ].map(({ check, phase }) => {
      if (
        !check ||
        typeof check.name !== 'string' ||
        !/^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(check.name) ||
        !Array.isArray(check.args ?? []) ||
        (check.args ?? []).some(
          (a) => typeof a !== 'string' || a.includes('\0'),
        )
      )
        fail('INVALID_MANIFEST');
      if (
        ['tools/harness/run-round.mjs', 'tools/harness/gate.mjs'].includes(
          check.script,
        )
      )
        fail('RECURSIVE_CHECK');
      const script = checkedPath(root, check.script);
      const entrypoints = [
        'tools/harness/run-round.mjs',
        'tools/harness/gate.mjs',
      ].map((p) => resolve(root, p));
      if (
        entrypoints.some(
          (p) =>
            existsSync(p) &&
            canonical(realpathSync(p)) === canonical(realpathSync(script)),
        )
      )
        fail('RECURSIVE_CHECK');
      return { ...check, script, phase };
    });
    if (
      definition.requiredGate &&
      !['G-B', 'G-F', 'G-R'].includes(definition.requiredGate)
    )
      return finish('failed', 'INVALID_MANIFEST', 1);
    if ((definition.prerequisites ?? []).length || definition.requiredGate) {
      let state;
      try {
        state = JSON.parse(
          readFileSync(join(root, 'docs/harness/status.json'), 'utf8'),
        );
      } catch {
        return finish(
          'blocked',
          definition.requiredGate
            ? 'GATE_NOT_APPROVED'
            : 'PRECONDITION_NOT_PASSED',
          2,
        );
      }
      if (
        (definition.prerequisites ?? []).some(
          (id) => state.rounds?.[id]?.status !== 'passed',
        )
      )
        return finish('blocked', 'PRECONDITION_NOT_PASSED', 2);
      if (
        definition.requiredGate &&
        state.gates?.[definition.requiredGate] !== 'approved'
      )
        return finish('blocked', 'GATE_NOT_APPROVED', 2);
    }
    const sourceFiles = definition.sourceFiles ?? [];
    if (!Array.isArray(sourceFiles))
      return finish('failed', 'INVALID_MANIFEST', 1);
    const inputFiles = [
      ...new Set([
        ...definition.testFiles,
        ...[...definition.checks, ...(definition.postChecks ?? [])].map(
          (c) => c.script,
        ),
        ...sourceFiles,
        'node_modules/vitest/vitest.mjs',
      ]),
    ];
    result.normalizedManifestSha256 = sha256(JSON.stringify(manifest));
    result.inputSha256 = Object.fromEntries(
      inputFiles.map((name) => [
        name,
        sha256(readFileSync(checkedPath(root, name))),
      ]),
    );
    const runner = checkedPath(root, 'node_modules/vitest/vitest.mjs');
    const artifactParent = checkedPath(root, `artifacts/${roundId}`, false);
    mkdirSync(artifactParent, { recursive: true });
    result.artifactDir = `artifacts/${roundId}/${process.platform}-${process.arch}/verify-${Date.now()}-${randomUUID()}`;
    directory = checkedPath(root, result.artifactDir, false);
    mkdirSync(directory, { recursive: true });
    const metadata = gitMetadata(root);
    result.head = metadata.head;
    result.workingTreeDirty = metadata.dirty;
    for (const check of checks.filter((c) => c.phase === 'before')) {
      const step = execute(
        root,
        check.script,
        check.args ?? [],
        timeoutMs,
        directory,
        result.steps.length,
        check.name,
      );
      result.steps.push(step);
      if (step.timedOut) return finish('failed', 'COMMAND_TIMEOUT', 1);
      if (step.exitCode !== 0 || step.errorCode)
        return finish('failed', 'CHECK_FAILURE', 1);
    }
    const reportPath = join(directory, 'tests.json');
    const step = execute(
      root,
      runner,
      [
        'run',
        ...definition.testFiles,
        '--reporter=json',
        '--outputFile',
        reportPath,
        '--maxWorkers=1',
        '--no-file-parallelism',
      ],
      timeoutMs,
      directory,
      result.steps.length,
      'tests',
    );
    result.steps.push(step);
    let observation;
    try {
      observation = inspectReport(
        JSON.parse(readFileSync(reportPath, 'utf8')),
        root,
        definition.testFiles,
      );
      result.counts = observation.counts;
      result.countsAvailable = true;
      result.countsUnavailableReason = null;
    } catch (error) {
      result.countsUnavailableReason =
        error.code === 'ENOENT'
          ? 'REPORT_MISSING'
          : error.code === 'MISSING_TEST_RESULT'
            ? 'MISSING_TEST_RESULT'
            : 'INVALID_TEST_REPORT';
    }
    // Preserve valid failure/skip counts even if the test process exits nonzero or
    // times out. A report can never override a failing process outcome.
    if (step.timedOut) return finish('failed', 'COMMAND_TIMEOUT', 1);
    if (step.exitCode !== 0 || step.errorCode)
      return finish('failed', 'TEST_COMMAND_FAILED', 1);
    if (!result.countsAvailable)
      return finish(
        'failed',
        result.countsUnavailableReason === 'MISSING_TEST_RESULT'
          ? 'MISSING_TEST_RESULT'
          : 'INVALID_TEST_REPORT',
        1,
      );
    if (observation.reason) return finish('failed', observation.reason, 1);
    for (const check of checks.filter((c) => c.phase === 'after')) {
      const acceptance = execute(
        root,
        check.script,
        check.args ?? [],
        timeoutMs,
        directory,
        result.steps.length,
        check.name,
      );
      result.steps.push(acceptance);
      if (acceptance.timedOut) return finish('failed', 'COMMAND_TIMEOUT', 1);
      if (acceptance.exitCode === 2 && !acceptance.errorCode)
        return finish('blocked', 'ACCEPTANCE_EVIDENCE_REQUIRED', 2);
      if (acceptance.exitCode !== 0 || acceptance.errorCode)
        return finish('failed', 'ACCEPTANCE_CHECK_FAILED', 1);
    }
    const unchanged = Object.entries(result.inputSha256).every(
      ([name, digest]) => {
        try {
          return sha256(readFileSync(checkedPath(root, name))) === digest;
        } catch {
          return false;
        }
      },
    );
    if (!unchanged)
      return finish('failed', 'SOURCE_CHANGED_DURING_VERIFICATION', 1);
    return finish('passed', null, 0);
  } catch (error) {
    return finish(
      'failed',
      [
        'INVALID_PATH',
        'MISSING_TEST_FILE',
        'INVALID_MANIFEST',
        'RECURSIVE_CHECK',
        'INVALID_TEST_REPORT',
        'MISSING_TEST_RESULT',
        'ZERO_TESTS',
        'SKIPPED_REQUIRED_TESTS',
        'TEST_FAILURE',
        'SOURCE_CHANGED_DURING_VERIFICATION',
      ].includes(error.code)
        ? error.code
        : 'HARNESS_IO_ERROR',
      1,
    );
  }
}

/**
 * Aggregates only declared leaf rounds; never invokes an aggregate recursively.
 * @param {{root?: string, group?: string, manifest?: any}} [options]
 * @returns {any}
 */
export function verifyGroup({
  root = repositoryRoot,
  group,
  manifest: suppliedManifest,
} = {}) {
  try {
    const manifest = suppliedManifest ?? readManifest(root);
    const ids = manifest.groups?.[group];
    if (
      !Array.isArray(ids) ||
      !ids.length ||
      ids.some(
        (id) => typeof id !== 'string' || !Object.hasOwn(manifest.rounds, id),
      )
    )
      return { status: 'blocked', reason: 'UNKNOWN_GROUP', exitCode: 2 };
    const missing = ids.filter(
      (id) => manifest.rounds[id].implemented !== true,
    );
    if (missing.length)
      return {
        status: 'blocked',
        reason: 'UNIMPLEMENTED_ROUNDS',
        exitCode: 2,
        missing,
      };
    const results = ids.map((roundId) =>
      verifyRound({ root, roundId, manifest }),
    );
    const passed = results.every((r) => r.exitCode === 0);
    return {
      status: passed ? 'passed' : 'failed',
      reason: passed ? null : 'ROUND_FAILURE',
      exitCode: passed ? 0 : 1,
      results,
    };
  } catch {
    return { status: 'failed', reason: 'INVALID_MANIFEST', exitCode: 1 };
  }
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === resolve(process.argv[1])
) {
  const args = process.argv.slice(2);
  const result =
    args.length === 1
      ? verifyRound({ roundId: args[0] })
      : args.length === 2 && args[0] === '--group'
        ? verifyGroup({ group: args[1] })
        : { status: 'blocked', reason: 'USAGE', exitCode: 2 };
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = result.exitCode;
}
