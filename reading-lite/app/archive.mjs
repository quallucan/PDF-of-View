// Copyright (c) 2026 quallucan · MIT
// Private Host only. Copy verified immutable objects and logical records, never a live DB.
import { createHash } from 'node:crypto';
import {
  link,
  lstat,
  mkdir,
  mkdtemp,
  open,
  opendir,
  realpath,
  rename,
  rm,
  rmdir,
  unlink,
} from 'node:fs/promises';
import {
  basename,
  dirname,
  isAbsolute,
  join,
  relative,
  resolve,
  sep,
} from 'node:path';
import { metadataView } from '../services/host/dist/library/metadata.js';
import {
  canonicalJson,
  createParsePublication,
} from '../services/host/dist/parsing/artifacts.js';
import {
  BlobStore,
  objectReference,
} from '../services/host/dist/storage/blob-store.js';
import { validId, validTime } from '../services/host/dist/storage/contracts.js';
import { validateParseArtifact } from '../services/host/dist/storage/parsing-contracts.js';
import { syncDirectory } from '../services/host/dist/storage/safety.js';
import { maxBytes } from './pdf.mjs';
import { fields, piLimits } from './pi-policy.mjs';
import { libraryName, liteBlocks, openStore } from './store.mjs';

const format = 'reading-lite-archive',
  schemaVersion = 1;
const max = Object.freeze({
  manifest: 16 * 1024 ** 2,
  parse: 32 * 1024 ** 2,
  objects: 512 * 1024 ** 2,
  sources: 128,
  turns: 4096,
});
const digest = (data) => createHash('sha256').update(data).digest('hex');
const hashString = (x) => typeof x === 'string' && /^[0-9a-f]{64}$/u.test(x);
const integer = (v, lo, hi) => Number.isSafeInteger(v) && lo <= v && v <= hi;
const text = (v, n) => typeof v === 'string' && v.length <= n;
const array = (v, n) => Array.isArray(v) && v.length <= n;
const plain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const need = (ok, code) => {
  if (!ok) throw Error(code);
};
const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
function json(data, code) {
  try {
    return JSON.parse(Buffer.isBuffer(data) ? utf8.decode(data) : data);
  } catch {
    throw Error(code);
  }
}
const windows = process.platform === 'win32';
const pathKey = (p) => (windows ? p.toLowerCase() : p);
function local(input) {
  need(
    text(input, 2000) &&
      isAbsolute(input) &&
      !/^[\\/]{2}/u.test(input) &&
      (!windows || /^[a-z]:[\\/]/iu.test(input)),
    'ARCHIVE_LOCAL_PATH',
  );
  const rest = windows ? input.slice(2) : input;
  need(
    !/[\u0000-\u001f:*?"<>|]/u.test(rest) &&
      (windows || !rest.includes('\\')) &&
      !rest
        .split(/[\\/]/u)
        .some(
          (part) =>
            part &&
            (/[. ]$/u.test(part) ||
              (windows &&
                /^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/iu.test(
                  part,
                ))),
        ),
    'ARCHIVE_LOCAL_PATH',
  );
  return resolve(input);
}
async function directory(path, code = 'ARCHIVE_LOCAL_PATH') {
  const st = await lstat(path).catch((e) => {
    if (e.code === 'ENOENT' || e.code === 'ENOTDIR') throw Error(code);
    throw e;
  });
  need(
    st.isDirectory() &&
      !st.isSymbolicLink() &&
      pathKey(await realpath(path)) === pathKey(path),
    code,
  );
  return path;
}
function within(outer, inner) {
  const rel = relative(pathKey(outer), pathKey(inner));
  return (
    !rel || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel))
  );
}
const inLibrary = (path) => pathKey(path).split(sep).includes(libraryName);
async function hasEntry(path) {
  try {
    await lstat(path);
    return true;
  } catch (e) {
    if (e.code === 'ENOENT') return false;
    throw e;
  }
}
async function checkWriteParent(path) {
  await directory(path);
  // Protect occupied archive namespaces, even damaged ones. Do not open or
  // parse unrelated manifests, follow marker links, or loosen readManifest.
  for (let p = path; ; p = dirname(p)) {
    if (
      (await hasEntry(join(p, 'manifest.json'))) &&
      (await hasEntry(join(p, 'blobs')))
    )
      throw Error('ARCHIVE_OVERLAP');
    if (dirname(p) === p) return;
  }
}
async function entries(path, wanted) {
  const missing = new Set(wanted);
  const dir = await opendir(await directory(path, 'ARCHIVE_LAYOUT'));
  for await (const item of dir)
    need(missing.delete(item.name), 'ARCHIVE_LAYOUT');
  need(missing.size === 0, 'ARCHIVE_LAYOUT');
}
async function readBounded(path, limit, signal, expected) {
  const code = expected ? 'ARCHIVE_OBJECT' : 'ARCHIVE_FORMAT';
  await directory(dirname(path), expected ? 'ARCHIVE_LAYOUT' : code);
  let st;
  try {
    st = await lstat(path);
  } catch (e) {
    if (e.code === 'ENOENT') throw Error(code);
    throw e;
  }
  // No links or device files in a portable archive, including same-volume hard links.
  need(
    st.isFile() &&
      !st.isSymbolicLink() &&
      st.nlink === 1 &&
      pathKey(await realpath(path)) === pathKey(path),
    code,
  );
  need(st.size > 0 && st.size <= limit, expected ? code : 'ARCHIVE_LIMIT');
  if (expected) need(st.size === expected.bytes, code);
  const fd = await open(path, 'r');
  try {
    const unchanged = (v) =>
      v.isFile() &&
      v.nlink === 1 &&
      v.size === st.size &&
      v.dev === st.dev &&
      v.ino === st.ino &&
      v.mtimeMs === st.mtimeMs;
    need(unchanged(await fd.stat()), code);
    const bytes = Buffer.alloc(st.size);
    for (let i = 0; i < bytes.length;) {
      signal?.throwIfAborted();
      const { bytesRead } = await fd.read(bytes, i, bytes.length - i, i);
      need(bytesRead > 0, code);
      i += bytesRead;
    }
    need(
      unchanged(await fd.stat()) &&
        (!expected || digest(bytes) === expected.sha256),
      code,
    );
    return bytes;
  } finally {
    await fd.close();
  }
}

