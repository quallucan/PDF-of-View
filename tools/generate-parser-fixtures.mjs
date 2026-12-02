import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { deflateSync } from 'node:zlib';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PDFDocument,
  PDFName,
  PDFNumber,
  StandardFonts,
  degrees,
} from 'pdf-lib';
const digest = (x) => createHash('sha256').update(x).digest('hex');
const fixed = new Date('2024-01-01T00:00:00.000Z');
function crc32(b) {
  let c = 0xffffffff;
  for (const v of b) {
    c ^= v;
    for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return (c ^ 0xffffffff) >>> 0;
}
function png() {
  const chunk = (t, data) => {
    const type = Buffer.from(t),
      n = Buffer.alloc(4),
      c = Buffer.alloc(4);
    n.writeUInt32BE(data.length);
    c.writeUInt32BE(crc32(Buffer.concat([type, data])));
    return Buffer.concat([n, type, data, c]);
  };
  const h = Buffer.alloc(13);
  h.writeUInt32BE(8, 0);
  h.writeUInt32BE(8, 4);
  h[8] = 8;
  h[9] = 2;
  const rows = Buffer.alloc(8 * 25);
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++) {
      const off = y * 25 + 1 + x * 3;
      rows[off] = ((x + y) % 2) * 255;
      rows[off + 1] = 100;
      rows[off + 2] = 255 - rows[off];
    }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', h),
    chunk('IDAT', deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
function rc4(key, data) {
  const s = Uint8Array.from({ length: 256 }, (_, i) => i);
  let j = 0;
  for (let i = 0; i < 256; i++) {
    j = (j + s[i] + key[i % key.length]) & 255;
    [s[i], s[j]] = [s[j], s[i]];
  }
  let i = 0;
  j = 0;
  return Buffer.from(
    [...data].map((b) => {
      i = (i + 1) & 255;
      j = (j + s[i]) & 255;
      [s[i], s[j]] = [s[j], s[i]];
      return b ^ s[(s[i] + s[j]) & 255];
    }),
  );
}
function encrypted() {
  const md5 = (x) => createHash('md5').update(x).digest(),
    padding = Buffer.from(
      '28bf4e5e4e758a4164004e56fffa01082e2e00b6d0683e802f0ca9fe6453697a',
      'hex',
    ),
    pad = (s) =>
      Buffer.concat([Buffer.from(s, 'ascii'), padding]).subarray(0, 32),
    id = md5(Buffer.from('PDF of View owned synthetic encryption fixture')),
    owner = rc4(
      md5(pad('owned-fixture-owner')).subarray(0, 5),
      pad('owned-fixture-reader'),
    ),
    p = Buffer.alloc(4);
  p.writeInt32LE(-4);
  const key = md5(
      Buffer.concat([pad('owned-fixture-reader'), owner, p, id]),
    ).subarray(0, 5),
    u = rc4(key, padding),
    streamKey = md5(
      Buffer.concat([key, Buffer.from([5, 0, 0, 0, 0])]),
    ).subarray(0, 10),
    cipher = rc4(
      streamKey,
      Buffer.from('BT /F1 12 Tf 20 100 Td (Owned locked fixture) Tj ET'),
    );
  const bodies = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    Buffer.concat([
      Buffer.from('<< /Length ' + cipher.length + ' >>\nstream\n'),
      cipher,
      Buffer.from('\nendstream'),
    ]),
    '<< /Filter /Standard /V 1 /R 2 /Length 40 /P -4 /O <' +
      owner.toString('hex') +
      '> /U <' +
      u.toString('hex') +
      '> >>',
  ];
  const parts = [Buffer.from('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n', 'binary')],
    offsets = [0];
  let length = parts[0].length;
  for (let i = 0; i < bodies.length; i++) {
    offsets.push(length);
    const part = Buffer.concat([
      Buffer.from(i + 1 + ' 0 obj\n'),
      Buffer.isBuffer(bodies[i]) ? bodies[i] : Buffer.from(bodies[i]),
      Buffer.from('\nendobj\n'),
    ]);
    parts.push(part);
    length += part.length;
  }
  const xref = length;
  parts.push(
    Buffer.from(
      'xref\n0 7\n0000000000 65535 f \n' +
        offsets
          .slice(1)
          .map((n) => String(n).padStart(10, '0') + ' 00000 n \n')
          .join('') +
        'trailer\n<< /Size 7 /Root 1 0 R /Encrypt 6 0 R /ID [<' +
        id.toString('hex') +
        '><' +
        id.toString('hex') +
        '>] >>\nstartxref\n' +
        xref +
        '\n%%EOF\n',
    ),
  );
  return Buffer.concat(parts);
}
export async function generateParserFixtures(output) {
  const out = resolve(output);
  fs.mkdirSync(out, { recursive: true });
  if (fs.readdirSync(out).length)
    throw new Error('FIXTURE_OUTPUT_MUST_BE_EMPTY');
  const records = [];
  async function save(id, purpose, expected, draw) {
    const d = await PDFDocument.create();
    d.setTitle('Owned PDF of View ' + id + ' test fixture');
    d.setAuthor('PDF of View synthetic fixture generator');
    d.setProducer('PDF of View MIT-owned fixture generator');
    d.setCreator('PDF of View fixture generator');
    d.setCreationDate(fixed);
    d.setModificationDate(fixed);
    const font = await d.embedFont(StandardFonts.Helvetica);
    await draw(d, font);
    put(
      id,
      purpose,
      expected,
      await d.save({ useObjectStreams: false, addDefaultPage: false }),
    );
  }
  function put(id, purpose, expected, bytes) {
    const file = id + '.pdf';
    fs.writeFileSync(join(out, file), bytes, { flag: 'wx' });
    records.push({
      id,
      file,
      sha256: digest(bytes),
      byteLength: bytes.length,
      source: 'generated_by_repository_no_external_paper',
      license: 'MIT-own-synthetic-content-base14-font-references-only',
      purpose,
      expected,
    });
  }
  await save(
    'single-column',
    'Single-column page and known baseline anchors',
    {
      status: 'completed',
      pageCount: 1,
      readingOrder: [
        'Single column title',
        'Line one evidence',
        'Line two evidence',
      ],
      anchors: [{ text: 'Line one evidence', pageIndex: 0, x: 30, y: 210 }],
    },
    (d, f) => {
      const p = d.addPage([400, 300]);
      p.drawText('Single column title', { font: f, x: 30, y: 260, size: 16 });
      p.drawText('Line one evidence', { font: f, x: 30, y: 210, size: 12 });
      p.drawText('Line two evidence', { font: f, x: 30, y: 180, size: 12 });
    },
  );
  await save(
    'two-column',
    'Intentionally interleaved content stream, two columns not row interleaving',
    {
      status: 'completed',
      pageCount: 1,
      layout: 'two_column',
      readingOrder: [
        'Two-column title',
        'Left first evidence',
        'Left second evidence',
        'Left third evidence',
        'Right first evidence',
        'Right second evidence',
        'Right third evidence',
      ],
    },
    (d, f) => {
      const p = d.addPage([600, 800]);
      p.drawText('Two-column title', { font: f, x: 40, y: 750, size: 20 });
      for (let i = 0; i < 3; i++) {
        p.drawText(
          [
            'Left first evidence',
            'Left second evidence',
            'Left third evidence',
          ][i],
          { font: f, x: 40, y: 700 - i * 30, size: 14 },
        );
        p.drawText(
          [
            'Right first evidence',
            'Right second evidence',
            'Right third evidence',
          ][i],
          { font: f, x: 330, y: 700 - i * 30, size: 14 },
        );
      }
    },
  );
  for (const rotation of [0, 90, 180, 270])
    await save(
      'rotation-' + rotation,
      'Known negative origins, intersected crop, intrinsic rotation and UserUnit2',
      {
        status: 'completed',
        pageCount: 1,
        rotation,
        userUnit: 2,
        viewBox: [-80, -30, 320, 270],
        readingOrder: ['Known rotated evidence'],
        anchors: [
          { text: 'Known rotated evidence', pageIndex: 0, x: 0, y: 100 },
        ],
      },
      (d, f) => {
        const p = d.addPage([600, 400]);
        p.setMediaBox(-100, -50, 600, 400);
        p.setCropBox(-80, -30, 400, 300);
        p.setRotation(degrees(rotation));
        p.node.set(PDFName.of('UserUnit'), PDFNumber.of(2));
        p.drawText('Known rotated evidence', {
          font: f,
          x: 0,
          y: 100,
          size: 12,
        });
      },
    );
  await save(
    'multi-page',
    'Zero-based actual page sequence',
    {
      status: 'completed',
      pageCount: 3,
      readingOrder: [
        'Page zero evidence',
        'Page one evidence',
        'Page two evidence',
      ],
    },
    (d, f) => {
      for (const text of [
        'Page zero evidence',
        'Page one evidence',
        'Page two evidence',
      ]) {
        const p = d.addPage([300, 200]);
        p.drawText(text, { font: f, x: 20, y: 120, size: 12 });
      }
    },
  );
  await save(
    'raster-no-text',
    'Own generated raster without an extractable text layer; no OCR',
    { status: 'no_text', pageCount: 1, readingOrder: [] },
    async (d) => {
      const p = d.addPage([300, 200]),
        image = await d.embedPng(png());
      p.drawImage(image, { x: 30, y: 30, width: 240, height: 140 });
    },
  );
  await save(
    'ambiguous-table',
    'Repeated four-cell rows; raw text is retained but page-only downgrade, not table reconstruction',
    {
      status: 'completed',
      pageCount: 1,
      layout: 'ambiguous',
      coordinateQuality: 'page_only',
      readingOrder: [
        'Cell-A1',
        'Cell-B1',
        'Cell-C1',
        'Cell-D1',
        'Cell-A2',
        'Cell-B2',
        'Cell-C2',
        'Cell-D2',
      ],
    },
    (d, f) => {
      const p = d.addPage([500, 300]);
      for (let r = 0; r < 2; r++)
        for (let c = 0; c < 4; c++)
          p.drawText('Cell-' + String.fromCharCode(65 + c) + (r + 1), {
            font: f,
            x: 30 + c * 115,
            y: 220 - r * 30,
            size: 12,
          });
    },
  );
  await save(
    'five-pages',
    'Actual page count guard fixture',
    {
      status: 'completed',
      pageCount: 5,
      readingOrder: Array.from({ length: 5 }, (_, i) => 'Budget page ' + i),
    },
    (d, f) => {
      for (let i = 0; i < 5; i++)
        d.addPage([300, 200]).drawText('Budget page ' + i, {
          font: f,
          x: 20,
          y: 100,
          size: 12,
        });
    },
  );
  await save(
    'long-text',
    'No silent truncation when configured text/block quotas are exceeded',
    { status: 'completed', pageCount: 1, readingOrder: ['X'.repeat(300)] },
    (d, f) => {
      d.addPage([3000, 200]).drawText('X'.repeat(300), {
        font: f,
        x: 20,
        y: 100,
        size: 8,
      });
    },
  );
  put(
    'encrypted',
    'Own standard40-bit RC4 PDF, requires nonempty fixture-only password; parser must not attempt unlock',
    { errorCode: 'ENCRYPTED_PDF' },
    encrypted(),
  );
  put(
    'damaged',
    'Deliberately invalid owned PDF structure, not a recoverable truncation',
    { errorCode: 'INVALID_PDF' },
    Buffer.from('%PDF-1.7\nnot-a-valid-owned-pdf-structure\n'),
  );
  const manifest = {
    schemaVersion: 1,
    generator: 'tools/generate-parser-fixtures.mjs',
    generatorSha256: digest(fs.readFileSync(fileURLToPath(import.meta.url))),
    generatedContentTime: '2024-01-01T00:00:00.000Z',
    sourcePolicy:
      'All content invented here, no real papers/private material. Standard Base14 font names reference reader fonts; no redistributed font program is embedded. PNG is generated from our pixel pattern. RC4 is only a deterministic legacy fixture constructor, not an application encryption recommendation. Expected anchors are input baselines, not verified glyph ink bounds. Initial synthetic controls do not establish50-60-paper/300-fact quality.',
    records,
  };
  fs.writeFileSync(
    join(out, 'source-manifest.json'),
    JSON.stringify(manifest, null, 2) + '\n',
    { flag: 'wx' },
  );
  return manifest;
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const args = process.argv.slice(2);
  if (args.length !== 2 || args[0] !== '--output')
    throw new Error('EXPECTED_EXPLICIT_FIXTURE_OUTPUT');
  const m = await generateParserFixtures(args[1]);
  console.log(
    JSON.stringify({
      fixtures: m.records.length,
      manifest: 'source-manifest.json',
      allContentOwnedSynthetic: true,
      noExternalRequests: true,
    }),
  );
}
