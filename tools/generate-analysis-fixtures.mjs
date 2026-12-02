import { PDFDocument, StandardFonts } from 'pdf-lib';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { projectRoot } from './runtime-common.mjs';
const sha = (b) => createHash('sha256').update(b).digest('hex'),
  relative = 'tests/fixtures/analysis';
export function analysisDataset(root = projectRoot) {
  const annotations = readFileSync(join(root, relative, 'annotations.json'));
  return {
    annotation: JSON.parse(annotations.toString('utf8')),
    annotationsSha256: sha(annotations),
  };
}
export async function generateAnalysisFixtures(
  root = projectRoot,
  write = false,
) {
  const { annotation, annotationsSha256 } = analysisDataset(root),
    files = {};
  for (const item of annotation.cases) {
    if (!['conference-review', 'letter-experiment'].includes(item.id))
      throw Error('ANALYSIS_DATASET_INVALID');
    const doc = await PDFDocument.create();
    doc.setTitle(item.title);
    doc.setAuthor('PDF of View synthetic fixture');
    doc.setCreator('PDF of View');
    doc.setProducer('PDF of View self-authored MIT fixture');
    doc.setCreationDate(new Date('2026-11-01T00:00:00.000Z'));
    doc.setModificationDate(new Date('2026-11-01T00:00:00.000Z'));
    const font = await doc.embedFont(StandardFonts.Helvetica),
      page = doc.addPage([612, 792]);
    let y = 750;
    for (const [, paragraph] of item.paragraphs) {
      const words = paragraph.split(' ');
      let line = '';
      for (const word of words) {
        if (font.widthOfTextAtSize((line ? line + ' ' : '') + word, 10) > 520) {
          page.drawText(line, { x: 45, y, size: 10, font });
          y -= 15;
          line = '';
        }
        line += (line ? ' ' : '') + word;
      }
      if (line) {
        page.drawText(line, { x: 45, y, size: 10, font });
        y -= 30;
      }
    }
    const bytes = await doc.save({
        useObjectStreams: false,
        addDefaultPage: false,
      }),
      file = item.id + '.pdf',
      path = join(root, relative, file);
    files[file] = { sha256: sha(bytes), bytes: bytes.length };
    if (write) writeFileSync(path, bytes);
    else if (
      !existsSync(path) ||
      sha(readFileSync(path)) !== files[file].sha256
    )
      throw Error('ANALYSIS_FIXTURE_DRIFT');
  }
  const manifest = {
      schemaVersion: 1,
      id: annotation.id,
      license: 'MIT',
      generator: 'tools/generate-analysis-fixtures.mjs',
      selfAuthoredSynthetic: true,
      scientificHumanReview: false,
      annotationsSha256,
      files,
    },
    path = join(root, relative, 'source-manifest.json'),
    text = JSON.stringify(manifest, null, 2) + '\n';
  if (write) writeFileSync(path, text);
  else if (
    JSON.stringify(JSON.parse(readFileSync(path, 'utf8'))) !==
    JSON.stringify(manifest)
  )
    throw Error('ANALYSIS_FIXTURE_DRIFT');
  return manifest;
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const args = process.argv.slice(2);
  if (args.length !== 1 || !['--write', '--check'].includes(args[0])) {
    console.error('EXPECTED_WRITE_OR_CHECK');
    process.exitCode = 2;
  } else
    generateAnalysisFixtures(projectRoot, args[0] === '--write')
      .then((x) => console.log(JSON.stringify(x)))
      .catch((e) => {
        console.error(e.message);
        process.exitCode = 1;
      });
}
