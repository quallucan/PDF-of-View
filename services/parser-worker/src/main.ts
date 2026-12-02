import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  ParseRequest,
  ParseResponse,
  ParserMetrics,
} from '@pdf-of-view/contracts/parsing-types';
import { checkedRequest } from './policy.js';
import { ParserError, parserFailure } from './errors.js';
import { parsePdfBytes } from './pdfjs-text.js';
// Never send parser/embedded-document diagnostics or paths through the protocol.
console.log = () => {};
console.warn = () => {};
console.error = () => {};
globalThis.fetch = async () => {
  throw new ParserError('PARSER_NETWORK_DENIED');
};
const started = performance.now(),
  root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
let replied = false;
function reply(value: ParseResponse, exitCode: number) {
  if (replied) return;
  replied = true;
  process.exitCode = exitCode;
  process.stdout.write(JSON.stringify(value) + '\n');
}
async function input(): Promise<{ bytes: Uint8Array; request: ParseRequest }> {
  let header = Buffer.alloc(0),
    request: ParseRequest | undefined,
    total = 0;
  const chunks: Buffer[] = [];
  for await (const raw of process.stdin) {
    const chunk = Buffer.isBuffer(raw) ? raw : Buffer.from(raw);
    let body = chunk;
    if (!request) {
      header = Buffer.concat([header, chunk]);
      const index = header.indexOf(10);
      if (index < 0) {
        if (header.length > 8192)
          throw new ParserError('INVALID_PARSE_REQUEST');
        continue;
      }
      if (index > 8192) throw new ParserError('INVALID_PARSE_REQUEST');
      let value: unknown;
      try {
        value = JSON.parse(header.subarray(0, index).toString('utf8'));
      } catch {
        throw new ParserError('INVALID_PARSE_REQUEST');
      }
      request = checkedRequest(
        value,
        process.argv[2] === '--reading-lite-page-profile',
      );
      body = header.subarray(index + 1);
      header = Buffer.alloc(0);
    }
    total += body.length;
    if (total > request.byteLength)
      throw new ParserError('PARSE_INPUT_LENGTH_MISMATCH');
    if (total > request.budget.maxBytes)
      throw new ParserError('PDF_BYTE_LIMIT');
    if (body.length) chunks.push(body);
  }
  if (!request) throw new ParserError('INVALID_PARSE_REQUEST');
  if (total !== request.byteLength)
    throw new ParserError('PARSE_INPUT_LENGTH_MISMATCH');
  const bytes = Buffer.concat(chunks, total);
  if (createHash('sha256').update(bytes).digest('hex') !== request.pdfSha256)
    throw new ParserError('PDF_HASH_MISMATCH');
  return { bytes, request };
}
async function main() {
  let timer: NodeJS.Timeout | undefined;
  try {
    const permission = process.permission;
    if (
      !permission ||
      permission.has('addons') ||
      permission.has('child') ||
      permission.has('worker') ||
      permission.has('fs.write', root)
    )
      throw new ParserError('PARSER_PERMISSIONS_REQUIRED');
    const { bytes, request } = await input();
    timer = setTimeout(() => {
      reply({ protocolVersion: 1, kind: 'error', code: 'PARSER_TIMEOUT' }, 1);
      process.stdin.destroy();
      setImmediate(() => process.exit(1));
    }, request.budget.timeoutMs);
    const candidate = await parsePdfBytes(bytes, request),
      memory = process.memoryUsage(),
      usage = process.resourceUsage(),
      metrics: ParserMetrics = {
        elapsedMs: Math.round(performance.now() - started),
        peakHeapUsed: memory.heapUsed,
        peakRss: Math.max(memory.rss, usage.maxRSS * 1024),
        nodeVersion: process.versions.node,
        nodePermission: {
          addons: permission.has('addons'),
          child: permission.has('child'),
          worker: permission.has('worker'),
          fsWrite: permission.has('fs.write', root),
        },
      },
      response: ParseResponse = {
        protocolVersion: 1,
        kind: 'result',
        candidate,
        metrics,
      };
    if (
      Buffer.byteLength(JSON.stringify(response) + '\n') >
      request.budget.maxOutputBytes
    )
      throw new ParserError('PARSE_OUTPUT_LIMIT');
    reply(response, 0);
  } catch (error) {
    reply({ protocolVersion: 1, kind: 'error', code: parserFailure(error) }, 1);
    process.stdin.destroy();
  } finally {
    if (timer) clearTimeout(timer);
  }
}
await main();
