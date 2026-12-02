import { readFileSync, lstatSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type {
  ParseRequest,
  ParseCandidate,
  CandidateBlock,
  CandidatePage,
  PageGeometry,
} from '@pdf-of-view/contracts/parsing-types';
import { createPageGeometry, normalizePdfRect } from './coordinates.js';
import type {
  PageGeometry as CoordinatePageGeometry,
  PdfBox,
} from './coordinates.js';
import { readingOrder } from './layout.js';
import { ParserError } from './errors.js';
import { LITE_PAGE_PROFILE, PARSER_VERSION } from './policy.js';
const forbiddenText = /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/;
// Plain text cannot substantiate a private-use glyph without a reliable mapping.
const liteUnresolvedText = /[\ufffd\p{Co}]/u;
type Style = { ascent?: number; descent?: number; vertical?: boolean };
type TextItem = {
  str: string;
  transform: number[];
  width: number;
  height: number;
  fontName: string;
  dir?: string;
};
type Page = {
  view: number[];
  rotate: number;
  userUnit: number;
  getTextContent(
    options: Record<string, unknown>,
  ): Promise<{ items: unknown[]; styles: Record<string, Style> }>;
  cleanup(): void;
};
type Document = { numPages: number; getPage(index: number): Promise<Page> };
type LoadingTask = { promise: Promise<Document>; destroy(): Promise<void> };
type Engine = {
  version: string;
  GlobalWorkerOptions: { workerSrc: string };
  getDocument(options: Record<string, unknown>): LoadingTask;
};
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..'),
  engineRoot = join(root, 'node_modules/pdfjs-dist');
function resourcePolicy(): Record<string, string> {
  const p = JSON.parse(
    readFileSync(
      new URL('./pdfjs-resource-manifest.json', import.meta.url),
      'utf8',
    ),
  ) as { package?: unknown; version?: unknown; files?: Record<string, string> };
  if (
    p.package !== 'pdfjs-dist' ||
    p.version !== '6.5.438' ||
    !p.files ||
    Object.keys(p.files).length !== 184
  )
    throw new ParserError('PARSER_RESOURCE_POLICY_REQUIRED');
  for (const [name, sha] of Object.entries(p.files)) {
    if (
      !/^(?:legacy\/build\/pdf(?:\.worker)?\.mjs|package\.json|LICENSE|cmaps\/(?:LICENSE|[A-Za-z0-9_-]+\.bcmap)|standard_fonts\/(?:LICENSE_FOXIT|Foxit[A-Za-z0-9]+\.pfb))$/.test(
        name,
      ) ||
      !/^[a-f0-9]{64}$/.test(sha)
    )
      throw new ParserError('PARSER_RESOURCE_POLICY_REQUIRED');
    const path = join(engineRoot, name);
    if (
      !lstatSync(path).isFile() ||
      lstatSync(path).isSymbolicLink() ||
      createHash('sha256').update(readFileSync(path)).digest('hex') !== sha
    )
      throw new ParserError('PARSER_RESOURCE_HASH_MISMATCH');
  }
  return p.files;
}
function estimatedBlock(
  item: TextItem,
  style: Style | undefined,
  geometry: CoordinatePageGeometry | null,
  index: number,
  order: number,
): CandidateBlock {
  const base = { sourceItemIndex: index, order, text: item.str };
  const pageOnly = (
    reason: CandidateBlock['coordinateReason'],
  ): CandidateBlock => ({
    ...base,
    coordinateQuality: 'page_only',
    rect: null,
    coordinateReason: reason,
  });
  const t = item.transform;
  if (
    !geometry ||
    !style ||
    style.vertical ||
    item.dir === 'rtl' ||
    !Array.isArray(t) ||
    t.length !== 6 ||
    !t.every((n) => typeof n === 'number' && Number.isFinite(n))
  )
    return pageOnly('MISSING_GEOMETRY');
  const [a, b, c, d, e, f] = t as [
      number,
      number,
      number,
      number,
      number,
      number,
    ],
    horizontal = Math.hypot(a, b),
    vertical = Math.hypot(c, d),
    ascent = style.ascent,
    descent = style.descent;
  if (
    !Number.isFinite(item.width) ||
    item.width <= 0 ||
    horizontal <= 0 ||
    vertical <= 0 ||
    typeof ascent !== 'number' ||
    typeof descent !== 'number' ||
    !Number.isFinite(ascent) ||
    !Number.isFinite(descent) ||
    ascent <= descent ||
    Math.abs(ascent) > 5 ||
    Math.abs(descent) > 5 ||
    Math.abs((a * c + b * d) / (horizontal * vertical)) > 0.01
  )
    return pageOnly('INVALID_GEOMETRY');
  const advance = [
      (a / horizontal) * item.width,
      (b / horizontal) * item.width,
    ],
    points = [descent, ascent].flatMap((offset) => [
      [e + c * offset, f + d * offset],
      [e + advance[0]! + c * offset, f + advance[1]! + d * offset],
    ]),
    xs = points.map((p) => p[0]!),
    ys = points.map((p) => p[1]!),
    box: PdfBox = [
      Math.min(...xs),
      Math.min(...ys),
      Math.max(...xs),
      Math.max(...ys),
    ],
    located = normalizePdfRect(box, geometry);
  return {
    ...base,
    coordinateQuality: located.quality,
    rect: located.rect,
    coordinateReason:
      located.reason === 'CLIPPED'
        ? 'CLIPPED'
        : located.rect
          ? 'FONT_METRICS_ESTIMATE'
          : located.reason === 'INVALID_RECT'
            ? 'INVALID_GEOMETRY'
            : 'COORDINATES_UNRELIABLE',
  };
}
function geometry(
  page: Page,
): { coordinate: CoordinatePageGeometry; portable: PageGeometry } | null {
  try {
    const v = page.view as [number, number, number, number],
      coordinate = createPageGeometry({
        mediaBox: v,
        rotation: page.rotate,
        userUnit: page.userUnit,
      });
    return {
      coordinate,
      portable: {
        viewBox: [...coordinate.cropBox],
        rotation: coordinate.rotation,
        userUnit: coordinate.userUnit,
        width: coordinate.width,
        height: coordinate.height,
        origin: 'top_left',
        unit: 'pt',
      },
    };
  } catch {
    return null;
  }
}
export async function parsePdfBytes(
  bytes: Uint8Array,
  request: ParseRequest,
): Promise<ParseCandidate> {
  if (
    bytes.length < 8 ||
    Buffer.from(bytes.subarray(0, 5)).toString('ascii') !== '%PDF-'
  )
    throw new ParserError('INVALID_PDF');
  const files = resourcePolicy();
  class LocalBinaryDataFactory {
    async fetch({ kind, filename }: { kind: string; filename: string }) {
      if (
        typeof filename !== 'string' ||
        !['cMapUrl', 'standardFontDataUrl'].includes(kind) ||
        !/^[A-Za-z0-9_-]+\.(?:bcmap|pfb)$/.test(filename)
      )
        throw new ParserError('PARSER_RESOURCE_DENIED');
      const file =
        (kind === 'cMapUrl' ? 'cmaps/' : 'standard_fonts/') + filename;
      if (!Object.hasOwn(files, file))
        throw new ParserError('PARSER_RESOURCE_DENIED');
      const data = readFileSync(join(engineRoot, file));
      if (createHash('sha256').update(data).digest('hex') !== files[file])
        throw new ParserError('PARSER_RESOURCE_HASH_MISMATCH');
      return new Uint8Array(data);
    }
  }
  class NoCanvasFactory {
    create(): never {
      throw new ParserError('RENDERING_DISABLED');
    }
    reset(): never {
      throw new ParserError('RENDERING_DISABLED');
    }
    destroy() {}
  }
  const engine = (await import(
    pathToFileURL(join(engineRoot, 'legacy/build/pdf.mjs')).href
  )) as Engine;
  if (engine.version !== '6.5.438' || typeof engine.getDocument !== 'function')
    throw new ParserError('UNSUPPORTED_PARSER_VERSION');
  engine.GlobalWorkerOptions.workerSrc = pathToFileURL(
    join(engineRoot, 'legacy/build/pdf.worker.mjs'),
  ).href;
  const task = engine.getDocument({
    data: new Uint8Array(bytes),
    useSystemFonts: false,
    disableFontFace: true,
    isEvalSupported: false,
    useWasm: false,
    useWorkerFetch: false,
    enableXfa: false,
    stopAtErrors: true,
    maxImageSize: 0,
    isOffscreenCanvasSupported: false,
    isImageDecoderSupported: false,
    BinaryDataFactory: LocalBinaryDataFactory,
    CanvasFactory: NoCanvasFactory,
    verbosity: 0,
  });
  try {
    const document = await task.promise;
    if (!Number.isSafeInteger(document.numPages) || document.numPages < 1)
      throw new ParserError('INVALID_PDF');
    if (document.numPages > request.config.maxPages)
      throw new ParserError('PDF_PAGE_LIMIT');
    const pages: CandidatePage[] = [],
      lite = request.config.version === LITE_PAGE_PROFILE;
    const unresolved = (text: string) =>
      lite ? liteUnresolvedText.test(text) : text.includes('\ufffd');
    let blockCount = 0,
      characters = 0,
      outputBytes = 0;
    function appendPage(page: CandidatePage) {
      // Bound accumulation as we go; main still checks the complete response.
      if (lite) {
        outputBytes += Buffer.byteLength(JSON.stringify(page)) + 1;
        if (outputBytes > request.budget.maxOutputBytes)
          throw new ParserError('PARSE_OUTPUT_LIMIT');
      }
      pages.push(page);
    }
    for (let index = 0; index < document.numPages; index++) {
      if (lite) {
        blockCount = 0;
        characters = 0;
      }
      let page: Page | undefined,
        g: ReturnType<typeof geometry> = null;
      try {
        page = await document.getPage(index + 1);
        g = geometry(page);
        const content = await page.getTextContent({
          includeMarkedContent: false,
          disableNormalization: true,
        });
        if (!Array.isArray(content.items) || content.items.length > 100000)
          throw new ParserError('PDF_BLOCK_LIMIT');
        const blocks: CandidateBlock[] = [];
        for (let itemIndex = 0; itemIndex < content.items.length; itemIndex++) {
          const item = content.items[itemIndex];
          if (
            !item ||
            typeof item !== 'object' ||
            !('str' in item) ||
            typeof item.str !== 'string'
          )
            continue;
          const damaged = forbiddenText.test(item.str);
          if (!item.str.trim() && !(lite && damaged)) continue;
          if (damaged && !lite) throw new ParserError('INVALID_PDF_TEXT');
          if (item.str.length > request.config.maxBlockCharacters)
            throw new ParserError('PDF_BLOCK_TEXT_LIMIT');
          characters += item.str.length;
          blockCount++;
          if (characters > request.config.maxTextCharacters)
            throw new ParserError('PDF_TEXT_LIMIT');
          if (blockCount > request.config.maxBlocks)
            throw new ParserError('PDF_BLOCK_LIMIT');
          const text = item as TextItem;
          blocks.push(
            estimatedBlock(
              damaged
                ? {
                    ...text,
                    str: text.str.replace(
                      new RegExp(forbiddenText, 'g'),
                      '\ufffd',
                    ),
                  }
                : text,
              content.styles?.[text.fontName],
              g?.coordinate ?? null,
              itemIndex,
              blocks.length,
            ),
          );
        }
        const ordered = readingOrder(blocks, g?.coordinate.rotation ?? 0),
          errorCode =
            blocks.length === 0
              ? 'NO_EXTRACTABLE_TEXT'
              : !g
                ? 'PAGE_GEOMETRY_UNRELIABLE'
                : blocks.some((b) => unresolved(b.text))
                  ? 'UNSUPPORTED_TEXT_ENCODING'
                  : null;
        appendPage({
          pageIndex: index,
          geometry: g?.portable ?? null,
          layout: ordered.layout,
          sourceItemCount: content.items.length,
          blocks: lite
            ? ordered.blocks.map((b) =>
                unresolved(b.text)
                  ? {
                      ...b,
                      coordinateQuality: 'page_only',
                      rect: null,
                      coordinateReason: 'COORDINATES_UNRELIABLE',
                    }
                  : b,
              )
            : ordered.blocks,
          errorCode,
        });
      } catch (error) {
        if (error instanceof ParserError) throw error;
        appendPage({
          pageIndex: index,
          geometry: g?.portable ?? null,
          layout: 'no_text',
          sourceItemCount: 0,
          blocks: [],
          errorCode: 'PAGE_TEXT_FAILED',
        });
      } finally {
        page?.cleanup();
      }
    }
    const status = pages.every((p) => p.errorCode === 'NO_EXTRACTABLE_TEXT')
      ? 'no_text'
      : pages.some((p) => p.errorCode !== null)
        ? 'partial'
        : 'completed';
    return {
      schemaVersion: 1,
      documentVersionId: request.documentVersionId,
      pdfSha256: request.pdfSha256,
      parserVersion: PARSER_VERSION,
      configVersion: request.config.version,
      configSha256: request.configSha256,
      status,
      pageCount: document.numPages,
      pages,
    };
  } finally {
    await task.destroy();
  }
}
