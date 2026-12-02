import { readFileSync, lstatSync, realpathSync, existsSync } from 'node:fs';
import { dirname, resolve, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { verifyBuildReceipt } from './build-provenance.mjs';
import { canonicalJson } from '../services/host/dist/parsing/artifacts.js';
import {
  validateParseArtifact,
  validateEvidenceBlock,
  validParseTime,
} from '../services/host/dist/storage/parsing-contracts.js';
import {
  assertJob,
  validateDocumentVersion,
  validatePaper,
} from '../services/host/dist/storage/contracts.js';
const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..'),
  sha = (b) => createHash('sha256').update(b).digest('hex'),
  hex = (v) => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v),
  object = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const fail = (code) => {
    throw new Error(code);
  },
  invalid = () => fail('INVALID_PARSING_EVIDENCE');
export function validateB05Metadata(r, e) {
  if (
    !object(r) ||
    r.schemaVersion !== 1 ||
    r.kind !== 'B05-owned-synthetic-parsing' ||
    r.generatedBy !== 'tools/b05-parse-check.mjs' ||
    r.mock !== false ||
    r.status !== 'passed' ||
    r.scope !== 'b05_development_synthetic_text_only' ||
    !hex(r.sourceFingerprint) ||
    !hex(r.buildReceiptSha256) ||
    !hex(r.corpusManifestSha256) ||
    !object(r.runtime) ||
    r.runtime.node !== e.nodeVersion ||
    !/^\d+\.\d+\.\d+$/.test(r.runtime.sqlite ?? '') ||
    !['win32', 'darwin', 'linux'].includes(r.runtime.platform) ||
    !['x64', 'arm64'].includes(r.runtime.arch) ||
    !validParseTime(r.startedAt) ||
    !validParseTime(r.finishedAt) ||
    Date.parse(r.finishedAt) < Date.parse(r.startedAt) ||
    Date.parse(r.finishedAt) - Date.parse(r.startedAt) > 600000
  )
    return invalid();
  if (r.sourceFingerprint !== e.sourceFingerprint)
    fail('PARSING_SOURCE_MISMATCH');
  if (r.corpusManifestSha256 !== e.corpusManifestSha256)
    fail('PARSING_FIXTURE_MISMATCH');
  if (
    !Array.isArray(r.cases) ||
    r.cases.length !== e.cases.length ||
    !r.cases.length
  )
    return invalid();
  for (let i = 0; i < e.cases.length; i++) {
    const c = r.cases[i],
      expected = e.cases[i];
    if (
      !object(c) ||
      c.id !== expected.id ||
      c.fixtureSha256 !== expected.sha256 ||
      c.snapshot !== 'snapshots/' + expected.id + '.json' ||
      !hex(c.snapshotSha256) ||
      c.matched !== true
    )
      return invalid();
  }
  for (const [key, file] of [
    ['guards', 'guards.json'],
    ['readback', 'readback.json'],
    ['evidenceReceipt', 'build-receipt.json'],
  ])
    if (!object(r[key]) || r[key].file !== file || !hex(r[key].sha256))
      return invalid();
  if (
    r.readback.separateProcess !== true ||
    r.evidenceReceipt.sha256 !== r.buildReceiptSha256
  )
    return invalid();
}
function baseline(g, x, y) {
  const [x0, y0, x1, y1] = g.viewBox,
    dx = (x - x0) / (x1 - x0),
    dy = (y - y0) / (y1 - y0);
  switch (g.rotation) {
    case 0:
      return [dx, 1 - dy];
    case 90:
      return [dy, dx];
    case 180:
      return [1 - dx, dy];
    case 270:
      return [1 - dy, 1 - dx];
    default:
      return invalid();
  }
}
export function compareB05Snapshot(s, record) {
  if (
    !object(s) ||
    s.fixtureId !== record.id ||
    !validatePaper(s.paper) ||
    !validateDocumentVersion(s.source) ||
    s.source.paperId !== s.paper.id ||
    s.source.pdfSha256 !== record.sha256 ||
    s.source.byteLength !== record.byteLength ||
    !object(s.outcome) ||
    s.outcome.documentVersionId !== s.source.id ||
    !Array.isArray(s.blocks) ||
    !Number.isFinite(s.elapsedMs) ||
    s.elapsedMs < 0
  )
    return invalid();
  try {
    assertJob(s.job);
  } catch {
    return invalid();
  }
  if (s.job.id !== s.outcome.jobId || s.job.paperId !== s.paper.id)
    return invalid();
  if (record.expected.errorCode) {
    if (
      s.outcome.status !== 'failed' ||
      s.outcome.code !== record.expected.errorCode ||
      s.outcome.parseArtifactId !== null ||
      s.artifact !== null ||
      s.blocks.length ||
      s.job.status !== 'failed' ||
      s.job.failureCode !== record.expected.errorCode
    )
      return invalid();
    return { blocks: 0, artifact: false };
  }
  const a = s.artifact,
    m = s.outcome.metrics;
  if (
    !validateParseArtifact(a) ||
    a.documentVersionId !== s.source.id ||
    a.pdfSha256 !== record.sha256 ||
    a.id !== s.outcome.parseArtifactId ||
    a.status !== record.expected.status ||
    s.outcome.status !== record.expected.status ||
    a.pageCount !== record.expected.pageCount ||
    s.blocks.length !== a.blockCount ||
    !object(m) ||
    m.nodeVersion !== '24.22.2' ||
    !object(m.nodePermission) ||
    ['addons', 'child', 'worker', 'fsWrite'].some(
      (k) => m.nodePermission[k] !== false,
    )
  )
    return invalid();
  if (
    s.job.status !== (a.status === 'completed' ? 'completed' : 'partial') ||
    s.job.checkpoint?.parseArtifactId !== a.id ||
    s.job.checkpoint?.documentVersionId !== s.source.id
  )
    return invalid();
  if (
    canonicalJson(s.blocks.map((b) => b.text)) !==
    canonicalJson(record.expected.readingOrder)
  )
    return invalid();
  for (const b of s.blocks) {
    if (
      !validateEvidenceBlock(b) ||
      b.parseArtifactId !== a.id ||
      b.documentVersionId !== a.documentVersionId ||
      b.pdfSha256 !== a.pdfSha256 ||
      b.parserVersion !== a.parserVersion ||
      b.configSha256 !== a.configSha256 ||
      b.pageIndex >= a.pageCount ||
      b.coordinateQuality === 'exact'
    )
      return invalid();
  }
  for (const p of a.pages) {
    if (record.expected.layout && p.layout !== record.expected.layout)
      return invalid();
    if (
      record.expected.viewBox &&
      (canonicalJson(p.geometry?.viewBox) !==
        canonicalJson(record.expected.viewBox) ||
        p.geometry?.rotation !== record.expected.rotation ||
        p.geometry?.userUnit !== record.expected.userUnit)
    )
      return invalid();
  }
  if (
    record.expected.coordinateQuality &&
    s.blocks.some(
      (b) =>
        b.coordinateQuality !== record.expected.coordinateQuality ||
        b.rect !== null,
    )
  )
    return invalid();
  for (const anchor of record.expected.anchors ?? []) {
    const g = a.pages[anchor.pageIndex]?.geometry,
      b = s.blocks.find(
        (b) => b.pageIndex === anchor.pageIndex && b.text === anchor.text,
      );
    if (!g || !b?.rect || b.coordinateQuality !== 'approximate')
      return invalid();
    const [x, y] = baseline(g, anchor.x, anchor.y),
      box = b.rect;
    if (
      box.left > x + 1e-6 ||
      box.right < x - 1e-6 ||
      box.top > y + 1e-6 ||
      box.bottom < y - 1e-6
    )
      return invalid();
  }
  if (
    a.status === 'no_text' &&
    (s.blocks.length ||
      s.outcome.code !== 'NO_EXTRACTABLE_TEXT' ||
      s.job.failureCode !== 'NO_EXTRACTABLE_TEXT')
  )
    return invalid();
  return { blocks: s.blocks.length, artifact: true };
}
function bytesBelow(base, path, expected, max = 32 * 1024 * 1024) {
  if (
    typeof path !== 'string' ||
    path.includes('\\') ||
    path.includes(':') ||
    path.startsWith('/') ||
    path.split('/').some((s) => !s || s === '.' || s === '..')
  )
    return invalid();
  const file = join(base, path);
  if (!existsSync(file)) return invalid();
  let current = base;
  for (const part of path.split('/')) {
    current = join(current, part);
    if (lstatSync(current).isSymbolicLink()) return invalid();
  }
  const stat = lstatSync(file);
  if (
    !stat.isFile() ||
    stat.nlink !== 1 ||
    stat.size > max ||
    relative(realpathSync(base), realpathSync(file)).replaceAll('\\', '/') !==
      path
  )
    return invalid();
  const b = readFileSync(file);
  if (b.length > max || (expected && sha(b) !== expected)) return invalid();
  return b;
}
const parsed = (b) => {
  try {
    return JSON.parse(b.toString('utf8'));
  } catch {
    return invalid();
  }
};
export async function verifyB05(
  rootInput = projectRoot,
  reportPath = process.env.POV_B05_PARSING_REPORT,
) {
  if (!reportPath) fail('PARSING_EVIDENCE_REQUIRED');
  const root = realpathSync(rootInput),
    path = resolve(reportPath),
    base = dirname(path);
  if (
    lstatSync(path).isSymbolicLink() ||
    lstatSync(path).size > 2 * 1024 * 1024
  )
    return invalid();
  const report = parsed(readFileSync(path)),
    receipt = await verifyBuildReceipt(root),
    corpusBytes = readFileSync(
      join(root, 'tests/fixtures/pdfs/source-manifest.json'),
    ),
    corpus = parsed(corpusBytes),
    runtime = parsed(
      readFileSync(join(root, 'platform/runtime/manifest.json')),
    );
  validateB05Metadata(report, {
    sourceFingerprint: receipt.source.fingerprint,
    corpusManifestSha256: sha(corpusBytes),
    nodeVersion: runtime.node.version,
    cases: corpus.records.map((c) => ({ id: c.id, sha256: c.sha256 })),
  });
  const currentReceipt = readFileSync(
    join(root, 'services/host/dist/build-manifest.json'),
  );
  if (sha(currentReceipt) !== report.buildReceiptSha256) return invalid();
  const evidenceReceipt = parsed(
    bytesBelow(
      base,
      report.evidenceReceipt.file,
      report.evidenceReceipt.sha256,
    ),
  );
  if (canonicalJson(evidenceReceipt) !== canonicalJson(receipt))
    return invalid();
  if (
    sha(readFileSync(join(root, corpus.generator))) !== corpus.generatorSha256
  )
    return invalid();
  const snapshots = [];
  let blockCount = 0,
    artifacts = 0;
  for (let i = 0; i < corpus.records.length; i++) {
    const record = corpus.records[i],
      c = report.cases[i],
      input = bytesBelow(
        join(root, 'tests/fixtures/pdfs'),
        record.file,
        record.sha256,
        1024 * 1024,
      );
    if (input.length !== record.byteLength) return invalid();
    const snapshot = parsed(
        bytesBelow(base, c.snapshot, c.snapshotSha256, 16 * 1024 * 1024),
      ),
      comparison = compareB05Snapshot(snapshot, record);
    snapshots.push(snapshot);
    blockCount += comparison.blocks;
    if (comparison.artifact) {
      artifacts++;
      const a = snapshot.artifact,
        payloadBytes = bytesBelow(
          base,
          'library/' + a.objectRef,
          a.objectSha256,
        ),
        payload = parsed(payloadBytes);
      if (
        payloadBytes.length !== a.byteLength ||
        payload.artifactId !== a.id ||
        payload.resultSha256 !== a.resultSha256 ||
        canonicalJson(payload.pages.flatMap((p) => p.blocks)) !==
          canonicalJson(snapshot.blocks)
      )
        return invalid();
    }
  }
  const readback = parsed(
    bytesBelow(base, report.readback.file, report.readback.sha256),
  );
  if (
    readback.processRole !== 'subsequent_node_readback' ||
    readback.node !== report.runtime.node ||
    readback.integrity !== true ||
    !Array.isArray(readback.records) ||
    readback.records.length !== snapshots.length
  )
    return invalid();
  for (let i = 0; i < snapshots.length; i++) {
    const s = snapshots[i],
      r = readback.records[i];
    if (
      canonicalJson(r) !==
      canonicalJson({
        id: s.fixtureId,
        paper: s.paper,
        source: s.source,
        job: s.job,
        artifact: s.artifact,
        blocks: s.blocks,
      })
    )
      return invalid();
  }
  const guards = parsed(
    bytesBelow(base, report.guards.file, report.guards.sha256),
  );
  if (!Array.isArray(guards) || guards.length !== 3) return invalid();
  for (const [kind, code, status] of [
    ['timeout', 'PARSER_TIMEOUT', 'failed'],
    ['cancel', 'PARSE_CANCELLED', 'cancelled'],
    ['kill', 'PARSER_PROCESS_FAILED', 'failed'],
  ]) {
    const g = guards.find((x) => x.kind === kind);
    if (
      !g ||
      g.outcome?.status !== status ||
      g.outcome?.code !== code ||
      g.outcome?.parseArtifactId !== null ||
      g.integrity !== true ||
      g.pidsClosed !== true ||
      canonicalJson(g.before) !== canonicalJson(g.after)
    )
      return invalid();
  }
  return {
    scope: 'b05_development_synthetic_text_only',
    cases: snapshots.length,
    artifacts,
    evidenceBlocks: blockCount,
    subsequentProcessReadback: true,
    guardCases: 3,
    noOcrOrReaderUiQualityClaim: true,
  };
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    console.log(JSON.stringify(await verifyB05()));
  } catch (error) {
    const code =
      error.message === 'PARSING_EVIDENCE_REQUIRED'
        ? 'PARSING_EVIDENCE_REQUIRED'
        : error.message;
    console.error(code);
    process.exitCode = code === 'PARSING_EVIDENCE_REQUIRED' ? 2 : 1;
  }
}
