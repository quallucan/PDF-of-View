import { createHash } from 'node:crypto';
import type {
  ParseCandidate,
  ParsePublication,
  ParseConfig,
  EvidenceBlock,
  ParseArtifact,
} from '@pdf-of-view/contracts/parsing-types';
import {
  validateParseArtifact,
  validateEvidenceBlock,
  validateParseCandidate,
  validateParseConfig,
  validParseTime,
} from '../storage/parsing-contracts.js';
export class ParseContractError extends Error {
  constructor(public readonly code: string) {
    super(code);
    this.name = 'ParseContractError';
  }
}
function invalidCanonical(): never {
  throw new ParseContractError('INVALID_CANONICAL_VALUE');
}
export function canonicalJson(value: unknown): string {
  const seen = new Set<object>();
  function visit(v: unknown, depth: number): string {
    if (depth > 32) return invalidCanonical();
    if (v === null || typeof v === 'boolean' || typeof v === 'string')
      return JSON.stringify(v);
    if (typeof v === 'number')
      return Number.isFinite(v) ? JSON.stringify(v) : invalidCanonical();
    if (typeof v !== 'object' || seen.has(v)) return invalidCanonical();
    if (
      !Array.isArray(v) &&
      Object.getPrototypeOf(v) !== Object.prototype &&
      Object.getPrototypeOf(v) !== null
    )
      return invalidCanonical();
    if (Reflect.ownKeys(v).some((k) => typeof k !== 'string'))
      return invalidCanonical();
    seen.add(v);
    try {
      const desc = Object.getOwnPropertyDescriptors(v);
      if (Array.isArray(v)) {
        if (Object.keys(v).length !== v.length) return invalidCanonical();
        const values = [];
        for (let i = 0; i < v.length; i++) {
          const d = desc[String(i)];
          if (!d || !('value' in d)) return invalidCanonical();
          values.push(visit(d.value, depth + 1));
        }
        return '[' + values.join(',') + ']';
      }
      const keys = Object.keys(v).sort();
      if (Object.keys(desc).length !== keys.length) return invalidCanonical();
      return (
        '{' +
        keys
          .map((k) => {
            const d = desc[k]!;
            if (!('value' in d)) return invalidCanonical();
            return JSON.stringify(k) + ':' + visit(d.value, depth + 1);
          })
          .join(',') +
        '}'
      );
    } finally {
      seen.delete(v);
    }
  }
  return visit(value, 0);
}
const sha = (value: string | Uint8Array) =>
  createHash('sha256').update(value).digest('hex');
function stableId(domain: string, value: string): string {
  const bytes = createHash('sha256')
    .update(domain + '\0' + value)
    .digest()
    .subarray(0, 16);
  bytes[6] = (bytes[6]! & 15) | 128;
  bytes[8] = (bytes[8]! & 63) | 128;
  const h = bytes.toString('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
export function parseConfigHash(config: ParseConfig): string {
  if (!validateParseConfig(config))
    throw new ParseContractError('INVALID_PARSE_CONFIG');
  return sha(canonicalJson(config));
}
export function createParsePublication(
  candidate: ParseCandidate,
  createdAt: string,
): ParsePublication {
  if (!validateParseCandidate(candidate))
    throw new ParseContractError('INVALID_PARSE_RESULT');
  if (!validParseTime(createdAt))
    throw new ParseContractError('INVALID_PARSE_CREATED_AT');
  const canonical = canonicalJson(candidate),
    value = JSON.parse(canonical) as ParseCandidate,
    resultSha256 = sha(canonical),
    id = stableId('pdf-of-view/parse-result/v1', resultSha256),
    blocks: EvidenceBlock[] = [];
  const pages = value.pages.map((p) => {
    const items = p.blocks.map((b) => {
      const block: EvidenceBlock = {
        schemaVersion: 1,
        id: stableId(
          'pdf-of-view/evidence/v1',
          `${id}/${p.pageIndex}/${b.order}/${b.sourceItemIndex}`,
        ),
        parseArtifactId: id,
        documentVersionId: value.documentVersionId,
        pdfSha256: value.pdfSha256,
        parserVersion: value.parserVersion,
        configVersion: value.configVersion,
        configSha256: value.configSha256,
        pageIndex: p.pageIndex,
        blockIndex: b.order,
        sourceItemIndex: b.sourceItemIndex,
        text: b.text,
        coordinateQuality: b.coordinateQuality,
        rect: b.rect,
        coordinateReason: b.coordinateReason,
      };
      if (!validateEvidenceBlock(block))
        throw new ParseContractError('INVALID_PARSE_RESULT');
      blocks.push(block);
      return block;
    });
    return {
      pageIndex: p.pageIndex,
      geometry: p.geometry,
      layout: p.layout,
      sourceItemCount: p.sourceItemCount,
      blocks: items,
      errorCode: p.errorCode,
    };
  });
  const content = Buffer.from(
    canonicalJson({ ...value, artifactId: id, resultSha256, pages }),
    'utf8',
  );
  if (content.length > 33554432)
    throw new ParseContractError('PARSE_OUTPUT_LIMIT');
  const objectSha256 = sha(content),
    summaries: ParseArtifact['pages'] = value.pages.map((p) => ({
      pageIndex: p.pageIndex,
      geometry: p.geometry,
      layout: p.layout,
      sourceItemCount: p.sourceItemCount,
      errorCode: p.errorCode,
      blockCount: p.blocks.length,
      textCharacters: p.blocks.reduce((n, b) => n + b.text.length, 0),
    }));
  const artifact: ParseArtifact = {
    schemaVersion: 1,
    id,
    documentVersionId: value.documentVersionId,
    pdfSha256: value.pdfSha256,
    parserVersion: value.parserVersion,
    configVersion: value.configVersion,
    configSha256: value.configSha256,
    resultSha256,
    objectSha256,
    objectRef: `blobs/${objectSha256.slice(0, 2)}/${objectSha256}`,
    byteLength: content.length,
    status: value.status,
    pageCount: value.pageCount,
    pages: summaries,
    blockCount: blocks.length,
    textCharacters: blocks.reduce((n, b) => n + b.text.length, 0),
    quality: {
      exactBlocks: blocks.filter((b) => b.coordinateQuality === 'exact').length,
      approximateBlocks: blocks.filter(
        (b) => b.coordinateQuality === 'approximate',
      ).length,
      pageOnlyBlocks: blocks.filter((b) => b.coordinateQuality === 'page_only')
        .length,
      textPages: summaries.filter((p) => p.blockCount > 0).length,
      noTextPages: summaries.filter(
        (p) => p.errorCode === 'NO_EXTRACTABLE_TEXT',
      ).length,
      failedPages: summaries.filter(
        (p) =>
          p.blockCount === 0 &&
          p.errorCode !== null &&
          p.errorCode !== 'NO_EXTRACTABLE_TEXT',
      ).length,
    },
    errors: summaries
      .filter((p) => p.errorCode !== null)
      .map((p) => ({ pageIndex: p.pageIndex, code: p.errorCode! })),
    createdAt,
  };
  if (!validateParseArtifact(artifact))
    throw new ParseContractError('INVALID_PARSE_RESULT');
  return { artifact, blocks, content };
}