function checkCard(c) {
  const line = (v) => v === null || text(v, 640);
  const claim = (r) =>
    fields(r, ['kind', 'text', 'e']) &&
    ['fact', 'author_claim', 'analysis', 'hypothesis'].includes(r.kind) &&
    text(r.text, 640) &&
    (r.e === null || text(r.e, 16));
  return (
    fields(c, [
      'v',
      'question',
      'object',
      'method',
      'claims',
      'data',
      'limits',
      'evidence',
    ]) &&
    c.v === 1 &&
    [c.question, c.object, c.method].every(line) &&
    array(c.claims, 3) &&
    c.claims.every(claim) &&
    array(c.limits, 2) &&
    c.limits.every(claim) &&
    array(c.data, 3) &&
    c.data.every(
      (r) =>
        fields(r, [
          'metric',
          'result',
          'comparison',
          'condition',
          'uncertainty',
          'e',
        ]) &&
        text(r.metric, 640) &&
        text(r.result, 640) &&
        [r.comparison, r.condition, r.uncertainty].every(line) &&
        text(r.e, 16),
    ) &&
    array(c.evidence, 6) &&
    c.evidence.every(
      (e) =>
        fields(e, ['id', 'block', 'quote']) &&
        text(e.id, 16) &&
        text(e.block, 32) &&
        text(e.quote, 480),
    )
  );
}
const alias = (v) => typeof v === 'string' && /^b[1-9][0-9]{0,5}$/u.test(v);
function checkScope(s, pages) {
  if (
    !plain(s) ||
    !Object.keys(s).every((k) =>
      [
        'page',
        'blocks',
        'label',
        'hidden',
        'profile',
        'historyTurns',
        'binding',
      ].includes(k),
    ) ||
    !(s.page === null || integer(s.page, 1, pages)) ||
    !array(s.blocks, 50000) ||
    !s.blocks.every(alias) ||
    !['label', 'hidden'].every(
      (k) => !Object.hasOwn(s, k) || text(s[k], 2000),
    ) ||
    (Object.hasOwn(s, 'historyTurns') && !integer(s.historyTurns, 0, max.turns))
  )
    return false;
  if (Object.hasOwn(s, 'profile')) {
    const p = s.profile;
    if (
      !fields(p, ['name', 'range', 'format']) ||
      !text(p.name, 80) ||
      !['page', 'selected'].includes(p.range) ||
      !['card_json', 'markdown'].includes(p.format)
    )
      return false;
  }
  if (!Object.hasOwn(s, 'binding')) return true;
  const b = s.binding;
  return (
    plain(b) &&
    Object.keys(b).every((k) =>
      ['sha', 'parse', 'citations', 'historyIds'].includes(k),
    ) &&
    hashString(b.sha) &&
    validId(b.parse) &&
    array(b.citations, 6) &&
    b.citations.every(
      (e) =>
        fields(e, ['id', 'block', 'blockId', 'page']) &&
        text(e.id, 16) &&
        alias(e.block) &&
        validId(e.blockId) &&
        integer(e.page, 1, 160),
    ) &&
    (!Object.hasOwn(b, 'historyIds') ||
      (array(b.historyIds, max.turns) && b.historyIds.every(validId)))
  );
}
const sourceFields = [
  'version',
  'paper',
  'sha',
  'attachment',
  'bytes',
  'artifact',
  'bib',
];
const turnFields = [
  'id',
  'version',
  'action',
  'question',
  'scope',
  'model',
  'format',
  'state',
  'answer',
  'reason',
  'created',
];
function objectsFor(sources, turns) {
  need(array(sources, max.sources) && array(turns, max.turns), 'ARCHIVE_LIMIT');
  const versions = new Map(),
    papers = new Set(),
    shas = new Set(),
    objects = new Map();
  let total = 0;
  const add = (sha256, bytes, path) => {
    const old = objects.get(path);
    if (old) {
      need(old.bytes === bytes, 'ARCHIVE_SOURCE');
      return;
    }
    total += bytes;
    need(total <= max.objects, 'ARCHIVE_LIMIT');
    objects.set(path, { path, sha256, bytes });
  };
  for (const r of sources) {
    need(
      fields(r, sourceFields) &&
        validId(r.version) &&
        validId(r.paper) &&
        hashString(r.sha) &&
        !versions.has(r.version) &&
        !papers.has(r.paper) &&
        !shas.has(r.sha) &&
        r.attachment === objectReference(r.sha) &&
        integer(r.bytes, 8, maxBytes) &&
        plain(r.bib) &&
        r.bib.paperId === r.paper &&
        r.bib.documentVersionId === r.version,
      'ARCHIVE_SOURCE',
    );
    try {
      metadataView(r.bib);
    } catch {
      throw Error('ARCHIVE_SOURCE');
    }
    const a = r.artifact;
    need(
      validateParseArtifact(a) &&
        a.documentVersionId === r.version &&
        a.pdfSha256 === r.sha &&
        integer(a.pageCount, 1, 160) &&
        integer(a.byteLength, 1, max.parse) &&
        hashString(a.objectSha256) &&
        a.objectRef === objectReference(a.objectSha256),
      'ARCHIVE_PARSE',
    );
    versions.set(r.version, a.pageCount);
    papers.add(r.paper);
    shas.add(r.sha);
    add(r.sha, r.bytes, r.attachment);
    add(a.objectSha256, a.byteLength, a.objectRef);
  }
  const ids = new Set();
  for (const t of turns) {
    need(
      fields(t, turnFields) &&
        validId(t.id) &&
        !ids.has(t.id) &&
        versions.has(t.version) &&
        ['card', 'ask'].includes(t.action) &&
        checkScope(t.scope, versions.get(t.version)) &&
        validTime(t.created) &&
        text(t.model, 128) &&
        t.model.trim() &&
        t.format === (t.action === 'card' ? 'reading-card/1' : 'markdown/1') &&
        (t.action === 'card'
          ? t.question === null
          : text(t.question, 2000) && t.question.trim()),
      'ARCHIVE_TURN',
    );
    ids.add(t.id);
    if (t.state === 'pending') throw Error('ARCHIVE_BUSY');
    if (t.state === 'ok') {
      // This is a shape check, not scientific acceptance. Read/locate/replay still
      // apply the same evidence and lineage rules to historical rows after restore.
      need(
        t.reason === null &&
          (t.answer === null ||
            ((t.action === 'ask'
              ? text(t.answer, piLimits.output) && t.answer.trim()
              : checkCard(t.answer)) &&
              Buffer.byteLength(JSON.stringify(t.answer)) <=
                2 * piLimits.output)),
        'ARCHIVE_TURN',
      );
    } else {
      need(
        ['failed', 'cancelled', 'interrupted'].includes(t.state) &&
          t.answer === null &&
          typeof t.reason === 'string' &&
          /^[A-Z][A-Z0-9_]{1,63}$/u.test(t.reason),
        'ARCHIVE_TURN',
      );
    }
  }
  return [...objects.values()].sort((a, b) =>
    a.path < b.path ? -1 : a.path > b.path ? 1 : 0,
  );
}

