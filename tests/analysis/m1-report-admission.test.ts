// Copyright (c) 2026 quallucan
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { analysisContractDigest } from '@pdf-of-view/contracts/analysis-attempt-ledger';
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  rmSync,
} from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { projectAnalysisClassificationDimension } from '../../services/host/src/analysis/classification.js';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { verifyBuildReceiptEvidence } from '../../tools/build-provenance.mjs';
import {
  runContractAnalysisEvaluation,
  analysisDatasetIdentity,
} from '../../tools/b09-analysis-check.mjs';
import { verifyAnalysisEvidence } from '../../tools/verify-b09.mjs';
import { SECTION_KINDS } from '../../services/host/src/analysis/types.js';
import { modelConfig, receipt, sha } from './accounted-model-fixtures.js';
const root = resolve(fileURLToPath(new URL('../../', import.meta.url))),
  owned: string[] = [];
const directory = () => {
  const p = mkdtempSync(join(tmpdir(), 'pov-m1-admission-'));
  owned.push(p);
  return p;
};
let complete: any;
// Only this test matrix reuses a freshly verified build witness for its owned
// report variants. Real provenance is checked before and after the matrix,
// including an actual positive admission before pinning. Each call still
// checks the actual source and runs the production artifact and Host checks.
const fixtureBuild = vi.hoisted(() => ({
  last: null as {
    root: string;
    evidence: Awaited<ReturnType<typeof verifyBuildReceiptEvidence>>;
  } | null,
  pinned: false,
  afterManifestRead: null as (() => void) | null,
}));
vi.mock('../../tools/build-provenance.mjs', async (importOriginal) => {
  const original =
    await importOriginal<typeof import('../../tools/build-provenance.mjs')>();
  return {
    ...original,
    async verifyBuildReceiptEvidence(root: string) {
      fixtureBuild.afterManifestRead?.();
      if (fixtureBuild.pinned && fixtureBuild.last?.root === root)
        return structuredClone(fixtureBuild.last.evidence);
      const evidence = await original.verifyBuildReceiptEvidence(root);
      fixtureBuild.last = { root, evidence };
      return evidence;
    },
  };
});
const evidenceReads = vi.hoisted(() => ({ paths: null as string[] | null }));
// Inject two observations of an owned build witness; never rewrite the active dist.
const manifestView = vi.hoisted(() => ({
  next: null as ((path: unknown) => Buffer | null) | null,
}));
vi.mock('node:fs/promises', async (importOriginal) => {
  const fs = await importOriginal<typeof import('node:fs/promises')>();
  return {
    ...fs,
    async readFile(...args: Parameters<typeof fs.readFile>) {
      return manifestView.next?.(args[0]) ?? fs.readFile(...args);
    },
  };
});
const readbackControl = vi.hoisted(() => ({
  mode: null as
    | 'equality'
    | 'timeout'
    | 'next-open'
    | 'revision-source'
    | 'revision-count'
    | 'revision-foreign-body'
    | 'run-id'
    | 'last-paper-read'
    | 'seal-after-deadline'
    | null,
  now: null as number | null,
  parentPaperDeadline: null as number | null,
  paperBoundary: null as 'child' | 'parent' | 'seal' | null,
  starts: [] as Array<{ timeout?: number; killSignal?: string }>,
}));
vi.mock('node:fs', async (importOriginal) => {
  const fs = await importOriginal<typeof import('node:fs')>();
  const observe = (file: unknown) => {
    if (typeof file === 'string')
      evidenceReads.paths?.push(file.replaceAll('\\', '/'));
  };
  return {
    ...fs,
    readFileSync(...args: Parameters<typeof fs.readFileSync>) {
      observe(args[0]);
      const b = manifestView.next?.(args[0]);
      if (b) {
        const encoding =
          typeof args[1] === 'string' ? args[1] : args[1]?.encoding;
        return encoding ? b.toString(encoding as BufferEncoding) : b;
      }
      return fs.readFileSync(...args);
    },
    openSync(...args: Parameters<typeof fs.openSync>) {
      observe(args[0]);
      return fs.openSync(...args);
    },
    writeFileSync(...args: Parameters<typeof fs.writeFileSync>) {
      fs.writeFileSync(...args);
      const file = String(args[0]).replaceAll('\\', '/');
      if (
        (readbackControl.mode === 'equality' ||
          readbackControl.mode === 'timeout') &&
        file.endsWith('/conference-review/comparison.json')
      ) {
        const ledger = JSON.parse(
          fs.readFileSync(
            file.replace('comparison.json', 'attempt-ledger.json'),
            'utf8',
          ),
        );
        readbackControl.now =
          ledger.deadlineAtMs - (readbackControl.mode === 'timeout' ? 150 : 0);
      } else if (
        readbackControl.mode === 'seal-after-deadline' &&
        file.endsWith('/conference-review/readback.json')
      ) {
        const ledger = JSON.parse(
          fs.readFileSync(
            file.replace('readback.json', 'attempt-ledger.json'),
            'utf8',
          ),
        );
        readbackControl.paperBoundary = 'seal';
        vi.setSystemTime(ledger.deadlineAtMs);
      } else if (
        readbackControl.mode === 'next-open' &&
        file.endsWith('/conference-review/operation.json')
      ) {
        const auth = JSON.parse(
          fs.readFileSync(
            file.replace(
              'cases/conference-review/operation.json',
              'authorization.json',
            ),
            'utf8',
          ),
        );
        readbackControl.now = auth.deadlineAtMs;
      }
    },
  };
});
vi.mock('node:child_process', async (importOriginal) => {
  const child = await importOriginal<typeof import('node:child_process')>();
  return {
    ...child,
    spawnSync(executable: string, args: string[], options: any) {
      if (
        !readbackControl.mode ||
        args[0] !== '-e' ||
        !args[1]?.includes('PRAGMA foreign_key_check')
      )
        return child.spawnSync(executable, args, options);
      readbackControl.starts.push({
        timeout: options.timeout,
        killSignal: options.killSignal,
      });
      if (readbackControl.mode !== 'timeout') {
        if (
          readbackControl.mode === 'revision-foreign-body' &&
          args[2]?.endsWith('conference-review')
        ) {
          // Only our temporary fixture DB: keep the AI row and FK intact.
          const db = new DatabaseSync(join(args[2], 'library.sqlite'));
          try {
            const row = db
              .prepare(
                'SELECT id,body FROM card_revisions WHERE source=? ORDER BY id LIMIT 1',
              )
              .get('ai')!;
            const revision = JSON.parse(String(row.body));
            revision.analysisRunId = 'owned-previous-run';
            db.prepare('UPDATE card_revisions SET body=? WHERE id=?').run(
              JSON.stringify(revision),
              row.id!,
            );
          } finally {
            db.close();
          }
        }
        const actual = child.spawnSync(executable, args, options);
        if (actual.status !== 0 || typeof actual.stdout !== 'string')
          return actual;
        const body = JSON.parse(actual.stdout);
        if (
          readbackControl.mode === 'last-paper-read' &&
          args[2]?.endsWith('conference-review')
        ) {
          const ledger = JSON.parse(
            readFileSync(
              join(
                args[2],
                '..',
                '..',
                'cases',
                'conference-review',
                'attempt-ledger.json',
              ),
              'utf8',
            ),
          );
          // Clock boundary of the real business read, not result sealing. On
          // the previous producer the paper SQL was still to run in the parent.
          if (body.paperPreserved === true) {
            readbackControl.paperBoundary = 'child';
            vi.setSystemTime(ledger.deadlineAtMs);
          } else {
            readbackControl.parentPaperDeadline = ledger.deadlineAtMs;
            vi.setSystemTime(ledger.deadlineAtMs - 1);
          }
          return actual;
        }
        if (readbackControl.mode === 'revision-source') body.allAI = false;
        else if (readbackControl.mode === 'revision-count')
          body.revisionCount = 6;
        else if (readbackControl.mode === 'run-id')
          body.analysisRunId = 'wrong-owned-run';
        else return actual;
        return { ...actual, stdout: JSON.stringify(body) };
      }
      if (!Number.isSafeInteger(options.timeout) || options.timeout > 150)
        return { status: 1, signal: null, stdout: '', stderr: '' }; // Do not hang an unbounded RED run.
      // Actual self-owned child: no SDK, DB, credentials or IO, only a timer until killed.
      return child.spawnSync(
        executable,
        ['-e', 'setInterval(() => {}, 1000)'],
        options,
      );
    },
  };
});
const textMarker = 'OWNED_PUBLIC_TEXT_SENTINEL';
function valid(s: any, id: string) {
  const expected = analysisDatasetIdentity(root).annotation.cases.find(
      (c: any) => c.id === id,
    ).expected,
    n = expected.number;
  const forms = n.conditionForms ?? [n.condition],
    numberBlock = s.blocks.find(
      (b: any) =>
        b.text.includes(n.rawText) &&
        b.text.includes(n.unit) &&
        forms.some((f: string) => b.text.includes(f)),
    );
  if (!numberBlock) throw Error('OWNED_NUMERIC_FIXTURE_MISSING');
  const condition = forms.find((f: string) => numberBlock.text.includes(f));
  const c: any = {
    schemaVersion: 2,
    documentVersionId: s.documentVersionId,
    parseArtifactId: s.artifact.id,
    pdfSha256: s.pdfSha256,
    sections: SECTION_KINDS.map((kind) => {
      const b =
        kind === 'D1'
          ? numberBlock
          : kind === 'D0' && expected.dataStatementState === 'not_reported'
            ? (s.blocks.find((b: any) =>
                /not (?:explicitly )?reported/i.test(b.text),
              ) ?? s.blocks[0])
            : s.blocks[0];
      return {
        kind,
        claims: [
          {
            state: kind === 'D0' ? expected.dataStatementState : 'reported',
            nature: 'reported_fact',
            text: b.text,
            evidence: [{ blockId: b.id, quote: b.text }],
            missingEvidenceReason: null,
            numbers:
              kind === 'D1'
                ? [
                    {
                      rawText: n.rawText,
                      unit: n.unit,
                      condition,
                      evidenceBlockId: b.id,
                    },
                  ]
                : [],
          },
        ],
      };
    }),
    classification: [],
  };
  for (const dimension of [
    'venueType',
    'articleForm',
    'researchTypes',
    'disciplines',
    'topics',
  ])
    for (const v of expected[dimension])
      c.classification.push({
        dimension,
        rawValue: v,
        evidenceBlockIds: [s.blocks[0].id],
        missingEvidenceReason: null,
      });
  return c;
}
function factory(
  mode = 'success',
  seen: Array<[string, number]> = [],
  prepareReceipt?: (
    r: ReturnType<typeof receipt>,
    id: string,
    index: number,
  ) => void,
) {
  return ({ id, source }: any) => {
    let calls = 0;
    let previousEvent: (() => void) | undefined;
    let previousReceipt: (() => void) | undefined;
    const sharedReceipt = receipt();
    return {
      async analyzeCandidate(_input: any, opts: any) {
        seen.push([id, ++calls]);
        let sequence = 0;
        opts?.onEvent?.({ type: 'model-start', sequence: ++sequence });
        const wrongSequence =
          mode === 'second-out-of-order-no-receipt' && calls === 2;
        opts?.onEvent?.({
          type: 'text-delta',
          sequence: wrongSequence ? sequence : ++sequence,
          text: textMarker,
        });
        const lateThenMissing =
          mode === 'previous-attempt-late-no-receipt' && calls === 2;
        if (lateThenMissing) previousEvent?.();
        const interruptedTool =
          calls === 2 &&
          [
            'second-unstarted-end-no-receipt',
            'second-open-tool-no-receipt',
          ].includes(mode);
        if (interruptedTool) {
          const starting = mode === 'second-open-tool-no-receipt';
          opts?.onEvent?.({
            type: starting ? 'tool-start' : 'tool-end',
            tool: 'submit_analysis',
            sequence: ++sequence,
            ...(starting ? {} : { isError: false }),
          });
        }
        if (
          mode === 'first-no-receipt' ||
          lateThenMissing ||
          wrongSequence ||
          interruptedTool ||
          (mode === 'second-no-receipt' && calls === 2) ||
          (mode === 'unrecognized-code' && calls === 2)
        )
          throw Object.assign(Error('OWNED_FAILURE'), {
            code:
              mode === 'unrecognized-code' ? textMarker : 'MODEL_NETWORK_ERROR',
          });
        const c = valid(source, id);
        if (id === 'conference-review') {
          const truncationControl = [
            'first-truncated',
            'repair-truncated',
            'legal-partial',
            'r29-limited-repair',
            'r28-case-request-exhausted',
            'same-rejected',
            'changed-still-rejected',
          ].includes(mode);
          if (truncationControl) {
            const sample = c.sections[1].claims[0];
            const bad = (count: number) => ({
              ...sample,
              state: 'owned_invalid_state',
              evidence: Array.from({ length: count }, () => ({
                ...sample.evidence[0],
                quote: 'Owned quote not present in this block',
              })),
            });
            if (mode === 'first-truncated') {
              c.sections[1].claims.push(
                ...Array.from({ length: 6 }, () => bad(8)),
              );
              c.classification.push(
                ...Array.from({ length: 12 }, () => ({
                  ...c.classification[0],
                  dimension: 'owned_invalid_dimension',
                })),
              );
            } else if (mode === 'repair-truncated') {
              // Eight repairable issues initially. Only those target slots
              // change on retry; eight extra claims with 9 issues each overflow.
              for (const section of c.sections.slice(1, 3))
                section.claims.push(
                  ...Array.from({ length: 4 }, () =>
                    calls === 1
                      ? { ...sample, state: 'owned_invalid_state' }
                      : bad(8),
                  ),
                );
            } else {
              const target = bad(1);
              if (mode === 'changed-still-rejected' && calls === 2)
                target.evidence[0].quote = 'A different owned inexact quote';
              c.sections[1].claims.push(target);
            }
          } else if (mode === 'd1-report-pair') {
            const d1 = c.sections[6];
            const absent = { ...structuredClone(d1.claims[0]), numbers: [] };
            const incorrect = structuredClone(d1.claims[0]);
            incorrect.numbers[0].unit = 'wrong';
            if (calls === 1) d1.claims.push(absent, incorrect);
            else
              d1.claims.push(
                structuredClone(d1.claims[0]),
                structuredClone(d1.claims[0]),
              );
          } else if (
            (calls === 1 && mode !== 'first-case-valid') ||
            mode === 'both-semantic-failure'
          ) {
            if (mode === 'target-label-change')
              c.classification[0].dimension = 'owned_invalid_dimension';
            else c.sections[6].claims[0].numbers[0].unit = 'wrong';
          }
        }
        if (mode === 'r29-label-with-reason' && id === 'letter-experiment') {
          c.classification[0].evidenceBlockIds = [];
          c.classification[0].missingEvidenceReason =
            'Owned source does not locate the label';
        }
        const conference = id === 'conference-review',
          earlyReceipt =
            conference && calls === 1 && mode === 'receipt-before-settled',
          failedAfterReceipt =
            conference &&
            calls === 2 &&
            [
              'notified-incomplete-then-error',
              'r29-unknown-incomplete',
            ].includes(mode),
          lateThenError =
            conference &&
            calls === 2 &&
            mode === 'notified-complete-late-then-error';
        for (const event of [
          {
            type: 'tool-start',
            tool:
              mode === 'unmatched-end' ? 'list_sections' : 'submit_analysis',
          },
          { type: 'tool-end', tool: 'submit_analysis', isError: false },
          { type: 'model-settled' },
        ]) {
          if (
            (mode === 'missing-tool-start' ||
              (mode === 'second-missing-tool-start' && calls === 2)) &&
            event.type === 'tool-start'
          )
            continue;
          if (
            (earlyReceipt || failedAfterReceipt) &&
            event.type === 'model-settled'
          )
            continue;
          opts?.onEvent?.({ ...event, sequence: ++sequence });
        }
        const r =
          mode === 'reuse-receipt'
            ? sharedReceipt
            : receipt({
                modelRequests:
                  mode === 'one-request'
                    ? 1
                    : conference && mode === 'r28-case-request-exhausted'
                      ? 4
                      : mode === 'legal-partial' && conference
                        ? 3
                        : 2,
                toolCalls: mode === 'tool-count-disagrees' ? 2 : 1,
                sdkVersion:
                  conference && calls === 1 && mode === 'wrong-sdk-declaration'
                    ? '0.0.0'
                    : '1.4.0',
              });
        r.responseId = mode === 'null-response' ? null : `owned-${id}-${calls}`;
        r.responseModel =
          mode === 'null-response' ? null : `owned-model-${calls}`;
        if (mode === 'fixture-tool-subset' && conference) {
          // The profile need not declare every analysis tool or use each declared one.
          r.activeTools = ['list_sections', 'submit_analysis'];
        }
        prepareReceipt?.(r, id, calls);
        const rejectThenNetwork =
          conference && calls === 2 && mode === 'r29-rejected-then-network';
        if (rejectThenNetwork) r.configSha256 = '0'.repeat(64);
        try {
          opts?.onReceipt?.(r);
        } catch (error) {
          if (!rejectThenNetwork) throw error;
          expect(error).toMatchObject({ code: 'ANALYSIS_USAGE_INVALID' });
        }
        if (conference && mode === 'previous-attempt-repeat-receipt') {
          if (calls === 1) previousReceipt = () => opts.onReceipt(r);
          else
            expect(previousReceipt).toThrow(
              'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
            );
        }
        if (
          conference &&
          [
            'previous-attempt-late-event',
            'previous-attempt-late-no-receipt',
          ].includes(mode)
        ) {
          if (calls === 1)
            previousEvent = () =>
              opts?.onEvent?.({
                type: 'text-delta',
                text: textMarker,
                sequence: ++sequence,
              });
          else previousEvent?.();
        }
        if (earlyReceipt) {
          await Promise.resolve();
          opts?.onEvent?.({ type: 'model-settled', sequence: ++sequence });
        }
        if (lateThenError)
          opts?.onEvent?.({
            type: 'text-delta',
            sequence: ++sequence,
            text: textMarker,
          });
        if (
          failedAfterReceipt ||
          lateThenError ||
          rejectThenNetwork ||
          (conference && mode === 'r28-unknown-then-error' && calls === 2)
        )
          throw Object.assign(Error('OWNED_FAILURE'), {
            code: 'MODEL_NETWORK_ERROR',
          });
        return { candidate: c, receipt: r };
      },
    };
  };
}
const boundary = factory;
beforeAll(async () => {
  complete = await runContractAnalysisEvaluation({
    root,
    output: directory(),
    config: modelConfig,
    modelFactory: boundary(),
  });
  await expect(verifyFixture(complete.reportPath)).resolves.toMatchObject({
    contractAdmission: true,
    providerLiveAdmission: false,
  });
  expect(fixtureBuild.last).not.toBeNull();
  fixtureBuild.pinned = true;
}, 45000);
afterAll(async () => {
  const verified = fixtureBuild.last;
  fixtureBuild.pinned = false;
  try {
    if (verified)
      expect(await verifyBuildReceiptEvidence(verified.root)).toEqual(
        verified.evidence,
      );
  } finally {
    for (const p of owned) rmSync(p, { recursive: true, force: true });
  }
}, 30000);
function clone(
  change: (r: any, p: string) => void,
  reportPath = complete.reportPath,
) {
  const p = directory(),
    r = JSON.parse(readFileSync(reportPath, 'utf8'));
  for (const f of Object.keys(r.files)) {
    const to = join(p, f);
    mkdirSync(dirname(to), { recursive: true });
    writeFileSync(to, readFileSync(join(dirname(reportPath), f)), {
      flag: 'wx',
    });
  }
  change(r, p);
  writeFileSync(join(p, 'report.json'), JSON.stringify(r) + '\n');
  return join(p, 'report.json');
}
function jsonArtifact(dir: string, file: string) {
  return JSON.parse(readFileSync(join(dir, file), 'utf8'));
}
function replaceArtifact(r: any, p: string, file: string, value: any) {
  const bytes = JSON.stringify(value) + '\n';
  writeFileSync(join(p, file), bytes);
  return (r.files[file] = sha(bytes));
}
function rebindFixtureWindow(r: any, p: string, c: any, index: number) {
  const file = `cases/${c.id}/operation.json`;
  const operation = jsonArtifact(p, file);
  operation.fixtureEventWindows[index].eventsDigest =
    c.attemptRefs[index].eventsDigest;
  replaceArtifact(r, p, file, operation);
}
function updateCaseResult(
  r: any,
  p: string,
  c: any,
  change: (result: any) => void,
) {
  const result = jsonArtifact(p, c.resultRef);
  change(result);
  replaceArtifact(r, p, c.resultRef, result);
  const readback = jsonArtifact(p, c.readbackRef);
  readback.resultSha256 = sha(JSON.stringify(result));
  replaceArtifact(r, p, c.readbackRef, readback);
}
function updateCaseLedger(
  r: any,
  p: string,
  c: any,
  ledger: any,
  change?: (result: any) => void,
) {
  c.ledgerSha256 = replaceArtifact(r, p, c.ledgerRef, ledger);
  updateCaseResult(r, p, c, (result) => {
    result.attemptLedger = ledger;
    change?.(result);
  });
}
const verifyFixture = (p: string) =>
  verifyAnalysisEvidence(p, { root, scope: 'contract_fixture' } as any);
