import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, lstatSync } from 'node:fs';
import { resolve, relative, join, dirname, isAbsolute, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { verifyBuildReceipt } from './build-provenance.mjs';
import { validateLiveDoiReport } from './verify-b04.mjs';
const root = fileURLToPath(new URL('..', import.meta.url));
const fail = (code) => {
  throw new Error(code);
};
const codeOf = (e) =>
  typeof e?.code === 'string' && /^[A-Z0-9_]+$/.test(e.code)
    ? e.code
    : typeof e?.message === 'string' && /^[A-Z0-9_]+$/.test(e.message)
      ? e.message
      : 'PUBLIC_DOI_CHECK_FAILED';
const hash = (b) => createHash('sha256').update(b).digest('hex');
const jsonBytes = (value) => Buffer.from(JSON.stringify(value, null, 2) + '\n');
const write = (path, value) =>
  writeFileSync(path, jsonBytes(value), { flag: 'wx', mode: 0o600 });
function privateConfig(path) {
  if (!path || !isAbsolute(path)) fail('LIVE_DOI_AUTHORIZATION_REQUIRED');
  const s = lstatSync(path);
  if (!s.isFile() || s.isSymbolicLink() || s.nlink !== 1 || s.size > 65536)
    fail('LIVE_DOI_AUTHORIZATION_REQUIRED');
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    fail('LIVE_DOI_AUTHORIZATION_REQUIRED');
  }
}
function createOwnedOutput(path) {
  const allowed = resolve(root, 'artifacts/B04'),
    out = resolve(path ?? ''),
    tail = relative(allowed, out);
  if (
    !path ||
    !isAbsolute(path) ||
    !tail ||
    tail === '..' ||
    tail.startsWith('..' + sep) ||
    isAbsolute(tail)
  )
    fail('OWNED_B04_OUTPUT_REQUIRED');
  let current = dirname(out);
  while (current !== allowed) {
    const stat = lstatSync(current);
    if (stat.isSymbolicLink() || !stat.isDirectory())
      fail('UNSAFE_EVIDENCE_PATH');
    const next = dirname(current);
    if (next === current) fail('UNSAFE_EVIDENCE_PATH');
    current = next;
  }
  const stat = lstatSync(allowed);
  if (stat.isSymbolicLink() || !stat.isDirectory())
    fail('UNSAFE_EVIDENCE_PATH');
  mkdirSync(out);
  return out;
}
// No default DOI set, identity, contact address, network authorization or output path.
// The private input file may hold an explicit Unpaywall contact; it is never copied.
export async function publicDoiCheck(configPath, outputPath) {
  const input = privateConfig(configPath);
  if (
    input.authorized !== true ||
    input.publicMetadata !== true ||
    typeof input.publicFulltext !== 'boolean' ||
    typeof input.authorizedAt !== 'string' ||
    !Number.isFinite(Date.parse(input.authorizedAt))
  )
    fail('LIVE_DOI_AUTHORIZATION_REQUIRED');
  const { normalizeDoi } = await import('../services/host/dist/import/doi.js');
  if (
    !Array.isArray(input.dois) ||
    input.dois.length < 2 ||
    input.dois.length > 3
  )
    fail('LIVE_DOI_CASES_REQUIRED');
  const dois = input.dois.map(normalizeDoi);
  if (new Set(dois).size !== dois.length) fail('LIVE_DOI_CASES_REQUIRED');
  const maxRequests = input.maxRequests,
    maxReceivedBytes = input.maxReceivedBytes,
    durationMs = input.durationMs ?? 60000,
    maxPages = input.maxPages ?? 100;
  if (
    !Number.isSafeInteger(maxRequests) ||
    maxRequests < 1 ||
    maxRequests > 16 ||
    !Number.isSafeInteger(maxReceivedBytes) ||
    maxReceivedBytes < 1 ||
    maxReceivedBytes > 16 * 1024 * 1024 ||
    !Number.isInteger(durationMs) ||
    durationMs < 1000 ||
    durationMs > 120000 ||
    !Number.isInteger(maxPages) ||
    maxPages < 1 ||
    maxPages > 1000
  )
    fail('INVALID_LIVE_DOI_BUDGET');
  if (
    input.unpaywallEmail !== undefined &&
    (typeof input.unpaywallEmail !== 'string' ||
      !/^\S+@[^\s@]+\.[^\s@]+$/.test(input.unpaywallEmail) ||
      input.unpaywallEmail.length > 254)
  )
    fail('OA_CONTACT_REQUIRED');
  const receipt = await verifyBuildReceipt(root),
    out = createOwnedOutput(outputPath),
    authorization = {
      schemaVersion: 1,
      source: 'explicit_user_instruction',
      authorizedAt: input.authorizedAt,
      publicMetadata: true,
      publicFulltext: input.publicFulltext,
      dois,
      maxRequests,
      maxReceivedBytes,
    };
  write(join(out, 'authorization.json'), authorization);
  const { openLibrary } =
      await import('../services/host/dist/storage/database.js'),
    { ImportService } =
      await import('../services/host/dist/import/import-service.js'),
    { PublicHttpClient, nodeHttpTransport } =
      await import('../services/host/dist/import/download.js');
  const records = [],
    cases = [],
    errors = [],
    snapshots = [];
  let receivedBytes = 0,
    globalFailure = null,
    library;
  const controller = new AbortController(),
    deadline = Date.now() + durationMs,
    timer = setTimeout(() => controller.abort(), durationMs);
  const transport = async (url, pin, options) => {
    if (controller.signal.aborted || Date.now() >= deadline)
      fail('PUBLIC_CHECK_DEADLINE');
    if (records.length >= maxRequests) {
      globalFailure = 'PUBLIC_CHECK_REQUEST_LIMIT';
      fail(globalFailure);
    }
    const record = {
      origin: url.origin,
      status: null,
      receivedBytes: 0,
      sha256: hash(Buffer.alloc(0)),
    };
    records.push(record);
    const digest = createHash('sha256');
    let finished = false;
    const finish = () => {
      if (!finished) {
        record.sha256 = digest.digest('hex');
        finished = true;
      }
    };
    try {
      const response = await nodeHttpTransport(url, pin, {
        ...options,
        signal: AbortSignal.any([options.signal, controller.signal]),
      });
      record.status = response.status;
      return {
        status: response.status,
        headers: response.headers,
        body: (async function* () {
          try {
            for await (const value of response.body) {
              const bytes = Buffer.from(value);
              record.receivedBytes += bytes.length;
              receivedBytes += bytes.length;
              digest.update(bytes);
              if (receivedBytes > maxReceivedBytes) {
                globalFailure = 'PUBLIC_CHECK_BYTE_LIMIT';
                fail(globalFailure);
              }
              yield bytes;
            }
          } finally {
            finish();
          }
        })(),
        dispose: () => {
          finish();
          response.dispose();
        },
      };
    } catch (error) {
      finish();
      throw error;
    }
  };
  try {
    const http = new PublicHttpClient({
      transport,
      maxBytes: maxReceivedBytes,
      timeoutMs: Math.min(durationMs, 15000),
    });
    library = await openLibrary(join(out, 'library'));
    const service = new ImportService({
      library,
      http,
      maxBytes: maxReceivedBytes,
      maxPages,
      unpaywallEmail: input.unpaywallEmail,
    });
    for (const doi of dois) {
      if (controller.signal.aborted) fail('PUBLIC_CHECK_DEADLINE');
      try {
        const result = await service.importDoi(doi, {
            downloadOpenAccess: input.publicFulltext,
          }),
          paper = result.paperId ? library.getPaper(result.paperId) : null,
          bibliography = paper?.bibliographicRecordId
            ? library.getBibliographicRecord(paper.bibliographicRecordId)
            : null,
          url = bibliography?.fieldSources?.title?.url ?? '',
          provider = url.startsWith('https://api.crossref.org/')
            ? 'crossref'
            : url.startsWith('https://api.datacite.org/')
              ? 'datacite'
              : 'unknown',
          metadataPersisted =
            !!paper && !!bibliography && result.metadataStatus === 'fetched';
        cases.push({
          doi,
          provider,
          metadataStatus: result.metadataStatus,
          metadataPersisted,
          reopenedWithoutNetwork: false,
          paperId: paper?.id ?? null,
          fulltextStatus: result.fulltextStatus,
          code: result.code,
          errors: metadataPersisted ? [] : ['METADATA_NOT_FETCHED'],
        });
        snapshots.push({
          paper,
          bibliography,
          job: library.getJob(result.jobId),
        });
      } catch (error) {
        cases.push({
          doi,
          provider: 'unknown',
          metadataStatus: 'unavailable',
          metadataPersisted: false,
          reopenedWithoutNetwork: false,
          paperId: null,
          fulltextStatus: 'not_attempted',
          errors: [codeOf(error)],
        });
        snapshots.push(null);
      }
    }
    library.close();
    library = undefined;
    const calls = records.length;
    library = await openLibrary(join(out, 'library'));
    for (let i = 0; i < cases.length; i++) {
      const snapshot = snapshots[i];
      if (!snapshot?.paper || !snapshot.bibliography) continue;
      const p = library.getPaper(snapshot.paper.id),
        b = p?.bibliographicRecordId
          ? library.getBibliographicRecord(p.bibliographicRecordId)
          : null,
        j = library.getJob(snapshot.job.id);
      cases[i].reopenedWithoutNetwork =
        JSON.stringify({ paper: p, bibliography: b, job: j }) ===
          JSON.stringify(snapshot) && records.length === calls;
    }
    if (!library.integrityCheck()) errors.push('DATABASE_INTEGRITY_FAILED');
  } catch (error) {
    errors.push(codeOf(error));
  } finally {
    clearTimeout(timer);
    controller.abort();
    library?.close();
  }
  if (globalFailure) errors.push(globalFailure);
  const report = {
    schemaVersion: 1,
    roundId: 'B04',
    generatedBy: 'tools/b04-public-check.mjs',
    mock: false,
    status:
      errors.length ||
      cases.some((c) => c.errors.length || !c.reopenedWithoutNetwork)
        ? 'failed'
        : 'passed',
    sourceFingerprint: receipt.source.fingerprint,
    authorizationSha256: hash(jsonBytes(authorization)),
    completedAt: new Date().toISOString(),
    runtime: {
      platform: process.platform,
      arch: process.arch,
      node: process.version,
      sqlite: process.versions.sqlite,
    },
    cases,
    network: { requests: records.length, receivedBytes, records },
    errors,
  };
  if (report.status === 'passed') {
    try {
      validateLiveDoiReport(report, authorization, receipt.source.fingerprint);
    } catch (error) {
      report.status = 'failed';
      report.errors.push(codeOf(error));
    }
  }
  write(join(out, 'report.json'), report);
  write(join(out, 'metadata-snapshots.json'), snapshots);
  return {
    status: report.status,
    cases: cases.length,
    requests: records.length,
    receivedBytes,
  };
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    const { values } = parseArgs({
      options: { config: { type: 'string' }, output: { type: 'string' } },
      strict: true,
    });
    const result = await publicDoiCheck(values.config, values.output);
    console.log(JSON.stringify(result));
    if (result.status !== 'passed') process.exitCode = 1;
  } catch (error) {
    console.log(JSON.stringify({ status: 'blocked', code: codeOf(error) }));
    process.exitCode = 2;
  }
}