function capture(db) {
  const sources = [],
    turns = [],
    blockHashes = new Map();
  let bytes = 0;
  const charge = (...parts) => {
    bytes += parts.reduce((n, p) => n + Buffer.byteLength(p ?? ''), 0);
    need(bytes <= max.manifest, 'ARCHIVE_LIMIT');
  };
  db.exec('BEGIN');
  try {
    for (const { artifact, blocks, bib, ...r } of db
      .prepare('SELECT * FROM source ORDER BY rowid')
      .iterate()) {
      need(sources.length < max.sources, 'ARCHIVE_LIMIT');
      charge(artifact, bib);
      sources.push({
        ...r,
        artifact: json(artifact, 'ARCHIVE_PARSE'),
        bib: json(bib, 'ARCHIVE_SOURCE'),
      });
      const bs = json(blocks, 'ARCHIVE_PARSE');
      blockHashes.set(r.version, digest(canonicalJson(bs)));
    }
    // Match Store.turns(): a failed/abandoned result has no readable answer.
    // Some old writers stored a body anyway. Do not even read it into the
    // snapshot; v1 restore must still reject a non-null inactive answer.
    for (const { scope, answer, ...t } of db
      .prepare(
        `SELECT id, version, action, question, scope, model, format, state,
      CASE WHEN state = 'ok' THEN answer ELSE NULL END AS answer, reason, created
      FROM turn ORDER BY rowid`,
      )
      .iterate()) {
      need(turns.length < max.turns, 'ARCHIVE_LIMIT');
      charge(scope, answer, t.question, t.model);
      turns.push({
        ...t,
        scope: json(scope, 'ARCHIVE_TURN'),
        answer: answer === null ? null : json(answer, 'ARCHIVE_TURN'),
      });
    }
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
  return { sources, turns, blockHashes };
}

function checkedBlocks(source, bytes) {
  try {
    const { artifactId, resultSha256, ...candidate } = json(
      bytes,
      'ARCHIVE_PARSE',
    );
    const a = source.artifact;
    need(
      artifactId === a.id &&
        resultSha256 === a.resultSha256 &&
        candidate.documentVersionId === source.version &&
        candidate.pdfSha256 === source.sha &&
        array(candidate.pages, 160),
      'ARCHIVE_PARSE',
    );
    for (const p of candidate.pages) {
      need(array(p.blocks, 50000), 'ARCHIVE_PARSE');
      p.blocks = p.blocks.map((b) => ({
        sourceItemIndex: b.sourceItemIndex,
        order: b.blockIndex,
        text: b.text,
        coordinateQuality: b.coordinateQuality,
        rect: b.rect,
        coordinateReason: b.coordinateReason,
      }));
    }
    const published = createParsePublication(candidate, a.createdAt);
    need(
      published.content.equals(bytes) &&
        canonicalJson(published.artifact) === canonicalJson(a),
      'ARCHIVE_PARSE',
    );
    return liteBlocks(published.blocks);
  } catch {
    throw Error('ARCHIVE_PARSE');
  }
}
async function transfer(source, root, target, signal, lookup) {
  const take = async (ref, limit, pdf = false) => {
    const entry = lookup.get(ref);
    const bytes = await readBounded(
      join(root, entry.path),
      limit,
      signal,
      entry,
    );
    if (pdf)
      need(
        /^%PDF-(?:1\.[0-7]|2\.0)/u.test(
          bytes.subarray(0, 9).toString('latin1'),
        ),
        'ARCHIVE_OBJECT',
      );
    await target.commit(await target.stage(bytes, entry.sha256, entry.bytes));
    return bytes;
  };
  await take(source.attachment, maxBytes, true);
  return checkedBlocks(
    source,
    await take(source.artifact.objectRef, max.parse),
  );
}
const indexByPath = (objects) => new Map(objects.map((e) => [e.path, e]));
function result({ archiveId, sources, turns, objects }) {
  return {
    format,
    schemaVersion,
    archiveId,
    sources: sources.length,
    turns: turns.length,
    objects: objects.length,
  };
}
async function writeManifest(path, bytes) {
  const part = join(path, '.manifest.part'),
    dest = join(path, 'manifest.json');
  const fd = await open(part, 'wx', 0o600);
  try {
    await fd.writeFile(bytes);
    await fd.sync();
  } finally {
    await fd.close();
  }
  await link(part, dest); // commit the complete manifest, never overwrite one
  await unlink(part);
  syncDirectory(path);
}

export async function exportLibrary(store, active, input, signal) {
  const path = local(input);
  need(
    !inLibrary(path) && !within(active, path) && !within(path, active),
    'ARCHIVE_OVERLAP',
  );
  await checkWriteParent(dirname(path));
  const { sources, turns, blockHashes } = capture(store.db);
  const objects = objectsFor(sources, turns);
  const body = { format, schemaVersion, sources, turns, objects };
  const manifest = { ...body, archiveId: digest(canonicalJson(body)) };
  const bytes = Buffer.from(canonicalJson(manifest) + '\n');
  need(bytes.length <= max.manifest, 'ARCHIVE_LIMIT');
  signal?.throwIfAborted();
  try {
    await mkdir(path, { mode: 0o700 });
  } catch (e) {
    if (e.code === 'EEXIST') throw Error('ARCHIVE_EXISTS');
    throw e;
  }
  try {
    const dest = new BlobStore(path),
      lookup = indexByPath(objects);
    for (const r of sources) {
      const blocks = await transfer(r, active, dest, signal, lookup);
      need(
        digest(canonicalJson(blocks)) === blockHashes.get(r.version),
        'ARCHIVE_PARSE',
      );
    }
    await rmdir(join(path, 'staging'));
    syncDirectory(join(path, 'blobs'));
    signal?.throwIfAborted();
    await writeManifest(path, bytes);
    return result(manifest);
  } catch (e) {
    await rm(path, { recursive: true, force: true });
    throw e;
  }
}
async function readManifest(path, signal) {
  await entries(path, ['manifest.json', 'blobs']);
  const bytes = await readBounded(
    join(path, 'manifest.json'),
    max.manifest,
    signal,
  );
  const m = json(bytes, 'ARCHIVE_FORMAT');
  need(
    fields(m, [
      'format',
      'schemaVersion',
      'archiveId',
      'sources',
      'turns',
      'objects',
    ]) && m.format === format,
    'ARCHIVE_FORMAT',
  );
  need(m.schemaVersion === schemaVersion, 'ARCHIVE_VERSION');
  need(
    hashString(m.archiveId) && array(m.objects, max.sources * 2),
    'ARCHIVE_FORMAT',
  );
  const expected = objectsFor(m.sources, m.turns);
  // Never interpret a caller-authored path. All paths must be generated from the
  // references and the fixed content-addressed format before any file is opened.
  try {
    const { archiveId, ...body } = m;
    need(
      canonicalJson(expected) === canonicalJson(m.objects),
      'ARCHIVE_LAYOUT',
    );
    need(
      digest(canonicalJson(body)) === archiveId &&
        bytes.equals(Buffer.from(canonicalJson(m) + '\n')),
      'ARCHIVE_DIGEST',
    );
  } catch (e) {
    if (['ARCHIVE_DIGEST', 'ARCHIVE_LAYOUT'].includes(e.message)) throw e;
    throw Error('ARCHIVE_FORMAT');
  }
  const subdirs = new Map();
  for (const { sha256 } of expected) {
    const prefix = sha256.slice(0, 2);
    if (!subdirs.has(prefix)) subdirs.set(prefix, []);
    subdirs.get(prefix).push(sha256);
  }
  const blobs = join(path, 'blobs');
  await entries(blobs, subdirs.keys());
  for (const [prefix, names] of subdirs)
    await entries(join(blobs, prefix), names);
  return m;
}
async function populate(staged, archive, path, signal) {
  const lookup = indexByPath(archive.objects);
  const db = staged.db;
  db.exec('BEGIN IMMEDIATE');
  try {
    const source = db.prepare('INSERT INTO source VALUES(?,?,?,?,?,?,?,?)');
    for (const r of archive.sources) {
      const blocks = await transfer(r, path, staged.blobs, signal, lookup);
      source.run(
        r.version,
        r.paper,
        r.sha,
        r.attachment,
        r.bytes,
        JSON.stringify(r.artifact),
        JSON.stringify(blocks),
        JSON.stringify(r.bib),
      );
    }
    const turn = db.prepare('INSERT INTO turn VALUES(?,?,?,?,?,?,?,?,?,?,?)');
    for (const t of archive.turns) {
      turn.run(
        t.id,
        t.version,
        t.action,
        t.question,
        JSON.stringify(t.scope),
        t.model,
        t.format,
        t.state,
        t.answer === null ? null : JSON.stringify(t.answer),
        t.reason,
        t.created,
      );
    }
    signal?.throwIfAborted();
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}
export async function restoreLibrary(active, input, target, signal) {
  const path = local(input),
    into = local(target);
  need(
    !inLibrary(into) &&
      !within(active, path) &&
      !within(path, active) &&
      !within(active, into) &&
      !within(path, into),
    'ARCHIVE_OVERLAP',
  );
  await checkWriteParent(into);
  const archive = await readManifest(path, signal);
  signal?.throwIfAborted();
  // The target is a newly reserved namespace. No user-provided library path
  // is opened writable, and the conventional library name appears only after
  // the fully checked staged SQLite and objects have been closed.
  const owned = await mkdtemp(join(into, 'reading-lite-restored-'));
  const stage = join(owned, 'stage'),
    library = join(stage, libraryName);
  try {
    const staged = openStore(library);
    try {
      await populate(staged, archive, path, signal);
    } finally {
      staged.close();
    }
    signal?.throwIfAborted();
    await rename(library, join(owned, libraryName));
    await rmdir(stage);
    syncDirectory(owned);
    return { ...result(archive), directory: basename(owned) };
  } catch (e) {
    await rm(owned, { recursive: true, force: true });
    throw e;
  }
}
