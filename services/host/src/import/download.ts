import { lookup } from 'node:dns/promises';
import { BlockList, isIP } from 'node:net';
import { request as httpRequest } from 'node:http';
import { request as httpsRequest, type RequestOptions } from 'node:https';
import { ImportError, importFailure } from './errors.js';
export type Address = { address: string; family: 4 | 6 };
export type RawResponse = {
  status: number;
  headers: Record<string, string | undefined>;
  body: AsyncIterable<Uint8Array>;
  dispose(): void;
};
export type Transport = (
  url: URL,
  pin: Address,
  options: { headers: Readonly<Record<string, string>>; signal: AbortSignal },
) => Promise<RawResponse>;
export type Resolver = (hostname: string) => Promise<Address[]>;
export interface JsonClient {
  json(url: string): Promise<unknown>;
}
const blocked4 = new BlockList(),
  blocked6 = new BlockList(),
  global6 = new BlockList();
for (const [address, prefix] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.88.99.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
] as const)
  blocked4.addSubnet(address, prefix, 'ipv4');
global6.addSubnet('2000::', 3, 'ipv6');
for (const [address, prefix] of [
  ['2001::', 23],
  ['2001:db8::', 32],
  ['2002::', 16],
  ['3fff::', 20],
] as const)
  blocked6.addSubnet(address, prefix, 'ipv6');
export function isPublicAddress(value: string): boolean {
  const family = isIP(value);
  return family === 4
    ? !blocked4.check(value, 'ipv4')
    : family === 6 &&
        global6.check(value, 'ipv6') &&
        !blocked6.check(value, 'ipv6');
}
function publicUrl(value: string): URL {
  if (
    typeof value !== 'string' ||
    value.length > 8192 ||
    /[\u0000-\u0020\u007f]/.test(value)
  )
    return importFailure('INVALID_PUBLIC_URL');
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return importFailure('INVALID_PUBLIC_URL');
  }
  const host = url.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (
    !['https:', 'http:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.port ||
    !host ||
    host === 'localhost' ||
    /\.(localhost|local|internal|home\.arpa|invalid|test)$/.test(host)
  )
    return importFailure('INVALID_PUBLIC_URL');
  if (isIP(host) && !isPublicAddress(host))
    return importFailure('PUBLIC_ADDRESS_REQUIRED');
  url.hash = '';
  return url;
}
const defaultResolver: Resolver = async (hostname) =>
  (await lookup(hostname, { all: true, verbatim: true })).map((x) => ({
    address: x.address,
    family: x.family as 4 | 6,
  }));
export function nodeRequestOptions(
  pin: Address,
  options: Parameters<Transport>[2],
): RequestOptions {
  return {
    method: 'GET',
    headers: options.headers,
    agent: false,
    rejectUnauthorized: true,
    signal: options.signal,
    maxHeaderSize: 16384,
    family: pin.family,
    lookup: (_host, _options, callback) =>
      callback(null, pin.address, pin.family),
  };
}
// Trusted low-level mechanism only; PublicHttpClient remains the policy boundary.
export const nodeHttpTransport: Transport = (url, pin, options) =>
  new Promise((resolve, reject) => {
    const config = nodeRequestOptions(pin, options);
    const req = (url.protocol === 'https:' ? httpsRequest : httpRequest)(
      url,
      config,
      (res) => {
        const headers: Record<string, string | undefined> = {};
        for (const [k, v] of Object.entries(res.headers))
          if (typeof v === 'string') headers[k] = v;
        resolve({
          status: res.statusCode ?? 0,
          headers,
          body: res,
          dispose: () => {
            res.destroy();
            req.destroy();
          },
        });
      },
    );
    req.on('error', () =>
      reject(
        new ImportError(
          options.signal.aborted ? 'DOWNLOAD_TIMEOUT' : 'NETWORK_FAILED',
        ),
      ),
    );
    req.end();
  });
