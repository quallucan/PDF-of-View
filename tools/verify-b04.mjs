import { createHash } from 'node:crypto';
import { readFileSync, lstatSync } from 'node:fs';
import { dirname, join, resolve, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyBuildReceipt } from './build-provenance.mjs';
import { verifyAuditedDoiEvidence } from './b04-evidence.mjs';
const fail = (code) => {
  throw new Error(code);
};
const hex = (value) =>
  typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const doi = (value) =>
  typeof value === 'string' &&
  /^10\.[0-9]{4,9}\/[^\s\u0000-\u001f]+$/.test(value) &&
  value === value.toLowerCase() &&
  value.length <= 2048;
const uuid = (value) =>
  typeof value === 'string' &&
  /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(value);
export function validateLiveDoiReport(report, authorization, expectedSource) {
  if (!report) fail('LIVE_DOI_EVIDENCE_REQUIRED');
  if (
    report.schemaVersion !== 1 ||
    report.roundId !== 'B04' ||
    report.generatedBy !== 'tools/b04-public-check.mjs' ||
    report.mock !== false ||
    report.status !== 'passed' ||
    !hex(report.sourceFingerprint) ||
    !hex(report.authorizationSha256) ||
    !Array.isArray(report.errors) ||
    report.errors.length
  )
    fail('INVALID_LIVE_DOI_EVIDENCE');
  if (report.sourceFingerprint !== expectedSource)
    fail('LIVE_DOI_SOURCE_MISMATCH');
  if (
    !authorization ||
    authorization.schemaVersion !== 1 ||
    authorization.source !== 'explicit_user_instruction' ||
    authorization.publicMetadata !== true ||
    typeof authorization.publicFulltext !== 'boolean'
  )
    fail('LIVE_DOI_AUTHORIZATION_REQUIRED');
  if (
    !Array.isArray(authorization.dois) ||
    authorization.dois.length < 2 ||
    authorization.dois.length > 3 ||
    authorization.dois.some((d) => !doi(d)) ||
    new Set(authorization.dois).size !== authorization.dois.length ||
    !Number.isSafeInteger(authorization.maxRequests) ||
    authorization.maxRequests < 1 ||
    authorization.maxRequests > 16 ||
    !Number.isSafeInteger(authorization.maxReceivedBytes) ||
    authorization.maxReceivedBytes < 1 ||
    authorization.maxReceivedBytes > 16 * 1024 * 1024
  )
    fail('LIVE_DOI_AUTHORIZATION_MISMATCH');
  if (
    !Array.isArray(report.cases) ||
    report.cases.length !== authorization.dois.length ||
    report.cases.some((c) => !c || typeof c !== 'object') ||
    new Set(report.cases.map((c) => c.doi)).size !==
      authorization.dois.length ||
    report.cases.some((c) => !authorization.dois.includes(c.doi))
  )
    fail('LIVE_DOI_AUTHORIZATION_MISMATCH');
  if (
    !report.cases.some((c) => c.provider === 'crossref') ||
    !report.cases.some((c) => c.provider === 'datacite') ||
    report.cases.some(
      (c) =>
        !['crossref', 'datacite'].includes(c.provider) ||
        c.metadataStatus !== 'fetched' ||
        c.metadataPersisted !== true ||
        c.reopenedWithoutNetwork !== true ||
        !uuid(c.paperId) ||
        !Array.isArray(c.errors) ||
        c.errors.length ||
        ![
          'not_requested',
          'unavailable',
          'awaiting_identity_version_confirmation',
          'saved',
        ].includes(c.fulltextStatus) ||
        (authorization.publicFulltext === false &&
          c.fulltextStatus !== 'not_requested'),
    )
  )
    fail('LIVE_DOI_CASES_REQUIRED');
  const n = report.network;
  if (
    !n ||
    !Number.isSafeInteger(n.requests) ||
    n.requests < 1 ||
    !Number.isSafeInteger(n.receivedBytes) ||
    n.receivedBytes < 1 ||
    !Array.isArray(n.records) ||
    n.requests !== n.records.length
  )
    fail('INVALID_LIVE_DOI_NETWORK_RECORD');
  if (
    n.requests > authorization.maxRequests ||
    n.receivedBytes > authorization.maxReceivedBytes
  )
    fail('LIVE_DOI_BUDGET_EXCEEDED');
  let total = 0;
  for (const record of n.records) {
    let url;
    try {
      url = new URL(record.origin);
    } catch {
      fail('INVALID_LIVE_DOI_NETWORK_RECORD');
    }
    if (
      url.protocol !== 'https:' ||
      url.origin !== record.origin ||
      url.username ||
      url.password ||
      !Number.isInteger(record.status) ||
      record.status < 100 ||
      record.status > 599 ||
      !Number.isSafeInteger(record.receivedBytes) ||
      record.receivedBytes < 0 ||
      !hex(record.sha256)
    )
      fail('INVALID_LIVE_DOI_NETWORK_RECORD');
    total += record.receivedBytes;
  }
  if (total !== n.receivedBytes) fail('INVALID_LIVE_DOI_NETWORK_RECORD');
  return {
    acceptanceScope: 'b04_development_public_doi',
    sourceFingerprint: expectedSource,
    cases: report.cases.length,
    publicFulltext: authorization.publicFulltext,
  };
}
function evidence(path) {
  const stat = lstatSync(path);
  if (
    stat.isSymbolicLink() ||
    !stat.isFile() ||
    stat.nlink !== 1 ||
    stat.size > 2 * 1024 * 1024
  )
    fail('INVALID_LIVE_DOI_EVIDENCE');
  const bytes = readFileSync(path);
  return {
    value: JSON.parse(bytes.toString('utf8')),
    sha256: createHash('sha256').update(bytes).digest('hex'),
  };
}
export async function verifyB04(root, reportPath) {
  if (!reportPath) fail('LIVE_DOI_EVIDENCE_REQUIRED');
  if (!isAbsolute(reportPath)) fail('INVALID_LIVE_DOI_EVIDENCE');
  const receipt = await verifyBuildReceipt(root),
    report = evidence(reportPath);
  if (report.value.kind === 'B04-system-lookup-audited-metadata')
    return verifyAuditedDoiEvidence(
      root,
      reportPath,
      receipt.source.fingerprint,
      receipt,
    );
  const authorization = evidence(
    join(dirname(reportPath), 'authorization.json'),
  );
  if (report.value.authorizationSha256 !== authorization.sha256)
    fail('LIVE_DOI_AUTHORIZATION_MISMATCH');
  return {
    ...validateLiveDoiReport(
      report.value,
      authorization.value,
      receipt.source.fingerprint,
    ),
    reportSha256: report.sha256,
  };
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    console.log(
      JSON.stringify(
        await verifyB04(
          fileURLToPath(new URL('..', import.meta.url)),
          process.env.POV_B04_LIVE_REPORT,
        ),
      ),
    );
  } catch (error) {
    const code =
      typeof error?.message === 'string' &&
      /^[A-Z][A-Z0-9_]+$/.test(error.message)
        ? error.message
        : 'INVALID_LIVE_DOI_EVIDENCE';
    console.log(
      JSON.stringify({
        status: code === 'LIVE_DOI_EVIDENCE_REQUIRED' ? 'blocked' : 'failed',
        code,
      }),
    );
    process.exitCode = code === 'LIVE_DOI_EVIDENCE_REQUIRED' ? 2 : 1;
  }
}
