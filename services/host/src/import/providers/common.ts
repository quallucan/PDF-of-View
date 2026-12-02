import { normalizeDoi } from '../doi.js';
import { importFailure } from '../errors.js';
import type { PublicationDate, FulltextLocation } from './types.js';
export function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    return importFailure('INVALID_PROVIDER_RESPONSE');
  return value as Record<string, unknown>;
}
export function array(value: unknown, max = 10000): unknown[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value) || value.length > max)
    return importFailure('INVALID_PROVIDER_RESPONSE');
  return value;
}
export function text(value: unknown, max = 20000): string | null {
  if (value === null || value === undefined) return null;
  if (
    typeof value !== 'string' ||
    value.length > max ||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)
  )
    return importFailure('INVALID_PROVIDER_RESPONSE');
  return value.trim() || null;
}
export function boundDoi(expected: string, value: unknown): string {
  if (typeof value !== 'string')
    return importFailure('INVALID_PROVIDER_RESPONSE');
  let actual: string;
  try {
    actual = normalizeDoi(value);
  } catch {
    return importFailure('INVALID_PROVIDER_RESPONSE');
  }
  if (actual !== normalizeDoi(expected))
    return importFailure('METADATA_DOI_MISMATCH');
  return actual;
}
export function dateValue(
  parts: unknown[],
  kind: PublicationDate['kind'],
): PublicationDate {
  if (
    parts.length < 1 ||
    parts.length > 3 ||
    parts.some((x) => !Number.isInteger(x))
  )
    return importFailure('INVALID_PROVIDER_RESPONSE');
  const [year, month, day] = parts as number[];
  if (
    year! < 1000 ||
    year! > 9999 ||
    (month !== undefined && (month < 1 || month > 12)) ||
    (day !== undefined && (day < 1 || day > 31))
  )
    return importFailure('INVALID_PROVIDER_RESPONSE');
  const value =
    String(year) +
    (month === undefined ? '' : '-' + String(month).padStart(2, '0')) +
    (day === undefined ? '' : '-' + String(day).padStart(2, '0'));
  const complete =
    value +
    (parts.length === 1 ? '-01-01' : parts.length === 2 ? '-01' : '') +
    'T00:00:00.000Z';
  if (
    !Number.isFinite(Date.parse(complete)) ||
    new Date(complete).toISOString() !== complete
  )
    return importFailure('INVALID_PROVIDER_RESPONSE');
  return {
    value,
    precision:
      parts.length === 1 ? 'year' : parts.length === 2 ? 'month' : 'day',
    kind,
  };
}
export function partDate(
  value: unknown,
  kind: PublicationDate['kind'],
): PublicationDate[] {
  if (value === undefined || value === null) return [];
  const raw = object(value)['date-parts'],
    lists = array(raw, 1);
  if (lists.length !== 1) return importFailure('INVALID_PROVIDER_RESPONSE');
  return [dateValue(array(lists[0], 3), kind)];
}
export function literalDate(
  value: unknown,
  kind: PublicationDate['kind'],
): PublicationDate {
  if (typeof value !== 'string' || !/^\d{4}(?:-\d{2})?(?:-\d{2})?$/.test(value))
    return importFailure('INVALID_PROVIDER_RESPONSE');
  return dateValue(value.split('-').map(Number), kind);
}
export function publicLicense(value: unknown): string | null {
  const s = text(value, 2048);
  if (!s) return null;
  try {
    const url = new URL(s);
    if (
      ['http:', 'https:'].includes(url.protocol) &&
      ['creativecommons.org', 'www.creativecommons.org'].includes(
        url.hostname,
      ) &&
      !url.username &&
      !url.password &&
      /^\/(?:licenses|publicdomain)\//.test(url.pathname)
    )
      return s;
  } catch {}
  return null;
}
export function locationUrl(value: unknown): string | null {
  const s = text(value, 8192);
  if (!s) return null;
  try {
    const u = new URL(s);
    if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password)
      return null;
    return u.href;
  } catch {
    return null;
  }
}
export function manuscript(value: unknown): FulltextLocation['manuscript'] {
  return value === 'vor' || value === 'publishedVersion'
    ? 'published'
    : value === 'am' || value === 'acceptedVersion'
      ? 'accepted'
      : value === 'sm' || value === 'submittedVersion'
        ? 'submitted'
        : value === 'preprint'
          ? 'preprint'
          : 'unknown';
}
