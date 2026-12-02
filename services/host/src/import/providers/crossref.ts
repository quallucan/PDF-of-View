import { normalizeDoi } from '../doi.js';
import { importFailure } from '../errors.js';
import {
  array,
  object,
  text,
  boundDoi,
  partDate,
  publicLicense,
  locationUrl,
  manuscript,
} from './common.js';
import type { JsonClient, MetadataCandidate } from './types.js';
const endpoint = (doi: string) =>
  'https://api.crossref.org/works/' + encodeURIComponent(normalizeDoi(doi));
export async function registrationAgency(
  doi: string,
  client: JsonClient,
): Promise<string> {
  const message = object(
    object(await client.json(endpoint(doi) + '/agency')).message,
  );
  boundDoi(doi, message.DOI);
  const agency = text(object(message.agency).id, 64);
  if (!agency || !/^[a-z][a-z0-9-]*$/.test(agency))
    return importFailure('INVALID_PROVIDER_RESPONSE');
  return agency;
}
export function crossrefMetadata(
  doi: string,
  body: unknown,
): MetadataCandidate {
  const message = object(object(body).message),
    id = boundDoi(doi, message.DOI),
    titles = array(message.title, 20),
    title = titles.length ? text(titles[0]) : null;
  const authors = array(message.author).map((raw) => {
    const a = object(raw),
      given = text(a.given, 1000),
      family = text(a.family, 1000),
      name = [given, family].filter(Boolean).join(' ') || text(a.name, 1000);
    if (!name) return importFailure('INVALID_PROVIDER_RESPONSE');
    return {
      name,
      affiliations: array(a.affiliation, 1000)
        .map((x) => text(object(x).name, 4000))
        .filter((x): x is string => x !== null),
    };
  });
  const dates = [
    ...partDate(message['published-online'], 'online'),
    ...partDate(message['published-print'], 'issue'),
    ...partDate(message.posted, 'preprint'),
  ];
  if (!dates.length) dates.push(...partDate(message.issued, 'issue'));
  const labels: MetadataCandidate['labels'] = [];
  const kind = text(message.type, 1000);
  if (kind)
    labels.push({ dimension: 'articleForm', value: kind, source: 'crossref' });
  for (const value of array(message['container-title'], 100)) {
    const label = text(value, 1000);
    if (label)
      labels.push({
        dimension: 'publicationVenue',
        value: label,
        source: 'crossref',
      });
  }
  for (const value of array(message.subject, 1000)) {
    const label = text(value, 1000);
    if (label)
      labels.push({ dimension: 'subject', value: label, source: 'crossref' });
  }
  const license =
    array(message.license, 100)
      .map((x) => publicLicense(object(x).URL))
      .find(Boolean) ?? null;
  const locations: MetadataCandidate['locations'] = [];
  if (license)
    for (const raw of array(message.link, 100)) {
      const link = object(raw),
        url = locationUrl(link.URL);
      if (url && link['content-type'] === 'application/pdf')
        locations.push({
          url,
          license,
          manuscript: manuscript(link['content-version']),
          provider: 'crossref',
        });
    }
  return {
    doi: id,
    provider: 'crossref',
    title,
    authors,
    publicationDates: dates,
    labels,
    locations,
    sourceUrl: endpoint(id),
  };
}
export async function fetchCrossref(
  doi: string,
  client: JsonClient,
): Promise<MetadataCandidate> {
  return crossrefMetadata(doi, await client.json(endpoint(doi)));
}
