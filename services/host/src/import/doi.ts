import { importFailure } from './errors.js';
export function normalizeDoi(input: unknown): string {
  if (
    typeof input !== 'string' ||
    Buffer.byteLength(input) > 8192 ||
    /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\ufeff]/u.test(input)
  )
    return importFailure('INVALID_DOI');
  let doi = input.trim();
  if (/^https?:\/\//i.test(doi)) {
    let url: URL;
    try {
      url = new URL(doi);
    } catch {
      return importFailure('INVALID_DOI');
    }
    if (
      !['doi.org', 'dx.doi.org'].includes(url.hostname.toLowerCase()) ||
      url.username ||
      url.password ||
      url.port ||
      url.search ||
      url.hash
    )
      return importFailure('INVALID_DOI_URL');
    // Read the original escaped path; URL.pathname would normalize dot segments.
    const path = /^https?:\/\/[^/?#]+(\/[^?#]*)$/i.exec(doi)?.[1];
    if (!path) return importFailure('INVALID_DOI_URL');
    try {
      doi = decodeURIComponent(path.slice(1));
    } catch {
      return importFailure('INVALID_DOI_ENCODING');
    }
  } else doi = doi.replace(/^doi:\s*/i, '');
  // Lowercasing can introduce new composable sequences (e.g. J + caron).
  // Keep the derived key NFC/idempotent; final validation still follows.
  doi = doi.normalize('NFC').toLowerCase().normalize('NFC');
  if (
    Buffer.byteLength(doi) > 2048 ||
    !/^10\.[0-9]{4,9}\/\S+$/u.test(doi) ||
    /[\u0000-\u0020\u007f-\u009f\u200b-\u200f\u202a-\u202e\ufeff]/u.test(doi) ||
    doi
      .split('/')
      .slice(1)
      .some((x) => x === '.' || x === '..')
  )
    return importFailure('INVALID_DOI');
  return doi;
}
// A comparison only: preserve human/raw spellings and do not equate unknowns.
// This module is pure host code; storage lookup does not perform DNS/HTTP.
export function sameDoi(left: unknown, right: unknown): boolean {
  try {
    return normalizeDoi(left) === normalizeDoi(right);
  } catch {
    return false;
  }
}
export function doiResolverUrl(doi: string): string {
  return (
    'https://doi.org/' +
    normalizeDoi(doi).split('/').map(encodeURIComponent).join('/')
  );
}