function bounded<T>(
  promise: Promise<T>,
  signal: AbortSignal,
  late?: (value: T) => void,
): Promise<T> {
  return new Promise((resolve, reject) => {
    let done = false;
    const abort = () => {
      if (done) return;
      done = true;
      reject(new ImportError('DOWNLOAD_TIMEOUT'));
    };
    if (signal.aborted) abort();
    else signal.addEventListener('abort', abort, { once: true });
    promise.then(
      (value) => {
        if (done) {
          late?.(value);
          return;
        }
        done = true;
        signal.removeEventListener('abort', abort);
        resolve(value);
      },
      (error) => {
        if (done) return;
        done = true;
        signal.removeEventListener('abort', abort);
        reject(error);
      },
    );
  });
}
function headersOf(
  input: Record<string, string | undefined>,
): Record<string, string> {
  const out: Record<string, string> = Object.create(null);
  let size = 0;
  const entries = Object.entries(input);
  if (entries.length > 128) importFailure('INVALID_RESPONSE_HEADERS');
  for (const [k, v] of entries) {
    if (v === undefined) continue;
    const key = k.toLowerCase();
    size += k.length + v.length;
    if (size > 16384 || /[\r\n\0]/.test(k + v) || Object.hasOwn(out, key))
      importFailure('INVALID_RESPONSE_HEADERS');
    out[key] = v;
  }
  return out;
}
export class PublicHttpClient implements JsonClient {
  readonly #resolve: Resolver;
  readonly #transport: Transport;
  readonly #maxBytes: number;
  readonly #timeout: number;
  readonly #redirects: number;
  readonly #signal: AbortSignal | undefined;
  constructor(
    options: {
      resolve?: Resolver;
      transport?: Transport;
      maxBytes?: number;
      timeoutMs?: number;
      maxRedirects?: number;
      signal?: AbortSignal;
    } = {},
  ) {
    this.#signal = options.signal;
    this.#resolve = options.resolve ?? defaultResolver;
    this.#transport = options.transport ?? nodeHttpTransport;
    this.#maxBytes = options.maxBytes ?? 32 * 1024 * 1024;
    this.#timeout = options.timeoutMs ?? 15000;
    this.#redirects = options.maxRedirects ?? 5;
    if (
      options.signal !== undefined &&
      !(options.signal instanceof AbortSignal)
    )
      importFailure('INVALID_DOWNLOAD_OPTIONS');
    if (
      !Number.isSafeInteger(this.#maxBytes) ||
      this.#maxBytes < 1 ||
      this.#maxBytes > 64 * 1024 * 1024 ||
      !Number.isInteger(this.#timeout) ||
      this.#timeout < 1 ||
      this.#timeout > 30000 ||
      !Number.isInteger(this.#redirects) ||
      this.#redirects < 0 ||
      this.#redirects > 5
    )
      importFailure('INVALID_DOWNLOAD_OPTIONS');
  }
  async bytes(value: string, accept: 'json' | 'pdf' = 'pdf'): Promise<Buffer> {
    if (this.#signal?.aborted) return importFailure('DOWNLOAD_CANCELLED');
    if (!['json', 'pdf'].includes(accept))
      return importFailure('INVALID_DOWNLOAD_OPTIONS');
    let url = publicUrl(value);
    const limit = Math.min(
        this.#maxBytes,
        accept === 'json' ? 2 * 1024 * 1024 : 64 * 1024 * 1024,
      ),
      controller = new AbortController(),
      timer = setTimeout(() => controller.abort(), this.#timeout);
    const abort = () => controller.abort();
    this.#signal?.addEventListener('abort', abort, { once: true });
    if (this.#signal?.aborted) abort();
    const seen = new Set<string>();
    try {
      for (let hop = 0; ; hop++) {
        if (seen.has(url.href)) return importFailure('REDIRECT_LOOP');
        seen.add(url.href);
        const host = url.hostname.replace(/^\[|\]$/g, '');
        let addresses: Address[];
        try {
          addresses = isIP(host)
            ? [{ address: host, family: isIP(host) as 4 | 6 }]
            : await bounded(this.#resolve(host), controller.signal);
        } catch (error) {
          if (error instanceof ImportError) throw error;
          return importFailure('DNS_RESOLUTION_FAILED');
        }
        if (
          !addresses.length ||
          addresses.length > 32 ||
          addresses.some(
            (x) => !isPublicAddress(x.address) || isIP(x.address) !== x.family,
          )
        )
          return importFailure('PUBLIC_ADDRESS_REQUIRED');
        const requestHeaders = Object.freeze({
          accept:
            accept === 'json'
              ? 'application/json, application/*+json'
              : 'application/pdf, application/octet-stream',
          'accept-encoding': 'identity',
          'user-agent': 'PDF-of-View/0.1 public-import',
        });
        let response: RawResponse;
        try {
          response = await bounded(
            this.#transport(url, addresses[0]!, {
              headers: requestHeaders,
              signal: controller.signal,
            }),
            controller.signal,
            (r) => r.dispose(),
          );
        } catch (error) {
          if (error instanceof ImportError) throw error;
          return importFailure('NETWORK_FAILED');
        }
        try {
          const headers = headersOf(response.headers),
            status = response.status;
          if (!Number.isInteger(status) || status < 100 || status > 599)
            return importFailure('INVALID_RESPONSE_HEADERS');
          if ([301, 302, 303, 307, 308].includes(status)) {
            if (hop >= this.#redirects) return importFailure('REDIRECT_LIMIT');
            if (!headers.location) return importFailure('INVALID_REDIRECT');
            let next: URL;
            try {
              next = publicUrl(new URL(headers.location, url).href);
            } catch (error) {
              if (error instanceof ImportError) throw error;
              return importFailure('INVALID_REDIRECT');
            }
            if (url.protocol === 'https:' && next.protocol !== 'https:')
              return importFailure('INSECURE_REDIRECT');
            url = next;
            continue;
          }
          if (status !== 200) {
            const code =
              status === 403
                ? 'HTTP_FORBIDDEN'
                : status === 404
                  ? 'HTTP_NOT_FOUND'
                  : status === 429
                    ? 'HTTP_RATE_LIMITED'
                    : 'HTTP_STATUS';
            let retry: number | undefined;
            if (headers['retry-after'] && /^\d+$/.test(headers['retry-after']))
              retry = Math.min(Number(headers['retry-after']) * 1000, 86400000);
            throw new ImportError(code, status, retry);
          }
          if (
            headers['content-encoding'] &&
            headers['content-encoding'].trim().toLowerCase() !== 'identity'
          )
            return importFailure('UNSUPPORTED_CONTENT_ENCODING');
          const mime = (headers['content-type'] ?? '')
            .split(';')[0]!
            .trim()
            .toLowerCase();
          if (
            accept === 'json' &&
            mime !== 'application/json' &&
            !/^application\/[a-z0-9.+-]+\+json$/.test(mime)
          )
            return importFailure('EXPECTED_JSON');
          if (
            accept === 'pdf' &&
            !['application/pdf', 'application/octet-stream'].includes(mime)
          )
            return importFailure('EXPECTED_PDF');
          let length: number | undefined;
          if (headers['content-length'] !== undefined) {
            if (!/^\d+$/.test(headers['content-length']))
              return importFailure('INVALID_RESPONSE_HEADERS');
            length = Number(headers['content-length']);
            if (!Number.isSafeInteger(length) || length > limit)
              return importFailure('DOWNLOAD_TOO_LARGE');
          }
          const chunks: Buffer[] = [];
          let count = 0;
          const iterator = response.body[Symbol.asyncIterator]();
          try {
            for (;;) {
              const part = await bounded(iterator.next(), controller.signal);
              if (part.done) break;
              if (!(part.value instanceof Uint8Array))
                return importFailure('INVALID_RESPONSE_BODY');
              count += part.value.byteLength;
              if (count > limit) return importFailure('DOWNLOAD_TOO_LARGE');
              chunks.push(Buffer.from(part.value));
            }
          } finally {
            const done = iterator.return?.();
            if (done) Promise.resolve(done).catch(() => {});
          }
          if (length !== undefined && count !== length)
            return importFailure('DOWNLOAD_LENGTH_MISMATCH');
          const bytes = Buffer.concat(chunks, count);
          if (
            accept === 'pdf' &&
            !/^%PDF-(?:1\.[0-7]|2\.0)/.test(
              bytes.subarray(0, 9).toString('ascii'),
            )
          )
            return importFailure('INVALID_PDF_HEADER');
          return bytes;
        } finally {
          response.dispose();
        }
      }
    } catch (error) {
      if (this.#signal?.aborted) return importFailure('DOWNLOAD_CANCELLED');
      throw error;
    } finally {
      this.#signal?.removeEventListener('abort', abort);
      clearTimeout(timer);
      controller.abort();
    }
  }
  async json(url: string): Promise<unknown> {
    const bytes = await this.bytes(url, 'json');
    try {
      return JSON.parse(
        new TextDecoder('utf-8', { fatal: true }).decode(bytes),
      );
    } catch {
      return importFailure('INVALID_JSON');
    }
  }
}
