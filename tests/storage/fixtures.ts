import { createHash, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
export const now = '2026-11-03T00:00:00.000Z';
export const hash = (bytes: Uint8Array) =>
  createHash('sha256').update(bytes).digest('hex');
export const paper = (id = randomUUID()) => ({
  schemaVersion: 1,
  id,
  doi: null,
  normalizedTitle: null,
  tags: [],
  readingState: 'unread',
  importedAt: now,
  lastOpenedAt: null,
  selectedDocumentVersionId: null,
  bibliographicRecordId: null,
});
export const version = (paperId: string, bytes = Buffer.from('%PDF-test')) => {
  const sha = hash(bytes);
  return {
    schemaVersion: 1,
    id: randomUUID(),
    paperId,
    pdfSha256: sha,
    objectRef: `blobs/${sha.slice(0, 2)}/${sha}`,
    byteLength: bytes.length,
    source: { kind: 'local', uri: null, license: null },
    manuscript: 'unknown',
    pageCount: null,
    extractability: 'unknown',
    createdAt: now,
  };
};
export const fixture = () => {
  const root = mkdtempSync(join(tmpdir(), 'pov-b03-中文 & '));
  return {
    root,
    dispose: () => rmSync(root, { recursive: true, force: true }),
  };
};
