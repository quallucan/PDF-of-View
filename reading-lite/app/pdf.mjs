// Copyright (c) 2026 quallucan · MIT
import { open, lstat, realpath } from 'node:fs/promises';
import { extname, isAbsolute, resolve } from 'node:path';
import { inspectPdf } from '../services/host/dist/import/pdf-inspect.js';
import {
  createParsePublication,
  parseConfigHash,
} from '../services/host/dist/parsing/artifacts.js';
import { runParserWorker } from '../services/host/dist/parsing/worker-client.js';
export const maxBytes = 12 * 1024 * 1024;
const config = {
  version: 'reading-lite-page-v1',
  readingOrder: 'columns-v1',
  coordinateConvention: 'visible-rotated-top-left-normalized-v1',
  maxPages: 160,
  maxBlocks: 4000,
  maxTextCharacters: 200000,
  maxBlockCharacters: 16384,
};
const budget = { maxBytes, timeoutMs: 20000, maxOutputBytes: 4 * 1024 * 1024 };
export async function readLocalPdf(file) {
  if (
    typeof file !== 'string' ||
    !isAbsolute(file) ||
    extname(file).toLowerCase() !== '.pdf' ||
    /^(?:[\\/]{2}|[a-z]+:\/\/)/i.test(file) ||
    /[\x00-\x1f:]/.test(file.replace(/^[a-z]:/i, ''))
  )
    throw Error('LOCAL_PDF_REQUIRED');
  const path = resolve(file);
  if (
    !(await lstat(path)).isFile() ||
    (await realpath(path)).toLowerCase() !== path.toLowerCase()
  )
    throw Error('LOCAL_PDF_REQUIRED');
  const fd = await open(path, 'r');
  try {
    const { size } = await fd.stat();
    if (size > maxBytes) throw Error('PDF_BYTE_LIMIT');
    if (size < 8) throw Error('INVALID_PDF_HEADER');
    const bytes = Buffer.alloc(size);
    let offset = 0;
    while (offset < size) {
      const { bytesRead } = await fd.read(bytes, offset, size - offset, offset);
      if (!bytesRead) throw Error('PDF_CHANGED');
      offset += bytesRead;
    }
    if ((await fd.stat()).size !== size) throw Error('PDF_CHANGED');
    return bytes;
  } finally {
    await fd.close();
  }
}
export async function parsePdf(bytes, version, signal) {
  const info = await inspectPdf(bytes, {
    maxBytes,
    maxPages: config.maxPages,
    timeoutMs: 12000,
    signal,
  });
  const { candidate } = await runParserWorker(
    bytes,
    {
      protocolVersion: 1,
      kind: 'parse',
      documentVersionId: version,
      pdfSha256: info.sha256,
      byteLength: bytes.length,
      config,
      configSha256: parseConfigHash(config),
      budget,
    },
    { signal },
  );
  if (candidate.pageCount !== info.pageCount) throw Error('PDF_PAGE_MISMATCH');
  return {
    info,
    ...createParsePublication(candidate, new Date().toISOString()),
  };
}
