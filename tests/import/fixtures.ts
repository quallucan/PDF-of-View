import { PDFDocument } from 'pdf-lib';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { vi } from 'vitest';
export const metadata = JSON.parse(
  readFileSync(
    new URL('../fixtures/import/metadata.json', import.meta.url),
    'utf8',
  ),
);
export async function blankPdf(
  pages = 1,
  title: string | null = 'Owned synthetic article',
  options: { keywords?: string[]; javascript?: string } = {},
): Promise<Buffer> {
  const pdf = await PDFDocument.create();
  pdf.setCreationDate(new Date('2024-01-01T00:00:00.000Z'));
  pdf.setModificationDate(new Date('2024-01-01T00:00:00.000Z'));
  for (let i = 0; i < pages; i++) pdf.addPage([200, 200]);
  if (title) pdf.setTitle(title);
  if (options.keywords) pdf.setKeywords(options.keywords);
  if (options.javascript)
    pdf.addJavaScript('owned-fixture', options.javascript);
  return Buffer.from(await pdf.save());
}
export function ownedLibrary() {
  const root = mkdtempSync(join(tmpdir(), 'pov-b04-中文 & '));
  return {
    root,
    dispose: () => rmSync(root, { recursive: true, force: true }),
  };
}
export function fixtureHttp(pdf: Buffer) {
  return {
    json: vi.fn(async (url: string): Promise<unknown> => {
      if (url.endsWith('/agency'))
        return {
          message: { DOI: '10.5555/pov.001', agency: { id: 'crossref' } },
        };
      if (url.startsWith('https://api.crossref.org/works/'))
        return structuredClone(metadata.crossref);
      if (url.startsWith('https://api.unpaywall.org/'))
        return structuredClone(metadata.unpaywall);
      throw Error('Unexpected synthetic URL');
    }),
    bytes: vi.fn(async (_url: string) => pdf),
  };
}