const buildManifest = join(root, 'services/host/dist/build-manifest.json');
async function observeBuildReplacement<T>(
  work: (hashes: [string, string]) => Promise<T>,
) {
  const before = readFileSync(buildManifest);
  const receipt = JSON.parse(before.toString('utf8'));
  const f = Object.keys(receipt.files)[0]!;
  receipt.files[f] = '0'.repeat(64); // same source, different unvalidated outputs
  const after = Buffer.from(JSON.stringify(receipt) + '\n');
  const originalPin = fixtureBuild.pinned,
    originalLast = fixtureBuild.last;
  let reads = 0;
  fixtureBuild.pinned = false;
  manifestView.next = (path) =>
    typeof path === 'string' && resolve(path) === buildManifest
      ? reads++ === 0
        ? before
        : after
      : null;
  try {
    const outcome = await work([
      sha(before.toString('utf8')),
      sha(after.toString('utf8')),
    ]);
    return { outcome, reads };
  } finally {
    manifestView.next = null;
    fixtureBuild.pinned = originalPin;
    fixtureBuild.last = originalLast;
  }
}
function firstCaseLedger(report: {
  cases: readonly { ledgerRef: string; attemptRefs: readonly unknown[] }[];
}) {
  const c = report.cases[0];
  if (!c) throw Error('OWNED_FIRST_CASE_MISSING');
  return c;
}
function committedRows(output: string) {
  const db = new DatabaseSync(
    join(output, 'libraries', 'conference-review', 'library.sqlite'),
    { readOnly: true, allowExtension: false },
  );
  try {
    return [
      'SELECT count(*) n FROM analysis_runs',
      'SELECT count(*) n FROM card_revisions',
    ].map((sql) => db.prepare(sql).get()?.n);
  } finally {
    db.close();
  }
}
const ownedFixture = (
  output: string,
  mode: string,
  seen?: Array<[string, number]>,
) =>
  runContractAnalysisEvaluation({
    root,
    output,
    config: modelConfig,
    modelFactory: boundary(mode, seen),
  });
