import { normalizeDoi } from '../doi.js';
import { importFailure } from '../errors.js';
import {
  array,
  object,
  text,
  boundDoi,
  locationUrl,
  manuscript,
} from './common.js';
import type { JsonClient, FulltextLocation } from './types.js';
export function unpaywallLocations(
  doi: string,
  body: unknown,
): FulltextLocation[] {
  const root = object(body);
  boundDoi(doi, root.doi);
  if (typeof root.is_oa !== 'boolean')
    return importFailure('INVALID_PROVIDER_RESPONSE');
  if (!root.is_oa) return [];
  const raw = [
      ...(root.best_oa_location ? [root.best_oa_location] : []),
      ...array(root.oa_locations, 100),
    ],
    out: FulltextLocation[] = [],
    seen = new Set<string>();
  for (const item of raw) {
    const location = object(item),
      url = locationUrl(location.url_for_pdf);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    out.push({
      url,
      license: text(location.license, 2000),
      manuscript: manuscript(location.version),
      provider: 'unpaywall',
    });
  }
  return out;
}
export async function fetchUnpaywallLocations(
  doi: string,
  email: string | undefined,
  client: JsonClient,
): Promise<FulltextLocation[]> {
  if (
    typeof email !== 'string' ||
    email.length > 254 ||
    !/^[A-Za-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(
      email,
    ) ||
    /(?:@|\.)(?:example\.(?:com|org|net)|invalid|test|localhost)$/i.test(
      email,
    ) ||
    email === 'YOUR_EMAIL'
  )
    return importFailure('CONTACT_CONFIGURATION_REQUIRED');
  const normalized = normalizeDoi(doi),
    url =
      'https://api.unpaywall.org/v2/' +
      encodeURIComponent(normalized) +
      '?email=' +
      encodeURIComponent(email);
  return unpaywallLocations(normalized, await client.json(url));
}
