import { beforeEach, afterEach, describe, it, expect } from 'vitest';
import { writeFileSync, unlinkSync, readFileSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyAuditedDoiEvidence } from '../../tools/b04-evidence.mjs';
import { evidenceFixture } from './evidence-fixtures.js';
let f: Awaited<ReturnType<typeof evidenceFixture>>;
beforeEach(async () => {
  f = await evidenceFixture();
});
afterEach(() => {
  f?.dispose();
});
const verify = () => verifyAuditedDoiEvidence(f.root, f.reportPath, f.source);
describe('B04 H01 audited evidence contract (synthetic, never live proof)', () => {
  it('includes every R1/H01 source and both new suites in formal round input mappings', () => {
    const config = JSON.parse(
      readFileSync(
        fileURLToPath(
          new URL('../../tools/harness/rounds.json', import.meta.url),
        ),
        'utf8',
      ),
    );
    const additions = [
      'tools/b04-evidence.mjs',
      'tests/import/evidence-fixtures.ts',
      'tests/import/evidence.test.ts',
      'tests/import/r1-regressions.test.ts',
    ];
    for (const id of ['B01', 'B02', 'B03', 'B04'])
      expect(config.rounds[id].sourceFiles).toEqual(
        expect.arrayContaining(additions),
      );
    expect(config.rounds.B04.testFiles).toEqual(
      expect.arrayContaining([
        'tests/import/evidence.test.ts',
        'tests/import/r1-regressions.test.ts',
      ]),
    );
  });
  it('does not admit an unsupported journal-issue claim for generic DataCite publication metadata', () => {
    f.snapshots[1].bibliography.publicationDates[0].kind = 'issue';
    f.save();
    expect(verify).toThrow('LIVE_DOI_METADATA_MISMATCH');
  });
  it('accepts true artifact-native source and authorization with complete hash-bound bodies and restart data', () => {
    expect(verify()).toMatchObject({
      acceptanceScope: 'b04_development_public_doi',
      reportKind: 'B04-system-lookup-audited-metadata',
      cases: 2,
      sourceFingerprint: f.source,
    });
  });
  it('does not pretend an artifact producer is the old batch helper', () => {
    f.report.generatedBy = 'tools/b04-public-check.mjs';
    f.save();
    expect(verify).toThrow('LIVE_DOI_PRODUCER_MISMATCH');
  });
  it('rejects stale source before considering evidence reusable', () => {
    expect(() =>
      verifyAuditedDoiEvidence(f.root, f.reportPath, '0'.repeat(64)),
    ).toThrow('LIVE_DOI_SOURCE_MISMATCH');
  });
  it('requires the exact same build receipt before and after execution', () => {
    const r = structuredClone(f.receipt);
    r.files['services/host/dist/import/download.js'] = '0'.repeat(64);
    writeFileSync(
      join(f.out, 'post-live-build-receipt.json'),
      JSON.stringify(r),
    );
    expect(verify).toThrow('LIVE_DOI_BUILD_MISMATCH');
  });
  it.each(['partial', 'failed'])(
    'rejects %s rather than laundering it as success',
    (status) => {
      f.report.status = status;
      f.save();
      expect(verify).toThrow('INVALID_LIVE_DOI_EVIDENCE');
    },
  );
  it('rejects a synthetic/mock marker in submitted evidence', () => {
    f.report.mock = true;
    f.save();
    expect(verify).toThrow('INVALID_LIVE_DOI_EVIDENCE');
  });
  it('requires authorization record not the old fixed authorization filename', () => {
    unlinkSync(join(f.out, 'user-authorization.json'));
    expect(verify).toThrow('LIVE_DOI_AUTHORIZATION_REQUIRED');
  });
  it('rejects authorization byte tampering without changing recorded hash', () => {
    writeFileSync(join(f.out, 'user-authorization.json'), '{}');
    expect(verify).toThrow('LIVE_DOI_AUTHORIZATION_MISMATCH');
  });
  it('rejects unauthorized DOI changes even with a recomputed authorization hash', () => {
    f.authorization.dois[0] = '10.5555/other';
    f.save();
    expect(verify).toThrow('LIVE_DOI_AUTHORIZATION_MISMATCH');
  });
  it('rejects absent consent source and any fulltext or model scope', () => {
    f.authorization.source = 'not_authorized';
    f.save();
    expect(verify).toThrow('LIVE_DOI_AUTHORIZATION_REQUIRED');
    f.authorization.source = 'explicit_current_user_instruction';
    f.authorization.publicFulltext = true;
    f.save();
    expect(verify).toThrow('LIVE_DOI_AUTHORIZATION_MISMATCH');
  });
  it.each(['requests', 'bytes', 'time'])(
    'enforces authorized %s budget',
    (which) => {
      if (which === 'requests') f.authorization.budget.maxHttpRequests = 3;
      else if (which === 'bytes')
        f.authorization.budget.maxReceivedBodyBytes = 1;
      else f.authorization.budget.maxWallMs = 1;
      f.save();
      expect(verify).toThrow('LIVE_DOI_BUDGET_EXCEEDED');
      if (which === 'time') {
        // Elapsed rounding/timestamp tolerance must not enlarge authorized time.
        f.authorization.budget.maxWallMs = 20;
        f.report.budget.maxWallMs = 20;
        f.report.finishedAt = '2026-11-03T00:00:01.021Z';
        f.save();
        expect(verify).toThrow('LIVE_DOI_BUDGET_EXCEEDED');
      }
    },
  );
  it('rejects request counts that do not match actual receipt rows', () => {
    f.report.http.transportAttempts = 3;
    f.save();
    expect(verify).toThrow('INVALID_LIVE_DOI_NETWORK_RECORD');
  });
  it('rejects zero HTTP as real evidence', () => {
    f.report.http.transportAttempts = 0;
    f.report.http.records = [];
    f.save();
    expect(verify).toThrow('INVALID_LIVE_DOI_NETWORK_RECORD');
  });
  it('rejects a missing raw response body', () => {
    unlinkSync(join(f.out, f.report.http.records[1].bodyFile));
    expect(verify).toThrow('LIVE_DOI_BODY_REQUIRED');
  });
  it('rejects changed bytes while the recorded digest is old', () => {
    writeFileSync(join(f.out, f.report.http.records[1].bodyFile), 'tampered');
    expect(verify).toThrow('LIVE_DOI_BODY_MISMATCH');
  });
  it('rejects body length inconsistencies', () => {
    f.report.http.records[1].receivedBodyBytes++;
    f.report.http.receivedBodyBytes++;
    f.save();
    expect(verify).toThrow('LIVE_DOI_BODY_MISMATCH');
  });
  it('rejects path traversal in response references', () => {
    f.report.http.records[1].bodyFile = '../outside.bin';
    f.save();
    expect(verify).toThrow('UNSAFE_LIVE_DOI_EVIDENCE_PATH');
  });
  it('rejects directory symlinks/junctions rather than escaping the evidence folder', () => {
    const target = join(f.root, 'other');
    symlinkSync(f.out, target, 'junction');
    expect(() =>
      verifyAuditedDoiEvidence(f.root, join(target, 'report.json'), f.source),
    ).toThrow('UNSAFE_LIVE_DOI_EVIDENCE_PATH');
  });
  it('rejects modified producer bytes', () => {
    writeFileSync(join(f.out, 'run-system-lookup-check.mjs'), '// changed\n');
    expect(verify).toThrow('LIVE_DOI_PRODUCER_MISMATCH');
  });
  it('rejects changed audit-wrapper bytes', () => {
    writeFileSync(join(f.out, 'audit-transport.mjs'), '// changed\n');
    expect(verify).toThrow('LIVE_DOI_PRODUCER_MISMATCH');
  });
  it('requires successful observed status, not hidden server errors', () => {
    f.report.http.records[1].status = 403;
    f.save();
    expect(verify).toThrow('INVALID_LIVE_DOI_NETWORK_RECORD');
  });
  it('rejects incomplete successful JSON bodies', () => {
    f.report.http.records[1].bodyComplete = false;
    f.save();
    expect(verify).toThrow('LIVE_DOI_BODY_MISMATCH');
  });
  it('rejects nonpublic recorded connection addresses', () => {
    f.report.http.records[0].validatedConnectionAddress.address = '198.18.0.1';
    f.save();
    expect(verify).toThrow('INVALID_LIVE_DOI_NETWORK_RECORD');
  });
  it('checks agency and DOI identity inside raw bytes, not only report booleans', () => {
    const body = JSON.parse(
      readFileSync(join(f.out, f.report.http.records[0].bodyFile), 'utf8'),
    );
    body.message.agency.id = 'datacite';
    f.replaceBody(0, body);
    expect(verify).toThrow('LIVE_DOI_IDENTITY_MISMATCH');
  });
  it('rejects a metadata DOI mismatch after an attacker updates its body hash and length', () => {
    const body = JSON.parse(
      readFileSync(join(f.out, f.report.http.records[3].bodyFile), 'utf8'),
    );
    body.data.attributes.doi = '10.12345/wrong';
    f.replaceBody(3, body);
    expect(verify).toThrow('LIVE_DOI_IDENTITY_MISMATCH');
  });
  it('binds provider ownership and both required registries', () => {
    f.report.cases[1].provider = 'crossref';
    f.save();
    expect(verify).toThrow('LIVE_DOI_CASES_REQUIRED');
  });
  it('rejects unavailable or failed metadata hidden behind passed report status', () => {
    f.report.cases[0].metadataStatus = 'unavailable';
    f.save();
    expect(verify).toThrow('LIVE_DOI_CASES_REQUIRED');
  });
  it('rejects restart flags and history-field loss', () => {
    f.report.restartChecks[1].noAdditionalHttpCalls = false;
    f.save();
    expect(verify).toThrow('LIVE_DOI_RESTART_MISMATCH');
  });
  it('compares saved snapshots to the declared metadata and ownership', () => {
    f.snapshots[1].bibliography.title = 'changed after capture';
    f.save();
    expect(verify).toThrow('LIVE_DOI_RESTART_MISMATCH');
  });
  it('rejects a saved paper DOI that is different from the authorized identity', () => {
    f.snapshots[1].paper.doi = '10.12345/wrong';
    f.save();
    expect(verify).toThrow('LIVE_DOI_IDENTITY_MISMATCH');
  });
  it('binds actual response origins to the provider, not merely DOI-shaped JSON', () => {
    f.report.http.records[3].origin = 'https://unrelated.example.org';
    f.save();
    expect(verify).toThrow('LIVE_DOI_IDENTITY_MISMATCH');
  });
  it('binds requested provider paths to the authorized DOI', () => {
    f.report.http.records[3].pathWithoutQuery = '/dois/10.12345%2Fother';
    f.save();
    expect(verify).toThrow('LIVE_DOI_IDENTITY_MISMATCH');
  });
  it('binds saved field provenance to the actual provider request', () => {
    f.snapshots[1].bibliography.fieldSources.title.url =
      'https://unrelated.example.org/';
    f.save();
    expect(verify).toThrow('LIVE_DOI_IDENTITY_MISMATCH');
  });
  it('will not admit a DataCite snapshot that dropped the parallel raw Preprint field', () => {
    f.snapshots[1].bibliography.rawLabels =
      f.snapshots[1].bibliography.rawLabels.filter(
        (x: any) => x.source !== 'datacite.types.resourceTypeGeneral',
      );
    f.save();
    expect(verify).toThrow('LIVE_DOI_METADATA_MISMATCH');
  });
  it('does not admit Submitted-only dates as publication evidence even when all report arrays agree', () => {
    const raw = JSON.parse(
      readFileSync(join(f.out, f.report.http.records[3].bodyFile), 'utf8'),
    );
    raw.data.attributes.dates.push({
      date: '2021-05-06',
      dateType: 'Submitted',
    });
    f.replaceBody(3, raw);
    f.snapshots[1].bibliography.publicationDates.push({
      value: '2021-05-06',
      precision: 'day',
      kind: 'issue',
    });
    f.save();
    expect(verify).toThrow('LIVE_DOI_METADATA_MISMATCH');
  });
  it('checks the saved Job state as well as report-level restart assertions', () => {
    f.snapshots[1].job.status = 'completed';
    f.save();
    expect(verify).toThrow('LIVE_DOI_RESTART_MISMATCH');
  });
  it('rejects different actual compiler inputs even when a source fingerprint string matches', () => {
    const current = structuredClone(f.receipt);
    current.compilerInputs['node_modules/typescript/lib/typescript.js'] =
      '0'.repeat(64);
    expect(() =>
      verifyAuditedDoiEvidence(f.root, f.reportPath, f.source, current),
    ).toThrow('LIVE_DOI_BUILD_MISMATCH');
  });
  it('binds a positive shape check to the supplied complete current receipt', () => {
    expect(
      verifyAuditedDoiEvidence(f.root, f.reportPath, f.source, f.receipt).cases,
    ).toBe(2);
  });
  it('requires unchanged default-resolver/TLS/address/redirect protections', () => {
    f.report.scope.allOriginalAddressPinTlsRedirectProtections = false;
    f.save();
    expect(verify).toThrow('INVALID_LIVE_DOI_EVIDENCE');
  });
  it('rejects an authorization record captured only after the claimed execution', () => {
    f.authorization.capturedAtUtc = '2026-11-04T00:00:00.000Z';
    f.save();
    expect(verify).toThrow('LIVE_DOI_AUTHORIZATION_MISMATCH');
  });
});
