// Copyright (c) 2026 quallucan · MIT
import { DatabaseSync } from 'node:sqlite';
import {
  existsSync,
  readFileSync,
  readdirSync,
  writeFileSync,
  lstatSync,
} from 'node:fs';
import { basename, resolve } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { BlobStore } from '../services/host/dist/storage/blob-store.js';
import {
  libraryRoot,
  libraryPath,
} from '../services/host/dist/storage/safety.js';
import {
  exactObject,
  metadataView,
} from '../services/host/dist/library/metadata.js';
import { validId } from '../services/host/dist/storage/contracts.js';
import { assessCard, evidenceSpan } from './card.mjs';
import { parsePdf, readLocalPdf } from './pdf.mjs';

const appId = 0x524c5431,
  signature = 'reading-lite/test-library/1\n';
export const libraryName = 'reading-lite-test-library';
export function liteBlocks(blocks) {
  return blocks.map((b, i) => ({
    block: 'b' + (i + 1),
    id: b.id,
    page: b.pageIndex + 1,
    text: b.text,
    quality: b.coordinateQuality,
    rect: b.rect,
  }));
}
function displayBlock(b) {
  // Check the text at read time too: older snapshots may not mark private-use glyphs.
  const degraded = /[\ufffd\p{Co}]/u.test(b.text);
  return {
    ...b,
    ...(degraded ? { quality: 'page_only', rect: null } : {}),
    textQuality: degraded ? 'degraded' : 'clean',
    quoteEligible: !degraded,
  };
}
export function turnBinding(scope, source) {
  if (!Object.hasOwn(scope, 'binding')) return 'legacy';
  return scope.binding?.sha === source.sha &&
    scope.binding?.parse === source.artifact.id &&
    Array.isArray(scope.binding.citations)
    ? 'bound'
    : 'unavailable';
}
const unavailableCitation = new Set([
  'NO_SUCH_CITATION',
  'CITATION_MISMATCH',
  'CITATION_TEXT_UNRELIABLE',
  'CITATION_SOURCE_MISMATCH',
]);
export function historicalAnchor(store, version, turn, id) {
  try {
    const hit = store.locate(version, turn, id);
    return { block: hit.block, blockId: hit.id, page: hit.page };
  } catch (error) {
    if (!unavailableCitation.has(error.message)) throw error;
    return null;
  }
}
function covers(scope, blocks) {
  if (scope.size < blocks.size) return false;
  for (const block of blocks) if (!scope.has(block)) return false;
  return true;
}
function provenHistory(t, binding, blocks, verified, prefixBlocks, order) {
  const { scope, action } = t;
  if (Object.hasOwn(scope.binding ?? {}, 'historyIds')) {
    const ids = scope.binding.historyIds;
    if (!Array.isArray(ids) || scope.historyTurns !== ids.length) return false;
    if (action === 'card') return ids.length === 0;
    let last = -1;
    return ids.every((id) => {
      const dep = verified.get(id);
      if (!dep || dep.order <= last || !covers(blocks, dep.blocks))
        return false;
      last = dep.order;
      return true;
    });
  }
  // Before IDs were recorded, cards did not use history. Older asks may have
  // used any earlier successful turn in this version and page scope. Prove
  // the whole possible prefix, not a guessed subset based on the count.
  const counted = Object.hasOwn(scope, 'historyTurns');
  if (action === 'card') return !counted || scope.historyTurns === 0;
  const complete = counted
    ? scope.historyTurns === order
    : binding === 'legacy' && order === 0;
  return complete && verified.size === order && covers(blocks, prefixBlocks);
}
function scopePage(page, count) {
  return (
    page === null || (Number.isSafeInteger(page) && page >= 1 && page <= count)
  );
}
function citationHit(scope, blocks, e) {
  if (!Array.isArray(scope.blocks) || !scope.blocks.includes(e.block))
    throw Error('NO_SUCH_CITATION');
  const b = blocks.find((b) => b.block === e.block);
  if (
    !b ||
    (scope.page !== null && b.page !== scope.page) ||
    typeof e.quote !== 'string' ||
    !e.quote.trim()
  )
    throw Error('CITATION_MISMATCH');
  if (!b.quoteEligible) throw Error('CITATION_TEXT_UNRELIABLE');
  const span = evidenceSpan(b.text, e.quote);
  if (!span) throw Error('CITATION_MISMATCH');
  return { b, offset: span.offset };
}
function boundCitationHit(scope, binding, blocks, e, pageCount) {
  const saved =
    binding === 'bound'
      ? scope.binding.citations.find((ref) => ref?.id === e.id)
      : null;
  if (
    binding === 'bound' &&
    (!saved ||
      saved.block !== e.block ||
      saved.page === null ||
      !scopePage(saved.page, pageCount))
  )
    throw Error('CITATION_MISMATCH');
  const hit = citationHit(scope, blocks, e);
  if (saved && (saved.blockId !== hit.b.id || saved.page !== hit.b.page))
    throw Error('CITATION_MISMATCH');
  return hit;
}
function verifyEvidenceCard(answer, scope, blocks) {
  const allowed = new Set(scope.blocks);
  try {
    return assessCard(
      answer,
      blocks.filter((b) => b.quoteEligible && allowed.has(b.block)),
    );
  } catch (e) {
    if (!/^CARD_[A-Z_]+$/u.test(e.message)) throw e;
    return null;
  }
}
function replayableCard(t, binding, blocks, pageCount) {
  if (!verifyEvidenceCard(t.answer, t.scope, blocks)?.replayable) return false;
  try {
    for (const e of t.answer.evidence)
      boundCitationHit(t.scope, binding, blocks, e, pageCount);
    return true;
  } catch (e) {
    if (!unavailableCitation.has(e.message)) throw e;
    return false;
  }
}
export function openStore(dir) {
  if (basename(dir) !== libraryName) throw Error('TEST_LIBRARY_ONLY');
  const root = libraryRoot(resolve(dir));
  const entries = readdirSync(root),
    fresh = entries.length === 0;
  const marker = libraryPath(root, 'reading-lite.marker'),
    file = libraryPath(root, 'reading-lite.sqlite');
  if (fresh) writeFileSync(marker, signature, { flag: 'wx', mode: 0o600 });
  else if (
    !existsSync(marker) ||
    !existsSync(file) ||
    readFileSync(marker, 'utf8') !== signature ||
    entries.some(
      (e) =>
        ![
          'reading-lite.marker',
          'reading-lite.sqlite',
          'reading-lite.sqlite-journal',
          'staging',
          'blobs',
        ].includes(e),
    )
  )
    throw Error('NOT_A_LITE_LIBRARY');
  // Do not follow a linked journal or open someone else's DB through a hard link.
  for (const n of ['reading-lite.sqlite', 'reading-lite.sqlite-journal']) {
    const f = libraryPath(root, n);
    if (existsSync(f) && lstatSync(f).nlink !== 1)
      throw Error('UNSAFE_LIBRARY_PATH');
  }
  const db = new DatabaseSync(file, {
    enableForeignKeyConstraints: true,
    allowExtension: false,
  });
  try {
    if (
      !fresh &&
      (db.prepare('PRAGMA application_id').get().application_id !== appId ||
        db.prepare('PRAGMA user_version').get().user_version !== 1)
    )
      throw Error('NOT_A_LITE_LIBRARY');
    db.exec(
      'PRAGMA trusted_schema=OFF; PRAGMA locking_mode=EXCLUSIVE; BEGIN EXCLUSIVE;',
    );
    if (fresh)
      db.exec(`PRAGMA application_id=${appId}; PRAGMA user_version=1;
      CREATE TABLE source(version TEXT PRIMARY KEY, paper TEXT UNIQUE NOT NULL, sha TEXT UNIQUE NOT NULL,
        attachment TEXT NOT NULL, bytes INTEGER NOT NULL, artifact TEXT NOT NULL, blocks TEXT NOT NULL, bib TEXT NOT NULL) STRICT;
      CREATE TABLE turn(id TEXT PRIMARY KEY,version TEXT NOT NULL REFERENCES source(version),action TEXT NOT NULL,
        question TEXT,scope TEXT NOT NULL,model TEXT NOT NULL,format TEXT NOT NULL,state TEXT NOT NULL,
        answer TEXT,reason TEXT,created TEXT NOT NULL) STRICT;
      CREATE INDEX turns_by_version ON turn(version);`);
    // We hold the exclusive writer lock: only abandoned work can still be pending.
    db.exec(
      "UPDATE turn SET state='interrupted',answer=NULL,reason='INTERRUPTED' WHERE state='pending'; COMMIT",
    );
    return new Store(db, new BlobStore(root));
  } catch (e) {
    db.close();
    throw e;
  }
}
class Store {
  constructor(db, blobs) {
    this.db = db;
    this.blobs = blobs;
  }
  close() {
    this.db.close();
  }
  async importFile(file, signal) {
    const bytes = await readLocalPdf(file),
      sha = createHash('sha256').update(bytes).digest('hex');
    const existing = this.db
      .prepare('SELECT version,attachment,bytes FROM source WHERE sha=?')
      .get(sha);
    if (existing) {
      await this.blobs.verify(existing.attachment, existing.bytes);
      return existing.version;
    }
    const version = randomUUID(),
      paper = randomUUID();
    const { info, artifact, blocks, content } = await parsePdf(
      bytes,
      version,
      signal,
    );
    const bib = {
      id: randomUUID(),
      paperId: paper,
      documentVersionId: version,
      title: info.title,
      authors: [],
      publicationDates: [],
      affiliations: [],
      firstAffiliationId: null,
      authorAffiliationLinks: [],
      rawLabels: [],
      fieldSources: info.title
        ? {
            title: {
              source: 'pdf',
              verified: false,
              documentVersionId: version,
            },
          }
        : {},
      manualRevision: false,
    };
    metadataView(bib);
    const attachment = await this.blobs.commit(
      await this.blobs.stage(bytes, sha, bytes.length),
    );
    await this.blobs.commit(
      await this.blobs.stage(content, artifact.objectSha256, content.length),
    );
    signal?.throwIfAborted();
    this.db
      .prepare('INSERT INTO source VALUES(?,?,?,?,?,?,?,?)')
      .run(
        version,
        paper,
        sha,
        attachment.objectRef,
        bytes.length,
        JSON.stringify(artifact),
        JSON.stringify(liteBlocks(blocks)),
        JSON.stringify(bib),
      );
    return version;
  }
  list() {
    return this.db
      .prepare('SELECT version,paper,sha,bib FROM source ORDER BY rowid DESC')
      .all()
      .map((r) => {
        const b = metadataView(JSON.parse(r.bib));
        return {
          version: r.version,
          paper: r.paper,
          sha: r.sha,
          label: (b.title.value ?? '题名待确认') + ' · ' + r.sha.slice(0, 8),
          title: b.title.value,
          date: b.publicationDate.value,
          authors: b.authors.values.map((a) => a.name),
          first: b.firstAffiliation.value?.name ?? null,
        };
      });
  }
  source(version, { includeBlocks = true } = {}) {
    if (typeof version !== 'string') throw Error('NO_SUCH_VERSION');
    const r = this.db
      .prepare(
        includeBlocks
          ? 'SELECT * FROM source WHERE version=?'
          : 'SELECT version,paper,sha,attachment,bytes,artifact,bib FROM source WHERE version=?',
      )
      .get(version);
    if (!r) throw Error('NO_SUCH_VERSION');
    return {
      ...r,
      artifact: JSON.parse(r.artifact),
      blocks: includeBlocks ? JSON.parse(r.blocks).map(displayBlock) : [],
      bib: JSON.parse(r.bib),
    };
  }
  page(version, page) {
    const { sha, artifact } = this.source(version, { includeBlocks: false });
    if (!Number.isSafeInteger(page) || page < 1 || page > artifact.pageCount)
      throw Error('INVALID_PAGE');
    const summary = artifact.pages[page - 1];
    // Keep the existing SQLite and block layout. SQLite filters to one page;
    // don't decode the whole document into Host JS or return it through stdio.
    const blocks = this.db
      .prepare(
        `SELECT b.value FROM source s, json_each(s.blocks) b
         WHERE s.version=? AND json_extract(b.value, '$.page')=?
         ORDER BY CAST(b.key AS INTEGER)`,
      )
      .all(version, page)
      .map(({ value }) => displayBlock(JSON.parse(value)));
    return {
      version,
      sha,
      parse: artifact.id,
      page,
      pageCount: artifact.pageCount,
      layout: summary.layout,
      geometry: summary.geometry,
      errorCode:
        summary.errorCode ??
        (blocks.some((b) => !b.quoteEligible)
          ? 'UNSUPPORTED_TEXT_ENCODING'
          : null),
      blocks,
    };
  }
  editHeader(version, input) {
    const { title, date, authors, first } = exactObject(
      input,
      ['title', 'date', 'authors', 'first'],
      'INVALID_HEADER',
    );
    if (
      ![title, date, authors, first].every(
        (x) => typeof x === 'string' && x.length <= 2000,
      )
    )
      throw Error('INVALID_HEADER');
    const { bib } = this.source(version, { includeBlocks: false }),
      names = authors
        .split(';')
        .map((s) => s.trim())
        .filter(Boolean);
    bib.title = title.trim() || null;
    bib.authors = names.map((name, i) => ({ id: 'a' + (i + 1), name }));
    bib.affiliations = first.trim() ? [{ id: 'i1', name: first.trim() }] : [];
    bib.firstAffiliationId = bib.affiliations[0]?.id ?? null;
    bib.publicationDates = date.trim()
      ? [
          {
            kind: 'other',
            value: date.trim(),
            precision: { 4: 'year', 7: 'month', 10: 'day' }[date.trim().length],
          },
        ]
      : [];
    bib.manualRevision = true;
    for (const k of [
      'title',
      'publicationDates',
      'authors',
      'affiliations',
      'firstAffiliationId',
    ])
      bib.fieldSources[k] = { source: 'manual', verified: true };
    metadataView(bib);
    this.db
      .prepare('UPDATE source SET bib=? WHERE version=?')
      .run(JSON.stringify(bib), version);
  }
  turns(version) {
    return this.db
      .prepare('SELECT * FROM turn WHERE version=? ORDER BY rowid')
      .all(version)
      .map((t) => ({
        ...t,
        scope: JSON.parse(t.scope),
        answer:
          t.state === 'ok' && t.answer !== null ? JSON.parse(t.answer) : null,
      }));
  }
  #blocksAt(version, page) {
    return page === null
      ? this.source(version).blocks
      : this.page(version, page).blocks;
  }
  #replayableHistory(source, page, allowed) {
    const verified = new Map(),
      prefixBlocks = new Set();
    let priorOk = 0,
      sourceBlocks;
    // Turn rows append in request order. Only already-verified rows can be
    // dependencies, so forward links, cycles, and invalid ancestors fail closed.
    for (const t of this.turns(source.version)) {
      if (t.state !== 'ok' || t.scope?.page !== page) continue;
      const order = priorOk++,
        binding = turnBinding(t.scope, source);
      if (binding === 'unavailable' || !Array.isArray(t.scope.blocks)) continue;
      const blocks = new Set(t.scope.blocks);
      if (
        !blocks.size ||
        blocks.size !== t.scope.blocks.length ||
        !covers(allowed, blocks)
      )
        continue;
      const eligible =
        t.action === 'ask'
          ? typeof t.answer === 'string' && !!t.answer.trim()
          : t.action === 'card' &&
            replayableCard(
              t,
              binding,
              (sourceBlocks ??= this.#blocksAt(source.version, page)),
              source.artifact.pageCount,
            );
      if (
        !eligible ||
        !provenHistory(t, binding, blocks, verified, prefixBlocks, order)
      )
        continue;
      verified.set(t.id, { order, blocks, turn: t });
      for (const block of blocks) prefixBlocks.add(block);
    }
    return Array.from(verified.values(), ({ turn }) => turn);
  }
  begin(
    id,
    version,
    action,
    question,
    input,
    model = 'pi-ai/reading-lite-offline/fixture-v1',
  ) {
    if (
      !validId(id) ||
      typeof model !== 'string' ||
      !/^pi-ai\/[a-z-]+\/[A-Za-z0-9.-]{1,75}$/u.test(model) ||
      !['card', 'ask'].includes(action) ||
      (action === 'card'
        ? question !== null
        : typeof question !== 'string' ||
          !question.trim() ||
          question.length > 2000)
    )
      throw Error('INVALID_TURN');
    if (this.db.prepare('SELECT 1 FROM turn WHERE id=?').get(id))
      throw Error('DUPLICATE_TURN');
    const scope = exactObject(
        input,
        ['page', 'blocks', 'label', 'hidden', 'profile'],
        'INVALID_TURN_SCOPE',
      ),
      { page, blocks } = scope,
      s = this.source(version, { includeBlocks: false });
    if (
      !scopePage(page, s.artifact.pageCount) ||
      !Array.isArray(blocks) ||
      new Set(blocks).size !== blocks.length
    )
      throw Error('INVALID_TURN_SCOPE');
    if (blocks.length) {
      const eligible = new Set(
        this.#blocksAt(version, page)
          .filter((b) => b.quoteEligible)
          .map((b) => b.block),
      );
      if (blocks.some((block) => !eligible.has(block)))
        throw Error('SCOPE_BLOCK_MISMATCH');
    }
    const history =
      action === 'ask' && blocks.length
        ? this.#replayableHistory(s, page, new Set(blocks))
        : [];
    // Keep the v1 layout. The payload and its witness come from the same selection.
    const binding = {
      sha: s.sha,
      parse: s.artifact.id,
      citations: [],
      historyIds: history.map((t) => t.id),
    };
    this.db
      .prepare('INSERT INTO turn VALUES(?,?,?,?,?,?,?,?,?,?,?)')
      .run(
        id,
        version,
        action,
        question,
        JSON.stringify({ ...scope, historyTurns: history.length, binding }),
        model,
        action === 'card' ? 'reading-card/1' : 'markdown/1',
        'pending',
        null,
        null,
        new Date().toISOString(),
      );
    return history.map(({ action, question, answer }) => ({
      action,
      question,
      answer,
    }));
  }
  end(id, version, state, answer, reason = null) {
    const t = this.db
      .prepare(
        "SELECT action,scope FROM turn WHERE id=? AND version=? AND state='pending'",
      )
      .get(id, version);
    if (!t) throw Error('STALE_TURN');
    const scope = JSON.parse(t.scope);
    if (state === 'ok') {
      const s = this.source(version, { includeBlocks: false });
      if (turnBinding(scope, s) !== 'bound')
        throw Error('TURN_SOURCE_MISMATCH');
      if (reason !== null || !scope.blocks.length)
        throw Error('INVALID_TURN_RESULT');
      if (t.action === 'ask') {
        if (typeof answer !== 'string' || !answer.trim())
          throw Error('INVALID_TURN_RESULT');
      } else {
        if (
          answer?.v !== 1 ||
          ![answer.claims, answer.data, answer.limits, answer.evidence].every(
            Array.isArray,
          ) ||
          answer.evidence.length > 6
        )
          throw Error('INVALID_TURN_RESULT');
        const blocks = this.#blocksAt(version, scope.page),
          seen = new Set();
        scope.binding.citations = answer.evidence.map((e) => {
          if (
            typeof e?.id !== 'string' ||
            !/^e[1-9]\d*$/u.test(e.id) ||
            seen.has(e.id)
          )
            throw Error('INVALID_TURN_RESULT');
          const { b } = citationHit(scope, blocks, e);
          seen.add(e.id);
          return { id: e.id, block: b.block, blockId: b.id, page: b.page };
        });
        if (!verifyEvidenceCard(answer, scope, blocks))
          throw Error('CITATION_MISMATCH');
      }
    } else if (
      !['failed', 'cancelled'].includes(state) ||
      answer !== null ||
      typeof reason !== 'string' ||
      !/^[A-Z][A-Z0-9_]{1,63}$/u.test(reason)
    ) {
      throw Error('INVALID_TURN_RESULT');
    }
    if (
      this.db
        .prepare(
          "UPDATE turn SET state=?,answer=?,reason=?,scope=? WHERE id=? AND version=? AND state='pending'",
        )
        .run(
          state,
          answer === null ? null : JSON.stringify(answer),
          reason,
          JSON.stringify(scope),
          id,
          version,
        ).changes !== 1
    )
      throw Error('STALE_TURN');
  }
  locate(version, turnId, id) {
    const t = this.db
      .prepare(
        "SELECT answer,scope FROM turn WHERE id=? AND version=? AND action='card' AND state='ok'",
      )
      .get(turnId, version);
    const answer = t && JSON.parse(t.answer),
      evidence = answer?.evidence,
      e = Array.isArray(evidence) && evidence.find((e) => e?.id === id);
    if (!e) throw Error('NO_SUCH_CITATION');
    const scope = JSON.parse(t.scope),
      s = this.source(version, { includeBlocks: false }),
      binding = turnBinding(scope, s);
    if (binding === 'unavailable') throw Error('CITATION_SOURCE_MISMATCH');
    if (!scopePage(scope.page, s.artifact.pageCount))
      throw Error('CITATION_MISMATCH');
    const blocks = this.#blocksAt(version, scope.page);
    const { b, offset } = boundCitationHit(
      scope,
      binding,
      blocks,
      e,
      s.artifact.pageCount,
    );
    // These are anchors for a valid card, not endorsement of any reading
    // notes in it. An unsupported fact or data row invalidates the card.
    if (!verifyEvidenceCard(answer, scope, blocks))
      throw Error('CITATION_MISMATCH');
    return {
      version,
      sha: s.sha,
      parse: s.artifact.id,
      ...b,
      quote: e.quote,
      offset,
    };
  }
}
