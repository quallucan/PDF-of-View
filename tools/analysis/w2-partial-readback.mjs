// Copyright (c) 2026 quallucan
// Independent read-only observations of the fresh, operation-owned W2 library.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  CONTRACT_READBACK_MAX_MS,
  isSuccessfulContractReadback,
} from './contract-readback.mjs';

const hash = (body) => createHash('sha256').update(body).digest('hex');
const hex = (s) => typeof s === 'string' && /^[a-f0-9]{64}$/.test(s);
const reader = `
const { DatabaseSync } = require('node:sqlite');
const { createHash } = require('node:crypto');
const { statSync } = require('node:fs');
const [file, docId, paperId, pdf, noteId, runId, contract, hostStorage] = process.argv.slice(1);
const sha = (value) => createHash('sha256').update(value).digest('hex');
(async () => {
const { matchesStoredAnalysisRevision } = await import(contract);
const stat = () => { const s = statSync(file, {bigint:true}); if (!s.ino || s.nlink !== 1n) throw Error(); return sha([s.dev,s.ino,s.birthtimeNs].join(':')); };
const libraryIdentity = stat();
const db = new DatabaseSync(file, { readOnly: true, allowExtension: false });
try {
  db.exec('PRAGMA trusted_schema=OFF; BEGIN');
  const doc = db.prepare('SELECT paper_id,pdf_sha256 FROM document_versions WHERE id=?').get(docId);
  if (!doc || doc.paper_id !== paperId || doc.pdf_sha256 !== pdf || db.prepare('SELECT count(*) n FROM document_versions').get().n !== 1) throw Error();
  const counts = [db.prepare('SELECT count(*) n FROM analysis_runs').get().n,
    db.prepare("SELECT count(*) n FROM card_revisions WHERE source='ai'").get().n];
  const scope = { libraryIdentity, documentVersionId:docId, paperId, pdfSha256:pdf, counts };
  let value = {};
  if (runId) {
    const row = db.prepare('SELECT id,paper_id,document_version_id,status,CASE WHEN length(CAST(body AS BLOB))<=49152 THEN body END body FROM analysis_runs WHERE id=?').get(runId);
    if (!row?.body || row.id !== runId || row.paper_id !== paperId || row.document_version_id !== docId ||
      (row.status !== 'partial' && (!hostStorage || row.status !== 'completed'))) throw Error();
    const result = JSON.parse(row.body);
    if (result.analysisRunId !== runId || result.schemaVersion !== 3 || result.status !== row.status || result.paperId !== paperId || result.documentVersionId !== docId || result.pdfSha256 !== pdf) throw Error();
    const rev = db.prepare('SELECT id,card_id,parent_revision_id,source,CASE WHEN length(CAST(body AS BLOB))<=49152 THEN body END body FROM card_revisions WHERE id=? AND card_id=?');
    const rows = result.sections.map(s => rev.get(s.revisionId,s.cardId));
    const verifiedHistory = hostStorage ? (await import(hostStorage)).LibraryDatabase.readOwnedFixtureAnalysisHistory(db,runId) : null;
    const historyMatches = hostStorage && JSON.stringify(verifiedHistory) === row.body;
    value = { analysisRunId:runId, resultSha256:sha(row.body), ...(hostStorage ? {historyMatches} : {}),
      integrity:db.prepare('PRAGMA integrity_check').get().integrity_check,
      foreignKeyViolations:db.prepare('PRAGMA foreign_key_check').all().length,
      revisionCount:rows.filter(Boolean).length, allAI:rows.every(r => r?.source === 'ai'),
      aiParentsMatch:hostStorage ? historyMatches : rows.every(r => r?.parent_revision_id === null),
      revisionBodiesMatch:new Set(result.sections.map(s=>s.revisionId)).size === rows.length && result.sections.every((s,i)=>matchesStoredAnalysisRevision(result,s,rows[i])),
      noteSha256:sha(db.prepare('SELECT body FROM user_notes WHERE id=? AND paper_id=?').get(noteId, paperId).body),
      paperSha256:sha(db.prepare('SELECT body FROM papers WHERE id=?').get(paperId).body),
    };
  }
  if (stat() !== libraryIdentity) throw Error();
  console.log(JSON.stringify({...scope, ...value}));
} finally { db.close(); }
})().catch(() => { process.exitCode = 1; });
`;

