import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateLiveDoiReport } from '../../tools/verify-b04.mjs';
const source = 'a'.repeat(64);
function fixture() {
  const authorization = {
    schemaVersion: 1,
    source: 'explicit_user_instruction',
    publicMetadata: true,
    publicFulltext: false,
    dois: ['10.1234/one', '10.5678/two'],
    maxRequests: 12,
    maxReceivedBytes: 8 * 1024 * 1024,
  };
  const report = {
    schemaVersion: 1,
    roundId: 'B04',
    generatedBy: 'tools/b04-public-check.mjs',
    mock: false,
    status: 'passed',
    sourceFingerprint: source,
    authorizationSha256: 'b'.repeat(64),
    cases: authorization.dois.map((doi, i) => ({
      doi,
      provider: i ? 'datacite' : 'crossref',
      metadataStatus: 'fetched',
      metadataPersisted: true,
      reopenedWithoutNetwork: true,
      paperId: i
        ? '22222222-2222-4222-8222-222222222222'
        : '11111111-1111-4111-8111-111111111111',
      fulltextStatus: 'not_requested',
      errors: [],
    })),
    network: {
      requests: 2,
      receivedBytes: 200,
      records: [
        {
          origin: 'https://api.crossref.org',
          status: 200,
          receivedBytes: 100,
          sha256: 'c'.repeat(64),
        },
        {
          origin: 'https://api.datacite.org',
          status: 200,
          receivedBytes: 100,
          sha256: 'd'.repeat(64),
        },
      ],
    },
    errors: [],
  };
  return { authorization, report };
}
describe('B04 live evidence admission (synthetic validation only; no live proof)', () => {
  it('admits correctly bounded current-source evidence', () => {
    const f = fixture();
    expect(
      validateLiveDoiReport(f.report, f.authorization, source).acceptanceScope,
    ).toBe('b04_development_public_doi');
  });
  it('rejects missing or explicitly mock evidence', () => {
    expect(() => validateLiveDoiReport(null, null, source)).toThrow(
      'LIVE_DOI_EVIDENCE_REQUIRED',
    );
    const f = fixture();
    f.report.mock = true;
    expect(() =>
      validateLiveDoiReport(f.report, f.authorization, source),
    ).toThrow('INVALID_LIVE_DOI_EVIDENCE');
  });
  it('rejects stale code fingerprints', () => {
    const f = fixture();
    expect(() =>
      validateLiveDoiReport(f.report, f.authorization, '0'.repeat(64)),
    ).toThrow('LIVE_DOI_SOURCE_MISMATCH');
  });
  it('rejects unapproved DOI sets and missing user authorization', () => {
    const f = fixture();
    f.authorization.source = 'not_authorized';
    expect(() =>
      validateLiveDoiReport(f.report, f.authorization, source),
    ).toThrow('LIVE_DOI_AUTHORIZATION_REQUIRED');
    f.authorization.source = 'explicit_user_instruction';
    f.authorization.dois = ['10.1234/other'];
    expect(() =>
      validateLiveDoiReport(f.report, f.authorization, source),
    ).toThrow('LIVE_DOI_AUTHORIZATION_MISMATCH');
  });
  it('requires both provider evidence and actual offline reopen preservation', () => {
    const f = fixture();
    f.report.cases[1]!.provider = 'crossref';
    expect(() =>
      validateLiveDoiReport(f.report, f.authorization, source),
    ).toThrow('LIVE_DOI_CASES_REQUIRED');
    f.report.cases[1]!.provider = 'datacite';
    f.report.cases[1]!.reopenedWithoutNetwork = false;
    expect(() =>
      validateLiveDoiReport(f.report, f.authorization, source),
    ).toThrow('LIVE_DOI_CASES_REQUIRED');
  });
  it('rejects request/byte budget overrun or unverifiable receipt counts', () => {
    const f = fixture();
    f.authorization.maxRequests = 1;
    expect(() =>
      validateLiveDoiReport(f.report, f.authorization, source),
    ).toThrow('LIVE_DOI_BUDGET_EXCEEDED');
    f.authorization.maxRequests = 12;
    f.report.network.receivedBytes = 201;
    expect(() =>
      validateLiveDoiReport(f.report, f.authorization, source),
    ).toThrow('INVALID_LIVE_DOI_NETWORK_RECORD');
  });
  it('never treats failed/partial/error reports as successful evidence', () => {
    const f = fixture();
    f.report.status = 'partial';
    expect(() =>
      validateLiveDoiReport(f.report, f.authorization, source),
    ).toThrow('INVALID_LIVE_DOI_EVIDENCE');
  });
  it('does not run public checks without explicit scope and does not leak contact configuration', () => {
    const folder = mkdtempSync(join(tmpdir(), 'pov-b04-admission-')),
      config = join(folder, 'private.json'),
      output = join(folder, 'must-not-exist');
    writeFileSync(
      config,
      JSON.stringify({
        authorized: false,
        unpaywallEmail: 'synthetic-contact@private.example',
      }),
    );
    try {
      const r = spawnSync(
        process.execPath,
        [
          fileURLToPath(
            new URL('../../tools/b04-public-check.mjs', import.meta.url),
          ),
          '--config',
          config,
          '--output',
          output,
        ],
        {
          encoding: 'utf8',
          shell: false,
          timeout: 10000,
          killSignal: 'SIGKILL',
        },
      );
      expect(r.status).toBe(2);
      expect(JSON.parse(r.stdout).code).toBe('LIVE_DOI_AUTHORIZATION_REQUIRED');
      expect(r.stdout + r.stderr).not.toContain(
        'synthetic-contact@private.example',
      );
      expect(existsSync(output)).toBe(false);
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });
});
