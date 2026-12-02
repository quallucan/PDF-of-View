import { readFileSync, lstatSync, realpathSync } from 'node:fs';
import { resolve, dirname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import {
  projectRoot,
  sourceFingerprint,
  shaFile,
  portablePath,
} from './runtime-common.mjs';
import { verifyBuildReceipt } from './build-provenance.mjs';
import { validateLiveAuthorization, liveError } from './b08-provider-check.mjs';
import { validateModelConfig } from '../packages/contracts/src/model-security.mjs';
const hash = (value) => createHash('sha256').update(value).digest('hex'),
  plain = (x) => x !== null && typeof x === 'object' && !Array.isArray(x),
  hex = (x) => typeof x === 'string' && /^[a-f0-9]{64}$/.test(x),
  names = [
    'get_paper_metadata',
    'list_sections',
    'read_evidence_blocks',
    'search_paper_text',
  ],
  families = ['openai-completions', 'anthropic-messages'];
export function validateProviderReport(report, context) {
  const invalid = () => {
    throw liveError('LIVE_REPORT_INVALID');
  };
  const allowed = [
    'schemaVersion',
    'kind',
    'generator',
    'mock',
    'status',
    'sourceFingerprint',
    'buildReceiptSha256',
    'sdkVersion',
    'runtime',
    'startedAt',
    'endedAt',
    'operationsEndedAt',
    'authorizationRef',
    'authorizationSha256',
    'dataset',
    'cases',
    'files',
  ];
  if (
    !plain(report) ||
    Object.keys(report).some((k) => !allowed.includes(k)) ||
    report.schemaVersion !== 1 ||
    report.kind !== 'pov-b08-provider-evidence-v1' ||
    report.generator !== 'tools/b08-provider-check.mjs' ||
    report.mock !== false ||
    report.status !== 'passed' ||
    report.authorizationRef !== 'authorization.json' ||
    !hex(report.authorizationSha256) ||
    !plain(report.files) ||
    Object.entries(report.files).some(([f, h]) => !portablePath(f) || !hex(h))
  )
    return invalid();
  if (report.sourceFingerprint !== context.sourceFingerprint)
    throw liveError('LIVE_SOURCE_MISMATCH');
  if (report.buildReceiptSha256 !== context.buildReceiptSha256)
    throw liveError('LIVE_BUILD_MISMATCH');
  if (report.sdkVersion !== '1.4.0') throw liveError('LIVE_SDK_MISMATCH');
  if (
    report.runtime?.nodeVersion !== 'v24.22.2' ||
    report.runtime?.sha256 !== context.nodeSha256
  )
    throw liveError('LIVE_RUNTIME_MISMATCH');
  const timestamp = (value) => {
    if (typeof value !== 'string') return NaN;
    const ms = Date.parse(value);
    return Number.isFinite(ms) && new Date(ms).toISOString() === value
      ? ms
      : NaN;
  };
  const start = timestamp(report.startedAt),
    end = timestamp(report.endedAt),
    stop = timestamp(
      report.operationsEndedAt === undefined
        ? report.endedAt
        : report.operationsEndedAt,
    );
  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    !Number.isFinite(stop) ||
    end < stop ||
    stop < start
  )
    return invalid();
  const auth = validateLiveAuthorization(context.authorization, {
    sourceFingerprint: context.sourceFingerprint,
    now: report.startedAt,
  });
  const authHash =
    context.authorizationSha256 ?? hash(JSON.stringify(context.authorization));
  if (
    report.authorizationSha256 !== authHash ||
    report.files['authorization.json'] !== authHash
  )
    return invalid();
  if (stop >= Date.parse(auth.expiresAt))
    throw liveError('LIVE_AUTHORIZATION_EXPIRED');
  const protocol = () => {
    throw liveError('LIVE_PROTOCOL_EVIDENCE_REQUIRED');
  };
  if (
    !Array.isArray(report.cases) ||
    report.cases.length !== 2 ||
    new Set(report.cases.map((c) => c.api)).size !== 2 ||
    report.dataset?.fixtureId !== 'single-column' ||
    report.dataset?.pdfSha256 !== context.expectedPdfSha256
  )
    return protocol();
  let requests = 0,
    tokens = 0,
    cost = 0,
    previousStop = start;
  for (const item of report.cases) {
    const caseStart = timestamp(item.startedAt),
      caseStop = timestamp(item.endedAt);
    if (
      !Number.isFinite(caseStart) ||
      !Number.isFinite(caseStop) ||
      caseStart < previousStop ||
      caseStop < caseStart ||
      caseStop > stop
    )
      return invalid();
    previousStop = caseStop;
    const a = auth.cases.find((c) => c.api === item.api),
      r = item.receipt;
    if (
      !a ||
      !families.includes(item.api) ||
      item.status !== 'passed' ||
      item.provider !== a.config.provider ||
      item.model !== a.config.model ||
      !plain(r) ||
      r.status !== 'completed' ||
      r.provider !== item.provider ||
      r.model !== item.model ||
      r.api !== item.api ||
      r.sdkVersion !== '1.4.0' ||
      typeof r.responseModel !== 'string' ||
      !r.responseModel ||
      typeof r.responseId !== 'string' ||
      !r.responseId ||
      r.configSha256 !== hash(JSON.stringify(validateModelConfig(a.config))) ||
      !hex(r.resourceSha256) ||
      !hex(r.textSha256) ||
      r.settled !== true ||
      r.finishReason !== 'stop' ||
      r.sessionStored !== false ||
      r.workerExited !== true ||
      r.contextFileCount !== 0 ||
      r.extensionCount !== 0 ||
      JSON.stringify(r.activeTools) !== JSON.stringify(names) ||
      !Number.isSafeInteger(r.textCharacters) ||
      r.textCharacters < 1 ||
      !Number.isSafeInteger(r.toolCalls) ||
      r.toolCalls < 1 ||
      !Number.isSafeInteger(r.modelRequests) ||
      r.modelRequests < 2 ||
      !plain(r.usage) ||
      !['input', 'output', 'cacheRead', 'cacheWrite', 'totalTokens'].every(
        (k) => Number.isSafeInteger(r.usage[k]) && r.usage[k] >= 0,
      ) ||
      typeof r.estimatedCostUsd !== 'number' ||
      !Number.isFinite(r.estimatedCostUsd) ||
      r.estimatedCostUsd < 0 ||
      r.priceSource !== 'user-provided' ||
      item.secretSafety?.session !== true ||
      item.secretSafety?.arguments !== true ||
      item.secretSafety?.normalizedOutputs !== true ||
      item.artifactRef !== 'cases/' + item.api + '.json' ||
      !hex(report.files[item.artifactRef])
    )
      return protocol();
    if (
      r.modelRequests > Math.min(4, Math.floor(auth.budget.maxRequests / 2)) ||
      r.usage.totalTokens > Math.floor(auth.budget.maxTotalTokens / 2) ||
      r.estimatedCostUsd > auth.budget.maxCostUsd / 2 ||
      r.usage.output > r.modelRequests * auth.budget.maxOutputTokens
    )
      throw liveError('LIVE_BUDGET_EXCEEDED');
    requests += r.modelRequests;
    tokens += r.usage.totalTokens;
    cost += r.estimatedCostUsd;
  }
  if (
    requests > auth.budget.maxRequests ||
    tokens > auth.budget.maxTotalTokens ||
    cost > auth.budget.maxCostUsd ||
    stop - start > auth.budget.timeoutMs
  )
    throw liveError('LIVE_BUDGET_EXCEEDED');
  const expected = [
    'authorization.json',
    ...families.flatMap((api) => [
      'cases/' + api + '.json',
      'cases/' + api + '-events.json',
    ]),
  ].sort();
  if (
    JSON.stringify(Object.keys(report.files).sort()) !==
    JSON.stringify(expected)
  )
    return invalid();
  return {
    status: 'passed',
    scope: 'B08_current_live_two_protocol_families_only',
    requests,
    tokens,
    estimatedCostUsd: cost,
    doesNotAuthenticateAuthorOrApproveRound: true,
  };
}
export async function verifyProviderEvidence(reportPath, root = projectRoot) {
  const path = realpathSync(reportPath),
    base = dirname(path),
    readSafe = (f) => {
      if (!portablePath(f)) throw liveError('LIVE_REPORT_INVALID');
      const p = join(base, f);
      if (
        lstatSync(p).isSymbolicLink() ||
        !realpathSync(p).startsWith(base + sep) ||
        lstatSync(p).size > 4 * 1024 * 1024
      )
        throw liveError('LIVE_REPORT_INVALID');
      return readFileSync(p);
    };
  if (lstatSync(path).size > 4 * 1024 * 1024)
    throw liveError('LIVE_REPORT_INVALID');
  const report = JSON.parse(readFileSync(path, 'utf8'));
  if (!plain(report.files)) throw liveError('LIVE_REPORT_INVALID');
  for (const [f, h] of Object.entries(report.files))
    if (hash(readSafe(f)) !== h) throw liveError('LIVE_REPORT_HASH_MISMATCH');
  const authorizationBytes = readSafe(report.authorizationRef),
    authorization = JSON.parse(authorizationBytes.toString('utf8')),
    source = await sourceFingerprint(root);
  await verifyBuildReceipt(root);
  const manifest = JSON.parse(
      readFileSync(
        join(root, 'tests/fixtures/pdfs/source-manifest.json'),
        'utf8',
      ),
    ),
    pdf = manifest.records.find((r) => r.id === 'single-column');
  const result = validateProviderReport(report, {
    sourceFingerprint: source.fingerprint,
    buildReceiptSha256: await shaFile(
      join(root, 'services/host/dist/build-manifest.json'),
    ),
    nodeSha256:
      '1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9',
    expectedPdfSha256: pdf?.sha256,
    authorization,
    authorizationSha256: hash(authorizationBytes),
  });
  for (const c of report.cases) {
    if (
      JSON.stringify(JSON.parse(readSafe(c.artifactRef).toString('utf8'))) !==
      JSON.stringify(c)
    )
      throw liveError('LIVE_REPORT_HASH_MISMATCH');
    const events = JSON.parse(
      readSafe('cases/' + c.api + '-events.json').toString('utf8'),
    );
    if (
      !Array.isArray(events) ||
      events.at(-1)?.type !== 'model-settled' ||
      !events.some(
        (e) =>
          e.type === 'text-delta' &&
          typeof e.text === 'string' &&
          e.text.length,
      ) ||
      !events.some((e) => e.type === 'tool-end' && e.isError === false) ||
      events.some((e, i) => e.sequence !== i + 1)
    )
      throw liveError('LIVE_PROTOCOL_EVIDENCE_REQUIRED');
  }
  return result;
}
async function main() {
  if (!process.env.POV_B08_PROVIDER_REPORT)
    throw liveError('ACCEPTANCE_EVIDENCE_REQUIRED');
  const result = await verifyProviderEvidence(
    resolve(process.env.POV_B08_PROVIDER_REPORT),
  );
  process.stdout.write(JSON.stringify(result) + '\n');
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  main().catch((error) => {
    process.stderr.write(
      (typeof error?.code === 'string' ? error.code : 'LIVE_REPORT_INVALID') +
        '\n',
    );
    process.exitCode = 2;
  });