function sample({
  root,
  libraryRoot,
  doc,
  note,
  result,
  now,
  deadline,
  signal,
  storage = false,
}) {
  const startedAtMs = now();
  if (startedAtMs >= deadline || signal?.aborted) return null;
  const file = join(libraryRoot, 'library.sqlite');
  try {
    if (
      realpathSync(file) !==
        join(realpathSync(libraryRoot), 'library.sqlite') ||
      !lstatSync(file).isFile() ||
      lstatSync(file).nlink !== 1
    )
      return null;
    const child = spawnSync(
      process.execPath,
      [
        '-e',
        reader,
        file,
        doc.id,
        doc.paperId,
        doc.pdfSha256,
        note.id,
        result?.analysisRunId ?? '',
        pathToFileURL(
          join(root, 'packages/contracts/src/analysis-contract.mjs'),
        ).href,
        storage
          ? pathToFileURL(join(root, 'services/host/dist/storage/database.js'))
              .href
          : '',
      ],
      {
        cwd: libraryRoot,
        windowsHide: true,
        shell: false,
        encoding: 'utf8',
        maxBuffer: 8192,
        timeout: Math.min(CONTRACT_READBACK_MAX_MS, deadline - startedAtMs),
        killSignal: 'SIGKILL',
      },
    );
    const completedAtMs = now();
    if (
      child.status !== 0 ||
      child.signal !== null ||
      child.error ||
      child.pid === process.pid ||
      signal?.aborted ||
      completedAtMs >= deadline
    )
      return null;
    return {
      ...JSON.parse(child.stdout),
      startedAtMs,
      completedAtMs,
      child: {
        pid: child.pid,
        status: child.status,
        signal: child.signal,
        timedOut: false,
      },
    };
  } catch {
    return null;
  }
}

export function readW2PartialBefore(options) {
  const v = sample(options);
  return v &&
    (options.storage
      ? v.counts.every((n) => Number.isSafeInteger(n) && n >= 0)
      : v.counts[0] === 0 && v.counts[1] === 0)
    ? v
    : null;
}
export function readW2PartialAfter({
  before,
  result,
  note,
  paperSha256,
  ...options
}) {
  if (!before) return null;
  const v = sample({ ...options, note, result });
  if (
    !v ||
    v.libraryIdentity !== before.libraryIdentity ||
    ['documentVersionId', 'paperId', 'pdfSha256'].some(
      (k) => v[k] !== before[k],
    )
  )
    return null;
  const { noteSha256, paperSha256: paper, counts, ...bound } = v;
  return {
    ...bound,
    before,
    rowDelta: counts.map((n, i) => n - before.counts[i]),
    notePreserved: noteSha256 === hash(JSON.stringify(note)),
    paperPreserved: paper === paperSha256,
  };
}
export function isW2PartialReadback(
  v,
  {
    result,
    caseStartedAtMs,
    firstAttemptStartedAtMs,
    lastAttemptEndedAtMs,
    deadlineAtMs,
    caseEndedAtMs,
    storage = false,
  },
) {
  const a = v?.before;
  return (
    hex(v?.libraryIdentity) &&
    v.libraryIdentity === a?.libraryIdentity &&
    ['paperId', 'pdfSha256', 'documentVersionId'].every(
      (k) => v[k] === result[k] && a[k] === result[k],
    ) &&
    Array.isArray(a.counts) &&
    a.counts.length === 2 &&
    a.counts.every((n) =>
      storage ? Number.isSafeInteger(n) && n >= 0 : n === 0,
    ) &&
    (storage
      ? v.historyMatches === true
      : !Object.hasOwn(v, 'historyMatches')) &&
    Array.isArray(v.rowDelta) &&
    v.rowDelta.length === 2 &&
    v.rowDelta[0] === 1 &&
    v.rowDelta[1] === (storage ? result.sections.length : 7) &&
    v.aiParentsMatch === true &&
    Number.isSafeInteger(a.child?.pid) &&
    a.child.pid > 0 &&
    a.child.status === 0 &&
    a.child.signal === null &&
    a.child.timedOut === false &&
    Number.isSafeInteger(a.startedAtMs) &&
    Number.isSafeInteger(a.completedAtMs) &&
    caseStartedAtMs <= a.startedAtMs &&
    a.startedAtMs <= a.completedAtMs &&
    a.completedAtMs <= firstAttemptStartedAtMs &&
    a.completedAtMs - a.startedAtMs <= CONTRACT_READBACK_MAX_MS &&
    Date.parse(result.createdAt) <= v.startedAtMs &&
    v.completedAtMs <= caseEndedAtMs &&
    isSuccessfulContractReadback(v, {
      analysisRunId: result.analysisRunId,
      resultSha256: hash(JSON.stringify(result)),
      expectedRevisionCount: storage ? result.sections.length : 7,
      lastAttemptEndedAtMs,
      deadlineAtMs,
    })
  );
}