async function expectSealedSettlementFailure(
  output: string,
  reportPath: string,
  index = 1,
) {
  const prefix = 'cases/conference-review/';
  const ledger = jsonArtifact(output, prefix + 'attempt-ledger.json');
  expect(ledger).toMatchObject({
    schemaVersion: 2,
    totals: {
      complete: null,
      knownSubtotal: { requests: index === 1 ? 0 : 2 },
      reservations: { requests: index === 1 ? 4 : 2 },
    },
  });
  expect(ledger.attempts).toHaveLength(index);
  expect(ledger.attempts.at(-1)).toMatchObject({
    firstFailure: 'ANALYSIS_USAGE_INVALID',
    settlement: 'unknown',
    knownUsage: null,
    receiptDigest: null,
  });
  expect(
    existsSync(join(output, `${prefix}attempts/${index}/events.json`)),
  ).toBe(true);
  expect(existsSync(join(output, `libraries/letter-experiment`))).toBe(false);
  await expect(verifyFixture(reportPath)).rejects.toMatchObject({
    code: 'B09_EVAL_CASE_INCOMPLETE',
  });
}
describe('M1 final report-v2 through the actual file verifier (not SDK/provider-live acceptance)', () => {
  it.each(['case-first', 'case-repair', 'cancelled', 'active'] as const)(
    'R29-01: final dispatch fence after the real Host grant (%s)',
    async (mode) => {
      const output = directory(),
        seen: Array<[string, number]> = [],
        abort = new AbortController();
      const { AttemptLedger } =
        await import('../../services/host/dist/analysis/attempt-ledger.js');
      const { AnalysisService } =
        await import('../../services/host/dist/analysis/service.js');
      const begin = AttemptLedger.prototype.begin,
        run = AnalysisService.prototype.run,
        target = mode === 'case-repair' ? 2 : 1;
      if (mode.startsWith('case-')) vi.useFakeTimers({ toFake: ['Date'] });
      let grants = 0;
      const clock = vi
        .spyOn(AttemptLedger.prototype, 'begin')
        .mockImplementation(function (
          this: InstanceType<typeof AttemptLedger>,
        ) {
          const grant = begin.call(this);
          if (++grants === target) {
            if (mode === 'cancelled') abort.abort();
            if (mode.startsWith('case-')) {
              const caseDeadline = this.snapshot().deadlineAtMs;
              expect(caseDeadline).toBeLessThan(
                jsonArtifact(output, 'authorization.json').deadlineAtMs,
              );
              vi.setSystemTime(caseDeadline);
            }
          }
          return grant;
        });
      // Inject only the caller cancellation signal, not the Host decision.
      const caller = vi
        .spyOn(AnalysisService.prototype, 'run')
        .mockImplementation(function (
          this: InstanceType<typeof AnalysisService>,
          input,
          options,
        ) {
          return run.call(this, input, { ...options, signal: abort.signal });
        });
      try {
        const { report, reportPath } = await ownedFixture(
          output,
          'success',
          seen,
        );
        if (mode === 'active') {
          expect(seen).toEqual([
            ['conference-review', 1],
            ['conference-review', 2],
            ['letter-experiment', 1],
          ]);
          await expect(verifyFixture(reportPath)).resolves.toMatchObject({
            contractAdmission: true,
          });
          return;
        }
        expect(grants).toBe(target);
        expect(seen).toHaveLength(target - 1);
        const c = firstCaseLedger(report),
          ledger = jsonArtifact(output, c.ledgerRef),
          cause =
            mode === 'cancelled' ? 'ANALYSIS_CANCELLED' : 'ANALYSIS_TIMEOUT',
          a = ledger.attempts.at(-1);
        expect(a).toMatchObject({
          firstFailure: cause,
          execution: mode === 'cancelled' ? 'cancelled' : 'timed_out',
          settlement: 'unknown',
          candidate: 'absent',
          receiptDigest: null,
          dispatchWitness: { observedRequests: 0 },
        });
        expect(ledger.totals).toMatchObject({
          complete: null,
          knownSubtotal: { requests: target === 1 ? 0 : 2 },
          reservations: { requests: target === 1 ? 4 : 2 },
        });
        expect(c.attemptRefs.at(-1)).toMatchObject({
          attemptId: a.attemptId,
          eventsDigest: null,
          receiptDigest: null,
        });
        expect(
          jsonArtifact(output, 'cases/conference-review/operation.json'),
        ).toMatchObject({
          cause,
          protocolFailure: null,
        });
        expect(report.notStartedCases).toEqual([
          { id: 'letter-experiment', reason: 'prior_failure' },
        ]);
        expect(committedRows(output)).toEqual([0, 0]);
        await expect(verifyFixture(reportPath)).rejects.toMatchObject({
          code: 'B09_EVAL_CASE_INCOMPLETE',
        });
      } finally {
        caller.mockRestore();
        clock.mockRestore();
        vi.useRealTimers();
      }
    },
    30000,
  );
  it.each([1, 2])(
    'R29-02: actual collector seals witness/receipt disagreement on grant %i',
    async (target) => {
      const output = directory(),
        seen: Array<[string, number]> = [];
      const create = boundary('success', seen);
      const { report, reportPath } = await runContractAnalysisEvaluation({
        root,
        output,
        config: modelConfig,
        modelFactory(args: any) {
          const model = create(args);
          return {
            analyzeCandidate(input: any, opts: any) {
              return model.analyzeCandidate(input, {
                ...opts,
                onReceipt(r: ReturnType<typeof receipt>) {
                  if (args.id === 'conference-review' && seen.length === target)
                    [1, 1, 2, 3].forEach((requestIndex, i) =>
                      opts.onDiagnostic({
                        schemaVersion: 1,
                        origin: 'worker',
                        sequence: i + 1,
                        elapsedMs: 0,
                        phase: 'fetch-start',
                        requestIndex,
                      }),
                    );
                  opts.onReceipt(r);
                },
              });
            },
          };
        },
      });
      expect(seen).toHaveLength(target);
      const c = firstCaseLedger(report),
        ledger = jsonArtifact(output, c.ledgerRef);
      expect(ledger.attempts.at(-1)).toMatchObject({
        execution: 'failed',
        firstFailure: 'ANALYSIS_USAGE_INVALID',
        settlement: 'unknown',
        knownUsage: null,
        receiptDigest: null,
        dispatchWitness: { status: 'started', observedRequests: 3 },
      });
      expect(c.attemptRefs.at(-1)).toMatchObject({ receiptDigest: null });
      await expectSealedSettlementFailure(output, reportPath, target);
      expect(committedRows(output)).toEqual([0, 0]);
    },
    30000,
  );
  it.each([
    ['before', 1],
    ['after', 1],
    ['after', 2],
  ] as const)(
    'R28-01: preserves the real book when the batch expires %s grant %i',
    async (when, target) => {
      const output = directory(),
        seen: Array<[string, number]> = [];
      const { AttemptLedger } =
        await import('../../services/host/dist/analysis/attempt-ledger.js');
      const original = AttemptLedger.prototype.begin;
      let calls = 0,
        deadline = 0;
      vi.useFakeTimers({ toFake: ['Date'] });
      const clock = vi
        .spyOn(AttemptLedger.prototype, 'begin')
        .mockImplementation(function (
          this: InstanceType<typeof AttemptLedger>,
        ) {
          const n = ++calls;
          if (n === target && when === 'before') vi.setSystemTime(deadline);
          const grant = original.call(this);
          if (n === target && when === 'after') vi.setSystemTime(deadline);
          return grant;
        });
      try {
        const { report, reportPath } = await runContractAnalysisEvaluation({
          root,
          output,
          config: modelConfig,
          modelFactory(input: any) {
            deadline = jsonArtifact(output, 'authorization.json').deadlineAtMs;
            vi.setSystemTime(deadline - 2000);
            return boundary('success', seen)(input);
          },
        });
        const c = firstCaseLedger(report),
          ledger = jsonArtifact(output, c.ledgerRef),
          op = jsonArtifact(output, 'cases/conference-review/operation.json');
        expect(calls).toBe(target);
        expect(seen).toHaveLength(target - 1);
        expect(report.notStartedCases).toEqual([
          { id: 'letter-experiment', reason: 'prior_failure' },
        ]);
        expect(committedRows(output)).toEqual([0, 0]);
        expect(existsSync(join(output, 'libraries/letter-experiment'))).toBe(
          false,
        );
        expect(op.protocolFailure).toBeNull();
        if (when === 'before') {
          expect(ledger.attempts).toEqual([]);
          expect(c.attemptRefs).toEqual([]);
          expect(op.cause).toBe('ANALYSIS_TIMEOUT');
        } else {
          expect(op.cause).toBe('B09_ANALYSIS_AUTH_EXPIRED');
          const a = ledger.attempts.at(-1);
          expect(a).toMatchObject({
            firstFailure: 'B09_ANALYSIS_AUTH_EXPIRED',
            settlement: 'unknown',
            receiptDigest: null,
            knownUsage: null,
            dispatchWitness: { status: 'indeterminate', observedRequests: 0 },
          });
          expect(c.attemptRefs.at(-1)).toEqual({
            attemptId: a.attemptId,
            attemptIndex: target,
            eventsDigest: null,
            receiptDigest: null,
          });
          expect(ledger.totals).toMatchObject({
            complete: null,
            knownSubtotal: { requests: target === 1 ? 0 : 2 },
            reservations: { requests: target === 1 ? 4 : 2 },
          });
          expect(op.fixtureEventWindows.at(-1)).toEqual({
            attemptId: a.attemptId,
            eventsDigest: null,
            complete: false,
            eventAfterReceipt: false,
          });
          expect(
            existsSync(
              join(
                output,
                `cases/conference-review/attempts/${target}/events.json`,
              ),
            ),
          ).toBe(false);
        }
        await expect(verifyFixture(reportPath)).rejects.toMatchObject({
          code: 'B09_EVAL_CASE_INCOMPLETE',
        });
      } finally {
        clock.mockRestore();
        vi.useRealTimers();
      }
    },
    30000,
  );
  it.each([
    'success',
    'r28-unknown-then-error',
    'notified-incomplete-then-error',
  ])(
    'R28-02: separates ordinary tail errors from settlement and protocol (%s)',
    async (mode) => {
      const output = directory(),
        seen: Array<[string, number]> = [];
      const known = mode === 'notified-incomplete-then-error';
      const { report, reportPath } = await runContractAnalysisEvaluation({
        root,
        output,
        config: modelConfig,
        modelFactory: boundary(mode, seen, (r, id, i) => {
          if (!known && id === 'conference-review' && i === 2) r.usage = null;
        }),
      });
      const c = firstCaseLedger(report),
        ledger = jsonArtifact(output, c.ledgerRef),
        op = jsonArtifact(output, 'cases/conference-review/operation.json'),
        expected = known
          ? 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED'
          : 'ANALYSIS_USAGE_INVALID';
      expect(seen).toEqual([
        ['conference-review', 1],
        ['conference-review', 2],
      ]);
      expect(committedRows(output)).toEqual([0, 0]);
      expect(ledger.attempts[1]).toMatchObject({
        firstFailure: expected,
        settlement: known ? 'known' : 'unknown',
      });
      expect(ledger.totals.knownSubtotal.requests).toBe(known ? 4 : 2);
      expect(op).toMatchObject({
        cause: expected,
        resultFailure: expected,
        protocolFailure: known ? expected : null,
      });
      if (mode === 'r28-unknown-then-error') {
        const diag = readFileSync(
          join(
            output,
            'cases/conference-review/attempts/2/attempt-diagnostics.json',
          ),
          'utf8',
        );
        expect(diag).toContain('MODEL_NETWORK_ERROR');
      }
      await expect(verifyFixture(reportPath)).rejects.toMatchObject({
        code: 'B09_EVAL_CASE_INCOMPLETE',
      });
    },
    30000,
  );
  it.each([
    ['r28-unknown-then-error', 'ANALYSIS_USAGE_INVALID', null],
    ['r29-rejected-then-network', 'ANALYSIS_USAGE_INVALID', null],
    [
      'r29-unknown-incomplete',
      'ANALYSIS_USAGE_INVALID',
      'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
    ],
    ['second-open-tool-no-receipt', 'MODEL_NETWORK_ERROR', null],
  ] as const)(
    'R29-03/04: sealed finance, notice-time protocol and tail facts (%s)',
    async (mode, cause, protocolFailure) => {
      const output = directory(),
        seen: Array<[string, number]> = [];
      const { report, reportPath } = await runContractAnalysisEvaluation({
        root,
        output,
        config: modelConfig,
        modelFactory: boundary(mode, seen, (r, id, i) => {
          if (
            id === 'conference-review' &&
            i === 2 &&
            ['r28-unknown-then-error', 'r29-unknown-incomplete'].includes(mode)
          )
            r.usage = null;
        }),
      });
      const c = firstCaseLedger(report),
        ledger = jsonArtifact(output, c.ledgerRef);
      const op = jsonArtifact(output, 'cases/conference-review/operation.json');
      expect(seen).toEqual([
        ['conference-review', 1],
        ['conference-review', 2],
      ]);
      expect(ledger.attempts[1]).toMatchObject({
        firstFailure: cause,
        settlement: 'unknown',
        receiptDigest: null,
      });
      expect(op).toMatchObject({ cause, protocolFailure });
      expect(ledger.totals).toMatchObject({
        complete: null,
        knownSubtotal: { requests: 2 },
        reservations: { requests: 2 },
      });
      const partial = mode === 'second-open-tool-no-receipt';
      expect(op.resultFailure).toBe(partial ? null : cause);
      expect(committedRows(output)).toEqual(partial ? [1, 7] : [0, 0]);
      const attempt = 'cases/conference-review/attempts/2/';
      expect(jsonArtifact(output, attempt + 'events.json').at(-1).type).toBe(
        mode === 'r29-unknown-incomplete'
          ? 'tool-end'
          : partial
            ? 'tool-start'
            : 'model-settled',
      );
      expect(existsSync(join(output, attempt + 'model-receipt.json'))).toBe(
        !partial,
      );
      expect(
        readFileSync(
          join(output, attempt + 'attempt-diagnostics.json'),
          'utf8',
        ),
      ).toContain('MODEL_NETWORK_ERROR');
      await expect(verifyFixture(reportPath)).rejects.toMatchObject({
        code: 'B09_EVAL_CASE_INCOMPLETE',
      });
    },
    30000,
  );
  it('R29-05: storage reads a real failed file but refuses partial release of its unknown v2 grant', async () => {
    const actual = await runContractAnalysisEvaluation({
      root,
      output: directory(),
      config: modelConfig,
      modelFactory: boundary('r28-unknown-then-error', [], (r, id, i) => {
        if (id === 'conference-review' && i === 2) r.usage = null;
      }),
    });
    await expect(verifyFixture(actual.reportPath)).rejects.toMatchObject({
      code: 'B09_EVAL_CASE_INCOMPLETE',
    });
    for (const k of ['tokens', 'toolCalls', 'costUsd']) {
      const p = clone((batch, dir) => {
        const c = batch.cases[0],
          l = jsonArtifact(dir, c.ledgerRef);
        expect(l.attempts[1].reservation[k]).toBeGreaterThan(0);
        l.attempts[1].reservation[k] = l.totals.reservations[k] = 0;
        c.reservations[k] = batch.reservations[k] = 0;
        c.ledgerSha256 = replaceArtifact(batch, dir, c.ledgerRef, l);
      }, actual.reportPath);
      await expect
        .soft(verifyFixture(p), k)
        .rejects.toMatchObject({ code: 'B09_EVAL_LEDGER_INVALID' });
    }
  }, 30000);
  it('R29-07: only this Run’s model label needs positive evidence or a reason before comparison', async () => {
    const control = await ownedFixture(directory(), 'r29-label-with-reason');
    await expect(verifyFixture(control.reportPath)).resolves.toMatchObject({
      contractAdmission: true,
    });
    const attachInherited = clone(
      (batch, dir) =>
        updateCaseResult(batch, dir, batch.cases[1], (v) => {
          const { candidates } = v.classification.articleForm;
          const current = candidates.find(
            (l: any) => l.sourceRef === v.analysisRunId,
          );
          candidates.push({
            ...current,
            sourceRef: '20fefeea-7fa4-4297-a396-c8f4b083ff91',
            provenance: null,
            missingEvidenceReason: null,
          });
          v.classification.articleForm =
            projectAnalysisClassificationDimension(candidates);
        }),
      control.reportPath,
    );
    await expect(verifyFixture(attachInherited)).resolves.toMatchObject({
      contractAdmission: true,
    });
    for (const reason of [null, '   ']) {
      const p = clone(
        (batch, dir) =>
          updateCaseResult(batch, dir, batch.cases[1], (v) => {
            expect(v.status).toBe('partial');
            const current = v.classification.articleForm.candidates.find(
              (l: any) => l.sourceRef === v.analysisRunId,
            );
            expect(current.evidenceBlockIds).toEqual([]);
            current.missingEvidenceReason = reason;
          }),
        control.reportPath,
      );
      await expect
        .soft(verifyFixture(p), JSON.stringify(reason))
        .rejects.toMatchObject({ code: 'B09_EVAL_RESULT_INVALID' });
    }
  }, 30000);
  it.each(['tokens', 'cost'] as const)(
    'R29-08: real file entry rejects an impossible lower-bound %s reservation for repair',
    async (kind) => {
      const p = clone((r, dir) => {
        const c = r.cases[0],
          l = jsonArtifact(dir, c.ledgerRef),
          f = 'cases/conference-review/budget.json',
          policy = jsonArtifact(dir, f);
        expect(c.attemptRefs).toHaveLength(2);
        expect(l.attempts[1].knownUsage.tokens).toBeLessThan(3000);
        expect(l.attempts[1].knownUsage.costUsd).toBeLessThan(0.001);
        if (kind === 'tokens')
          policy.maxTotalTokens = l.attempts[0].knownUsage.tokens + 3000;
        else policy.maxCostUsd = l.attempts[0].knownUsage.costUsd + 0.001;
        replaceArtifact(r, dir, f, policy);
        l.identity.budgetSha256 = analysisContractDigest(policy);
        updateCaseLedger(r, dir, c, l);
      });
      await expect(verifyFixture(p)).rejects.toMatchObject({
        code: 'B09_EVAL_USAGE_INVALID',
      });
    },
  );
  it('R29-08: the actual Host does not start a repair that has 3000 tokens left', async () => {
    const seen: Array<[string, number]> = [];
    const output = directory();
    const { report, reportPath } = await runContractAnalysisEvaluation({
      root,
      output,
      config: modelConfig,
      modelFactory: boundary('r29-limited-repair', seen, (r, id) => {
        if (id !== 'conference-review') return;
        r.usage = {
          input: 62526,
          output: 10,
          cacheRead: 0,
          cacheWrite: 0,
          totalTokens: 62536,
        };
        r.estimatedCostUsd = 62536 / 1_000_000;
      }),
    });
    expect(seen).toEqual([
      ['conference-review', 1],
      ['letter-experiment', 1],
    ]);
    expect(report.cases[0]).toMatchObject({
      status: 'partial',
      usage: { requests: 2, tokens: 62536 },
    });
    expect(
      jsonArtifact(output, 'cases/conference-review/result.json').failureCodes,
    ).toContain('repair_not_started_budget_insufficient');
    expect(committedRows(output)).toEqual([1, 7]);
    await expect(verifyFixture(reportPath)).resolves.toMatchObject({
      contractAdmission: true,
    });
  }, 30000);
  it('R29-N1: a witnessed one-request remainder still requires a repair non-start reason', async () => {
    const control = await ownedFixture(directory(), 'legal-partial');
    await expect(verifyFixture(control.reportPath)).resolves.toMatchObject({
      contractAdmission: true,
    });
    const mutate = (reason: string | null) =>
      clone((batch, dir) => {
        const c = batch.cases[0];
        expect(c.usage.requests).toBe(3);
        expect(c.attemptRefs).toHaveLength(1);
        updateCaseResult(batch, dir, c, (v) => {
          expect(v.failureCodes.pop()).toBe(
            'repair_not_started_budget_insufficient',
          );
          if (reason) v.failureCodes.push(reason);
        });
      }, control.reportPath);
    await expect(
      verifyFixture(mutate('repair_not_started_feasibility_unproven')),
    ).resolves.toMatchObject({ contractAdmission: true });
    await expect(verifyFixture(mutate(null))).rejects.toMatchObject({
      code: 'B09_EVAL_RESULT_INVALID',
    });
  }, 30000);
  it.each(['no-marker', 'blank-reported-text'] as const)(
    'R28-06: actual file admission rejects a retained claim with %s',
    async (mode) => {
      const p = clone((batch, dir) => {
        const c = batch.cases[1];
        updateCaseResult(batch, dir, c, (v) => {
          const d0 = v.sections.find((s: any) => s.kind === 'D0');
          expect(d0.claims[0].state).toBe('not_reported');
          if (mode === 'no-marker') {
            const quote =
              'Owned unambiguous text without a statement of absence.';
            d0.claims[0].evidence[0].quote = quote;
            d0.citations[0].quoteSha256 = sha(quote);
          } else {
            const background = v.sections.find(
              (s: any) => s.kind === 'background',
            );
            expect(background.claims[0].state).toBe('reported');
            background.claims[0].text = ' ';
          }
        });
      });
      await expect(verifyFixture(p)).rejects.toMatchObject({
        code: 'B09_EVAL_RESULT_INVALID',
      });
    },
  );
  it.each(['reused-revision', 'other-card'] as const)(
    'R28-08: file admission refuses %s even with a revision-body witness',
    async (kind) => {
      const p = clone((batch, dir) =>
        updateCaseResult(batch, dir, batch.cases[1], (v) => {
          expect(new Set(v.sections.map((s: any) => s.revisionId)).size).toBe(
            7,
          );
          if (kind === 'reused-revision')
            v.sections[1].revisionId = v.sections[0].revisionId;
          else v.sections[1].cardId = v.sections[0].cardId;
        }),
      );
      await expect(verifyFixture(p)).rejects.toMatchObject({
        code: 'B09_EVAL_RESULT_INVALID',
      });
    },
  );
  it.each(['removed', 'changed-to-unproven'] as const)(
    'R28-N1: file verifies a known budget denial reason (%s)',
    async (change) => {
      const { reportPath } = await ownedFixture(
        directory(),
        'r28-case-request-exhausted',
      );
      await expect(verifyFixture(reportPath)).resolves.toMatchObject({
        contractAdmission: true,
        modelRequests: 6,
      });
      const p = clone((batch, dir) => {
        const c = batch.cases[0];
        expect(c.attemptRefs).toHaveLength(1);
        expect(c.usage.requests).toBe(4);
        updateCaseResult(batch, dir, c, (v) => {
          expect(v.failureCodes.at(-1)).toBe(
            'repair_not_started_budget_insufficient',
          );
          if (change === 'removed') v.failureCodes.pop();
          else
            v.failureCodes[v.failureCodes.length - 1] =
              'repair_not_started_feasibility_unproven';
        });
      }, reportPath);
      await expect(verifyFixture(p)).rejects.toMatchObject({
        code: 'B09_EVAL_RESULT_INVALID',
      });
    },
    30000,
  );
  it.each([65536, 65436])(
    'R27-01: seals a batch when the first case settles %i tokens',
    async (tokens) => {
      const output = directory(),
        seen: Array<[string, number]> = [];
      const { report, reportPath } = await runContractAnalysisEvaluation({
        root,
        output,
        config: modelConfig,
        modelFactory: boundary('first-case-valid', seen, (r, id) => {
          if (id !== 'conference-review') return;
          r.usage = {
            input: tokens - 10,
            output: 10,
            cacheRead: 0,
            cacheWrite: 0,
            totalTokens: tokens,
          };
          r.estimatedCostUsd = tokens / 1_000_000;
        }),
      });
      const exhausted = tokens === 65536;
      expect(seen).toEqual(
        exhausted
          ? [['conference-review', 1]]
          : [
              ['conference-review', 1],
              ['letter-experiment', 1],
            ],
      );
      expect(existsSync(join(output, 'libraries', 'letter-experiment'))).toBe(
        !exhausted,
      );
      expect(existsSync(reportPath)).toBe(true);
      expect(report).toMatchObject({
        status: exhausted ? 'failed' : 'passed',
        totalsKnown: true,
        totals: { tokens: 65536 },
        knownSubtotal: { tokens: 65536 },
        notStartedCases: exhausted
          ? [{ id: 'letter-experiment', reason: 'budget_exhausted' }]
          : [],
      });
      expect(report.cases[0]).toMatchObject({
        status: 'completed',
        usage: { tokens },
        independentReadback: true,
      });
      const admission = verifyFixture(reportPath);
      if (exhausted)
        await expect(admission).rejects.toMatchObject({
          code: 'B09_EVAL_CASE_INCOMPLETE',
        });
      else
        await expect(admission).resolves.toMatchObject({
          contractAdmission: true,
          totalTokens: 65536,
        });
    },
    30000,
  );
  it.each([1, 2])(
    'R27-E1: seals a terminal failed ledger and events for unknown usage at attempt %i',
    async (index) => {
      const output = directory(),
        seen: Array<[string, number]> = [];
      const { report, reportPath } = await runContractAnalysisEvaluation({
        root,
        output,
        config: modelConfig,
        modelFactory: boundary('success', seen, (r, id, n) => {
          if (id === 'conference-review' && n === index) r.usage = null;
        }),
      });
      expect(seen).toHaveLength(index);
      expect(report).toMatchObject({
        status: 'failed',
        totals: null,
        totalsKnown: false,
        knownSubtotal: { requests: index === 1 ? 0 : 2 },
        reservations: { requests: index === 1 ? 4 : 2 },
        notStartedCases: [{ id: 'letter-experiment', reason: 'prior_failure' }],
      });
      expect(committedRows(output)).toEqual([0, 0]);
      expect(existsSync(join(output, 'libraries', 'letter-experiment'))).toBe(
        false,
      );
      const base = 'cases/conference-review/',
        attempt = `${base}attempts/${index}/`;
      const ledger = jsonArtifact(output, base + 'attempt-ledger.json');
      expect(ledger.schemaVersion).toBe(2);
      expect(ledger.attempts).toHaveLength(index);
      expect(ledger.attempts[index - 1]).toMatchObject({
        firstFailure: 'ANALYSIS_USAGE_INVALID',
        settlement: 'unknown',
        knownUsage: null,
        receiptDigest: null,
      });
      expect(jsonArtifact(output, base + 'operation.json')).toMatchObject({
        cause: 'ANALYSIS_USAGE_INVALID',
        protocolFailure: null,
      });
      expect(
        jsonArtifact(output, attempt + 'model-receipt.json').usage,
      ).toBeNull();
      expect(jsonArtifact(output, attempt + 'events.json').at(-1).type).toBe(
        'model-settled',
      );
      expect(
        existsSync(join(output, attempt + 'domain-model-receipt.json')),
      ).toBe(false);
      if (index === 2) expect(ledger.attempts[0].knownUsage.requests).toBe(2);
      await expect(verifyFixture(reportPath)).rejects.toMatchObject({
        code: 'B09_EVAL_CASE_INCOMPLETE',
      });
    },
    30000,
  );
  it('R27-03: 25/25 selected blocks cannot imply the index included all 25', async () => {
    const p = clone((batch, dir) =>
      updateCaseResult(batch, dir, batch.cases[1], (v) => {
        Object.assign(v.context, {
          selectedBlockCount: 25,
          indexTotal: 25,
          truncated: false,
        });
      }),
    );
    await expect(verifyFixture(p)).rejects.toMatchObject({
      code: 'B09_EVAL_RESULT_INVALID',
    });
  });
  it.each(['derived-value', 'derived-reason', 'wrong-block'] as const)(
    'R27-04: file admission does not trust a retained number’s %s',
    async (kind) => {
      const p = clone((batch, dir) =>
        updateCaseResult(batch, dir, batch.cases[1], (v) => {
          const claim = v.sections.find((s: any) => s.kind === 'D1').claims[0];
          const n = claim.numbers[0];
          expect(n.normalizedValue).not.toBeNull();
          if (kind === 'derived-value') n.normalizedValue += 1000;
          else if (kind === 'derived-reason')
            n.normalizationReason = 'precision_loss';
          else n.evidenceBlockId = '064ecd63-f0af-4fe1-9257-cd04482d794b';
        }),
      );
      await expect(verifyFixture(p)).rejects.toMatchObject({
        code: 'B09_EVAL_RESULT_INVALID',
      });
    },
  );
  it('R27-06: real readback refuses an AI revision row with a different Run in its body', async () => {
    const output = directory();
    readbackControl.mode = 'revision-foreign-body';
    try {
      const { report, reportPath } = await ownedFixture(output, 'success');
      expect.soft(report.cases[0]).toMatchObject({
        status: 'failed',
        comparisonPassed: true,
        independentReadback: false,
      });
      expect
        .soft(jsonArtifact(output, 'cases/conference-review/readback.json'))
        .toMatchObject({ revisionCount: 7, allAI: true, passed: false });
      expect
        .soft(report.notStartedCases)
        .toEqual([{ id: 'letter-experiment', reason: 'prior_failure' }]);
      await expect(verifyFixture(reportPath)).rejects.toMatchObject({
        code: 'B09_EVAL_CASE_INCOMPLETE',
      });
    } finally {
      readbackControl.mode = null;
    }
  }, 30000);
  it('R27-06: file admission requires the independent revision-body witness', async () => {
    const p = clone((batch, dir) => {
      const ref = batch.cases[0].readbackRef,
        readback = jsonArtifact(dir, ref);
      delete readback.revisionBodiesMatch;
      replaceArtifact(batch, dir, ref, readback);
    });
    await expect(verifyFixture(p)).rejects.toMatchObject({
      code: 'B09_EVAL_READBACK_INVALID',
    });
  });
  it.each(['single-unexplained', 'repair-dropped-cause'] as const)(
    'R27-N1: refuses %s in the result failure summary',
    async (kind) => {
      const p = clone((batch, dir) =>
        updateCaseResult(
          batch,
          dir,
          batch.cases[kind === 'single-unexplained' ? 1 : 0],
          (v) => {
            expect(v.failureCodes).toEqual(
              kind === 'single-unexplained' ? [] : ['ANALYSIS_UNIT_MISMATCH'],
            );
            v.failureCodes =
              kind === 'single-unexplained' ? ['MODEL_RESOURCE_DENIED'] : [];
          },
        ),
      );
      await expect(verifyFixture(p)).rejects.toMatchObject({
        code: 'B09_EVAL_RESULT_INVALID',
      });
    },
  );
  it('R18-03: keeps only length and fixed metadata in successful attempt and case event files', () => {
    const c = complete.report.cases[0],
      p = dirname(complete.reportPath);
    const trace = jsonArtifact(
      p,
      'cases/conference-review/attempts/1/events.json',
    );
    expect(trace[1]).toEqual({
      type: 'text-delta',
      sequence: 2,
      textCharacters: textMarker.length,
    });
    expect(JSON.stringify(jsonArtifact(p, c.eventsRef))).not.toContain(
      textMarker,
    );
  });
  it('R18-03: rejects an event shape containing content even when fixture raw-byte metadata agrees', async () => {
    const p = clone((r, p) => {
      const c = r.cases[0],
        f = 'cases/conference-review/attempts/1/events.json',
        trace = jsonArtifact(p, f);
      trace[1].text = textMarker;
      c.attemptRefs[0].eventsDigest = replaceArtifact(r, p, f, trace);
      rebindFixtureWindow(r, p, c, 0);
      const aggregate = jsonArtifact(p, c.eventsRef);
      aggregate[0] = trace;
      replaceArtifact(r, p, c.eventsRef, aggregate);
    });
    await expect(verifyFixture(p)).rejects.toMatchObject({
      code: 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
    });
  });
  it.each(['no-cost-cap', 'impossible-case-deadline'])(
    'R18-05: denies a %s even with its case policy, ledger and readback hashes in agreement',
    async (kind) => {
      const p = clone((r, p) => {
        const c = r.cases[0],
          f = 'cases/conference-review/budget.json',
          policy = jsonArtifact(p, f);
        if (kind === 'no-cost-cap') delete policy.maxCostUsd;
        else policy.timeoutMs = 1;
        replaceArtifact(r, p, f, policy);
        const l = jsonArtifact(p, c.ledgerRef);
        l.identity.budgetSha256 = analysisContractDigest(policy);
        updateCaseLedger(r, p, c, l);
      });
      await expect(verifyFixture(p)).rejects.toMatchObject({
        code: 'B09_EVAL_LEDGER_INVALID',
      });
    },
  );
  it.each(['document', 'scope', 'no-repairable-domain-issue'])(
    'R18-06: rejects non-selected first report %s when its digest still matches the record',
    async (kind) => {
      const p = clone((r, p) => {
        const c = r.cases[0],
          f = 'cases/conference-review/attempts/1/validation-report.json',
          report = jsonArtifact(p, f);
        if (kind === 'document')
          report.documentBinding.documentVersionId = 'other-owned-doc';
        else if (kind === 'scope') report.scope = 'methods';
        else report.issues[0].repairability = 'never';
        replaceArtifact(r, p, f, report);
        const l = jsonArtifact(p, c.ledgerRef);
        l.attempts[0].validationReportDigest = analysisContractDigest(report);
        updateCaseLedger(r, p, c, l);
      });
      await expect(verifyFixture(p)).rejects.toMatchObject({
        code: 'B09_EVAL_RESULT_INVALID',
      });
    },
  );
  it.each(['equality', 'timeout', 'next-open'] as const)(
    'R18-08: closes its batch and seals readback/open correctly at %s',
    async (mode) => {
      const now = Date.now;
      const clock = vi
        .spyOn(Date, 'now')
        .mockImplementation(() => readbackControl.now ?? now());
      readbackControl.mode = mode;
      readbackControl.starts = [];
      const output = directory();
      let r: any;
      try {
        r = await runContractAnalysisEvaluation({
          root,
          output,
          config: modelConfig,
          modelFactory: boundary(),
        });
      } finally {
        readbackControl.mode = null;
        readbackControl.now = null;
        clock.mockRestore();
      }
      expect(r.report.status).toBe('failed');
      expect(r.report.permissionsClosedAfterOperation).toBe(true);
      expect(r.report.cases).toHaveLength(1);
      expect(existsSync(join(output, 'libraries', 'letter-experiment'))).toBe(
        false,
      );
      const c = r.report.cases[0];
      if (mode === 'next-open') {
        expect(c.independentReadback).toBe(true);
        expect(r.report.notStartedCases).toEqual([
          { id: 'letter-experiment', reason: 'deadline_exceeded' },
        ]);
      } else if (mode === 'equality') {
        expect(readbackControl.starts).toHaveLength(0);
        expect(c.steps.readback).toEqual({
          state: 'not_reached',
          reason: 'deadline_exceeded',
        });
        expect(c.readbackRef).toBeNull();
      } else {
        expect(readbackControl.starts).toEqual([
          { timeout: 150, killSignal: 'SIGKILL' },
        ]);
        expect(c.steps.readback).toEqual({
          state: 'failed',
          reason: 'readback_failed',
        });
        expect(jsonArtifact(output, c.readbackRef)).toMatchObject({
          passed: false,
          child: { timedOut: true, status: null },
        });
      }
    },
    30000,
  );
  it('admits exact 2+1 attempts from Host receipts/final ledgers/results/reference and separate PID readback', async () => {
    expect(complete.report.cases.map((c: any) => c.attemptRefs.length)).toEqual(
      [2, 1],
    );
    const v: any = await verifyAnalysisEvidence(complete.reportPath, {
      root,
      scope: 'contract_fixture',
    } as any);
    expect(v.verifiedScope).toBe('contract_fixture');
    expect(v.contractAdmission).toBe(true);
    expect(v.providerLiveAdmission).toBe(false);
    expect(v.attempts).toBe(3);
  });
  it.each(['root-code', 'attempt-code', 'attempt-code-conflict'])(
    'R19-02: rejects %s at the actual file boundary with all result/readback hashes refreshed',
    async (kind) => {
      const p = clone((r, p) =>
        updateCaseResult(r, p, r.cases[0], (v) => {
          if (kind === 'root-code')
            v.failureCodes.push('OWNED_NOT_A_DOMAIN_CODE');
          else
            v.attempts[0].codes = [
              kind === 'attempt-code'
                ? 'OWNED_NOT_A_DOMAIN_CODE'
                : 'ANALYSIS_CONDITION_MISMATCH',
            ];
        }),
      );
      await expect(verifyFixture(p)).rejects.toMatchObject({
        code: 'B09_EVAL_RESULT_INVALID',
      });
    },
  );
  it.each([
    'one-request',
    'missing-tool-start',
    'unmatched-end',
    'tool-count-disagrees',
  ])(
    'R19-03: collector seals %s without claiming a complete fixture profile or starting the next case',
    async (mode) => {
      const output = directory(),
        seen: Array<[string, number]> = [];
      const { report, reportPath } = await ownedFixture(output, mode, seen);
      expect(report.status).toBe('failed');
      expect(seen).toEqual([['conference-review', 1]]); // R20-01: no second attempt, not merely no second case.
      expect(report.cases).toHaveLength(1);
      expect(report.cases[0]).toMatchObject({
        status: 'failed',
        resultRef: null,
        comparisonRef: null,
        readbackRef: null,
        usage: {
          requests: mode === 'one-request' ? 1 : 2,
          toolCalls: mode === 'tool-count-disagrees' ? 2 : 1,
        },
      });
      expect(committedRows(output)).toEqual([0, 0]);
      const ledger = jsonArtifact(
        output,
        'cases/conference-review/attempt-ledger.json',
      );
      expect(ledger.attempts).toHaveLength(1);
      expect(ledger.attempts[0]).toMatchObject({
        settlement: 'known',
        candidate: 'absent',
        validationReportDigest: null,
        firstFailure: 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
      });
      expect(report.totalsKnown).toBe(true);
      expect(
        jsonArtifact(output, 'cases/conference-review/operation.json')
          .protocolFailure,
      ).toBe('B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED');
      expect(report.notStartedCases).toEqual([
        { id: 'letter-experiment', reason: 'prior_failure' },
      ]);
      expect(existsSync(join(output, 'libraries', 'letter-experiment'))).toBe(
        false,
      );
      await expect(verifyFixture(reportPath)).rejects.toMatchObject({
        code: 'B09_EVAL_CASE_INCOMPLETE',
      });
    },
    30000,
  );
  it('R20-01: a bad second profile does not publish the accepted-looking repair or erase either receipt', async () => {
    const output = directory(),
      seen: Array<[string, number]> = [];
    const { report, reportPath } = await ownedFixture(
      output,
      'second-missing-tool-start',
      seen,
    );
    expect(seen).toEqual([
      ['conference-review', 1],
      ['conference-review', 2],
    ]);
    expect(report.cases[0]).toMatchObject({
      status: 'failed',
      resultRef: null,
      usage: { requests: 4 },
    });
    expect(committedRows(output)).toEqual([0, 0]);
    expect(report.notStartedCases).toEqual([
      { id: 'letter-experiment', reason: 'prior_failure' },
    ]);
    const ledger = jsonArtifact(
      output,
      'cases/conference-review/attempt-ledger.json',
    );
    expect(
      ledger.attempts.map((a: any) => [
        a.candidate,
        a.settlement,
        a.firstFailure,
      ]),
    ).toEqual([
      ['rejected', 'known', 'ANALYSIS_UNIT_MISMATCH'],
      ['absent', 'known', 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED'],
    ]);
    await expect(verifyFixture(reportPath)).rejects.toMatchObject({
      code: 'B09_EVAL_CASE_INCOMPLETE',
    });
  });
  it.each([
    'receipt-before-settled',
    'notified-incomplete-then-error',
    'notified-complete-late-then-error',
    'wrong-sdk-declaration',
  ])(
    'R21-01/02: %s preserves known receipts but prevents validation, retry or fallback publication',
    async (mode) => {
      const output = directory(),
        seen: Array<[string, number]> = [],
        first =
          mode === 'receipt-before-settled' || mode === 'wrong-sdk-declaration';
      const r = await ownedFixture(output, mode, seen);
      const index = first ? 1 : 2,
        prefix = 'cases/conference-review';
      expect(seen).toEqual(
        Array.from({ length: index }, (_, i) => ['conference-review', i + 1]),
      );
      expect(committedRows(output)).toEqual([0, 0]);
      expect(r.report.status).toBe('failed');
      expect(r.report.cases[0]).toMatchObject({
        resultRef: null,
        usage: { requests: index * 2 },
      });
      expect(r.report.knownSubtotal.requests).toBe(index * 2);
      expect(r.report.notStartedCases).toEqual([
        { id: 'letter-experiment', reason: 'prior_failure' },
      ]);
      const attempt = jsonArtifact(
        output,
        `${prefix}/attempt-ledger.json`,
      ).attempts.at(-1);
      expect(attempt).toMatchObject({
        settlement: 'known',
        candidate: 'absent',
        validationReportDigest: null,
        firstFailure: 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
      });
      expect(jsonArtifact(output, `${prefix}/operation.json`)).toMatchObject({
        cause: 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
        protocolFailure: 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
      });
      const file = `${prefix}/attempts/${index}/events.json`;
      if (mode === 'receipt-before-settled')
        expect(jsonArtifact(output, file).at(-1).type).toBe('tool-end');
      if (mode === 'notified-complete-late-then-error')
        expect(jsonArtifact(output, file).at(-1).type).toBe('model-settled');
      if (mode === 'wrong-sdk-declaration')
        expect(
          jsonArtifact(output, `${prefix}/attempts/1/domain-model-receipt.json`)
            .sdkVersion,
        ).toBe('0.0.0');
      await expect(verifyFixture(r.reportPath)).rejects.toMatchObject({
        code: 'B09_EVAL_CASE_INCOMPLETE',
      });
    },
    30000,
  );
  it.each(['extra-field', 'accessor', 'nested-field', 'oversize'] as const)(
    'R22-01: %s is not saved as fixture receipt metadata',
    async (kind) => {
      const output = directory(),
        seen: Array<[string, number]> = [];
      let reads = 0;
      const { reportPath } = await runContractAnalysisEvaluation({
        root,
        output,
        config: modelConfig,
        modelFactory: factory('success', seen, (r) => {
          if (kind === 'extra-field') Object.assign(r, { sample: textMarker });
          else if (kind === 'accessor')
            Object.defineProperty(r, 'responseId', {
              enumerable: true,
              get() {
                reads++;
                return 'owned-fixture-id';
              },
            });
          else if (kind === 'nested-field')
            Object.assign(r.usage!, { sample: textMarker });
          else r.responseId = 'x'.repeat(24577);
        }),
      });
      await expectSealedSettlementFailure(output, reportPath);
      expect(seen).toEqual([['conference-review', 1]]);
      expect(committedRows(output)).toEqual([0, 0]);
      const prefix = 'cases/conference-review/attempts/1/';
      expect
        .soft(existsSync(join(output, prefix, 'model-receipt.json')))
        .toBe(false);
      expect.soft(reads).toBe(0);
      expect(
        jsonArtifact(output, prefix + 'attempt-diagnostics.json'),
      ).toMatchObject([{ receiptDiagnosticFailure: 'ANALYSIS_USAGE_INVALID' }]);
      expect(
        existsSync(join(output, prefix, 'domain-model-receipt.json')),
      ).toBe(false);
    },
    30000,
  );
  it('R22-01: keeps a safe receipt with missing usage as diagnostic only', async () => {
    const output = directory(),
      seen: Array<[string, number]> = [];
    const { reportPath } = await runContractAnalysisEvaluation({
      root,
      output,
      config: modelConfig,
      modelFactory: factory('success', seen, (r) => {
        r.usage = null;
      }),
    });
    await expectSealedSettlementFailure(output, reportPath);
    const prefix = 'cases/conference-review/attempts/1/';
    expect(jsonArtifact(output, prefix + 'model-receipt.json')).toMatchObject({
      usage: null,
      responseId: 'owned-conference-review-1',
    });
    expect(existsSync(join(output, prefix, 'domain-model-receipt.json'))).toBe(
      false,
    );
    expect(seen).toEqual([['conference-review', 1]]);
    expect(committedRows(output)).toEqual([0, 0]);
  }, 30000);
  it.each([
    'late-event',
    'incomplete-window',
    'missing-windows',
    'wrong-attempt',
    'wrong-events-digest',
  ] as const)(
    'R22-02: file admission rejects %s while keeping the same settled event bytes',
    async (kind) => {
      const p = clone((b, dir) => {
        const c = b.cases[0],
          file = 'cases/conference-review/operation.json';
        const op = jsonArtifact(dir, file);
        if (kind === 'late-event') op.eventsAfterReceiptAttempts = [2];
        else if (kind === 'incomplete-window') op.incompleteEventTraces = [2];
        else if (kind === 'missing-windows') delete op.fixtureEventWindows;
        else {
          op.fixtureEventWindows ??= c.attemptRefs.map((a: any) => ({
            attemptId: a.attemptId,
            eventsDigest: a.eventsDigest,
            complete: true,
            eventAfterReceipt: false,
          }));
          const witness = op.fixtureEventWindows[1];
          if (kind === 'wrong-attempt')
            witness.attemptId = c.attemptRefs[0].attemptId;
          else
            witness.eventsDigest =
              c.attemptRefs[0].eventsDigest === witness.eventsDigest
                ? '0'.repeat(64)
                : c.attemptRefs[0].eventsDigest;
        }
        expect(
          jsonArtifact(
            dir,
            'cases/conference-review/attempts/2/events.json',
          ).at(-1).type,
        ).toBe('model-settled');
        replaceArtifact(b, dir, file, op);
      });
      await expect(verifyFixture(p)).rejects.toMatchObject({
        code: 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
      });
    },
  );
  it('R22-04: checks accepted non-target items even when the repair digest differs', async () => {
    const { reportPath } = await ownedFixture(
      directory(),
      'changed-still-rejected',
    );
    await expect(verifyFixture(reportPath)).resolves.toMatchObject({
      contractAdmission: true,
    });
    const prefix = 'cases/conference-review/',
      dir = dirname(reportPath);
    const [a, b] = [1, 2].map((i) =>
      jsonArtifact(dir, `${prefix}attempts/${i}/validation-report.json`),
    );
    expect(a.candidateDigest).not.toBe(b.candidateDigest);
    expect(a.rejectedItems).toEqual(['s1.c1']);
    expect(b.rejectedItems).toEqual(a.rejectedItems);
    expect(b.acceptedItems).toEqual(a.acceptedItems);
    expect(
      jsonArtifact(dir, prefix + 'result.json').projection.selectionReason,
    ).toBe('fallback_previous');
    for (const slot of ['s2.c0', 'l0']) {
      const p = clone((batch, copy) => {
        const c = batch.cases[0],
          ledger = jsonArtifact(copy, c.ledgerRef);
        const file = `${prefix}attempts/2/validation-report.json`;
        const next = jsonArtifact(copy, file);
        expect(next.acceptedItems).toContain(slot);
        next.acceptedItems = next.acceptedItems.filter(
          (s: string) => s !== slot,
        );
        next.rejectedItems.push(slot);
        next.issues.push(
          slot === 'l0'
            ? {
                ruleId: 'C01',
                stage: 'domain',
                severity: 'rejection',
                repairability: 'domain',
                path: {
                  area: 'label',
                  sectionIndex: null,
                  claimIndex: null,
                  labelIndex: 0,
                  numberIndex: null,
                  field: 'rawValue',
                },
              }
            : {
                ...next.issues[1],
                path: {
                  ...next.issues[1].path,
                  sectionIndex: 2,
                  claimIndex: 0,
                },
              },
        );
        ledger.attempts[1].validationReportDigest =
          analysisContractDigest(next);
        replaceArtifact(batch, copy, file, next);
        updateCaseLedger(batch, copy, c, ledger);
      }, reportPath);
      await expect
        .soft(verifyFixture(p), slot)
        .rejects.toMatchObject({ code: 'B09_EVAL_RESULT_INVALID' });
    }
  }, 30000);
  it('R22-05: a local V04 reason is not valid for a non-D1 slot at the file boundary', async () => {
    const { reportPath } = await ownedFixture(directory(), 'legal-partial');
    const p = clone((batch, dir) => {
      const c = batch.cases[0],
        ledger = jsonArtifact(dir, c.ledgerRef),
        file = 'cases/conference-review/attempts/1/validation-report.json',
        report = jsonArtifact(dir, file);
      expect(report.layout.sections[1].kind).toBe('background');
      expect(report.issues[0].ruleId).toBe('V01');
      Object.assign(report.issues[0], {
        ruleId: 'V04',
        path: { ...report.issues[0].path, field: 'numbers' },
      });
      const record = ledger.attempts[0];
      record.firstFailure = 'ANALYSIS_D1_NUMBERS_REQUIRED';
      record.validationReportDigest = analysisContractDigest(report);
      replaceArtifact(batch, dir, file, report);
      updateCaseLedger(batch, dir, c, ledger, (v) => {
        v.validationReport = report;
        v.projection.validationReportDigest = record.validationReportDigest;
        v.attempts[0].codes = v.failureCodes = [record.firstFailure];
      });
    }, reportPath);
    await expect(verifyFixture(p)).rejects.toMatchObject({
      code: 'B09_EVAL_RESULT_INVALID',
    });
  }, 30000);
  it.each([
    'sessionStored',
    'contextFileCount',
    'extensionCount',
    'activeTools',
  ] as const)(
    'R23-01: rejects incongruent %s claims without erasing known consumption',
    async (field) => {
      const output = directory(),
        seen: Array<[string, number]> = [];
      const changes = {
        sessionStored: true,
        contextFileCount: 1,
        extensionCount: 1,
        activeTools: ['list_sections'],
      };
      const { report, reportPath } = await runContractAnalysisEvaluation({
        root,
        output,
        config: modelConfig,
        modelFactory: factory('success', seen, (r) => {
          Object.assign(r, { [field]: changes[field] });
        }),
      });
      expect(seen).toEqual([['conference-review', 1]]);
      expect(report.cases[0]).toMatchObject({
        status: 'failed',
        usage: { requests: 2 },
        resultRef: null,
      });
      expect(report.notStartedCases).toEqual([
        { id: 'letter-experiment', reason: 'prior_failure' },
      ]);
      expect(committedRows(output)).toEqual([0, 0]);
      const prefix = 'cases/conference-review/attempts/1/';
      expect(
        jsonArtifact(output, prefix + 'domain-model-receipt.json')[field],
      ).toEqual(changes[field]);
      expect(
        readFileSync(join(output, prefix + 'domain-model-receipt.json')).equals(
          readFileSync(join(output, prefix + 'model-receipt.json')),
        ),
      ).toBe(true);
      await expect(verifyFixture(reportPath)).rejects.toMatchObject({
        code: 'B09_EVAL_CASE_INCOMPLETE',
      });
    },
    30000,
  );
  it.each(['count-text', 'unknown-tool'] as const)(
    'R23-01: %s must not arrive in the diagnostic sink',
    async (kind) => {
      const output = directory(),
        seen: Array<[string, number]> = [];
      const { reportPath } = await runContractAnalysisEvaluation({
        root,
        output,
        config: modelConfig,
        modelFactory: factory('success', seen, (r) => {
          if (kind === 'count-text')
            Object.assign(r, { contextFileCount: textMarker });
          else r.activeTools = [textMarker];
        }),
      });
      await expectSealedSettlementFailure(output, reportPath);
      const prefix = 'cases/conference-review/attempts/1/';
      expect
        .soft(existsSync(join(output, prefix + 'model-receipt.json')))
        .toBe(false);
      expect(
        existsSync(join(output, prefix + 'domain-model-receipt.json')),
      ).toBe(false);
      expect(seen).toEqual([['conference-review', 1]]);
      expect(committedRows(output)).toEqual([0, 0]);
    },
    30000,
  );
  it('R23-01: file admission checks tool membership without requiring the legacy full list', async () => {
    const { reportPath } = await ownedFixture(
      directory(),
      'fixture-tool-subset',
    );
    await expect(verifyFixture(reportPath)).resolves.toMatchObject({
      contractAdmission: true,
    });
    const p = clone((batch, dir) => {
      const c = batch.cases[0],
        ledger = jsonArtifact(dir, c.ledgerRef),
        receipts = jsonArtifact(dir, c.receiptsRef);
      const files = 'cases/conference-review/attempts/2/';
      receipts[1].activeTools = ['list_sections'];
      c.attemptRefs[1].receiptDigest = ledger.attempts[1].receiptDigest =
        replaceArtifact(
          batch,
          dir,
          files + 'domain-model-receipt.json',
          receipts[1],
        );
      replaceArtifact(batch, dir, files + 'model-receipt.json', receipts[1]);
      replaceArtifact(batch, dir, c.receiptsRef, receipts);
      updateCaseLedger(batch, dir, c, ledger);
    }, reportPath);
    await expect(verifyFixture(p)).rejects.toMatchObject({
      code: 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
    });
  }, 30000);
  it('R23-02: latches a previous attempt’s callback during the repair before publication', async () => {
    const output = directory(),
      seen: Array<[string, number]> = [];
    const { report, reportPath } = await ownedFixture(
      output,
      'previous-attempt-late-event',
      seen,
    );
    const prefix = 'cases/conference-review/';
    expect.soft(seen).toEqual([
      ['conference-review', 1],
      ['conference-review', 2],
    ]);
    expect.soft(committedRows(output)).toEqual([0, 0]);
    expect.soft(report.cases[0]).toMatchObject({
      status: 'failed',
      resultRef: null,
      usage: { requests: 4 },
    });
    expect.soft(jsonArtifact(output, prefix + 'operation.json')).toMatchObject({
      cause: 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
      eventsAfterReceiptAttempts: [1],
      incompleteEventTraces: [1],
      fixtureEventWindows: [
        { complete: false, eventAfterReceipt: true },
        { complete: true, eventAfterReceipt: false },
      ],
    });
    expect(
      jsonArtifact(output, prefix + 'attempts/1/events.json').at(-1).type,
    ).toBe('model-settled');
    expect(report.notStartedCases).toEqual([
      { id: 'letter-experiment', reason: 'prior_failure' },
    ]);
    await expect(verifyFixture(reportPath)).rejects.toMatchObject({
      code: 'B09_EVAL_CASE_INCOMPLETE',
    });
  }, 30000);
  it.each(['shape', 'different-attempt'] as const)(
    'R23-03: a listed %s diagnostic receipt cannot disagree with its Host receipt',
    async (mode) => {
      const p = clone((batch, dir) => {
        const prefix = 'cases/conference-review/attempts/',
          file = prefix + '2/model-receipt.json';
        const copy = jsonArtifact(
          dir,
          mode === 'shape' ? file : prefix + '1/model-receipt.json',
        );
        if (mode === 'shape') copy.textCharacters = textMarker;
        else
          expect(copy.responseId).not.toBe(jsonArtifact(dir, file).responseId);
        replaceArtifact(batch, dir, file, copy);
      });
      await expect(verifyFixture(p)).rejects.toMatchObject({
        code: 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
      });
    },
  );
  it.each([
    ['cause', 'MODEL_NETWORK_ERROR'],
    ['resultFailure', 'ANALYSIS_NO_ACCEPTED_ITEMS'],
    ['readbackFailure', 'B09_EVAL_READBACK_FAILED'],
    ['validationFailure', 'B09_EVAL_RESULT_INVALID'],
    ['notReachedValidationAttempts', [2]],
    ['truncatedAttempts', [1]],
  ] as const)(
    'R23-04: successful case artifacts may not also claim %s',
    async (field, value) => {
      const p = clone((batch, dir) => {
        const f = 'cases/conference-review/operation.json',
          op = jsonArtifact(dir, f);
        op[field] = value;
        replaceArtifact(batch, dir, f, op);
      });
      await expect(verifyFixture(p)).rejects.toMatchObject({
        code: 'B09_EVAL_CASE_INCOMPLETE',
      });
    },
  );
  it('R23-05: different D1 claims may have distinct numbers findings, not contradictory findings on one claim', async () => {
    const { reportPath } = await ownedFixture(directory(), 'd1-report-pair');
    await expect(verifyFixture(reportPath)).resolves.toMatchObject({
      contractAdmission: true,
    });
    const p = clone((batch, dir) => {
      const c = batch.cases[0],
        ledger = jsonArtifact(dir, c.ledgerRef),
        file = 'cases/conference-review/attempts/1/validation-report.json',
        report = jsonArtifact(dir, file);
      const absence = report.issues.find((x: any) => x.ruleId === 'V04');
      const numeric = report.issues.find(
        (x: any) => x.path.numberIndex !== null,
      );
      expect(numeric.path.claimIndex).not.toBe(absence.path.claimIndex);
      // Keep both rejected slots justified, including the original numeric finding.
      report.issues.push({
        ...numeric,
        path: { ...numeric.path, claimIndex: absence.path.claimIndex },
      });
      ledger.attempts[0].validationReportDigest =
        analysisContractDigest(report);
      replaceArtifact(batch, dir, file, report);
      updateCaseLedger(batch, dir, c, ledger);
    }, reportPath);
    await expect(verifyFixture(p)).rejects.toMatchObject({
      code: 'B09_EVAL_RESULT_INVALID',
    });
  }, 30000);
  it('R23-E1: seals the actual failed second attempt without using its malformed or unknown receipt as settled evidence', async () => {
    for (const safe of [false, true]) {
      const output = directory(),
        seen: Array<[string, number]> = [];
      const { reportPath } = await runContractAnalysisEvaluation({
        root,
        output,
        config: modelConfig,
        modelFactory: factory('success', seen, (r, id, n) => {
          if (id !== 'conference-review' || n !== 2) return;
          if (safe) r.usage = null;
          else Object.assign(r, { sample: textMarker });
        }),
      });
      await expectSealedSettlementFailure(output, reportPath, 2);
      expect(seen).toEqual([
        ['conference-review', 1],
        ['conference-review', 2],
      ]);
      expect(committedRows(output)).toEqual([0, 0]);
      const p = 'cases/conference-review/';
      expect(
        jsonArtifact(output, p + 'attempts/1/model-receipt.json').modelRequests,
      ).toBe(2);
      expect(
        existsSync(join(output, p + 'attempts/2/model-receipt.json')),
      ).toBe(safe);
      expect(
        existsSync(join(output, p + 'attempts/2/domain-model-receipt.json')),
      ).toBe(false);
      expect(
        existsSync(join(output, p + 'attempts/1/domain-model-receipt.json')),
      ).toBe(true);
      expect(existsSync(join(output, 'libraries/letter-experiment'))).toBe(
        false,
      );
    }
  }, 30000);
  it('R24-01: a repeated first receipt during the second dispatch is rejected without charging it twice', async () => {
    const output = directory(),
      seen: Array<[string, number]> = [];
    const { report, reportPath } = await ownedFixture(
      output,
      'previous-attempt-repeat-receipt',
      seen,
    );
    const prefix = 'cases/conference-review/';
    expect.soft(seen).toEqual([
      ['conference-review', 1],
      ['conference-review', 2],
    ]);
    expect.soft(committedRows(output)).toEqual([0, 0]);
    expect.soft(report.cases[0]).toMatchObject({
      status: 'failed',
      resultRef: null,
      usage: { requests: 4 },
    });
    expect.soft(jsonArtifact(output, prefix + 'operation.json')).toMatchObject({
      cause: 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
      unexpectedReceiptAttempts: [1],
      eventsAfterReceiptAttempts: [],
      incompleteEventTraces: [1],
      fixtureEventWindows: [
        { complete: false, eventAfterReceipt: false },
        { complete: true, eventAfterReceipt: false },
      ],
    });
    const first = prefix + 'attempts/1/';
    expect(
      readFileSync(join(output, first + 'domain-model-receipt.json')).equals(
        readFileSync(join(output, first + 'model-receipt.json')),
      ),
    ).toBe(true);
    expect(report.notStartedCases).toEqual([
      { id: 'letter-experiment', reason: 'prior_failure' },
    ]);
    await expect(verifyFixture(reportPath)).rejects.toMatchObject({
      code: 'B09_EVAL_CASE_INCOMPLETE',
    });
  }, 30000);
  it.each(['provider', 'model'] as const)(
    'R24-02: a non-identifier %s does not reach receipt storage',
    async (key) => {
      const output = directory();
      const { reportPath } = await runContractAnalysisEvaluation({
        root,
        output,
        config: modelConfig,
        modelFactory: factory('success', [], (r) => {
          r[key] = 'Owned descriptive words';
        }),
      });
      await expectSealedSettlementFailure(output, reportPath);
      const prefix = 'cases/conference-review/attempts/1/';
      expect(existsSync(join(output, prefix + 'model-receipt.json'))).toBe(
        false,
      );
      expect(
        jsonArtifact(output, prefix + 'attempt-diagnostics.json'),
      ).toMatchObject([{ receiptDiagnosticFailure: 'ANALYSIS_USAGE_INVALID' }]);
      expect(committedRows(output)).toEqual([0, 0]);
    },
    30000,
  );
  it('R24-02: a valid but unbound requested alias is independently rejected for settlement', async () => {
    const output = directory();
    const { reportPath } = await runContractAnalysisEvaluation({
      root,
      output,
      config: modelConfig,
      modelFactory: factory('success', [], (r) => {
        r.model = 'Other/Owned:Model-1';
      }),
    });
    await expectSealedSettlementFailure(output, reportPath);
    const prefix = 'cases/conference-review/attempts/1/';
    expect(jsonArtifact(output, prefix + 'model-receipt.json').model).toBe(
      'Other/Owned:Model-1',
    );
    expect(existsSync(join(output, prefix + 'domain-model-receipt.json'))).toBe(
      false,
    );
    expect(committedRows(output)).toEqual([0, 0]);
  }, 30000);
  it.each(['resourceSha256', 'textSha256', 'textCharacters'] as const)(
    'R24-03: absent %s keeps safe diagnostic and known settlement but stops success',
    async (field) => {
      const output = directory(),
        seen: Array<[string, number]> = [];
      const { report, reportPath } = await runContractAnalysisEvaluation({
        root,
        output,
        config: modelConfig,
        modelFactory: factory('success', seen, (r) => {
          Reflect.deleteProperty(r, field);
        }),
      });
      expect.soft(seen).toEqual([['conference-review', 1]]);
      expect.soft(committedRows(output)).toEqual([0, 0]);
      expect(report.cases[0]).toMatchObject({
        status: 'failed',
        usage: { requests: 2 },
        resultRef: null,
      });
      const prefix = 'cases/conference-review/attempts/1/';
      expect(
        jsonArtifact(output, prefix + 'model-receipt.json'),
      ).not.toHaveProperty(field);
      expect(
        readFileSync(join(output, prefix + 'domain-model-receipt.json')).equals(
          readFileSync(join(output, prefix + 'model-receipt.json')),
        ),
      ).toBe(true);
      await expect(verifyFixture(reportPath)).rejects.toMatchObject({
        code: 'B09_EVAL_CASE_INCOMPLETE',
      });
    },
    30000,
  );
  it('R24-03: file success also requires the complete receipt declarations', async () => {
    const p = clone((batch, dir) => {
      const c = batch.cases[0],
        ledger = jsonArtifact(dir, c.ledgerRef),
        receipts = jsonArtifact(dir, c.receiptsRef);
      const prefix = 'cases/conference-review/attempts/2/';
      delete receipts[1].textCharacters;
      c.attemptRefs[1].receiptDigest = ledger.attempts[1].receiptDigest =
        replaceArtifact(
          batch,
          dir,
          prefix + 'domain-model-receipt.json',
          receipts[1],
        );
      replaceArtifact(batch, dir, prefix + 'model-receipt.json', receipts[1]);
      replaceArtifact(batch, dir, c.receiptsRef, receipts);
      updateCaseLedger(batch, dir, c, ledger);
    });
    await expect(verifyFixture(p)).rejects.toMatchObject({
      code: 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
    });
  });
  it('R24-04: accepts stable evidence, rejects a byte change between list check and artifact consumption', async () => {
    const p = clone(() => {});
    await expect(verifyFixture(p)).resolves.toMatchObject({
      contractAdmission: true,
    });
    const f = join(dirname(p), 'cases/conference-review/operation.json'),
      original = readFileSync(f);
    let changed = false;
    fixtureBuild.afterManifestRead = () => {
      if (changed) return;
      changed = true;
      // Same ordinary JSON semantics, distinct bytes in this owned temp file.
      writeFileSync(f, Buffer.concat([original, Buffer.from('\n')]));
    };
    try {
      await expect(verifyFixture(p)).rejects.toMatchObject({
        code: 'B09_EVAL_REPORT_HASH_MISMATCH',
      });
      expect(changed).toBe(true);
    } finally {
      fixtureBuild.afterManifestRead = null;
    }
  });
  it.each([
    'cases/conference-review/attempts/3/domain-model-receipt.json',
    'cases/letter-experiment/attempts/2/model-receipt.json',
    'cases/conference-review/attempts/01/model-receipt.json',
  ])(
    'R24-05: listed per-attempt evidence needs an actual owner: %s',
    async (extra) => {
      const p = clone((batch, dir) => {
        const existing =
          'cases/conference-review/attempts/1/model-receipt.json';
        const bytes = readFileSync(join(dir, existing));
        mkdirSync(dirname(join(dir, extra)), { recursive: true });
        writeFileSync(join(dir, extra), bytes, { flag: 'wx' });
        batch.files[extra] = sha(bytes.toString('utf8'));
      });
      await expect(verifyFixture(p)).rejects.toMatchObject({
        code: 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
      });
    },
  );
  it('R24-05: optional diagnostics may be unlisted without adding ledger records', async () => {
    const p = clone((batch) => {
      delete batch.files[
        'cases/conference-review/attempts/1/model-receipt.json'
      ];
    });
    await expect(verifyFixture(p)).resolves.toMatchObject({
      contractAdmission: true,
      attempts: 3,
    });
  });
  it('R24-06: a D1 claim cannot have both V04 and the not_reported absence reason', async () => {
    const { reportPath } = await ownedFixture(directory(), 'd1-report-pair');
    await expect(verifyFixture(reportPath)).resolves.toMatchObject({
      contractAdmission: true,
    });
    const p = clone((batch, dir) => {
      const c = batch.cases[0],
        ledger = jsonArtifact(dir, c.ledgerRef),
        file = 'cases/conference-review/attempts/1/validation-report.json',
        report = jsonArtifact(dir, file);
      const issue = report.issues.find((i: any) => i.ruleId === 'V04');
      report.issues.push({
        ...issue,
        ruleId: 'V03',
        stage: 'evidence',
        path: { ...issue.path, field: 'state' },
      });
      ledger.attempts[0].validationReportDigest =
        analysisContractDigest(report);
      replaceArtifact(batch, dir, file, report);
      updateCaseLedger(batch, dir, c, ledger);
    }, reportPath);
    await expect(verifyFixture(p)).rejects.toMatchObject({
      code: 'B09_EVAL_RESULT_INVALID',
    });
  }, 30000);
  it('R24-N1: a known protocol fault survives an unknown second settlement and retains its network cause', async () => {
    const output = directory();
    const { report, reportPath } = await ownedFixture(
      output,
      'previous-attempt-late-no-receipt',
    );
    const prefix = 'cases/conference-review/';
    expect(report.cases[0]).toMatchObject({
      status: 'failed',
      knownSubtotal: { requests: 2 },
      reservations: { requests: 2 },
      usage: null,
      resultRef: null,
    });
    expect(committedRows(output)).toEqual([0, 0]);
    expect(
      jsonArtifact(output, prefix + 'attempt-ledger.json').attempts[1],
    ).toMatchObject({
      firstFailure: 'MODEL_NETWORK_ERROR',
      settlement: 'unknown',
    });
    expect(jsonArtifact(output, prefix + 'operation.json')).toMatchObject({
      eventsAfterReceiptAttempts: [1],
      protocolFailure: 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
    });
    expect(report.notStartedCases).toEqual([
      { id: 'letter-experiment', reason: 'prior_failure' },
    ]);
    await expect(verifyFixture(reportPath)).rejects.toMatchObject({
      code: 'B09_EVAL_CASE_INCOMPLETE',
    });
  }, 30000);
  it('R25-01: the second attempt’s observed wrong sequence stops fallback even without a receipt', async () => {
    const output = directory(),
      seen: Array<[string, number]> = [];
    const { report, reportPath } = await ownedFixture(
      output,
      'second-out-of-order-no-receipt',
      seen,
    );
    const prefix = 'cases/conference-review/';
    expect(seen).toEqual([
      ['conference-review', 1],
      ['conference-review', 2],
    ]);
    expect(report.knownSubtotal.requests).toBe(2);
    expect(report.reservations.requests).toBe(2);
    expect(report.totals).toBeNull();
    const ledger = jsonArtifact(output, prefix + 'attempt-ledger.json');
    expect(ledger.attempts[1]).toMatchObject({
      firstFailure: 'MODEL_NETWORK_ERROR',
      settlement: 'unknown',
    });
    expect(jsonArtifact(output, prefix + 'operation.json')).toMatchObject({
      incompleteEventTraces: [2],
      protocolFailure: 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
    });
    expect.soft(report.cases[0]).toMatchObject({ resultRef: null });
    expect(committedRows(output)).toEqual([0, 0]);
    await expect(verifyFixture(reportPath)).rejects.toMatchObject({
      code: 'B09_EVAL_CASE_INCOMPLETE',
    });
  }, 30000);
  it.each(['unstarted-end', 'open-tool'] as const)(
    'R26-01: distinguish a second %s before loss of its receipt',
    async (kind) => {
      const output = directory(),
        seen: Array<[string, number]> = [];
      const { report, reportPath } = await ownedFixture(
        output,
        `second-${kind}-no-receipt`,
        seen,
      );
      const fault = kind === 'unstarted-end';
      const prefix = 'cases/conference-review/';
      expect(seen).toEqual([
        ['conference-review', 1],
        ['conference-review', 2],
      ]);
      expect(report).toMatchObject({
        knownSubtotal: { requests: 2 },
        reservations: { requests: 2 },
        totals: null,
        notStartedCases: [{ id: 'letter-experiment', reason: 'prior_failure' }],
      });
      const ledger = jsonArtifact(output, prefix + 'attempt-ledger.json');
      expect(ledger.attempts[1]).toMatchObject({
        firstFailure: 'MODEL_NETWORK_ERROR',
        settlement: 'unknown',
      });
      expect
        .soft(jsonArtifact(output, prefix + 'operation.json'))
        .toMatchObject({
          incompleteEventTraces: fault ? [2] : [],
          protocolFailure: fault ? 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED' : null,
        });
      expect.soft(report.cases[0]).toMatchObject({
        resultRef: fault ? null : expect.any(String),
      });
      expect(committedRows(output)).toEqual(fault ? [0, 0] : [1, 7]);
      await expect(verifyFixture(reportPath)).rejects.toMatchObject({
        code: 'B09_EVAL_CASE_INCOMPLETE',
      });
    },
    30000,
  );
  it('R26-03: collector seals the exact build manifest observation that passed provenance', async () => {
    const {
      outcome: { report, validated },
    } = await observeBuildReplacement(async ([validated]) => {
      const { report } = await ownedFixture(directory(), 'success');
      return { report, validated };
    });
    // The parser still does its own manifest checks for each case. Only the
    // receipt consumed by build provenance is the report's witness.
    expect(report.buildReceiptSha256).toBe(validated);
  }, 35000);
  it('R26-03: file admission cannot bind a later unvalidated build manifest', async () => {
    const { reads } = await observeBuildReplacement(async ([, unverified]) => {
      const p = clone((batch) => {
        batch.buildReceiptSha256 = unverified;
      });
      await expect(verifyFixture(p)).rejects.toMatchObject({
        code: 'B09_EVAL_BUILD_RUNTIME_MISMATCH',
      });
    });
    expect(reads).toBe(1);
  }, 30000);
  it('R26-04: matching result and report cannot both claim detail with seven sections', async () => {
    const p = clone((batch, dir) => {
      const c = batch.cases[1],
        ledger = jsonArtifact(dir, c.ledgerRef),
        file = `cases/${c.id}/attempts/1/validation-report.json`;
      const report = jsonArtifact(dir, file);
      expect(report.layout.sections).toHaveLength(7);
      report.scope = 'D1';
      ledger.attempts[0].validationReportDigest =
        analysisContractDigest(report);
      replaceArtifact(batch, dir, file, report);
      updateCaseLedger(batch, dir, c, ledger, (v) => {
        v.scope = report.scope;
        v.validationReport = report;
        v.projection.validationReportDigest =
          ledger.attempts[0].validationReportDigest;
      });
    });
    await expect(verifyFixture(p)).rejects.toMatchObject({
      code: 'B09_EVAL_RESULT_INVALID',
    });
  });
  it.each([
    'omitted',
    'blockId',
    'documentVersionId',
    'parseArtifactId',
    'pdfSha256',
    'quoteSha256',
  ] as const)(
    'R26-06: rejects an inconsistent citation projection (%s) at the file entry',
    async (kind) => {
      const p = clone((batch, dir) =>
        updateCaseResult(batch, dir, batch.cases[0], (v) => {
          const { citations } = v.sections[0];
          expect(citations).toHaveLength(1);
          if (kind === 'omitted') citations.pop();
          else if (kind.endsWith('Sha256')) citations[0][kind] = '0'.repeat(64);
          else citations[0][kind] = 'a0bd7962-898e-4bed-921d-b2d3329f290c';
        }),
      );
      await expect(verifyFixture(p)).rejects.toMatchObject({
        code: 'B09_EVAL_RESULT_INVALID',
      });
    },
  );
  it('R26-07: an overview with omitted blocks cannot claim an untruncated context', async () => {
    const p = clone((batch, dir) =>
      updateCaseResult(batch, dir, batch.cases[0], (v) => {
        expect(v.context.truncated).toBe(false);
        v.context.indexTotal++;
      }),
    );
    await expect(verifyFixture(p)).rejects.toMatchObject({
      code: 'B09_EVAL_RESULT_INVALID',
    });
  });
  it('R26-08: an inherited model label does not satisfy this Run’s annotation', async () => {
    const p = clone((batch, dir) => {
      const c = batch.cases[1],
        ledger = jsonArtifact(dir, c.ledgerRef),
        ref = `cases/${c.id}/attempts/1/validation-report.json`;
      const report = jsonArtifact(dir, ref);
      expect(report.layout.labelDimensions[0]).toBe('articleForm');
      report.layout.labelDimensions.shift();
      report.acceptedItems = report.acceptedItems
        .filter((slot: string) => slot !== 'l0')
        .map((slot: string) =>
          slot.startsWith('l') ? `l${Number(slot.slice(1)) - 1}` : slot,
        );
      ledger.attempts[0].validationReportDigest =
        analysisContractDigest(report);
      replaceArtifact(batch, dir, ref, report);
      updateCaseLedger(batch, dir, c, ledger, (v) => {
        v.validationReport = report;
        v.projection.validationReportDigest =
          ledger.attempts[0].validationReportDigest;
        const labels = v.classification.articleForm.candidates;
        expect(labels).toHaveLength(1);
        expect(labels[0].sourceRef).toBe(v.analysisRunId);
        labels[0].sourceRef = '20fefeea-7fa4-4297-a396-c8f4b083ff91';
        labels[0].provenance = null;
        labels[0].normalizationReason = 'legacy';
        labels[0].evidenceBlockIds = [];
        v.classification.articleForm =
          projectAnalysisClassificationDimension(labels);
        for (const field of Object.values(v.classification) as any[]) {
          for (const label of field?.candidates ?? []) {
            const slot = label.provenance?.originalSlot;
            if (slot !== undefined)
              label.provenance.originalSlot = `l${Number(slot.slice(1)) - 1}`;
          }
        }
      });
    });
    await expect(verifyFixture(p)).rejects.toMatchObject({
      code: 'B09_EVAL_COMPARISON_INVALID',
    });
  });
  it.each([
    ['realSdkCalls', 1],
    ['notSdkExitOrBillingProof', false],
  ] as const)(
    'R26-N1: the offline operation cannot contradict %s',
    async (key, value) => {
      const p = clone((batch, dir) => {
        const name = 'cases/conference-review/operation.json';
        const operation = jsonArtifact(dir, name);
        operation[key] = value;
        replaceArtifact(batch, dir, name, operation);
      });
      await expect(verifyFixture(p)).rejects.toMatchObject({
        code: 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
      });
    },
  );
  it('R25-02: file admission checks the estimate against the bound price, not only the ledger number', async () => {
    const p = clone((batch, dir) => {
      const c = batch.cases[1],
        ledger = jsonArtifact(dir, c.ledgerRef),
        receipts = jsonArtifact(dir, c.receiptsRef);
      const prefix = 'cases/letter-experiment/attempts/1/';
      expect(receipts[0].estimatedCostUsd).toBeGreaterThan(0);
      receipts[0].estimatedCostUsd = 0;
      c.attemptRefs[0].receiptDigest = ledger.attempts[0].receiptDigest =
        replaceArtifact(
          batch,
          dir,
          prefix + 'domain-model-receipt.json',
          receipts[0],
        );
      replaceArtifact(batch, dir, prefix + 'model-receipt.json', receipts[0]);
      replaceArtifact(batch, dir, c.receiptsRef, receipts);
      for (const u of [
        c.usage,
        c.knownSubtotal,
        ledger.attempts[0].knownUsage,
        ledger.totals.complete,
        ledger.totals.knownSubtotal,
      ])
        u.costUsd = 0;
      batch.totals.costUsd = batch.knownSubtotal.costUsd =
        batch.cases[0].usage.costUsd;
      updateCaseLedger(batch, dir, c, ledger, (v) => {
        v.usage.costUsd = 0;
        v.attempts[0].costUsd = 0;
      });
    });
    await expect(verifyFixture(p)).rejects.toMatchObject({
      code: 'B09_EVAL_USAGE_INVALID',
    });
  });
  it('R25-03: routing and fixture admission consume one root report observation', async () => {
    const p = clone(() => {});
    evidenceReads.paths = [];
    try {
      await expect(verifyFixture(p)).resolves.toMatchObject({
        contractAdmission: true,
      });
      expect(
        evidenceReads.paths.filter((f) => f === p.replaceAll('\\', '/')),
      ).toHaveLength(1);
    } finally {
      evidenceReads.paths = null;
    }
  });
  it.each(['extra case', 'duplicate case'] as const)(
    'R25-03: reject %s before opening ledger references',
    async (kind) => {
      const p = clone((batch) => {
        if (kind === 'extra case') batch.cases.push(batch.cases[0]);
        else batch.cases[1] = batch.cases[0];
      });
      evidenceReads.paths = [];
      try {
        await expect(verifyFixture(p)).rejects.toMatchObject({
          code: 'B09_EVAL_REPORT_INVALID',
        });
        expect(
          evidenceReads.paths.filter(
            (f) =>
              f.startsWith(dirname(p).replaceAll('\\', '/') + '/') &&
              f.endsWith('/attempt-ledger.json'),
          ),
        ).toHaveLength(0);
      } finally {
        evidenceReads.paths = null;
      }
    },
  );
  it.each(['key order', 'UTF-8'] as const)(
    'R25-04: require the Host’s exact receipt bytes, including %s',
    async (kind) => {
      const p = clone((batch, dir) => {
        const c = batch.cases[0],
          ledger = jsonArtifact(dir, c.ledgerRef),
          receipts = jsonArtifact(dir, c.receiptsRef);
        const prefix = 'cases/conference-review/attempts/1/';
        if (kind === 'key order')
          receipts[0] = Object.fromEntries(
            Object.entries(receipts[0]).reverse(),
          );
        else receipts[0].responseId = 'owned-\ufffd-id'; // first receipt is not the selected result
        let body = Buffer.from(JSON.stringify(receipts[0]) + '\n');
        if (kind === 'UTF-8') {
          const i = body.indexOf(Buffer.from('\ufffd'));
          expect(i).toBeGreaterThan(0);
          body = Buffer.concat([
            body.subarray(0, i),
            Buffer.from([255]),
            body.subarray(i + 3),
          ]);
        }
        for (const name of [
          'domain-model-receipt.json',
          'model-receipt.json',
        ]) {
          writeFileSync(join(dir, prefix + name), body);
          batch.files[prefix + name] = createHash('sha256')
            .update(body)
            .digest('hex');
        }
        c.attemptRefs[0].receiptDigest = ledger.attempts[0].receiptDigest =
          batch.files[prefix + 'domain-model-receipt.json'];
        replaceArtifact(batch, dir, c.receiptsRef, receipts);
        updateCaseLedger(batch, dir, c, ledger);
      });
      await expect(verifyFixture(p)).rejects.toMatchObject({
        code: 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
      });
    },
  );
  it('R25-05: the unit rule cannot point to a different numeric field', async () => {
    const p = clone((batch, dir) => {
      const c = batch.cases[0],
        ledger = jsonArtifact(dir, c.ledgerRef),
        f = 'cases/conference-review/attempts/1/validation-report.json',
        report = jsonArtifact(dir, f);
      const issue = report.issues.find((i: any) => i.ruleId === 'N03');
      expect(issue.path.field).toBe('unit');
      issue.path.field = 'rawText';
      ledger.attempts[0].validationReportDigest =
        analysisContractDigest(report);
      replaceArtifact(batch, dir, f, report);
      updateCaseLedger(batch, dir, c, ledger);
    });
    await expect(verifyFixture(p)).rejects.toMatchObject({
      code: 'B09_EVAL_RESULT_INVALID',
    });
  });
  it('R25-07: a saved rejection cannot also claim passed evidence and numbers', async () => {
    const { reportPath } = await ownedFixture(directory(), 'legal-partial');
    await expect(verifyFixture(reportPath)).resolves.toMatchObject({
      contractAdmission: true,
    });
    const p = clone(
      (batch, dir) =>
        updateCaseResult(batch, dir, batch.cases[0], (v) => {
          expect(v.validation).toMatchObject({
            evidence: 'missing',
            numbers: 'unknown',
          });
          Object.assign(v.validation, {
            evidence: 'passed',
            numbers: 'passed',
          });
        }),
      reportPath,
    );
    await expect(verifyFixture(p)).rejects.toMatchObject({
      code: 'B09_EVAL_RESULT_INVALID',
    });
  }, 30000);
  it.each([0, 32769])(
    'R25-N1: impossible final text length %s leaves known usage but stops success',
    async (n) => {
      const output = directory(),
        seen: Array<[string, number]> = [];
      const { report, reportPath } = await runContractAnalysisEvaluation({
        root,
        output,
        config: modelConfig,
        modelFactory: factory('success', seen, (r) => {
          r.textCharacters = n;
        }),
      });
      expect.soft(seen).toEqual([['conference-review', 1]]);
      expect.soft(committedRows(output)).toEqual([0, 0]);
      expect(report.cases[0]).toMatchObject({
        status: 'failed',
        usage: { requests: 2 },
        resultRef: null,
      });
      expect(
        jsonArtifact(
          output,
          'cases/conference-review/attempts/1/domain-model-receipt.json',
        ).textCharacters,
      ).toBe(n);
      await expect(verifyFixture(reportPath)).rejects.toMatchObject({
        code: 'B09_EVAL_CASE_INCOMPLETE',
      });
    },
    30000,
  );
  it('R21-02: file entry also rejects a fully rebound differing declared SDK version', async () => {
    const p = clone((r, dir) => {
      const c = r.cases[1],
        ledger = jsonArtifact(dir, c.ledgerRef),
        receipts = jsonArtifact(dir, c.receiptsRef);
      receipts[0].sdkVersion = '0.0.0';
      c.attemptRefs[0].receiptDigest = ledger.attempts[0].receiptDigest =
        replaceArtifact(
          r,
          dir,
          'cases/letter-experiment/attempts/1/domain-model-receipt.json',
          receipts[0],
        );
      replaceArtifact(
        r,
        dir,
        'cases/letter-experiment/attempts/1/model-receipt.json',
        receipts[0],
      );
      replaceArtifact(r, dir, c.receiptsRef, receipts);
      updateCaseLedger(r, dir, c, ledger);
    });
    await expect(verifyFixture(p)).rejects.toMatchObject({
      code: expect.stringMatching(
        /^B09_EVAL_(USAGE_INVALID|PROTOCOL_EVIDENCE_REQUIRED)$/,
      ),
    });
  });
  it.each(['responseId', 'responseModel'] as const)(
    'R21-03: the selected repair cannot claim the preceding receipt’s %s',
    async (field) => {
      const p = clone((r, dir) => {
        const c = r.cases[0],
          [first, second] = jsonArtifact(dir, c.receiptsRef);
        expect(first[field]).not.toBe(second[field]);
        updateCaseResult(r, dir, c, (v) => {
          expect(v.projection.selectionReason).toBe('repair_accepted');
          expect(v.modelRef[field]).toBe(second[field]);
          v.modelRef[field] = first[field];
        });
      });
      await expect(verifyFixture(p)).rejects.toMatchObject({
        code: 'B09_EVAL_RESULT_INVALID',
      });
    },
  );
  it('R21-03: admission preserves sparse response metadata without requiring supplier identifiers', async () => {
    const output = directory(),
      r = await ownedFixture(output, 'null-response');
    expect(
      jsonArtifact(output, 'cases/conference-review/result.json').modelRef,
    ).toMatchObject({ responseId: null, responseModel: null });
    await expect(verifyFixture(r.reportPath)).resolves.toMatchObject({
      contractAdmission: true,
    });
  }, 30000);
  it('R21-04: a global fatal issue cannot be authenticated by a matching local first-failure code', async () => {
    const r = await ownedFixture(directory(), 'legal-partial');
    await expect(verifyFixture(r.reportPath)).resolves.toMatchObject({
      contractAdmission: true,
    });
    const p = clone((batch, dir) => {
      const c = batch.cases[0],
        ledger = jsonArtifact(dir, c.ledgerRef),
        file = 'cases/conference-review/attempts/1/validation-report.json',
        report = jsonArtifact(dir, file);
      expect(ledger.attempts[0].firstFailure).toBe('ANALYSIS_SCHEMA_INVALID'); // both V01 and G01 map to it
      report.issues[0] = {
        ruleId: 'G01',
        stage: 'transport',
        severity: 'fatal',
        repairability: 'never',
        path: {
          area: 'global',
          sectionIndex: null,
          claimIndex: null,
          numberIndex: null,
          labelIndex: null,
          field: 'envelope',
        },
      };
      const digest = analysisContractDigest(report);
      ledger.attempts[0].validationReportDigest = digest;
      replaceArtifact(batch, dir, file, report);
      updateCaseLedger(batch, dir, c, ledger, (v) => {
        v.validationReport = report;
        v.projection.validationReportDigest = digest;
      });
    }, r.reportPath);
    await expect(verifyFixture(p)).rejects.toMatchObject({
      code: 'B09_EVAL_RESULT_INVALID',
    });
  }, 30000);
  it('R21-03/05: same-candidate fallback cannot borrow the later response or disagree with its complete first verdict', async () => {
    const r = await ownedFixture(directory(), 'same-rejected');
    await expect(verifyFixture(r.reportPath)).resolves.toMatchObject({
      contractAdmission: true,
    });
    const response = clone((batch, dir) => {
      const c = batch.cases[0],
        [first, later] = jsonArtifact(dir, c.receiptsRef);
      expect(first.responseId).not.toBe(later.responseId);
      updateCaseResult(batch, dir, c, (v) => {
        expect(v.projection.selectionReason).toBe('fallback_previous');
        expect(v.modelRef.responseId).toBe(first.responseId);
        v.modelRef.responseId = later.responseId;
      });
    }, r.reportPath);
    await expect
      .soft(verifyFixture(response))
      .rejects.toMatchObject({ code: 'B09_EVAL_RESULT_INVALID' });
    for (const variant of ['first-cause', 'slot', 'later-rule']) {
      const mismatch = clone((batch, dir) => {
        const c = batch.cases[0],
          l = jsonArtifact(dir, c.ledgerRef),
          file = 'cases/conference-review/attempts/2/validation-report.json',
          report = jsonArtifact(dir, file);
        expect(l.attempts[0].candidateDigest).toBe(report.candidateDigest);
        if (variant === 'slot') {
          report.acceptedItems = report.acceptedItems.map((s: string) =>
            s === 's2.c0' ? 's1.c1' : s,
          );
          report.rejectedItems = ['s2.c0'];
          for (const issue of report.issues)
            Object.assign(issue.path, { sectionIndex: 2, claimIndex: 0 });
        } else if (variant === 'first-cause') {
          report.issues.reverse();
          l.attempts[1].firstFailure = 'ANALYSIS_QUOTE_MISMATCH';
        } else {
          expect(report.issues).toHaveLength(2);
          Object.assign(report.issues[1], {
            ruleId: 'V03',
            path: { ...report.issues[1].path, field: 'state' },
          });
        }
        l.attempts[1].validationReportDigest = analysisContractDigest(report);
        replaceArtifact(batch, dir, file, report);
        updateCaseLedger(batch, dir, c, l, (v) => {
          v.attempts[1].codes = [l.attempts[1].firstFailure];
        });
      }, r.reportPath);
      await expect
        .soft(verifyFixture(mismatch), variant)
        .rejects.toMatchObject({ code: 'B09_EVAL_RESULT_INVALID' });
    }
  }, 30000);
  it('R20-03: snapshots each reused receipt by attempt, not by the mutable model object', async () => {
    const output = directory();
    const { report, reportPath } = await ownedFixture(output, 'reuse-receipt');
    expect(report.status).toBe('passed');
    const prefix = 'cases/conference-review',
      aggregate = jsonArtifact(output, prefix + '/receipts.json');
    const sealed = [1, 2].map((i) =>
      jsonArtifact(output, `${prefix}/attempts/${i}/domain-model-receipt.json`),
    );
    expect(sealed.map((r) => r.responseId)).toEqual([
      'owned-conference-review-1',
      'owned-conference-review-2',
    ]);
    expect(aggregate).toEqual(sealed);
    expect(report.totals).toMatchObject({
      requests: 6,
      toolCalls: 3,
      tokens: 300,
    });
    await expect(verifyFixture(reportPath)).resolves.toMatchObject({
      contractAdmission: true,
      attempts: 3,
    });
  });
  it.each(['accepted-domain-code', 'rejected-wrong-first-code'])(
    'R20-02: genuine report contradicts both agreeing code fields: %s',
    async (mode) => {
      let reportPath = complete.reportPath;
      if (mode === 'rejected-wrong-first-code') {
        const control = await ownedFixture(directory(), 'legal-partial');
        expect(control.report.cases[0]).toMatchObject({
          status: 'partial',
          comparisonPassed: true,
        });
        await expect(verifyFixture(control.reportPath)).resolves.toMatchObject({
          contractAdmission: true,
        });
        reportPath = control.reportPath;
      }
      const path = clone((r, p) => {
        const c = r.cases[mode === 'accepted-domain-code' ? 1 : 0],
          l = jsonArtifact(p, c.ledgerRef);
        l.attempts[0].firstFailure = 'ANALYSIS_CONDITION_MISMATCH';
        updateCaseLedger(r, p, c, l, (v) => {
          v.attempts[0].codes = [l.attempts[0].firstFailure];
        });
      }, reportPath);
      await expect(verifyFixture(path)).rejects.toMatchObject({
        code: 'B09_EVAL_RESULT_INVALID',
      });
    },
  );
  it('R20-04: repair_accepted must change the candidate digest even when both reports and all hashes bind', async () => {
    const p = clone((r, p) => {
      const c = r.cases[0],
        l = jsonArtifact(p, c.ledgerRef),
        f = 'cases/conference-review/attempts/1/validation-report.json',
        first = jsonArtifact(p, f);
      first.candidateDigest = l.attempts[1].candidateDigest;
      l.attempts[0].candidateDigest = first.candidateDigest;
      l.attempts[0].validationReportDigest = analysisContractDigest(first);
      replaceArtifact(r, p, f, first);
      updateCaseLedger(r, p, c, l);
    });
    await expect(verifyFixture(p)).rejects.toMatchObject({
      code: 'B09_EVAL_RESULT_INVALID',
    });
  });
  it.each(['first-truncated', 'repair-truncated'])(
    'R20-06: %s stops the batch despite a published and comparable partial',
    async (mode) => {
      const output = directory(),
        seen: Array<[string, number]> = [];
      const r = await ownedFixture(output, mode, seen);
      const count = mode === 'first-truncated' ? 1 : 2,
        prefix = 'cases/conference-review';
      const truncated = jsonArtifact(
        output,
        `${prefix}/attempts/${count}/validation-report.json`,
      );
      expect(truncated).toMatchObject({ truncated: true });
      expect(truncated.issues).toHaveLength(64);
      expect(r.report.cases[0]).toMatchObject({
        comparisonPassed: true,
        resultRef: expect.any(String),
        usage: { requests: count * 2 },
      });
      expect(jsonArtifact(output, `${prefix}/result.json`)).toMatchObject({
        status: 'partial',
        validationReport: { truncated: count === 1 },
        projection: {
          selectionReason: count === 1 ? 'initial' : 'fallback_previous',
        },
      });
      expect(r.report.status).toBe('failed');
      expect(seen).toEqual(
        Array.from({ length: count }, (_, i) => ['conference-review', i + 1]),
      );
      expect(existsSync(join(output, 'libraries', 'letter-experiment'))).toBe(
        false,
      );
      expect(committedRows(output)).toEqual([1, 7]);
      expect(
        jsonArtifact(output, `${prefix}/operation.json`).truncatedAttempts,
      ).toEqual([count]);
      await expect(verifyFixture(r.reportPath)).rejects.toMatchObject({
        code: 'B09_EVAL_CASE_INCOMPLETE',
      });
    },
  );
  it('R20-04/06: equal digests are allowed on an untruncated same-rejection fallback, not on accepted repair', async () => {
    const output = directory();
    const r = await ownedFixture(output, 'same-rejected');
    const result = jsonArtifact(output, 'cases/conference-review/result.json');
    const [a, b] = result.attemptLedger.attempts;
    expect(a.candidate).toBe('rejected');
    expect(b.candidate).toBe('rejected');
    expect(a.candidateDigest).toBe(b.candidateDigest);
    expect(result.projection.selectionReason).toBe('fallback_previous');
    expect(r.report.cases[0]).toMatchObject({
      status: 'partial',
      comparisonPassed: true,
      independentReadback: true,
    });
    await expect(verifyFixture(r.reportPath)).resolves.toMatchObject({
      contractAdmission: true,
      attempts: 3,
    });
  });
  it.each(['last-paper-read', 'seal-after-deadline'] as const)(
    'R20-05: case deadline equality distinguishes %s from completed business reads',
    async (mode) => {
      const output = directory(),
        seen: Array<[string, number]> = [];
      readbackControl.mode = mode;
      readbackControl.paperBoundary = null;
      vi.useFakeTimers({ toFake: ['Date'] });
      const prepare = DatabaseSync.prototype.prepare;
      const paperProbe = vi
        .spyOn(DatabaseSync.prototype, 'prepare')
        .mockImplementation(function (this: DatabaseSync, sql: string) {
          const stmt = prepare.call(this, sql);
          if (
            readbackControl.parentPaperDeadline !== null &&
            sql === 'SELECT body FROM papers WHERE id=?'
          ) {
            readbackControl.paperBoundary = 'parent';
            vi.setSystemTime(readbackControl.parentPaperDeadline);
            readbackControl.parentPaperDeadline = null;
          }
          return stmt;
        });
      let r;
      try {
        r = await ownedFixture(output, 'success', seen);
      } finally {
        readbackControl.mode = null;
        readbackControl.parentPaperDeadline = null;
        paperProbe.mockRestore();
        vi.useRealTimers();
      }
      const prefix = 'cases/conference-review';
      const l = jsonArtifact(output, `${prefix}/attempt-ledger.json`);
      const readback = jsonArtifact(output, `${prefix}/readback.json`);
      expect(readback.child).toMatchObject({
        status: 0,
        signal: null,
        timedOut: false,
      });
      if (mode === 'last-paper-read') {
        expect(['child', 'parent']).toContain(readbackControl.paperBoundary);
        expect(r.report.status).toBe('failed');
        expect(seen).toEqual([
          ['conference-review', 1],
          ['conference-review', 2],
        ]);
        expect(readback).toMatchObject({
          paperPreserved: true,
          passed: false,
          completedAtMs: l.deadlineAtMs,
        });
        await expect(verifyFixture(r.reportPath)).rejects.toMatchObject({
          code: 'B09_EVAL_CASE_INCOMPLETE',
        });
      } else {
        expect(readbackControl.paperBoundary).toBe('seal');
        expect(r.report.status).toBe('passed');
        expect(readback.passed).toBe(true);
        expect(readback.completedAtMs).toBeLessThan(l.deadlineAtMs);
        await expect(verifyFixture(r.reportPath)).resolves.toMatchObject({
          contractAdmission: true,
        });
      }
    },
  );
  it.each(['requests', 'toolCalls'] as const)(
    'R19-03: denies an otherwise internally consistent %s declaration that contradicts the profile',
    async (field) => {
      const value = field === 'requests' ? 1 : 2;
      const p = clone((r, p) => {
        const c = r.cases[1],
          l = jsonArtifact(p, c.ledgerRef),
          record = l.attempts[0],
          f = 'cases/letter-experiment/attempts/1/domain-model-receipt.json',
          receipt = jsonArtifact(p, f);
        if (field === 'requests') receipt.modelRequests = value;
        else receipt.toolCalls = value;
        c.attemptRefs[0].receiptDigest = record.receiptDigest = replaceArtifact(
          r,
          p,
          f,
          receipt,
        );
        replaceArtifact(
          r,
          p,
          f.replace('domain-model-receipt.json', 'model-receipt.json'),
          receipt,
        );
        replaceArtifact(r, p, c.receiptsRef, [receipt]);
        for (const u of [
          record.knownUsage,
          l.totals.complete,
          l.totals.knownSubtotal,
          c.usage,
          c.knownSubtotal,
        ])
          u[field] = value;
        r.totals[field] = r.knownSubtotal[field] =
          r.cases[0].usage[field] + value;
        updateCaseLedger(r, p, c, l, (result) => {
          result.usage[field] = value;
          if (field === 'requests') result.attempts[0].requests = value;
        });
      });
      await expect(verifyFixture(p)).rejects.toMatchObject({
        code: 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
      });
    },
  );
  it('R19-03: rejects a contiguous submit end without its start, even after both event hashes are refreshed', async () => {
    const p = clone((r, p) => {
      const c = r.cases[0],
        f = 'cases/conference-review/attempts/1/events.json',
        trace = jsonArtifact(p, f)
          .filter((e: any) => e.type !== 'tool-start')
          .map((e: any, i: number) => ({ ...e, sequence: i + 1 }));
      c.attemptRefs[0].eventsDigest = replaceArtifact(r, p, f, trace);
      rebindFixtureWindow(r, p, c, 0);
      const all = jsonArtifact(p, c.eventsRef);
      all[0] = trace;
      replaceArtifact(r, p, c.eventsRef, all);
    });
    await expect(verifyFixture(p)).rejects.toMatchObject({
      code: 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED',
    });
  });
  it.each(['section order', 'claim count', 'untargeted label dimension'])(
    'R19-04: rejects individually valid reports with different %s',
    async (mode) => {
      const p = clone((r, p) => {
        const c = r.cases[0],
          f = 'cases/conference-review/attempts/1/validation-report.json',
          report = jsonArtifact(p, f);
        const { sections, labelDimensions } = report.layout;
        if (mode === 'section order')
          [sections[1], sections[2]] = [sections[2], sections[1]];
        if (mode === 'claim count') {
          sections[0].claimCount = 2;
          report.acceptedItems.push('s0.c1');
        }
        if (mode === 'untargeted label dimension')
          labelDimensions[0] = 'topics';
        replaceArtifact(r, p, f, report);
        const l = jsonArtifact(p, c.ledgerRef);
        l.attempts[0].validationReportDigest = analysisContractDigest(report);
        updateCaseLedger(r, p, c, l);
      });
      await expect(verifyFixture(p)).rejects.toMatchObject({
        code: 'B09_EVAL_RESULT_INVALID',
      });
    },
  );
  it('R19-04: allows an actually repaired target label to change from absent dimension to the expected dimension', async () => {
    const output = directory();
    const { reportPath } = await runContractAnalysisEvaluation({
      root,
      output,
      config: modelConfig,
      modelFactory: boundary('target-label-change'),
    });
    const a = jsonArtifact(
      output,
      'cases/conference-review/attempts/1/validation-report.json',
    );
    const b = jsonArtifact(
      output,
      'cases/conference-review/attempts/2/validation-report.json',
    );
    expect(a.rejectedItems).toEqual(['l0']);
    expect(a.layout.labelDimensions[0]).toBeNull();
    expect(b.layout.labelDimensions[0]).toBe('venueType');
    await expect(verifyFixture(reportPath)).resolves.toMatchObject({
      contractAdmission: true,
    });
  }, 30000);
  it.each(['revision-source', 'revision-count', 'run-id'] as const)(
    'R19-05: normal child exit with wrong %s cannot produce a passed case or start the next library',
    async (mode) => {
      readbackControl.mode = mode;
      const output = directory();
      let r;
      try {
        r = await runContractAnalysisEvaluation({
          root,
          output,
          config: modelConfig,
          modelFactory: boundary(),
        });
      } finally {
        readbackControl.mode = null;
      }
      expect(r.report.status).toBe('failed');
      expect(r.report.cases).toHaveLength(1);
      const [c] = r.report.cases as Array<{
        steps: { readback: unknown };
        readbackRef: string | null;
      }>;
      if (!c?.readbackRef) throw Error('OWNED_READBACK_EVIDENCE_MISSING');
      expect(c.steps.readback).toEqual({
        state: 'failed',
        reason: 'readback_failed',
      });
      expect(jsonArtifact(output, c.readbackRef)).toMatchObject({
        passed: false,
        child: { status: 0, signal: null, timedOut: false },
      });
      expect(existsSync(join(output, 'libraries', 'letter-experiment'))).toBe(
        false,
      );
      await expect(verifyFixture(r.reportPath)).rejects.toMatchObject({
        code: 'B09_EVAL_CASE_INCOMPLETE',
      });
    },
    30000,
  );
  it.each(['missing', 'equality', 'expired', 'before-model-end'])(
    'R19-05: refuses a readback completion observation that is %s, independent of local sealing time',
    async (mode) => {
      const p = clone((r, p) => {
        const c = r.cases[1],
          l = jsonArtifact(p, c.ledgerRef),
          v = jsonArtifact(p, c.readbackRef);
        if (mode === 'missing') delete v.completedAtMs;
        else if (mode === 'before-model-end') {
          v.startedAtMs = l.attempts.at(-1).endedAtMs - 1;
          v.completedAtMs = v.startedAtMs;
        } else {
          v.startedAtMs = l.deadlineAtMs - 1;
          v.completedAtMs = l.deadlineAtMs + (mode === 'expired' ? 1 : 0);
          c.operationsEndedAt =
            r.operationsEndedAt =
            r.endedAt =
              new Date(v.completedAtMs + 1).toISOString();
        }
        replaceArtifact(r, p, c.readbackRef, v);
      });
      await expect(verifyFixture(p)).rejects.toMatchObject({
        code: 'B09_EVAL_READBACK_INVALID',
      });
    },
  );
  it('R19-05: independently observed completion can be timely even when local case sealing finishes later', async () => {
    const actual = jsonArtifact(
      dirname(complete.reportPath),
      complete.report.cases[0].readbackRef,
    );
    expect(actual.child.pid).toBeGreaterThan(0);
    expect(actual.child.pid).not.toBe(process.pid);
    expect(Number.isSafeInteger(actual.completedAtMs)).toBe(true);
    const p = clone((r, dir) => {
      const c = r.cases[1],
        l = jsonArtifact(dir, c.ledgerRef),
        a = jsonArtifact(dir, r.authorizationRef);
      expect(l.deadlineAtMs + 1).toBeLessThan(a.deadlineAtMs);
      c.operationsEndedAt =
        r.operationsEndedAt =
        r.endedAt =
          new Date(l.deadlineAtMs + 1).toISOString();
    });
    await expect(verifyFixture(p)).resolves.toMatchObject({
      contractAdmission: true,
    });
  });
  it('R19-05: does not accept an extra millisecond on the batch deadline from the same start', async () => {
    const p = clone((r, p) => {
      const a = jsonArtifact(p, r.authorizationRef);
      a.deadlineAtMs = Date.parse(r.startedAt) + 60001;
      r.authorizationSha256 = replaceArtifact(r, p, r.authorizationRef, a);
    });
    await expect(verifyFixture(p)).rejects.toMatchObject({
      code: 'B09_EVAL_FIXTURE_INPUT_INVALID',
    });
  });
  it('never admits the same synthetic report as provider-live or a Harness pass', async () => {
    await expect(
      verifyAnalysisEvidence(complete.reportPath, { root }),
    ).rejects.toMatchObject({ code: 'B09_EVAL_V2_ADMISSION_NOT_IMPLEMENTED' });
  });
  it.each(['duplicate', 'missing', 'reordered', 'third'])(
    'rejects %s attempt references even after report JSON is resealed',
    async (mode) => {
      const p = clone((r) => {
        const a = r.cases[0].attemptRefs;
        if (mode === 'duplicate') a[1] = structuredClone(a[0]);
        if (mode === 'missing') a.pop();
        if (mode === 'reordered') a.reverse();
        if (mode === 'third')
          a.push({ ...a[1], attemptIndex: 3, attemptId: 'third-attempt' });
      });
      await expect(
        verifyAnalysisEvidence(p, { root, scope: 'contract_fixture' } as any),
      ).rejects.toMatchObject({
        code:
          mode === 'missing'
            ? 'B09_EVAL_LEDGER_INVALID'
            : 'B09_EVAL_REPORT_INVALID',
      });
    },
  );
  it('rejects changed receipt usage even with its outer report hash updated', async () => {
    const p = clone((r, p) => {
      const f = 'cases/conference-review/attempts/1/domain-model-receipt.json',
        v = JSON.parse(readFileSync(join(p, f), 'utf8'));
      v.modelRequests = 1;
      const bytes = JSON.stringify(v) + '\n';
      writeFileSync(join(p, f), bytes);
      r.files[f] = sha(bytes);
    });
    await expect(
      verifyAnalysisEvidence(p, { root, scope: 'contract_fixture' } as any),
    ).rejects.toMatchObject({ code: 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED' });
  });
  it('rejects a wrong selected snapshot digest even when the result artifact hash is updated', async () => {
    const p = clone((r, p) => {
      const f = r.cases[0].resultRef,
        v = JSON.parse(readFileSync(join(p, f), 'utf8'));
      v.projection.validationReportDigest = 'a'.repeat(64);
      const bytes = JSON.stringify(v) + '\n';
      writeFileSync(join(p, f), bytes);
      r.files[f] = sha(bytes);
    });
    await expect(
      verifyAnalysisEvidence(p, { root, scope: 'contract_fixture' } as any),
    ).rejects.toMatchObject({ code: 'B09_EVAL_RESULT_INVALID' });
  });
  it.each(['second-no-receipt', 'first-no-receipt', 'both-semantic-failure'])(
    'seals %s without losing entered cases/unknowns, and refuses success admission',
    async (mode) => {
      const r: any = await runContractAnalysisEvaluation({
        root,
        output: directory(),
        config: modelConfig,
        modelFactory: boundary(mode),
      });
      expect(r.report.status).toBe('failed');
      expect(r.report.cases).toHaveLength(1);
      expect(r.report.cases[0].status).toBe('failed');
      if (mode === 'first-no-receipt') {
        expect(r.report.cases[0].resultRef).toBeNull();
        expect(
          jsonArtifact(
            dirname(r.reportPath),
            'cases/conference-review/operation.json',
          ),
        ).toMatchObject({
          cause: 'MODEL_NETWORK_ERROR',
          resultFailure: 'ANALYSIS_NO_ACCEPTED_ITEMS',
        });
      } else {
        expect(r.report.cases[0].resultRef).not.toBeNull();
        const stored = JSON.parse(
          readFileSync(
            join(dirname(r.reportPath), r.report.cases[0].resultRef),
            'utf8',
          ),
        );
        expect(stored.status).toBe('partial');
      }
      expect(r.report.notStartedCases).toEqual([
        { id: 'letter-experiment', reason: 'prior_failure' },
      ]);
      if (mode === 'second-no-receipt') {
        expect(
          jsonArtifact(
            dirname(r.reportPath),
            'cases/conference-review/operation.json',
          ),
        ).toMatchObject({
          cause: 'MODEL_NETWORK_ERROR',
          resultFailure: null,
          validationFailure: null,
          notReachedValidationAttempts: [2],
        });
      }
      if (mode !== 'both-semantic-failure') {
        expect(r.report.totals).toBeNull();
        expect(r.report.cases[0].usage).toBeNull();
        const index = mode === 'first-no-receipt' ? 1 : 2;
        const a = r.report.cases[0].attemptRefs[index - 1];
        expect(a.receiptDigest).toBeNull();
        expect(a.eventsDigest).toMatch(/^[0-9a-f]{64}$/);
        const trace = jsonArtifact(
          dirname(r.reportPath),
          `cases/conference-review/attempts/${index}/events.json`,
        );
        expect(trace).toEqual([
          { type: 'model-start', sequence: 1 },
          {
            type: 'text-delta',
            sequence: 2,
            textCharacters: textMarker.length,
          },
        ]);
      } else expect(r.report.totals.requests).toBe(4);
      await expect(
        verifyAnalysisEvidence(r.reportPath, {
          root,
          scope: 'contract_fixture',
        } as any),
      ).rejects.toMatchObject({ code: 'B09_EVAL_CASE_INCOMPLETE' });
    },
    30000,
  );
  it('R18-03: does not persist arbitrary code-shaped text on a failed repair', async () => {
    const output = directory(),
      r: any = await runContractAnalysisEvaluation({
        root,
        output,
        config: modelConfig,
        modelFactory: boundary('unrecognized-code'),
      });
    const c = r.report.cases[0];
    expect(c.resultRef).toBeNull();
    const operation = jsonArtifact(
      output,
      'cases/conference-review/operation.json',
    );
    expect(operation.cause).toBe('ANALYSIS_MODEL_FAILED');
    expect(JSON.stringify(operation)).not.toContain(textMarker);
    expect(c.usage).toBeNull();
  }, 30000);
});
