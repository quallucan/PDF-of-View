import fs from 'node:fs';
import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { verifyBuildReceipt } from './build-provenance.mjs';
import { compareB05Snapshot } from './verify-b05.mjs';
import { openLibrary } from '../services/host/dist/storage/database.js';
import { ImportService } from '../services/host/dist/import/import-service.js';
import { ParserService } from '../services/host/dist/parsing/parser-service.js';
import { workerEnvironment } from '../services/host/dist/platform/process-supervisor.js';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'),
  sha = (b) => createHash('sha256').update(b).digest('hex'),
  read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
export async function parsingComparison(output) {
  const runtime = read(join(root, 'platform/runtime/manifest.json'));
  if (process.versions.node !== runtime.node.version)
    throw new Error('PINNED_RUNTIME_REQUIRED');
  const out = resolve(output);
  if (fs.existsSync(out))
    throw new Error('REPORT_OUTPUT_MUST_BE_NEW_DIRECTORY');
  fs.mkdirSync(out, { recursive: true });
  const write = (name, value) => {
    const file = join(out, name);
    fs.mkdirSync(dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n', {
      flag: 'wx',
    });
    return { file: name, sha256: sha(fs.readFileSync(file)) };
  };
  const receipt = await verifyBuildReceipt(root),
    receiptBytes = fs.readFileSync(
      join(root, 'services/host/dist/build-manifest.json'),
    ),
    manifestBytes = fs.readFileSync(
      join(root, 'tests/fixtures/pdfs/source-manifest.json'),
    ),
    corpus = JSON.parse(manifestBytes),
    startedAt = new Date().toISOString();
  fs.writeFileSync(join(out, 'build-receipt.json'), receiptBytes, {
    flag: 'wx',
  });
  write('start.json', {
    startedAt,
    sourceFingerprint: receipt.source.fingerprint,
    buildReceiptSha256: sha(receiptBytes),
    corpusManifestSha256: sha(manifestBytes),
    runtime: {
      node: process.versions.node,
      sqlite: process.versions.sqlite,
      platform: process.platform,
      arch: process.arch,
    },
    scope:
      'Owned synthetic data only; no URL/model/storage input or credentials. No OS sandbox/Flutter/real-paper quality claim.',
  });
  const libraryRoot = join(out, 'library'),
    library = await openLibrary(libraryRoot),
    importer = new ImportService({ library }),
    cases = [],
    snapshots = [];
  let closed = false;
  try {
    for (const record of corpus.records) {
      const inputPath = join(root, 'tests/fixtures/pdfs', record.file),
        bytes = fs.readFileSync(inputPath);
      assert.equal(sha(bytes), record.sha256);
      assert.equal(bytes.length, record.byteLength);
      let sourceKind;
      if (!record.expected.errorCode) {
        const result = await importer.importFile(inputPath);
        assert.ok(['completed', 'duplicate'].includes(result.status));
        sourceKind = 'actual_B04_local_import_then_B05_parse';
      } else {
        const id = randomUUID(),
          documentId = randomUUID(),
          time = new Date().toISOString(),
          paper = {
            schemaVersion: 1,
            id,
            doi: null,
            normalizedTitle: null,
            tags: [],
            readingState: 'unread',
            importedAt: time,
            lastOpenedAt: null,
            selectedDocumentVersionId: null,
            bibliographicRecordId: null,
          },
          version = {
            schemaVersion: 1,
            id: documentId,
            paperId: id,
            pdfSha256: record.sha256,
            objectRef:
              'blobs/' + record.sha256.slice(0, 2) + '/' + record.sha256,
            byteLength: bytes.length,
            source: { kind: 'local', uri: null, license: null },
            manuscript: 'unknown',
            pageCount: null,
            extractability: 'unknown',
            createdAt: time,
          };
        await library.importDocument({
          paper,
          version,
          content: bytes,
          selectVersion: true,
        });
        sourceKind = 'owned_invalid_domain_fixture_not_end_user_import_bypass';
      }
      const source = library.findDocumentByHash(record.sha256);
      assert.ok(source);
      const pids = [],
        t = performance.now(),
        outcome = await new ParserService({
          library,
          onWorkerStarted: (pid) => pids.push(pid),
        }).parse(source.id),
        saved = outcome.parseArtifactId
          ? new ParserService({ library }).getSaved(outcome.parseArtifactId)
          : null,
        snapshot = {
          fixtureId: record.id,
          sourceKind,
          elapsedMs: Math.round(performance.now() - t),
          observedDirectChildPids: pids,
          paper: library.getPaper(source.paperId),
          source: library.getDocumentVersion(source.id),
          job: library.getJob(outcome.jobId),
          outcome,
          artifact: saved?.artifact ?? null,
          blocks: saved?.blocks ?? [],
        };
      const ref = write('snapshots/' + record.id + '.json', snapshot);
      compareB05Snapshot(snapshot, record);
      snapshots.push(snapshot);
      cases.push({
        id: record.id,
        fixtureSha256: record.sha256,
        snapshot: ref.file,
        snapshotSha256: ref.sha256,
        matched: true,
      });
    }
    const source = snapshots.find(
        (s) => s.fixtureId === 'single-column',
      ).source,
      guards = [];
    for (const kind of ['timeout', 'cancel', 'kill']) {
      const before = library.listParseArtifacts(source.id),
        pids = [],
        controller = new AbortController(),
        options = {
          library,
          ...(kind === 'timeout' ? { budget: { timeoutMs: 1 } } : {}),
          onWorkerStarted: (pid) => {
            pids.push(pid);
            if (kind === 'cancel') controller.abort();
            if (kind === 'kill') process.kill(pid, 'SIGKILL');
          },
        },
        outcome = await new ParserService(options).parse(source.id, {
          signal: controller.signal,
        }),
        after = library.listParseArtifacts(source.id),
        pidsClosed = pids.every((pid) => {
          try {
            process.kill(pid, 0);
            return false;
          } catch (error) {
            return error.code === 'ESRCH';
          }
        });
      assert.equal(
        outcome.code,
        {
          timeout: 'PARSER_TIMEOUT',
          cancel: 'PARSE_CANCELLED',
          kill: 'PARSER_PROCESS_FAILED',
        }[kind],
      );
      assert.equal(outcome.parseArtifactId, null);
      assert.deepEqual(before, after);
      assert.equal(pidsClosed, true);
      guards.push({
        kind,
        outcome,
        before,
        after,
        observedDirectChildPids: pids,
        pidsClosed,
        integrity: library.integrityCheck(),
      });
    }
    const guardsRef = write('guards.json', guards);
    assert.equal(library.integrityCheck(), true);
    library.close();
    closed = true;
    const ids = snapshots.map((s) => ({
        id: s.fixtureId,
        paperId: s.paper.id,
        documentId: s.source.id,
        jobId: s.job.id,
        artifactId: s.artifact?.id ?? null,
      })),
      code = `import{openLibrary}from ${JSON.stringify(pathToFileURL(join(root, 'services/host/dist/storage/database.js')).href)};const l=await openLibrary(process.argv[1]);try{const ids=JSON.parse(process.argv[2]);process.stdout.write(JSON.stringify({processRole:'subsequent_node_readback',node:process.versions.node,integrity:l.integrityCheck(),records:ids.map(x=>({id:x.id,paper:l.getPaper(x.paperId),source:l.getDocumentVersion(x.documentId),job:l.getJob(x.jobId),artifact:x.artifactId?l.getParseArtifact(x.artifactId):null,blocks:x.artifactId?l.listEvidenceBlocks(x.artifactId):[]}))}));}finally{l.close();}`;
    const args = [
        '--input-type=module',
        '-e',
        code,
        libraryRoot,
        JSON.stringify(ids),
      ],
      t = performance.now(),
      r = spawnSync(process.execPath, args, {
        cwd: root,
        env: workerEnvironment(out, 'isolated', process.platform, process.env),
        encoding: 'utf8',
        timeout: 30000,
        killSignal: 'SIGKILL',
        shell: false,
        maxBuffer: 32 * 1024 * 1024,
      });
    write('readback-command.json', {
      executable: process.execPath,
      args,
      cwd: root,
      elapsedMs: Math.round(performance.now() - t),
      pid: r.pid,
      exitCode: r.status,
      signal: r.signal,
      errorCode: r.error?.code ?? null,
      subsequentActualProcess: true,
      noModelParserOrNetworkCalled: true,
    });
    fs.writeFileSync(
      join(out, 'readback-command.log'),
      (r.stdout ?? '') + (r.stderr ?? ''),
      { flag: 'wx' },
    );
    assert.equal(r.error, undefined);
    assert.equal(r.status, 0);
    const readback = JSON.parse(r.stdout);
    assert.equal(readback.integrity, true);
    assert.deepEqual(
      readback.records,
      snapshots.map((s) => ({
        id: s.fixtureId,
        paper: s.paper,
        source: s.source,
        job: s.job,
        artifact: s.artifact,
        blocks: s.blocks,
      })),
    );
    const readbackRef = write('readback.json', readback),
      after = await verifyBuildReceipt(root);
    assert.deepEqual(after, receipt);
    const report = {
      schemaVersion: 1,
      kind: 'B05-owned-synthetic-parsing',
      generatedBy: 'tools/b05-parse-check.mjs',
      mock: false,
      status: 'passed',
      scope: 'b05_development_synthetic_text_only',
      sourceFingerprint: receipt.source.fingerprint,
      buildReceiptSha256: sha(receiptBytes),
      corpusManifestSha256: sha(manifestBytes),
      runtime: {
        node: process.versions.node,
        sqlite: process.versions.sqlite,
        platform: process.platform,
        arch: process.arch,
      },
      cases,
      guards: guardsRef,
      readback: { ...readbackRef, separateProcess: true },
      evidenceReceipt: {
        file: 'build-receipt.json',
        sha256: sha(receiptBytes),
      },
      startedAt,
      finishedAt: new Date().toISOString(),
    };
    write('report.json', report);
    return report;
  } finally {
    if (!closed) library.close();
  }
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    const args = process.argv.slice(2);
    if (args.length !== 2 || args[0] !== '--output')
      throw new Error('EXPLICIT_NEW_REPORT_OUTPUT_REQUIRED');
    const r = await parsingComparison(args[1]);
    console.log(
      JSON.stringify({
        scope: r.scope,
        cases: r.cases.length,
        status: r.status,
        sourceFingerprint: r.sourceFingerprint,
      }),
    );
  } catch (error) {
    console.error(
      /^[A-Z0-9_]{1,128}$/.test(error.message)
        ? error.message
        : 'PARSING_COMPARISON_FAILED',
    );
    process.exitCode = 1;
  }
}
