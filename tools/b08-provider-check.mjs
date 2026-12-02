import {
  readFileSync,
  existsSync,
  mkdirSync,
  writeFileSync,
  realpathSync,
} from 'node:fs';
import { join, resolve, dirname, relative, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import {
  validateModelConfig,
  createModelDeadline,
  normalizeProviderError,
} from '../packages/contracts/src/model-security.mjs';
import {
  projectRoot,
  sourceFingerprint,
  shaFile,
  portablePath,
} from './runtime-common.mjs';
import { verifyBuildReceipt } from './build-provenance.mjs';
const sha = (value) => createHash('sha256').update(value).digest('hex'),
  plain = (x) => x !== null && typeof x === 'object' && !Array.isArray(x),
  families = ['openai-completions', 'anthropic-messages'];
export function liveError(code) {
  return Object.assign(Error(code), { code });
}
export function validateLiveAuthorization(value, context) {
  if (value === undefined || value === null)
    throw liveError('LIVE_AUTHORIZATION_REQUIRED');
  const invalid = () => {
    throw liveError('LIVE_AUTHORIZATION_INVALID');
  };
  if (
    !plain(value) ||
    Object.keys(value).some(
      (k) =>
        ![
          'schemaVersion',
          'kind',
          'round',
          'approved',
          'approvedAt',
          'expiresAt',
          'sourceFingerprint',
          'allowCredentialRead',
          'allowSendSyntheticPdfText',
          'fixtureId',
          'budget',
          'cases',
        ].includes(k),
    ) ||
    value.schemaVersion !== 1 ||
    value.kind !== 'pov-b08-live-authorization-v1' ||
    value.round !== 'B08' ||
    value.approved !== true ||
    value.allowCredentialRead !== true ||
    value.allowSendSyntheticPdfText !== true ||
    value.fixtureId !== 'single-column'
  )
    return invalid();
  if (value.sourceFingerprint !== context.sourceFingerprint)
    throw liveError('LIVE_SOURCE_MISMATCH');
  const now = Date.parse(context.now ?? new Date().toISOString()),
    approved = Date.parse(value.approvedAt),
    expires = Date.parse(value.expiresAt);
  if (
    !Number.isFinite(now) ||
    !Number.isFinite(approved) ||
    !Number.isFinite(expires) ||
    expires <= approved ||
    expires - approved > 24 * 3600000
  )
    return invalid();
  if (now < approved || now >= expires)
    throw liveError('LIVE_AUTHORIZATION_EXPIRED');
  const b = value.budget;
  if (
    !plain(b) ||
    Object.keys(b).sort().join(',') !==
      'maxCostUsd,maxOutputTokens,maxRequests,maxTotalTokens,timeoutMs' ||
    !Number.isSafeInteger(b.maxRequests) ||
    b.maxRequests < 4 ||
    b.maxRequests > 8 ||
    !Number.isSafeInteger(b.maxOutputTokens) ||
    b.maxOutputTokens < 1 ||
    b.maxOutputTokens > 512 ||
    !Number.isSafeInteger(b.maxTotalTokens) ||
    b.maxTotalTokens < 2 ||
    b.maxTotalTokens > 65536 ||
    typeof b.maxCostUsd !== 'number' ||
    !Number.isFinite(b.maxCostUsd) ||
    b.maxCostUsd < 0 ||
    b.maxCostUsd > 0.1 ||
    !Number.isSafeInteger(b.timeoutMs) ||
    b.timeoutMs < 1 ||
    b.timeoutMs > 60000
  )
    return invalid();
  if (
    !Array.isArray(value.cases) ||
    value.cases.length !== 2 ||
    new Set(value.cases.map((c) => c.api)).size !== 2 ||
    !value.cases.every(
      (c) =>
        plain(c) &&
        Object.keys(c).sort().join(',') === 'api,config,credentialMode' &&
        families.includes(c.api) &&
        c.credentialMode === 'system' &&
        c.config?.api === c.api &&
        c.config?.pricing,
    )
  )
    return invalid();
  try {
    for (const c of value.cases) validateModelConfig(c.config);
  } catch {
    return invalid();
  }
  return structuredClone(value);
}
function authorizationPath(value) {
  const path = resolve(value),
    canonical = realpathSync(path),
    base = realpathSync(projectRoot),
    rel = relative(base, canonical).split(sep).join('/');
  if (
    !portablePath(rel) ||
    !['artifacts/B08/authorization/', '.local/b08/'].some((prefix) =>
      rel.startsWith(prefix),
    )
  )
    throw liveError('LIVE_AUTHORIZATION_INVALID');
  return canonical;
}
let contextPromise, liveContext;
async function prepareProviderRun() {
  if (
    process.env.POV_B08_LIVE_CONFIRM !== 'yes' ||
    !process.env.POV_B08_LIVE_AUTHORIZATION ||
    !process.env.POV_B08_LIVE_OUTPUT
  )
    throw liveError('LIVE_AUTHORIZATION_REQUIRED');
  const authFile = authorizationPath(process.env.POV_B08_LIVE_AUTHORIZATION),
    output = resolve(process.env.POV_B08_LIVE_OUTPUT),
    authRel = relative(projectRoot, authFile).split(sep).join('/'),
    outRel = relative(projectRoot, output).split(sep).join('/');
  if (
    !portablePath(authRel) ||
    !['artifacts/B08/authorization/', '.local/b08/'].some((prefix) =>
      authRel.startsWith(prefix),
    ) ||
    !portablePath(outRel) ||
    !outRel.startsWith('artifacts/B08/')
  )
    throw liveError('LIVE_AUTHORIZATION_INVALID');
  const authBytes = readFileSync(authFile);
  if (authBytes.length > 65536) throw liveError('LIVE_AUTHORIZATION_INVALID');
  const source = await sourceFingerprint(projectRoot),
    authorization = validateLiveAuthorization(
      JSON.parse(authBytes.toString('utf8')),
      { sourceFingerprint: source.fingerprint, now: new Date().toISOString() },
    );
  if (process.version !== 'v24.22.2') throw liveError('LIVE_RUNTIME_MISMATCH');
  const runtimeSha = await shaFile(process.execPath);
  if (
    runtimeSha !==
    '1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9'
  )
    throw liveError('LIVE_RUNTIME_MISMATCH');
  await verifyBuildReceipt(projectRoot);
  if (existsSync(output)) throw liveError('LIVE_OUTPUT_EXISTS');
  mkdirSync(output, { recursive: true });
  const write = (name, value) => {
    const target = join(output, name);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, JSON.stringify(value, null, 2) + '\n', {
      flag: 'wx',
    });
  };
  write('authorization.json', authorization);
  const { openLibrary } = await import(
      pathToFileURL(join(projectRoot, 'services/host/dist/storage/database.js'))
        .href
    ),
    { ImportService } = await import(
      pathToFileURL(
        join(projectRoot, 'services/host/dist/import/import-service.js'),
      ).href
    ),
    { ParserService } = await import(
      pathToFileURL(
        join(projectRoot, 'services/host/dist/parsing/parser-service.js'),
      ).href
    ),
    { ModelService } = await import(
      pathToFileURL(
        join(projectRoot, 'services/host/dist/models/model-service.js'),
      ).href
    );
  let library, models;
  try {
    library = await openLibrary(join(output, 'owned-library'));
    models = new ModelService(library);
    const imported = await new ImportService({ library }).importFile(
      join(projectRoot, 'tests/fixtures/pdfs/single-column.pdf'),
    );
    const doc = library.listDocumentVersions(imported.paperId)[0];
    if (!doc) throw liveError('LIVE_DATASET_REQUIRED');
    await new ParserService({ library }).parse(doc.id);
    const startedAt = new Date().toISOString(),
      controller = new AbortController(),
      timer = setTimeout(
        () => controller.abort(),
        authorization.budget.timeoutMs,
      ),
      deadlineAtMs = Math.min(
        Date.parse(authorization.expiresAt),
        Date.parse(startedAt) + authorization.budget.timeoutMs,
      ),
      deadline = createModelDeadline(deadlineAtMs, controller.signal);
    deadline.check();
    return (liveContext = {
      authorization,
      output,
      source,
      library,
      models,
      write,
      scope: { paperId: doc.paperId, documentVersionId: doc.id },
      dataset: { fixtureId: 'single-column', pdfSha256: doc.pdfSha256 },
      startedAt,
      controller,
      deadline,
      deadlineAtMs,
      timer,
      cases: [],
      failed: false,
      runtimeSha,
    });
  } catch (error) {
    try {
      await models?.close();
    } finally {
      library?.close();
    }
    throw error;
  }
}
export async function runAuthorizedProviderCase(api) {
  contextPromise ??= prepareProviderRun();
  const c = await contextPromise;
  if (c.failed) throw liveError('LIVE_STOP_AFTER_FIRST_FAILURE');
  const item = c.authorization.cases.find((x) => x.api === api);
  if (!item || c.cases.some((x) => x.api === api))
    throw liveError('LIVE_AUTHORIZATION_INVALID');
  const events = [],
    startedAt = new Date().toISOString();
  try {
    validateLiveAuthorization(c.authorization, {
      sourceFingerprint: c.source.fingerprint,
      now: new Date().toISOString(),
    });
    c.deadline.check();
    const b = c.authorization.budget,
      receipt = await c.models.connectionTest(
        {
          config: item.config,
          credentialMode: 'system',
          scope: c.scope,
          limits: {
            maxRequests: Math.min(4, Math.floor(b.maxRequests / 2)),
            maxOutputTokens: b.maxOutputTokens,
            maxTotalTokens: Math.floor(b.maxTotalTokens / 2),
            maxCostUsd: b.maxCostUsd / 2,
            timeoutMs: Math.min(30000, b.timeoutMs),
          },
        },
        {
          signal: c.deadline.signal,
          deadlineAtMs: c.deadlineAtMs,
          onEvent: (e) => events.push(e),
        },
      );
    const endedAt = new Date().toISOString();
    c.deadline.check();
    if (
      receipt.settled !== true ||
      receipt.workerExited !== true ||
      receipt.finishReason !== 'stop' ||
      receipt.modelRequests < 2 ||
      receipt.toolCalls < 1 ||
      receipt.textCharacters < 1 ||
      !receipt.usage ||
      receipt.estimatedCostUsd === null
    )
      throw liveError('LIVE_PROTOCOL_EVIDENCE_REQUIRED');
    const value = {
      api,
      provider: item.config.provider,
      model: item.config.model,
      status: 'passed',
      startedAt,
      endedAt,
      receipt,
      secretSafety: { session: true, arguments: true, normalizedOutputs: true },
      artifactRef: 'cases/' + api + '.json',
    };
    c.cases.push(value);
    c.write(value.artifactRef, value);
    c.write('cases/' + api + '-events.json', events);
    return value;
  } catch (error) {
    c.failed = true;
    c.controller.abort();
    const code =
      typeof error?.code === 'string' && /^LIVE_[A-Z_]+$/.test(error.code)
        ? error.code
        : normalizeProviderError(error).code;
    const value = {
      api,
      status: 'failed',
      startedAt,
      endedAt: new Date().toISOString(),
      code,
      artifactRef: 'cases/' + api + '.json',
    };
    c.cases.push(value);
    c.write(value.artifactRef, value);
    throw liveError('LIVE_PROVIDER_CASE_FAILED');
  }
}
export async function finalizeProviderRun() {
  if (!liveContext) return;
  const c = liveContext;
  const deadlineWasAborted = c.deadline.signal.aborted;
  clearTimeout(c.timer);
  c.controller.abort();
  let operationsEndedAt;
  try {
    await c.models.close();
  } finally {
    c.library.close();
    operationsEndedAt = new Date().toISOString();
    c.failed ||=
      deadlineWasAborted || Date.parse(operationsEndedAt) >= c.deadlineAtMs;
    c.deadline.dispose();
  }
  if (
    (await sourceFingerprint(projectRoot)).fingerprint !== c.source.fingerprint
  )
    c.failed = true;
  const files = {};
  for (const f of [
    'authorization.json',
    ...c.cases.flatMap((x) => [
      x.artifactRef,
      ...(x.status === 'passed' ? ['cases/' + x.api + '-events.json'] : []),
    ]),
  ])
    files[f] = await shaFile(join(c.output, f));
  const report = {
    schemaVersion: 1,
    kind: 'pov-b08-provider-evidence-v1',
    generator: 'tools/b08-provider-check.mjs',
    mock: false,
    status: !c.failed && c.cases.length === 2 ? 'passed' : 'failed',
    sourceFingerprint: c.source.fingerprint,
    buildReceiptSha256: await shaFile(
      join(projectRoot, 'services/host/dist/build-manifest.json'),
    ),
    sdkVersion: '1.4.0',
    runtime: { nodeVersion: process.version, sha256: c.runtimeSha },
    startedAt: c.startedAt,
    operationsEndedAt,
    endedAt: new Date().toISOString(),
    authorizationRef: 'authorization.json',
    authorizationSha256: files['authorization.json'],
    dataset: c.dataset,
    cases: c.cases,
    files,
  };
  c.write('report.json', report);
  return report;
}
async function main() {
  const args = process.argv.slice(2),
    confirm = args.includes('--confirm-live');
  if (confirm) args.splice(args.indexOf('--confirm-live'), 1);
  if (
    !confirm ||
    args.length !== 4 ||
    args[0] !== '--authorization' ||
    args[2] !== '--output'
  )
    throw liveError('LIVE_AUTHORIZATION_REQUIRED');
  const auth = authorizationPath(args[1]),
    output = resolve(args[3]),
    meta = await sourceFingerprint(projectRoot);
  validateLiveAuthorization(JSON.parse(readFileSync(auth, 'utf8')), {
    sourceFingerprint: meta.fingerprint,
    now: new Date().toISOString(),
  });
  const env = {
    PATH: '',
    TEMP: dirname(output),
    TMP: dirname(output),
    HOME: dirname(output),
    USERPROFILE: dirname(output),
    APPDATA: dirname(output),
    LOCALAPPDATA: dirname(output),
    POV_B08_LIVE_CONFIRM: 'yes',
    POV_B08_LIVE_AUTHORIZATION: auth,
    POV_B08_LIVE_OUTPUT: output,
  };
  for (const key of ['SystemRoot', 'WINDIR'])
    if (process.env[key]) env[key] = process.env[key];
  const child = spawnSync(
    process.execPath,
    [
      'node_modules/vitest/vitest.mjs',
      'run',
      '--config',
      'vitest.live.config.ts',
      '--reporter=json',
      '--outputFile=' + output + '-tests.json',
    ],
    {
      cwd: projectRoot,
      env,
      shell: false,
      timeout: 120000,
      killSignal: 'SIGKILL',
      encoding: 'utf8',
      maxBuffer: 8 * 1024 * 1024,
    },
  );
  if (child.status !== 0) throw liveError('LIVE_PROVIDER_CASE_FAILED');
  process.stdout.write(
    JSON.stringify({
      status: 'evidence_generated_requires_readonly_admission',
      report: relative(projectRoot, join(output, 'report.json'))
        .split(sep)
        .join('/'),
    }) + '\n',
  );
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  main().catch((error) => {
    process.stderr.write(
      (typeof error?.code === 'string' && /^LIVE_[A-Z_]+$/.test(error.code)
        ? error.code
        : 'LIVE_CHECK_FAILED') + '\n',
    );
    process.exitCode = 2;
  });
