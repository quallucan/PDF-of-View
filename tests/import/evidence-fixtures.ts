import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { openLibrary } from '../../services/host/src/storage/database.js';
import { ImportService } from '../../services/host/src/import/import-service.js';
import { metadata } from './fixtures.js';
const hash = (bytes: Buffer | string) =>
  createHash('sha256').update(bytes).digest('hex');
export async function evidenceFixture() {
  const root = mkdtempSync(join(tmpdir(), 'pov-b04-evidence-')),
    relative = 'artifacts/B04/synthetic',
    out = join(root, relative);
  mkdirSync(join(out, 'http'), { recursive: true });
  const write = (name: string, value: unknown) =>
    writeFileSync(join(out, name), JSON.stringify(value, null, 2) + '\n');
  const A = '10.5555/pov.001',
    D = '10.12345/pov-data',
    dois = [A, D],
    provider = ['crossref', 'datacite'];
  const payloads: any[] = [
    { message: { DOI: A, agency: { id: 'crossref' } } },
    structuredClone(metadata.crossref),
    { message: { DOI: D, agency: { id: 'datacite' } } },
    structuredClone(metadata.datacite),
  ];
  payloads[3].data.attributes.types.resourceTypeGeneral = 'Preprint';
  const library = await openLibrary(join(root, 'owned-library'));
  const snapshots: any[] = [],
    cases: any[] = [];
  const http = {
    json: async (url: string): Promise<unknown> => {
      if (url.endsWith('/agency'))
        return url.includes(encodeURIComponent(D)) ? payloads[2] : payloads[0];
      return url.startsWith('https://api.datacite.org/')
        ? payloads[3]
        : payloads[1];
    },
    bytes: async () => {
      throw Error('NO_NETWORK_OR_PDF_IN_FIXTURE');
    },
  };
  const service = new ImportService({ library, http });
  for (let i = 0; i < 2; i++) {
    const result = await service.importDoi(dois[i]!, {
        downloadOpenAccess: false,
      }),
      paper = library.getPaper(result.paperId!)!,
      bibliography = library.getBibliographicRecord(
        paper.bibliographicRecordId!,
      )!,
      job = library.getJob(result.jobId)!;
    snapshots.push({ paper, bibliography, job });
    cases.push({
      doi: dois[i],
      provider: provider[i],
      status: 'metadata_validated',
      jobId: job.id,
      paperId: paper.id,
      metadataStatus: 'fetched',
      fulltextStatus: 'not_requested',
      code: null,
      metadataValidation: {
        inputAndStoredDoiMatch: true,
        providerIdentityCheckedByOriginalAdapter: true,
        paperDtoValid: true,
        bibliographyDtoValid: true,
        jobDtoValid: true,
        noSelectedPdf: true,
      },
      networkRecordRange: {
        startInclusive: i * 2 + 1,
        endInclusive: i * 2 + 2,
      },
      title: bibliography.title,
      authors: bibliography.authors,
      publicationDates: bibliography.publicationDates,
      firstAffiliationId: null,
    });
  }
  library.close();
  const sources = {
      'services/host/src/import/import-service.ts': hash(
        'synthetic import source',
      ),
      'services/host/src/import/providers/datacite.ts': hash(
        'synthetic provider source',
      ),
      'services/host/src/import/download.ts': hash('synthetic public policy'),
    },
    source = hash(JSON.stringify(sources));
  const receipt = {
    schemaVersion: 2,
    hostVersion: '0.1.0',
    source: { fingerprint: source, files: sources },
    compilerInputs: {
      'node_modules/typescript/lib/typescript.js': hash('synthetic compiler'),
    },
    files: {
      'services/host/dist/import/import-service.js': hash(
        'synthetic import output',
      ),
      'services/host/dist/import/providers/datacite.js': hash(
        'synthetic provider output',
      ),
      'services/host/dist/import/download.js': hash(
        'synthetic transport output',
      ),
    },
  };
  write('initial-build-receipt.json', receipt);
  write('post-live-build-receipt.json', receipt);
  writeFileSync(
    join(out, 'run-system-lookup-check.mjs'),
    '// Synthetic validator fixture; never executed. Not live evidence.\n',
  );
  writeFileSync(
    join(out, 'audit-transport.mjs'),
    '// Synthetic non-network audit fixture; never executed.\n',
  );
  const authorization: any = {
    schemaVersion: 1,
    capturedAtUtc: '2026-11-03T00:00:00.000Z',
    source: 'explicit_current_user_instruction',
    userQuote:
      'Synthetic authorization for a parser test, not a user live request.',
    dois,
    expectedProviders: provider,
    publicMetadata: true,
    publicFulltext: false,
    unpaywallEnabled: false,
    modelRequests: false,
    budget: {
      maxHttpRequests: 8,
      maxReceivedBodyBytes: 8388608,
      maxWallMs: 60000,
    },
  };
  write('user-authorization.json', authorization);
  const paths = [
    '/works/' + encodeURIComponent(A) + '/agency',
    '/works/' + encodeURIComponent(A),
    '/works/' + encodeURIComponent(D) + '/agency',
    '/dois/' + encodeURIComponent(D),
  ];
  let bytes = 0;
  const records = payloads.map((payload, i) => {
    const body = Buffer.from(JSON.stringify(payload)),
      bodyFile =
        'http/' + String(i + 1).padStart(4, '0') + '-response-body.bin';
    writeFileSync(join(out, bodyFile), body);
    bytes += body.length;
    return {
      index: i + 1,
      method: 'GET',
      origin: i === 3 ? 'https://api.datacite.org' : 'https://api.crossref.org',
      pathWithoutQuery: paths[i],
      queryOmitted: false,
      validatedConnectionAddress: { address: '8.8.8.8', family: 4 },
      status: 200,
      httpResponseReceived: true,
      receivedBodyBytes: body.length,
      bodyComplete: true,
      bodyObservation: 'complete',
      bodyFile,
      sha256: hash(body),
      errorCode: null,
      wireRequestStatus: 'confirmed_by_http_response',
    };
  });
  const restartChecks = snapshots.map((s) => ({
    doi: s.paper.doi,
    paperId: s.paper.id,
    exactPaperBibliographyJobPreserved: true,
    noAdditionalHttpCalls: true,
    historyFieldsPreserved: {
      title: s.bibliography.title,
      publicationDates: s.bibliography.publicationDates,
      authors: s.bibliography.authors,
      firstAffiliationId: s.bibliography.firstAffiliationId,
    },
  }));
  const report: any = {
    schemaVersion: 1,
    kind: 'B04-system-lookup-audited-metadata',
    generatedBy: relative + '/run-system-lookup-check.mjs',
    runnerSha256: hash(readFileSync(join(out, 'run-system-lookup-check.mjs'))),
    auditWrapperSha256: hash(readFileSync(join(out, 'audit-transport.mjs'))),
    sourceFingerprint: source,
    authorizationRef: relative + '/user-authorization.json',
    authorizationSha256: hash(
      readFileSync(join(out, 'user-authorization.json')),
    ),
    mock: false,
    status: 'passed',
    startedAt: '2026-11-03T00:00:01.000Z',
    finishedAt: '2026-11-03T00:00:01.020Z',
    elapsedMs: 20,
    scope: {
      metadataOnly: true,
      noPdf: true,
      noUnpaywall: true,
      noModel: true,
      defaultProductSystemLookup: true,
      noResolve4OrResolve6Precondition: true,
      firstFailureStops: true,
      noAutomaticRetry: true,
      allOriginalAddressPinTlsRedirectProtections: true,
    },
    budget: {
      maxHttpAttempts: 8,
      maxReceivedBodyBytes: 8388608,
      maxWallMs: 60000,
    },
    http: {
      transportAttempts: 4,
      httpResponses: 4,
      requestCountConfirmedByResponse: 4,
      receivedBodyBytes: bytes,
      records,
    },
    cases,
    restartChecks,
    persistenceIntegrityPassed: true,
    stoppedBeforeRemainingDois: false,
    errors: [],
  };
  write('metadata-snapshots.json', snapshots);
  write('report.json', report);
  return {
    root,
    out,
    relative,
    source,
    report,
    authorization,
    snapshots,
    receipt,
    reportPath: join(out, 'report.json'),
    save: () => {
      write('user-authorization.json', authorization);
      report.authorizationSha256 = hash(
        readFileSync(join(out, 'user-authorization.json')),
      );
      write('metadata-snapshots.json', snapshots);
      write('report.json', report);
    },
    replaceBody: (index: number, payload: unknown) => {
      const r = report.http.records[index],
        old = r.receivedBodyBytes,
        body = Buffer.from(JSON.stringify(payload));
      writeFileSync(join(out, r.bodyFile), body);
      r.receivedBodyBytes = body.length;
      r.sha256 = hash(body);
      report.http.receivedBodyBytes += body.length - old;
      write('report.json', report);
    },
    dispose: () => rmSync(root, { recursive: true, force: true }),
  };
}
