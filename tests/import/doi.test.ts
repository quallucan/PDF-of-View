import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  normalizeDoi,
  doiResolverUrl,
} from '../../services/host/src/import/doi.js';
import {
  crossrefMetadata,
  fetchCrossref,
  registrationAgency,
} from '../../services/host/src/import/providers/crossref.js';
import {
  dataciteMetadata,
  fetchDataCite,
} from '../../services/host/src/import/providers/datacite.js';
import {
  unpaywallLocations,
  fetchUnpaywallLocations,
} from '../../services/host/src/import/providers/unpaywall.js';
const fixtures = JSON.parse(
  readFileSync(
    new URL('../fixtures/import/metadata.json', import.meta.url),
    'utf8',
  ),
);
describe('B04 DOI identity and provider boundaries', () => {
  it.each([
    ['10.5555/POV.001', '10.5555/pov.001'],
    [' DOI: 10.5555/POV.001 ', '10.5555/pov.001'],
    ['https://doi.org/10.5555%2FPOV.001', '10.5555/pov.001'],
    ['http://dx.doi.org/10.5555/POV%2FCHAPTER', '10.5555/pov/chapter'],
    ['10.5555/a?b#c', '10.5555/a?b#c'],
    ['https://doi.org/10.5555/a%3Fb%23c', '10.5555/a?b#c'],
    ['https://doi.org/10.5555/a%252Fb', '10.5555/a%2fb'],
    ['10.5555/数据', '10.5555/数据'],
  ])('normalizes once without changing DOI identity: %s', (input, expected) =>
    expect(normalizeDoi(input)).toBe(expected),
  );
  it.each([
    '',
    null,
    42,
    '10.12/x',
    '10.5555/',
    '10.5555/a b',
    '10.5555/a\n',
    'https://evil.example.org/10.5555/x',
    'https://user:secret@doi.org/10.5555/x',
    'https://doi.org:8443/10.5555/x',
    'https://doi.org/10.5555/x?token=secret',
    'https://doi.org/10.5555/x#y',
    'https://doi.org/10.5555/%zz',
    'https://doi.org/10.5555/a/../b',
  ])('rejects ambiguous/control/non-DOI input %j', (input) =>
    expect(() => normalizeDoi(input)).toThrow(),
  );
  it('escapes the whole DOI for API routes and resolver URLs', async () => {
    const doi = '10.5555/a?b#c';
    expect(doiResolverUrl(doi)).toBe('https://doi.org/10.5555/a%3Fb%23c');
    const client = {
      json: vi.fn(async () => ({
        ...fixtures.crossref,
        message: { ...fixtures.crossref.message, DOI: doi },
      })),
    };
    await fetchCrossref(doi, client);
    expect(client.json).toHaveBeenCalledWith(
      'https://api.crossref.org/works/10.5555%2Fa%3Fb%23c',
    );
  });
  it('routes registration agencies without treating an unsupported agency as invalid DOI', async () => {
    const client = {
      json: vi.fn(async () => ({
        message: { DOI: '10.5555/pov.001', agency: { id: 'medra' } },
      })),
    };
    expect(await registrationAgency('10.5555/pov.001', client)).toBe('medra');
    expect(client.json).toHaveBeenCalledWith(
      'https://api.crossref.org/works/10.5555%2Fpov.001/agency',
    );
  });
  it('keeps ordered Crossref names/affiliations and only actual publication dates', () => {
    const m = crossrefMetadata('10.5555/pov.001', fixtures.crossref);
    expect(m.title).toBe('Owned synthetic article');
    expect(m.authors.map((a) => a.name)).toEqual(['甲 Author', '乙 Author']);
    expect(m.authors[0]!.affiliations).toEqual(['Unit B']);
    expect(m.publicationDates).toEqual([
      { value: '2024', precision: 'year', kind: 'online' },
      { value: '2025-02-03', precision: 'day', kind: 'issue' },
    ]);
    expect(m.labels).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          dimension: 'articleForm',
          value: 'journal-article',
        }),
        expect.objectContaining({
          dimension: 'publicationVenue',
          value: 'Synthetic Journal',
        }),
      ]),
    );
    expect(m.locations[0]).toMatchObject({
      license: 'https://creativecommons.org/licenses/by/4.0/',
      manuscript: 'published',
    });
  });
  it('keeps DataCite organizational authors and precision without inventing months', async () => {
    const m = dataciteMetadata('10.12345/pov-data', fixtures.datacite);
    expect(m.authors[0]!.name).toBe('Fixture Group');
    expect(m.publicationDates).toContainEqual({
      value: '2023',
      precision: 'year',
      kind: 'other',
    });
    expect(m.publicationDates).toContainEqual({
      value: '2024-06',
      precision: 'month',
      kind: 'other',
    });
    const client = { json: vi.fn(async () => fixtures.datacite) };
    expect(await fetchDataCite(m.doi, client)).toEqual(m);
    expect(client.json).toHaveBeenCalledWith(
      'https://api.datacite.org/dois/10.12345%2Fpov-data',
    );
  });
  it.each(['crossref', 'datacite', 'unpaywall'])(
    'rejects metadata for a different paper from %s',
    (provider) => {
      if (provider === 'crossref')
        expect(() =>
          crossrefMetadata('10.5555/wrong', fixtures.crossref),
        ).toThrow('METADATA_DOI_MISMATCH');
      else if (provider === 'datacite')
        expect(() =>
          dataciteMetadata('10.5555/wrong', fixtures.datacite),
        ).toThrow('METADATA_DOI_MISMATCH');
      else
        expect(() =>
          unpaywallLocations('10.5555/wrong', fixtures.unpaywall),
        ).toThrow('METADATA_DOI_MISMATCH');
    },
  );
  it('does not promote a paywall/landing link or unknown license to an open PDF', () => {
    const body = structuredClone(fixtures.crossref);
    delete body.message.license;
    expect(crossrefMetadata('10.5555/pov.001', body).locations).toEqual([]);
    const closed = {
      doi: '10.5555/pov.001',
      is_oa: false,
      best_oa_location: null,
    };
    expect(unpaywallLocations(closed.doi, closed)).toEqual([]);
    expect(
      unpaywallLocations('10.5555/pov.001', {
        ...fixtures.unpaywall,
        best_oa_location: {
          url_for_landing_page: 'https://papers.example.org/page',
          license: 'cc-by',
        },
      }),
    ).toEqual([]);
  });
  it.each([undefined, '', 'YOUR_EMAIL', 'someone@example.com'])(
    'requires explicit real contact configuration before any Unpaywall request (%s)',
    async (email) => {
      const client = { json: vi.fn(async () => fixtures.unpaywall) };
      await expect(
        fetchUnpaywallLocations('10.5555/pov.001', email, client),
      ).rejects.toThrow('CONTACT_CONFIGURATION_REQUIRED');
      expect(client.json).not.toHaveBeenCalled();
    },
  );
  it('uses only explicit contact for simulated Unpaywall calls and binds returned DOI/version', async () => {
    const client = { json: vi.fn(async () => fixtures.unpaywall) };
    const locations = await fetchUnpaywallLocations(
      '10.5555/pov.001',
      'test-fixture@research.invalid.edu',
      client,
    );
    expect(locations).toHaveLength(1);
    expect(locations[0]).toMatchObject({
      provider: 'unpaywall',
      manuscript: 'published',
    });
    expect(client.json).toHaveBeenCalledWith(
      'https://api.unpaywall.org/v2/10.5555%2Fpov.001?email=test-fixture%40research.invalid.edu',
    );
  });
  it('rejects malformed publication dates and author types rather than fabricating metadata', () => {
    const bad = structuredClone(fixtures.crossref);
    bad.message['published-online'] = { 'date-parts': [[2024, 99, 32]] };
    expect(() => crossrefMetadata('10.5555/pov.001', bad)).toThrow(
      'INVALID_PROVIDER_RESPONSE',
    );
    const wrong = structuredClone(fixtures.crossref);
    wrong.message.author = 'not authors';
    expect(() => crossrefMetadata('10.5555/pov.001', wrong)).toThrow(
      'INVALID_PROVIDER_RESPONSE',
    );
  });
});
