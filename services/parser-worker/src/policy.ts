import { createHash } from 'node:crypto';
import type {
  ParseRequest,
  ParseConfig,
} from '@pdf-of-view/contracts/parsing-types';
import { ParserError } from './errors.js';
export const PARSER_VERSION = 'pdfjs-6.5.438/pov-text-1' as const;
export const LITE_PAGE_PROFILE = 'reading-lite-page-v1';
export const MAX_INPUT_BYTES = 64 * 1024 * 1024;
const object = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === 'object' && !Array.isArray(v);
const fields = (v: Record<string, unknown>, keys: string[]) =>
  Object.keys(v).length === keys.length &&
  keys.every((k) => Object.hasOwn(v, k));
const integer = (v: unknown, min: number, max: number) =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= min && v <= max;
export function configHash(config: ParseConfig): string {
  return createHash('sha256')
    .update(
      JSON.stringify(
        Object.fromEntries(
          Object.entries(config).sort(([a], [b]) =>
            a < b ? -1 : a > b ? 1 : 0,
          ),
        ),
      ),
    )
    .digest('hex');
}
export function checkedRequest(
  value: unknown,
  allowLite = false,
): ParseRequest {
  if (
    !object(value) ||
    !fields(value, [
      'protocolVersion',
      'kind',
      'documentVersionId',
      'pdfSha256',
      'byteLength',
      'config',
      'configSha256',
      'budget',
    ]) ||
    value.protocolVersion !== 1 ||
    value.kind !== 'parse' ||
    typeof value.documentVersionId !== 'string' ||
    !/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(
      value.documentVersionId,
    ) ||
    typeof value.pdfSha256 !== 'string' ||
    !/^[a-f0-9]{64}$/.test(value.pdfSha256) ||
    !integer(value.byteLength, 1, MAX_INPUT_BYTES) ||
    !object(value.config) ||
    !object(value.budget)
  )
    throw new ParserError('INVALID_PARSE_REQUEST');
  const c = value.config,
    b = value.budget;
  if (
    !fields(c, [
      'version',
      'readingOrder',
      'coordinateConvention',
      'maxPages',
      'maxBlocks',
      'maxTextCharacters',
      'maxBlockCharacters',
    ]) ||
    (c.version !== 'digital-text-v1' &&
      !(allowLite && c.version === LITE_PAGE_PROFILE)) ||
    c.readingOrder !== 'columns-v1' ||
    c.coordinateConvention !== 'visible-rotated-top-left-normalized-v1' ||
    !integer(c.maxPages, 1, 10000) ||
    !integer(c.maxBlocks, 1, 50000) ||
    !integer(c.maxTextCharacters, 1, 8000000) ||
    !integer(c.maxBlockCharacters, 1, 65536) ||
    !fields(b, ['maxBytes', 'timeoutMs', 'maxOutputBytes']) ||
    !integer(b.maxBytes, 1, MAX_INPUT_BYTES) ||
    !integer(b.timeoutMs, 1, 120000) ||
    !integer(b.maxOutputBytes, 1024, 32 * 1024 * 1024)
  )
    throw new ParserError('INVALID_PARSE_REQUEST');
  const request = value as unknown as ParseRequest;
  if (value.configSha256 !== configHash(request.config))
    throw new ParserError('INVALID_PARSE_REQUEST');
  if (request.byteLength > request.budget.maxBytes)
    throw new ParserError('PDF_BYTE_LIMIT');
  return request;
}
