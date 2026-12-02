import { Ajv } from 'ajv';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import type {
  ParseArtifact,
  EvidenceBlock,
  ParseCandidate,
  ParseConfig,
  PageGeometry,
  ParsePageError,
  ParseStatus,
} from '@pdf-of-view/contracts/parsing-types';
const require = createRequire(import.meta.url),
  ajv = new Ajv({ strict: true, ownProperties: true });
const evidenceSchema = JSON.parse(
  readFileSync(
    require.resolve('@pdf-of-view/contracts/schema/evidence-block'),
    'utf8',
  ),
);
const artifactSchema = JSON.parse(
  readFileSync(
    require.resolve('@pdf-of-view/contracts/schema/parse-artifact'),
    'utf8',
  ),
);
ajv.addSchema(evidenceSchema);
ajv.addSchema(artifactSchema);
const evidenceCheck = ajv.getSchema(
  'https://pdf-of-view.invalid/schema/evidence-block',
)!;
const artifactCheck = ajv.getSchema(
  'https://pdf-of-view.invalid/schema/parse-artifact',
)!;
const candidateCheck = ajv.compile({
  $ref: 'https://pdf-of-view.invalid/schema/parse-artifact#/$defs/candidate',
});
const configCheck = ajv.compile({
  $ref: 'https://pdf-of-view.invalid/schema/parse-artifact#/$defs/config',
});
function plain(value: unknown, seen = new Set<object>(), depth = 0): boolean {
  if (depth > 32) return false;
  if (value === null || typeof value === 'string' || typeof value === 'boolean')
    return true;
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value !== 'object' || seen.has(value)) return false;
  if (
    !Array.isArray(value) &&
    Object.getPrototypeOf(value) !== Object.prototype &&
    Object.getPrototypeOf(value) !== null
  )
    return false;
  const entries = Object.getOwnPropertyDescriptors(value);
  if (Reflect.ownKeys(value).some((k) => typeof k !== 'string')) return false;
  seen.add(value);
  try {
    if (Array.isArray(value)) {
      if (Object.keys(value).length !== value.length) return false;
      for (let i = 0; i < value.length; i++) {
        const d = entries[String(i)];
        if (!d || !('value' in d) || !plain(d.value, seen, depth + 1))
          return false;
      }
      return true;
    }
    return Object.values(entries).every(
      (d) => 'value' in d && plain(d.value, seen, depth + 1),
    );
  } finally {
    seen.delete(value);
  }
}
export function validParseTime(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString() === value
  );
}
function geometryValid(g: PageGeometry | null): boolean {
  if (g === null) return true;
  const [x0, y0, x1, y1] = g.viewBox;
  if (x0 >= x1 || y0 >= y1) return false;
  const w = (x1 - x0) * g.userUnit,
    h = (y1 - y0) * g.userUnit,
    rotated = g.rotation === 90 || g.rotation === 270;
  const close = (a: number, b: number) =>
    Number.isFinite(a) &&
    Number.isFinite(b) &&
    Math.abs(a - b) <= Math.max(1e-6, Math.abs(b) * 1e-9);
  return close(g.width, rotated ? h : w) && close(g.height, rotated ? w : h);
}
function rectValid(value: EvidenceBlock['rect']): boolean {
  return (
    value === null || (value.left < value.right && value.top < value.bottom)
  );
}
function parseStatus(
  pages: { blockCount: number; errorCode: ParsePageError }[],
): ParseStatus {
  if (
    pages.every(
      (p) => p.blockCount === 0 && p.errorCode === 'NO_EXTRACTABLE_TEXT',
    )
  )
    return 'no_text';
  return pages.some((p) => p.errorCode !== null) ? 'partial' : 'completed';
}
export function validateParseConfig(value: unknown): value is ParseConfig {
  return plain(value) && configCheck(value) === true;
}
export function validateEvidenceBlock(value: unknown): value is EvidenceBlock {
  if (!plain(value) || !evidenceCheck(value)) return false;
  const v = value as EvidenceBlock;
  return v.text.trim().length > 0 && rectValid(v.rect);
}
export function validateParseCandidate(
  value: unknown,
): value is ParseCandidate {
  if (!plain(value) || !candidateCheck(value)) return false;
  const v = value as ParseCandidate;
  if (v.pages.length !== v.pageCount) return false;
  let blocks = 0,
    characters = 0;
  for (let i = 0; i < v.pages.length; i++) {
    const p = v.pages[i]!;
    if (p.pageIndex !== i || !geometryValid(p.geometry)) return false;
    if (
      (p.blocks.length === 0) !== (p.layout === 'no_text') ||
      (p.blocks.length === 0 && p.errorCode === null) ||
      (p.blocks.length > 0 && p.errorCode === 'NO_EXTRACTABLE_TEXT')
    )
      return false;
    if (
      p.geometry === null &&
      p.blocks.length > 0 &&
      p.errorCode !== 'PAGE_GEOMETRY_UNRELIABLE'
    )
      return false;
    const indices = new Set<number>();
    for (let n = 0; n < p.blocks.length; n++) {
      const b = p.blocks[n]!;
      if (
        b.order !== n ||
        b.sourceItemIndex >= p.sourceItemCount ||
        indices.has(b.sourceItemIndex) ||
        !b.text.trim() ||
        !rectValid(b.rect)
      )
        return false;
      // This adapter has typographic estimates, not verified glyph-ink boxes.
      if (
        b.coordinateQuality === 'exact' ||
        (p.geometry === null && b.coordinateQuality !== 'page_only')
      )
        return false;
      indices.add(b.sourceItemIndex);
      blocks++;
      characters += b.text.length;
    }
  }
  return (
    blocks <= 50000 &&
    characters <= 8000000 &&
    v.status ===
      parseStatus(
        v.pages.map((p) => ({
          blockCount: p.blocks.length,
          errorCode: p.errorCode,
        })),
      )
  );
}
export function validateParseArtifact(value: unknown): value is ParseArtifact {
  if (!plain(value) || !artifactCheck(value)) return false;
  const v = value as ParseArtifact;
  if (
    !validParseTime(v.createdAt) ||
    v.objectRef !== `blobs/${v.objectSha256.slice(0, 2)}/${v.objectSha256}` ||
    v.pages.length !== v.pageCount
  )
    return false;
  let blocks = 0,
    characters = 0,
    textPages = 0,
    noTextPages = 0,
    failedPages = 0,
    unlocated = 0;
  const errors: ParseArtifact['errors'] = [];
  for (let i = 0; i < v.pages.length; i++) {
    const p = v.pages[i]!;
    if (
      p.pageIndex !== i ||
      !geometryValid(p.geometry) ||
      (p.blockCount === 0) !== (p.textCharacters === 0) ||
      p.textCharacters < p.blockCount ||
      p.blockCount > p.sourceItemCount
    )
      return false;
    if (
      (p.blockCount === 0) !== (p.layout === 'no_text') ||
      (p.blockCount === 0 && p.errorCode === null) ||
      (p.blockCount > 0 && p.errorCode === 'NO_EXTRACTABLE_TEXT')
    )
      return false;
    blocks += p.blockCount;
    characters += p.textCharacters;
    if (p.blockCount > 0) textPages++;
    if (p.errorCode === 'NO_EXTRACTABLE_TEXT') noTextPages++;
    else if (p.errorCode !== null && p.blockCount === 0) failedPages++;
    if (p.geometry === null) unlocated += p.blockCount;
    if (p.errorCode !== null)
      errors.push({ pageIndex: p.pageIndex, code: p.errorCode });
  }
  return (
    blocks === v.blockCount &&
    characters === v.textCharacters &&
    v.quality.exactBlocks +
      v.quality.approximateBlocks +
      v.quality.pageOnlyBlocks ===
      blocks &&
    v.quality.pageOnlyBlocks >= unlocated &&
    v.quality.textPages === textPages &&
    v.quality.noTextPages === noTextPages &&
    v.quality.failedPages === failedPages &&
    v.errors.length === errors.length &&
    v.errors.every(
      (e, i) =>
        e.pageIndex === errors[i]!.pageIndex && e.code === errors[i]!.code,
    ) &&
    v.status === parseStatus(v.pages)
  );
}
