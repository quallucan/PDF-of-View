import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import type {
  ParseConfig,
  ParseRequest,
  ParseResponse,
} from '@pdf-of-view/contracts/parsing-types';
import { parseConfigHash } from '../../services/host/src/parsing/artifacts.js';
import { workerEnvironment } from '../../services/host/src/platform/process-supervisor.js';
export const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const corpusRoot = join(root, 'tests/fixtures/pdfs');
export const corpus = JSON.parse(
  readFileSync(join(corpusRoot, 'source-manifest.json'), 'utf8'),
) as {
  generator: string;
  generatorSha256: string;
  records: {
    id: string;
    file: string;
    sha256: string;
    byteLength: number;
    expected: {
      status?: string;
      pageCount?: number;
      readingOrder?: string[];
      layout?: string;
      coordinateQuality?: string;
      rotation?: number;
      userUnit?: number;
      viewBox?: number[];
      anchors?: { text: string; pageIndex: number; x: number; y: number }[];
      errorCode?: string;
    };
  }[];
};
export const defaultConfig: ParseConfig = {
  version: 'digital-text-v1',
  readingOrder: 'columns-v1',
  coordinateConvention: 'visible-rotated-top-left-normalized-v1',
  maxPages: 1000,
  maxBlocks: 20000,
  maxTextCharacters: 2000000,
  maxBlockCharacters: 65536,
};
export function fixture(id: string) {
  const record = corpus.records.find((x) => x.id === id);
  if (!record) throw new Error('UNKNOWN_OWNED_FIXTURE');
  const bytes = readFileSync(join(corpusRoot, record.file));
  return { record, bytes };
}
export function requestFor(id: string, config: Partial<ParseConfig> = {}) {
  const { bytes } = fixture(id),
    c = { ...defaultConfig, ...config };
  const request: ParseRequest = {
    protocolVersion: 1,
    kind: 'parse',
    documentVersionId: '11111111-1111-4111-8111-111111111111',
    pdfSha256: createHash('sha256').update(bytes).digest('hex'),
    byteLength: bytes.length,
    config: c,
    configSha256: parseConfigHash(c),
    budget: {
      maxBytes: 32 * 1024 * 1024,
      timeoutMs: 30000,
      maxOutputBytes: 16 * 1024 * 1024,
    },
  };
  return { bytes, request };
}
export async function runWorker(
  bytes: Uint8Array,
  request: unknown,
): Promise<{
  response: ParseResponse;
  exitCode: number | null;
  stderr: string;
  pid: number;
}> {
  const args = [
    '--permission',
    '--allow-fs-read=services/parser-worker',
    '--allow-fs-read=node_modules/pdfjs-dist',
    '--allow-fs-read=package.json',
    '--allow-fs-read=services/package.json',
    '--max-old-space-size=256',
    join(root, 'services/parser-worker/dist/main.js'),
  ];
  return new Promise((resolveResult, reject) => {
    const child = spawn(process.execPath, args, {
      cwd: root,
      env: workerEnvironment(root, 'isolated', process.platform, process.env),
      shell: false,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let stdout = '',
      stderr = '',
      settled = false;
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
    }, 35000);
    child.stdout.on('data', (b) => {
      stdout += b.toString();
      if (Buffer.byteLength(stdout) > 32 * 1024 * 1024) child.kill('SIGKILL');
    });
    child.stderr.on('data', (b) => {
      stderr += b.toString();
      if (Buffer.byteLength(stderr) > 65536) child.kill('SIGKILL');
    });
    child.stdin.on('error', () => {});
    child.on('error', (e) => {
      clearTimeout(timer);
      if (!settled) {
        settled = true;
        reject(e);
      }
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (settled) return;
      settled = true;
      try {
        const lines = stdout.trim().split('\n');
        if (lines.length !== 1)
          throw new Error(
            'WORKER_PROTOCOL_LINES: ' +
              stdout.slice(0, 500) +
              ' stderr ' +
              stderr.slice(0, 500),
          );
        resolveResult({
          response: JSON.parse(lines[0]!) as ParseResponse,
          exitCode: code,
          stderr,
          pid: child.pid!,
        });
      } catch (e) {
        reject(e);
      }
    });
    child.stdin.end(
      Buffer.concat([Buffer.from(JSON.stringify(request) + '\n'), bytes]),
    );
  });
}
