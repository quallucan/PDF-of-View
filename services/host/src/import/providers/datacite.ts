import { normalizeDoi } from '../doi.js';
import { importFailure } from '../errors.js';
import {
  array,
  object,
  text,
  boundDoi,
  literalDate,
  publicLicense,
  locationUrl,
} from './common.js';
import type { JsonClient, MetadataCandidate } from './types.js';
const endpoint = (doi: string) =>
  'https://api.datacite.org/dois/' + encodeURIComponent(normalizeDoi(doi));
export function dataciteMetadata(
  doi: string,
  body: unknown,
): MetadataCandidate {
  const data = object(object(body).data),
    a = object(data.attributes),
    id = boundDoi(doi, a.doi);
  if (data.id !== undefined) boundDoi(doi, data.id);
  const titles = array(a.titles, 100),
    title = titles.length ? text(object(titles[0]).title) : null;
  const authors = array(a.creators).map((raw) => {
    const author = object(raw),
      name =
        text(author.name, 1000) ||
        [text(author.givenName, 1000), text(author.familyName, 1000)]
          .filter(Boolean)
          .join(' ');
    if (!name) return importFailure('INVALID_PROVIDER_RESPONSE');
    return {
      name,
      affiliations: array(author.affiliation, 1000)
        .map((x) =>
          typeof x === 'string' ? text(x, 4000) : text(object(x).name, 4000),
        )
        .filter((x): x is string => x !== null),
    };
  });
  const dates: MetadataCandidate['publicationDates'] = [];
  // DataCite resource publication/issuance does not establish a journal issue,
  // online event or preprint event. Retain precision with an unknown event kind;
  // Submitted/Updated are not publication dates and are never promoted here.
  if (a.publicationYear !== null && a.publicationYear !== undefined)
    dates.push(literalDate(String(a.publicationYear), 'other'));
  for (const raw of array(a.dates, 100)) {
    const date = object(raw);
    if (date.dateType === 'Issued' || date.dateType === 'Published')
      dates.push(literalDate(date.date, 'other'));
  }
  const labels: MetadataCandidate['labels'] = [],
    types = a.types === undefined ? {} : object(a.types);
  for (const field of ['resourceType', 'resourceTypeGeneral'] as const) {
    const value = text(types[field], 1000);
    if (value)
      labels.push({
        dimension: 'articleForm',
        value,
        source: `datacite.types.${field}`,
      });
  }
  const publisher =
    typeof a.publisher === 'string'
      ? text(a.publisher, 1000)
      : a.publisher
        ? text(object(a.publisher).name, 1000)
        : null;
  if (publisher)
    labels.push({
      dimension: 'publicationVenue',
      value: publisher,
      source: 'datacite',
    });
  for (const raw of array(a.subjects, 1000)) {
    const value = text(object(raw).subject, 1000);
    if (value) labels.push({ dimension: 'subject', value, source: 'datacite' });
  }
  const license =
      array(a.rightsList, 100)
        .map((x) => publicLicense(object(x).rightsUri))
        .find(Boolean) ?? null,
    locations: MetadataCandidate['locations'] = [];
  if (license)
    for (const raw of array(a.contentUrl, 100)) {
      const url = locationUrl(raw);
      if (url)
        locations.push({
          url,
          license,
          manuscript: 'unknown',
          provider: 'datacite',
        });
    }
  return {
    doi: id,
    provider: 'datacite',
    title,
    authors,
    publicationDates: dates,
    labels,
    locations,
    sourceUrl: endpoint(id),
  };
}
export async function fetchDataCite(
  doi: string,
  client: JsonClient,
): Promise<MetadataCandidate> {
  return dataciteMetadata(doi, await client.json(endpoint(doi)));
}
