import { readFileSync, lstatSync, realpathSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { dirname, resolve, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TextDecoder } from 'node:util';
import type {
  ParseCandidate,
  ParseRequest,
  ParserMetrics,
} from '@pdf-of-view/contracts/parsing-types';
import { validateParseCandidate } from '../storage/parsing-contracts.js';
import { workerEnvironment } from '../platform/process-supervisor.js';
import { ParsingError } from './errors.js';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const hash = (bytes: Uint8Array) =>
  createHash('sha256').update(bytes).digest('hex');
const object = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === 'object' && !Array.isArray(v);
const keys = (v: Record<string, unknown>, list: string[]) =>
  Object.keys(v).length === list.length &&
  list.every((k) => Object.hasOwn(v, k));
const integer = (v: unknown, min: number, max = Number.MAX_SAFE_INTEGER) =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= min && v <= max;
const workerErrors = new Set([
  'INVALID_PARSE_REQUEST',
  'PDF_BYTE_LIMIT',
  'PARSE_INPUT_LENGTH_MISMATCH',
  'PDF_HASH_MISMATCH',
  'PARSER_PERMISSIONS_REQUIRED',
  'PARSER_NETWORK_DENIED',
  'INVALID_PDF',
  'ENCRYPTED_PDF',
  'PDF_PAGE_LIMIT',
  'PDF_BLOCK_LIMIT',
  'PDF_TEXT_LIMIT',
  'PDF_BLOCK_TEXT_LIMIT',
  'INVALID_PDF_TEXT',
  'PARSER_RESOURCE_POLICY_REQUIRED',
  'PARSER_RESOURCE_HASH_MISMATCH',
  'PARSER_RESOURCE_DENIED',
  'RENDERING_DISABLED',
  'UNSUPPORTED_PARSER_VERSION',
  'PARSER_TIMEOUT',
  'PARSE_OUTPUT_LIMIT',
  'PARSER_FAILED',
]);
const invalid = (): never => {
  throw new ParsingError('PARSER_INVALID_RESPONSE');
};
export function validateParserResponse(
  raw: string,
  request: ParseRequest,
  nodeVersion: string,
): { candidate: ParseCandidate; metrics: ParserMetrics } {
  if (!raw.endsWith('\n') || raw.slice(0, -1).includes('\n')) return invalid();
  let v: unknown;
  try {
    v = JSON.parse(raw);
  } catch {
    return invalid();
  }
  if (!object(v) || v.protocolVersion !== 1) return invalid();
  if (v.kind === 'error') {
    if (
      !keys(v, ['protocolVersion', 'kind', 'code']) ||
      typeof v.code !== 'string' ||
      !workerErrors.has(v.code)
    )
      return invalid();
    throw new ParsingError(v.code);
  }
  if (
    v.kind !== 'result' ||
    !keys(v, ['protocolVersion', 'kind', 'candidate', 'metrics']) ||
    !validateParseCandidate(v.candidate) ||
    !object(v.metrics) ||
    !keys(v.metrics, [
      'elapsedMs',
      'peakHeapUsed',
      'peakRss',
      'nodeVersion',
      'nodePermission',
    ])
  )
    return invalid();
  const candidate = v.candidate,
    m = v.metrics,
    p = m.nodePermission;
  if (
    !integer(m.elapsedMs, 0, request.budget.timeoutMs + 5000) ||
    !integer(m.peakHeapUsed, 1) ||
    !integer(m.peakRss, 1) ||
    m.nodeVersion !== nodeVersion ||
    !object(p) ||
    !keys(p, ['addons', 'child', 'worker', 'fsWrite']) ||
    Object.values(p).some((x) => x !== false)
  )
    return invalid();
  if (
    candidate.documentVersionId !== request.documentVersionId ||
    candidate.pdfSha256 !== request.pdfSha256 ||
    candidate.configSha256 !== request.configSha256 ||
    candidate.configVersion !== request.config.version ||
    candidate.pageCount > request.config.maxPages
  )
    return invalid();
  const lite = request.config.version === 'reading-lite-page-v1';
  let blocks = 0,
    characters = 0;
  for (const page of candidate.pages) {
    const before = characters;
    for (const block of page.blocks) {
      blocks++;
      characters += block.text.length;
      if (block.text.length > request.config.maxBlockCharacters)
        return invalid();
      if (
        lite &&
        /[\ufffd\p{Co}]/u.test(block.text) &&
        (block.coordinateQuality !== 'page_only' ||
          (page.errorCode !== 'UNSUPPORTED_TEXT_ENCODING' &&
            page.errorCode !== 'PAGE_GEOMETRY_UNRELIABLE'))
      )
        return invalid();
    }
    if (
      lite &&
      (page.blocks.length > request.config.maxBlocks ||
        characters - before > request.config.maxTextCharacters)
    )
      return invalid();
  }
  if (
    !lite &&
    (blocks > request.config.maxBlocks ||
      characters > request.config.maxTextCharacters)
  )
    return invalid();
  return { candidate, metrics: m as unknown as ParserMetrics };
}
function trustedBytes(path: string, expected: unknown): Buffer {
  if (typeof expected !== 'string' || !/^[a-f0-9]{64}$/.test(expected))
    throw new ParsingError('PARSER_BUILD_REQUIRED');
  const target = join(root, path),
    stat = lstatSync(target);
  if (
    !stat.isFile() ||
    stat.isSymbolicLink() ||
    relative(root, realpathSync(target)).replaceAll('\\', '/') !== path
  )
    throw new ParsingError('PARSER_BUILD_MISMATCH');
  const bytes = readFileSync(target);
  if (hash(bytes) !== expected) throw new ParsingError('PARSER_BUILD_MISMATCH');
  return bytes;
}
function verifyWorker(lite: boolean): string {
  try {
    const receipt = JSON.parse(
      readFileSync(
        join(root, 'services/host/dist/build-manifest.json'),
        'utf8',
      ),
    );
    if (
      receipt.schemaVersion !== 2 ||
      !object(receipt.files) ||
      (lite && receipt.scope !== 'reading-lite / parser subset only')
    )
      throw new ParsingError('PARSER_BUILD_REQUIRED');
    for (const file of [
      'main.js',
      'coordinates.js',
      'pdfjs-text.js',
      'layout.js',
      'policy.js',
      'errors.js',
      'pdfjs-resource-manifest.json',
    ]) {
      const path = 'services/parser-worker/dist/' + file;
      trustedBytes(path, receipt.files[path]);
    }
    const policy = JSON.parse(
      readFileSync(
        join(root, 'services/parser-worker/dist/pdfjs-resource-manifest.json'),
        'utf8',
      ),
    );
    if (
      policy.package !== 'pdfjs-dist' ||
      policy.version !== '6.5.438' ||
      !object(policy.files) ||
      Object.keys(policy.files).length !== 184
    )
      throw new ParsingError('PARSER_BUILD_REQUIRED');
    for (const file of [
      'package.json',
      'legacy/build/pdf.mjs',
      'legacy/build/pdf.worker.mjs',
    ])
      trustedBytes('node_modules/pdfjs-dist/' + file, policy.files[file]);
    return join(root, 'services/parser-worker/dist/main.js');
  } catch (error) {
    if (error instanceof ParsingError) throw error;
    throw new ParsingError('PARSER_BUILD_REQUIRED');
  }
}
export async function runParserWorker(
  bytes: Uint8Array,
  request: ParseRequest,
  options: {
    signal?: AbortSignal;
    onWorkerStarted?: (pid: number) => void;
  } = {},
): Promise<{ candidate: ParseCandidate; metrics: ParserMetrics }> {
  if (options.signal?.aborted) throw new ParsingError('PARSE_CANCELLED');
  if (bytes.length > request.budget.maxBytes)
    throw new ParsingError('PDF_BYTE_LIMIT');
  if (bytes.length !== request.byteLength)
    throw new ParsingError('PARSE_INPUT_LENGTH_MISMATCH');
  if (hash(bytes) !== request.pdfSha256)
    throw new ParsingError('PDF_HASH_MISMATCH');
  const lite = request.config.version === 'reading-lite-page-v1',
    entry = verifyWorker(lite);
  if (options.signal?.aborted) throw new ParsingError('PARSE_CANCELLED');
  const args = [
    '--permission',
    '--allow-fs-read=services/parser-worker',
    '--allow-fs-read=node_modules/pdfjs-dist',
    '--allow-fs-read=package.json',
    '--allow-fs-read=services/package.json',
    '--max-old-space-size=256',
    entry,
    ...(lite ? ['--reading-lite-page-profile'] : []),
  ];
  return new Promise((resolveResult, reject) => {
    const child = spawn(process.execPath, args, {
      cwd: root,
      env: workerEnvironment(root, 'isolated', process.platform, process.env),
      shell: false,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let forced: string | null = null,
      startError = false,
      closed = false,
      outputBytes = 0,
      errorBytes = 0,
      cleanup: NodeJS.Timeout | undefined;
    const chunks: Buffer[] = [];
    const stop = (code: string) => {
      if (closed) return;
      if (!forced) forced = code;
      try {
        child.kill('SIGKILL');
      } catch {}
      if (!cleanup)
        cleanup = setTimeout(() => {
          if (!closed)
            try {
              child.kill('SIGKILL');
            } catch {}
        }, 1000);
    };
    const timer = setTimeout(
        () => stop('PARSER_TIMEOUT'),
        request.budget.timeoutMs,
      ),
      abort = () => stop('PARSE_CANCELLED');
    options.signal?.addEventListener('abort', abort, { once: true });
    child.once('spawn', () => {
      if (options.signal?.aborted) return stop('PARSE_CANCELLED');
      try {
        options.onWorkerStarted?.(child.pid!);
      } catch {
        return stop('PARSER_OBSERVER_FAILED');
      }
    });
    child.once('error', () => {
      startError = true;
    });
    child.stdout.on('data', (chunk: Buffer) => {
      outputBytes += chunk.length;
      if (outputBytes > request.budget.maxOutputBytes)
        return stop('PARSE_OUTPUT_LIMIT');
      chunks.push(chunk);
    });
    child.stderr.on('data', (chunk: Buffer) => {
      errorBytes += chunk.length;
      if (errorBytes > 16384) stop('PARSER_STDERR_LIMIT');
    });
    child.stdin.on('error', () => {});
    child.once('close', (code) => {
      closed = true;
      clearTimeout(timer);
      if (cleanup) clearTimeout(cleanup);
      options.signal?.removeEventListener('abort', abort);
      if (forced) return reject(new ParsingError(forced));
      if (startError) return reject(new ParsingError('PARSER_START_FAILED'));
      if (code !== 0 && code !== 1)
        return reject(new ParsingError('PARSER_PROCESS_FAILED'));
      if (!outputBytes)
        return reject(new ParsingError('PARSER_PROCESS_FAILED'));
      try {
        const text = new TextDecoder('utf-8', { fatal: true }).decode(
          Buffer.concat(chunks, outputBytes),
        );
        let parsed: { candidate: ParseCandidate; metrics: ParserMetrics };
        try {
          parsed = validateParserResponse(text, request, process.versions.node);
        } catch (error) {
          if (error instanceof ParsingError) {
            if (code !== 1 && error.code !== 'PARSER_INVALID_RESPONSE')
              throw new ParsingError('PARSER_INVALID_RESPONSE');
            throw error;
          }
          throw new ParsingError('PARSER_INVALID_RESPONSE');
        }
        if (code !== 0) throw new ParsingError('PARSER_INVALID_RESPONSE');
        resolveResult(parsed);
      } catch (error) {
        reject(
          error instanceof ParsingError
            ? error
            : new ParsingError('PARSER_INVALID_RESPONSE'),
        );
      }
    });
    if (options.signal?.aborted) stop('PARSE_CANCELLED');
    child.stdin.end(
      Buffer.concat([
        Buffer.from(JSON.stringify(request) + '\n'),
        Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength),
      ]),
    );
  });
}
