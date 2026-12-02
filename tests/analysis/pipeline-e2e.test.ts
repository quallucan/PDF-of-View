// Copyright (c) 2026 quallucan
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { analysisContractDigest } from '@pdf-of-view/contracts/analysis-attempt-ledger';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import {
  AnalysisService,
  snapshotAnalysisSource,
} from '../../services/host/src/analysis/service.js';
import { validateAnalysisResultStructure } from '../../services/host/src/analysis/validator.js';
import { AnalysisOrchestrator } from '../../services/host/src/analysis/orchestrator.js';
import type { AnalysisScope } from '../../services/host/src/analysis/types.js';
import { LibraryService } from '../../services/host/src/library/library-service.js';
import { collectorWrapper } from './collector-wrapper.js';
import { isSuccessfulFixtureAttempt } from '../../tools/analysis/collect-analysis-evidence.mjs';
import { SYNTHETIC_DIRECT_SUBMIT_FINAL_PROFILE } from '@pdf-of-view/contracts/analysis-contract';
import { validateModelConfig } from '@pdf-of-view/contracts/model-security';
import { analysisLibrary } from './storage-fixture.js';
import {
  candidate,
  legacyTrace,
  modelConfig,
  receipt,
  sha,
  texts,
} from './accounted-model-fixtures.js';
let f: Awaited<ReturnType<typeof analysisLibrary>>;
beforeEach(async () => {
  f = await analysisLibrary();
});
afterEach(() => f?.close());
function raw(s: any) {
  const c: any = candidate(s);
  c.schemaVersion = 2;
  for (const section of c.sections)
    for (const claim of section.claims)
      for (const n of claim.numbers) delete n.normalizedValue;
  c.classification = [
    {
      dimension: 'articleForm',
      rawValue: 'Letter',
      evidenceBlockIds: [s.blocks[0].id],
      missingEvidenceReason: null,
    },
  ];
  return c;
}
function setup(values: (any | Error)[], budget: any = {}) {
  const calls: any[] = [];
  const actual = collectorWrapper({
    async analyzeCandidate(i: any, o: any) {
      calls.push(i);
      const v = values.shift();
      if (v instanceof Error) throw v;
      for (const e of legacyTrace()) o?.onEvent?.(e);
      const r = v?.receipt ?? receipt();
      o?.onReceipt?.(r);
      return { candidate: v?.candidate ?? v, receipt: r };
    },
  });
  const { saved, traces, receipts } = actual;
  const service = new AnalysisService(f.db, actual.wrapped);
  const fixtureOptions = {
    contractFixture: {
      lifecycleProfile: SYNTHETIC_DIRECT_SUBMIT_FINAL_PROFILE.version,
      checkCaseProtocol: () => true,
      checkSettledAttempt(index: number, snapshot: { text: string }) {
        const trace = actual.attemptTraces[index - 1];
        return (
          !!trace &&
          !trace.incomplete &&
          isSuccessfulFixtureAttempt(trace.events, JSON.parse(snapshot.text))
        );
      },
    },
  };
  const input: any = {
    documentVersionId: f.documentVersionId,
    config: modelConfig,
    credentialMode: 'memory',
    contractVersion: 2,
    budget,
  };
  return {
    service,
    input,
    calls,
    saved,
    traces,
    receipts,
    fixtureOptions,
    run: (o: any = fixtureOptions) => service.run(input, o),
  };
}
function readIndependent(id: string) {
  const code =
    "import {DatabaseSync} from 'node:sqlite'; const d=new DatabaseSync(process.argv[1],{readOnly:true,allowExtension:false}); const v=d.prepare('SELECT body FROM analysis_runs WHERE id=?').get(process.argv[2]); console.log(JSON.stringify({run:v?JSON.parse(v.body):null,note:d.prepare('SELECT body FROM user_notes WHERE id=?').get(process.argv[3])?.body,integrity:d.prepare('PRAGMA integrity_check').get(),fk:d.prepare('PRAGMA foreign_key_check').all()}));d.close();";
  const r = spawnSync(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      code,
      join(f.root, 'library.sqlite'),
      id,
      f.note.id,
    ],
    { encoding: 'utf8', windowsHide: true },
  );
  expect(r.status).toBe(0);
  return JSON.parse(r.stdout);
}
function expectRejectedRun(clean: any, invalid: any) {
  expect
    .soft(() =>
      f.db.transaction((tx) => {
        tx.putAnalysisResult(invalid);
        throw Error('OWNED_ROLLBACK_IF_NOT_REJECTED');
      }),
    )
    .toThrow('INVALID_ANALYSIS_RESULT');
  f.db.transaction((tx) => tx.putAnalysisResult(clean));
  expect(f.db.getAnalysisRun(clean.analysisRunId)).toEqual(clean);
  expect(readIndependent(clean.analysisRunId).note).toBe(
    JSON.stringify(f.note),
  );
  const db = new DatabaseSync(join(f.root, 'library.sqlite'));
  try {
    // Keep row metadata consistent with the synthetic body; history must
    // reject the bound facts, not merely a divergent status column.
    db.prepare('UPDATE analysis_runs SET body=?,status=? WHERE id=?').run(
      JSON.stringify(invalid),
      invalid.status,
      clean.analysisRunId,
    );
  } finally {
    db.close();
  }
  expect(() => f.db.getAnalysisRun(clean.analysisRunId)).toThrow(
    'INVALID_STORED_ANALYSIS',
  );
}
async function oneOwnedRun(
  s: any,
  candidate: any,
  scope: AnalysisScope = 'overview',
) {
  const budget = { maxAttempts: 1 },
    w = setup([candidate], budget);
  return (
    await new AnalysisOrchestrator(w.service.model).run(
      {
        source: s,
        config: modelConfig,
        credentialMode: 'memory',
        contractVersion: 2,
        scope,
        budget,
      },
      w.fixtureOptions,
    )
  ).result;
}
describe('M1 actual Host/service/collector and owned SQLite path (synthetic model boundary only)', () => {
  it('keeps a byte-identical old v1 Run, visible human revision, notes and cache-only history across v2 publication', async () => {
    const s = snapshotAnalysisSource(f.db, f.documentVersionId),
      legacyService = new AnalysisService(f.db, {
        async analyzeCandidate() {
          return { candidate: candidate(s), receipt: receipt() };
        },
      }),
      old = await legacyService.run({
        documentVersionId: f.documentVersionId,
        config: modelConfig,
        credentialMode: 'memory',
        budget: { maxAttempts: 1 },
      });
    const first = old.result.sections[0],
      human = 'human-' + randomUUID(),
      owned = new DatabaseSync(join(f.root, 'library.sqlite'));
    let oldBytes: string;
    try {
      oldBytes = String(
        owned
          .prepare('SELECT body FROM analysis_runs WHERE id=?')
          .get(old.result.analysisRunId)!.body,
      );
      owned
        .prepare(
          'INSERT INTO card_revisions(id,card_id,parent_revision_id,source,body) VALUES(?,?,?,?,?)',
        )
        .run(
          human,
          first.cardId,
          first.revisionId,
          'human',
          JSON.stringify({
            id: human,
            cardId: first.cardId,
            source: 'human',
            text: 'Owned human branch',
          }),
        );
      const card = JSON.parse(
        String(
          owned.prepare('SELECT body FROM cards WHERE id=?').get(first.cardId)!
            .body,
        ),
      );
      card.currentRevisionId = human;
      owned
        .prepare('UPDATE cards SET current_revision_id=?,body=? WHERE id=?')
        .run(human, JSON.stringify(card), first.cardId);
    } finally {
      owned.close();
    }
    const w = setup([raw(snapshotAnalysisSource(f.db, f.documentVersionId))], {
        maxAttempts: 1,
      }),
      r = await w.run(),
      cached = await w.run();
    expect(r.result.schemaVersion).toBe(2);
    expect(cached.cacheHit).toBe(true);
    expect(w.calls).toHaveLength(1);
    expect(w.service.get(old.result.analysisRunId)).toEqual(old.result);
    const read = f.read();
    try {
      expect(
        read
          .prepare('SELECT body FROM analysis_runs WHERE id=?')
          .get(old.result.analysisRunId)!.body,
      ).toBe(oldBytes!);
      expect(
        read
          .prepare('SELECT current_revision_id FROM cards WHERE id=?')
          .get(first.cardId)!.current_revision_id,
      ).toBe(human);
      expect(
        JSON.parse(
          String(
            read
              .prepare('SELECT body FROM card_revisions WHERE id=?')
              .get(r.result.sections[0].revisionId)!.body,
          ),
        ).parentRevisionId,
      ).toBe(first.revisionId);
    } finally {
      read.close();
    }
    expect(readIndependent(r.result.analysisRunId).note).toBe(
      JSON.stringify(f.note),
    );
  });
  it('R18-01: restricts legacy evidence to v1 while keeping both genuine Host result shapes readable', async () => {
    const s = snapshotAnalysisSource(f.db, f.documentVersionId);
    const legacy = await new AnalysisService(f.db, {
      async analyzeCandidate() {
        return { candidate: candidate(s), receipt: receipt() };
      },
    }).run({ ...setup([], { maxAttempts: 1 }).input, contractVersion: 1 });
    const modern = await setup([raw(s)], { maxAttempts: 1 }).run();
    const legacyCheck = (value: unknown) =>
      Reflect.apply(validateAnalysisResultStructure, undefined, [value, 1]);
    expect(legacy.result.schemaVersion).toBe(1);
    expect(modern.result.schemaVersion).toBe(2);
    expect(validateAnalysisResultStructure(modern.result)).toBe(true);
    expect(legacyCheck(legacy.result)).toBe(true);
    expect(legacyCheck(modern.result)).toBe(false);
  });
  it('separates fixture lifecycle semantics from unproven and legacy cache identities', async () => {
    const w = setup([raw(snapshotAnalysisSource(f.db, f.documentVersionId))], {
      maxAttempts: 1,
    });
    const unproven = w.service.prepare(w.input).context.cacheKey,
      legacy = w.service.prepare({ ...w.input, contractVersion: 1 }).context
        .cacheKey,
      r = await w.run();
    expect(r.result.cacheKey).not.toBe(unproven);
    expect(r.result.cacheKey).not.toBe(legacy);
  });
  it.each(['cancelled', 'deadline-equality'])(
    'blocks %s before model dispatch or any Run publication',
    async (kind) => {
      const w = setup([raw(snapshotAnalysisSource(f.db, f.documentVersionId))]);
      const controller = new AbortController();
      if (kind === 'cancelled') controller.abort();
      await expect(
        w.run({
          signal: controller.signal,
          ...(kind === 'deadline-equality' ? { deadlineAtMs: Date.now() } : {}),
        }),
      ).rejects.toBeDefined();
      expect(w.calls).toHaveLength(0);
      const read = f.read();
      try {
        expect(
          read.prepare('SELECT count(*) n FROM analysis_runs').get()!.n,
        ).toBe(0);
      } finally {
        read.close();
      }
    },
  );
  it('publishes a local partial without discarding valid classification, retaining fixed slots through independent PID readback', async () => {
    const s = snapshotAnalysisSource(f.db, f.documentVersionId),
      c = raw(s);
    c.sections[6].claims[0].numbers[0].condition = 'unsupported';
    const w = setup([c], { maxAttempts: 1 }),
      before = f.db.getPaper(f.paperId),
      r = await w.run();
    expect(r.result.classification.articleForm.values).toContain('letter');
    expect(r.result.schemaVersion).toBe(2);
    expect(r.result.validationReport.rejectedItems).toEqual(['s6.c0']);
    expect(r.status).toBe('partial');
    expect(w.calls).toHaveLength(1);
    const read = readIndependent(r.result.analysisRunId);
    expect(read.run).toEqual(r.result);
    expect(read.note).toBe(JSON.stringify(f.note));
    expect(read.fk).toEqual([]);
    expect(read.integrity.integrity_check).toBe('ok');
    expect(f.db.getPaper(f.paperId)).toEqual(before);
    expect(w.service.get(r.result.analysisRunId)).toEqual(r.result);
  });
  it('uses actual first rejection paths and full bounded feedback, then selects the whole second snapshot', async () => {
    const s = snapshotAnalysisSource(f.db, f.documentVersionId),
      first = raw(s),
      second = raw(s);
    first.sections[6].claims[0].numbers[0].unit = 'wrong';
    const w = setup([first, second], { maxAttempts: 2, maxRequests: 4 }),
      r = await w.run();
    expect(w.calls).toHaveLength(2);
    expect(w.calls[1].analysis.prompt).toContain('"targetSlots":["s6.c0"]');
    expect(w.calls[1].analysis.prompt).toContain('"ruleId":"N03"');
    expect(w.calls[1].analysis.prompt).toContain('"previousCandidate"');
    expect(r.result.projection.selectionReason).toBe('repair_accepted');
    expect(
      r.result.attemptLedger.attempts.map((a: any) => a.candidate),
    ).toEqual(['rejected', 'accepted']);
    expect(r.result.usage.requests).toBe(4);
    expect(r.result.attempts).toHaveLength(2);
    expect(w.receipts).toHaveLength(2);
    expect(validateAnalysisResultStructure(r.result)).toBe(true);
    expect(readIndependent(r.result.analysisRunId).run).toEqual(r.result);
  });
  it('keeps a settled first subtotal but whole usage null when the second has no receipt', async () => {
    const s = snapshotAnalysisSource(f.db, f.documentVersionId),
      c = raw(s);
    c.sections[6].claims[0].numbers[0].unit = 'wrong';
    const w = setup(
        [
          c,
          Object.assign(Error('PRIVATE_TOOL_DETAIL'), {
            code: 'MODEL_TOOL_FAILED',
          }),
        ],
        { maxAttempts: 2, maxRequests: 4 },
      ),
      r = await w.run();
    expect(w.calls).toHaveLength(2);
    expect(r.result.projection.selectionReason).toBe('fallback_previous');
    expect(r.result.usage.requests).toBeNull();
    expect(r.result.attemptLedger.totals.complete).toBeNull();
    expect(r.result.attemptLedger.totals.knownSubtotal.requests).toBe(2);
    expect(r.result.attemptLedger.totals.reservations.requests).toBe(2);
    expect(r.result.status).toBe('partial');
    expect(readIndependent(r.result.analysisRunId).run).toEqual(r.result);
    expect(JSON.stringify(r.result)).not.toContain('PRIVATE_TOOL_DETAIL');
  });
  it.each([
    'MODEL_SCOPE_INVALID',
    'MODEL_RESOURCE_DENIED',
    'MODEL_SESSION_POLICY_FAILED',
  ])(
    'R18-02: preserves %s and the first known subtotal, but forbids any write after a repair security refusal',
    async (code) => {
      const c = raw(snapshotAnalysisSource(f.db, f.documentVersionId));
      c.sections[6].claims[0].numbers[0].unit = 'wrong';
      const w = setup([c, Object.assign(Error('owned refusal'), { code })], {
        maxAttempts: 2,
        maxRequests: 4,
      });
      let ledger: any;
      await expect(
        w.run({
          ...w.fixtureOptions,
          onDomainEvidence: (v: any) => {
            ledger = v.ledger;
          },
        }),
      ).rejects.toMatchObject({ code });
      expect(w.calls).toHaveLength(2);
      expect(ledger.attempts.map((a: any) => a.firstFailure)).toEqual([
        'ANALYSIS_UNIT_MISMATCH',
        code,
      ]);
      expect(ledger.totals).toMatchObject({
        complete: null,
        knownSubtotal: { requests: 2 },
        reservations: { requests: 2 },
      });
      const read = f.read();
      try {
        expect(
          read.prepare('SELECT count(*) n FROM analysis_runs').get()?.n,
        ).toBe(0);
        expect(
          read.prepare('SELECT count(*) n FROM card_revisions').get()?.n,
        ).toBe(0);
      } finally {
        read.close();
      }
    },
  );
  it.each([{ maxCostUsd: 0.001 }, { maxTotalTokens: 8500 }])(
    'R18-04: a positive but insufficient repair %j cannot start a second attempt',
    async (limit) => {
      const s = snapshotAnalysisSource(f.db, f.documentVersionId),
        c = raw(s);
      c.sections[6].claims[0].numbers[0].unit = 'wrong';
      const w = setup([c, raw(s)], {
        maxAttempts: 2,
        maxRequests: 4,
        ...limit,
      });
      const r = await w.run();
      expect(w.calls).toHaveLength(1);
      expect(r.result.failureCodes).toContain(
        'repair_not_started_budget_insufficient',
      );
      expect(r.result.attemptLedger.attempts).toHaveLength(1);
      expect(r.result.attemptLedger.totals.complete.requests).toBe(2);
    },
  );
  it('R18-06: a two-attempt complete result cannot declare the first attempt originally accepted before replacement', async () => {
    const s = snapshotAnalysisSource(f.db, f.documentVersionId),
      c = raw(s);
    c.sections[6].claims[0].numbers[0].unit = 'wrong';
    const r = (
      await setup([c, raw(s)], { maxAttempts: 2, maxRequests: 4 }).run()
    ).result;
    expect(validateAnalysisResultStructure(r)).toBe(true);
    r.attemptLedger.attempts[0].candidate = 'accepted';
    r.attempts[0].accepted = true;
    expect(validateAnalysisResultStructure(r)).toBe(false);
  });
  it.each(['values', 'manual', 'conflict', 'candidateCount'])(
    'R18-07: rejects mismatched %s at the write boundary with valid model slot/evidence',
    async (field) => {
      const lib = new LibraryService(f.db);
      lib.setClassification(f.paperId, { articleForm: ['review'] });
      const s = snapshotAnalysisSource(f.db, f.documentVersionId);
      const r = (
        await new AnalysisOrchestrator({
          async analyzeCandidate() {
            return { candidate: raw(s), receipt: receipt() };
          },
        }).run({
          source: s,
          config: modelConfig,
          credentialMode: 'memory',
          contractVersion: 2,
          budget: { maxAttempts: 1 },
        })
      ).result;
      expect(r.classification.articleForm).toMatchObject({
        manual: true,
        values: ['review'],
        candidates: expect.arrayContaining([
          expect.objectContaining({
            source: 'model',
            normalizedValue: 'letter',
          }),
        ]),
      });
      const d = r.classification.articleForm;
      if (field === 'values') d.values = ['letter'];
      if (field === 'manual') d.manual = false;
      if (field === 'conflict') d.conflict = !d.conflict;
      if (field === 'candidateCount') d.candidateCount += 1;
      expect(() => f.db.transaction((w) => w.putAnalysisResult(r))).toThrow();
      const read = f.read();
      try {
        expect(
          read.prepare('SELECT count(*) n FROM analysis_runs').get()?.n,
        ).toBe(0);
      } finally {
        read.close();
      }
    },
  );
  it.each([
    'root-text',
    'attempt-text',
    'different-known-code',
    'missing-code',
    'accepted-with-code',
  ])(
    'R19-02: rejects %s in v2 diagnostics at the transaction and history boundaries',
    async (mode) => {
      const s = snapshotAnalysisSource(f.db, f.documentVersionId),
        first = raw(s);
      first.sections[6].claims[0].numbers[0].unit = 'wrong';
      const w = setup([first, raw(s)], { maxAttempts: 2, maxRequests: 4 });
      const clean = (
        await new AnalysisOrchestrator(w.service.model).run(
          {
            source: s,
            config: modelConfig,
            credentialMode: 'memory',
            contractVersion: 2,
            budget: { maxAttempts: 2, maxRequests: 4 },
          },
          w.fixtureOptions,
        )
      ).result;
      expect(clean.projection.selectionReason).toBe('repair_accepted');
      expect(clean.attempts.map((a: any) => a.codes)).toEqual([
        ['ANALYSIS_UNIT_MISMATCH'],
        [],
      ]);
      expect(clean.failureCodes).toContain('ANALYSIS_UNIT_MISMATCH');
      const invalid = structuredClone(clean);
      if (mode === 'root-text')
        invalid.failureCodes.push('OWNED_NOT_A_DOMAIN_CODE');
      if (mode === 'attempt-text')
        invalid.attempts[0].codes = ['OWNED_NOT_A_DOMAIN_CODE'];
      if (mode === 'different-known-code')
        invalid.attempts[0].codes = ['ANALYSIS_QUOTE_MISMATCH'];
      if (mode === 'missing-code') invalid.attempts[0].codes = [];
      if (mode === 'accepted-with-code')
        invalid.attempts[1].codes = ['ANALYSIS_UNIT_MISMATCH'];
      expect(() =>
        f.db.transaction((x) => x.putAnalysisResult(invalid)),
      ).toThrow('INVALID_ANALYSIS_RESULT');
      const read = f.read();
      try {
        expect(
          read.prepare('SELECT count(*) n FROM analysis_runs').get()?.n,
        ).toBe(0);
        expect(
          read.prepare('SELECT count(*) n FROM card_revisions').get()?.n,
        ).toBe(0);
      } finally {
        read.close();
      }
      f.db.transaction((x) => x.putAnalysisResult(clean));
      expect(f.db.getAnalysisRun(clean.analysisRunId)).toEqual(clean);
      const owned = new DatabaseSync(join(f.root, 'library.sqlite'));
      try {
        owned
          .prepare('UPDATE analysis_runs SET body=? WHERE id=?')
          .run(JSON.stringify(invalid), clean.analysisRunId);
      } finally {
        owned.close();
      }
      expect(() => f.db.getAnalysisRun(clean.analysisRunId)).toThrow(
        'INVALID_STORED_ANALYSIS',
      );
    },
  );
  it.each([
    'accepted-first-cause',
    'rejected-first-cause',
    'same-digest-repair',
  ])(
    'R20-02/04: rejects %s despite agreeing projections at transaction and history boundaries',
    async (mode) => {
      const s = snapshotAnalysisSource(f.db, f.documentVersionId),
        first = raw(s),
        second = raw(s),
        repair = mode === 'same-digest-repair',
        budget = { maxAttempts: repair ? 2 : 1, maxRequests: 4 };
      if (mode !== 'accepted-first-cause')
        first.sections[6].claims[0].numbers[0].unit = 'wrong';
      let firstReport: any;
      const w = setup([first, second], budget);
      const clean = (
        await new AnalysisOrchestrator(w.service.model).run(
          {
            source: s,
            config: modelConfig,
            credentialMode: 'memory',
            contractVersion: 2,
            budget,
          },
          {
            ...w.fixtureOptions,
            onValidationReport: (v: unknown) => {
              firstReport ??= v;
            },
          },
        )
      ).result;
      const invalid = structuredClone(clean),
        [a, b] = invalid.attemptLedger.attempts;
      if (repair) {
        expect(clean.projection.selectionReason).toBe('repair_accepted');
        expect(a.candidateDigest).not.toBe(b.candidateDigest);
        a.candidateDigest = b.candidateDigest;
        a.validationReportDigest = analysisContractDigest({
          ...firstReport,
          candidateDigest: a.candidateDigest,
        });
      } else {
        expect(clean.projection.selectionReason).toBe('initial');
        expect(a.firstFailure).toBe(
          mode === 'accepted-first-cause' ? null : 'ANALYSIS_UNIT_MISMATCH',
        );
        a.firstFailure = 'ANALYSIS_CONDITION_MISMATCH';
        invalid.attempts[0].codes = [a.firstFailure];
      }
      // Always roll back the bad transaction if the write gate erroneously lets it through.
      expect
        .soft(() =>
          f.db.transaction((w) => {
            w.putAnalysisResult(invalid);
            throw Error('OWNED_INVALID_RESULT_NOT_REJECTED');
          }),
        )
        .toThrow('INVALID_ANALYSIS_RESULT');
      const read = f.read();
      try {
        expect(
          read.prepare('SELECT count(*) n FROM analysis_runs').get()?.n,
        ).toBe(0);
      } finally {
        read.close();
      }
      f.db.transaction((w) => w.putAnalysisResult(clean));
      expect(f.db.getAnalysisRun(clean.analysisRunId)).toEqual(clean);
      const owned = new DatabaseSync(join(f.root, 'library.sqlite'));
      try {
        owned
          .prepare('UPDATE analysis_runs SET body=? WHERE id=?')
          .run(JSON.stringify(invalid), clean.analysisRunId);
      } finally {
        owned.close();
      }
      expect(() => f.db.getAnalysisRun(clean.analysisRunId)).toThrow(
        'INVALID_STORED_ANALYSIS',
      );
    },
  );
  it.each([
    'fatal-global',
    'wrong-stage',
    'accepted-slot',
    'same-candidate-different-cause',
  ])(
    'R21-04/05: transaction and history reject %s with consistent envelope/digests',
    async (mode) => {
      const s = snapshotAnalysisSource(f.db, f.documentVersionId),
        c = raw(s),
        repeat = mode === 'same-candidate-different-cause',
        budget = { maxAttempts: repeat ? 2 : 1, maxRequests: 4 };
      c.sections[0].claims[0].state = 'owned_invalid_state'; // local V01, same finite code as fatal G01
      const w = setup([c, structuredClone(c)], budget);
      let secondReport: any;
      const clean = (
        await new AnalysisOrchestrator(w.service.model).run(
          {
            source: s,
            config: modelConfig,
            credentialMode: 'memory',
            contractVersion: 2,
            budget,
          },
          {
            ...w.fixtureOptions,
            onValidationReport: (r: unknown) => {
              secondReport = r;
            },
          },
        )
      ).result;
      expect(clean.status).toBe('partial');
      expect(clean.validationReport.rejectedItems).toEqual(['s0.c0']);
      expect(clean.validationReport.issues[0].ruleId).toBe('V01');
      const invalid = structuredClone(clean),
        [first, second] = invalid.attemptLedger.attempts;
      if (repeat) {
        expect(invalid.projection.selectionReason).toBe('fallback_previous');
        expect(first.candidateDigest).toBe(second.candidateDigest);
        const report = structuredClone(secondReport);
        Object.assign(report.issues[0], {
          ruleId: 'V02',
          stage: 'evidence',
          path: { ...report.issues[0].path, field: 'evidence' },
        });
        second.firstFailure = 'ANALYSIS_QUOTE_MISMATCH';
        second.validationReportDigest = analysisContractDigest(report);
        invalid.attempts[1].codes = [second.firstFailure];
      } else {
        const issue = invalid.validationReport.issues[0];
        if (mode === 'fatal-global')
          Object.assign(issue, {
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
          });
        if (mode === 'wrong-stage') issue.stage = 'transport';
        if (mode === 'accepted-slot') issue.path.sectionIndex = 1;
        first.validationReportDigest =
          invalid.projection.validationReportDigest = analysisContractDigest(
            invalid.validationReport,
          );
      }
      expect
        .soft(() =>
          f.db.transaction((tx) => {
            tx.putAnalysisResult(invalid);
            throw Error('OWNED_ROLLBACK_IF_NOT_REJECTED');
          }),
        )
        .toThrow('INVALID_ANALYSIS_RESULT');
      f.db.transaction((tx) => tx.putAnalysisResult(clean));
      expect(f.db.getAnalysisRun(clean.analysisRunId)).toEqual(clean);
      const owned = new DatabaseSync(join(f.root, 'library.sqlite'));
      try {
        owned
          .prepare('UPDATE analysis_runs SET body=? WHERE id=?')
          .run(JSON.stringify(invalid), clean.analysisRunId);
      } finally {
        owned.close();
      }
      expect(() => f.db.getAnalysisRun(clean.analysisRunId)).toThrow(
        'INVALID_STORED_ANALYSIS',
      );
    },
  );
  it.each(['same-candidate', 'wrong-section', 'wrong-field'] as const)(
    'R22-03/05: transaction and historical read refuse an inconsistent %s report',
    async (mode) => {
      new LibraryService(f.db).setClassification(f.paperId, {
        articleForm: ['review'],
      });
      const s = snapshotAnalysisSource(f.db, f.documentVersionId),
        c = raw(s);
      const twice = mode === 'same-candidate';
      const budget = { maxAttempts: twice ? 2 : 1, maxRequests: 4 };
      if (mode === 'wrong-field') c.sections[6].claims[0].numbers = [];
      else c.sections[2].claims[0].state = 'owned_invalid_state';
      const w = setup([c, structuredClone(c)], budget);
      const clean = (
        await new AnalysisOrchestrator(w.service.model).run(
          {
            source: s,
            config: modelConfig,
            credentialMode: 'memory',
            contractVersion: 2,
            budget,
          },
          w.fixtureOptions,
        )
      ).result;
      expect(clean.status).toBe('partial');
      const invalid = structuredClone(clean),
        [a, b] = invalid.attemptLedger.attempts;
      if (twice) {
        expect(clean.projection.selectionReason).toBe('fallback_previous');
        expect(b.candidateDigest).toBe(a.candidateDigest);
        expect(b.firstFailure).toBe(a.firstFailure);
        expect(b.validationReportDigest).toBe(
          analysisContractDigest({
            ...clean.validationReport,
            attemptId: b.attemptId,
          }),
        );
        b.validationReportDigest = a.validationReportDigest;
      } else {
        const issue = invalid.validationReport.issues[0];
        expect(issue.ruleId).toBe(mode === 'wrong-field' ? 'V04' : 'V01');
        expect(clean.sections[issue.path.sectionIndex].kind).toBe(
          mode === 'wrong-field' ? 'D1' : 'methods',
        );
        issue.ruleId = 'V04';
        issue.path.field = mode === 'wrong-field' ? 'state' : 'numbers';
        a.firstFailure = 'ANALYSIS_D1_NUMBERS_REQUIRED';
        invalid.attempts[0].codes = invalid.failureCodes = [a.firstFailure];
        a.validationReportDigest = invalid.projection.validationReportDigest =
          analysisContractDigest(invalid.validationReport);
      }
      expect
        .soft(() =>
          f.db.transaction((tx) => {
            tx.putAnalysisResult(invalid);
            throw Error('OWNED_ROLLBACK_IF_NOT_REJECTED');
          }),
        )
        .toThrow('INVALID_ANALYSIS_RESULT');
      f.db.transaction((tx) => tx.putAnalysisResult(clean));
      expect(f.db.getAnalysisRun(clean.analysisRunId)).toEqual(clean);
      expect(readIndependent(clean.analysisRunId)).toMatchObject({
        run: {
          classification: { articleForm: { manual: true, values: ['review'] } },
        },
        note: JSON.stringify(f.note),
      });
      const owned = new DatabaseSync(join(f.root, 'library.sqlite'));
      try {
        owned
          .prepare('UPDATE analysis_runs SET body=? WHERE id=?')
          .run(JSON.stringify(invalid), clean.analysisRunId);
      } finally {
        owned.close();
      }
      expect(() => f.db.getAnalysisRun(clean.analysisRunId)).toThrow(
        'INVALID_STORED_ANALYSIS',
      );
    },
  );
  it.each(['before-dispatch', 'before-commit'] as const)(
    'R23-02: a latched case fault %s prevents further business effects',
    async (stage) => {
      const s = snapshotAnalysisSource(f.db, f.documentVersionId),
        first = raw(s);
      first.sections[6].claims[0].numbers[0].unit = 'wrong';
      const w = setup([first, raw(s)], { maxAttempts: 2, maxRequests: 4 });
      let healthy = true;
      await expect
        .soft(
          w.run({
            contractFixture: {
              ...w.fixtureOptions.contractFixture,
              checkCaseProtocol: () => healthy,
            },
            onDomainEvidence: ({ ledger }: any) => {
              const attempts = ledger.attempts;
              if (
                stage === 'before-dispatch' &&
                attempts.length === 1 &&
                attempts[0].candidate === 'rejected'
              )
                healthy = false;
              if (
                stage === 'before-commit' &&
                attempts.length === 2 &&
                attempts[1].candidate === 'accepted'
              )
                queueMicrotask(() => {
                  healthy = false;
                });
            },
          }),
        )
        .rejects.toMatchObject({ code: 'B09_EVAL_PROTOCOL_EVIDENCE_REQUIRED' });
      expect(w.calls).toHaveLength(stage === 'before-dispatch' ? 1 : 2);
      const db = f.read();
      try {
        expect(
          db.prepare('SELECT count(*) n FROM analysis_runs').get()?.n,
        ).toBe(0);
        expect(
          db.prepare('SELECT count(*) n FROM card_revisions').get()?.n,
        ).toBe(0);
      } finally {
        db.close();
      }
    },
  );
  it('R23-05: legal multi-issue D1 partial persists, but a same-slot numeric contradiction does not', async () => {
    const s = snapshotAnalysisSource(f.db, f.documentVersionId),
      c = raw(s);
    const base = c.sections[6].claims[0];
    const absent = { ...structuredClone(base), numbers: [] };
    absent.evidence[0].quote = 'Owned unsupported excerpt';
    const incorrect = structuredClone(base);
    incorrect.numbers[0].unit = 'wrong';
    c.sections[6].claims.push(absent, incorrect);
    const budget = { maxAttempts: 1 },
      w = setup([c], budget);
    const clean = (
      await new AnalysisOrchestrator(w.service.model).run(
        {
          source: s,
          config: modelConfig,
          credentialMode: 'memory',
          contractVersion: 2,
          budget,
        },
        w.fixtureOptions,
      )
    ).result;
    const invalid = structuredClone(clean),
      r = invalid.validationReport;
    expect(r.rejectedItems).toEqual(['s6.c1', 's6.c2']);
    expect(
      r.issues
        .filter((i: any) => i.path.claimIndex === 1)
        .map((i: any) => i.ruleId),
    ).toEqual(['V02', 'V04']);
    const numeric = r.issues.find(
      (i: any) => i.path.claimIndex === 2 && i.path.numberIndex === 0,
    );
    expect(numeric.ruleId).toBe('N03');
    r.issues.push({ ...numeric, path: { ...numeric.path, claimIndex: 1 } });
    invalid.attemptLedger.attempts[0].validationReportDigest =
      invalid.projection.validationReportDigest = analysisContractDigest(r);
    expect
      .soft(() =>
        f.db.transaction((tx) => {
          tx.putAnalysisResult(invalid);
          throw Error('OWNED_ROLLBACK_IF_NOT_REJECTED');
        }),
      )
      .toThrow('INVALID_ANALYSIS_RESULT');
    f.db.transaction((tx) => tx.putAnalysisResult(clean));
    expect(f.db.getAnalysisRun(clean.analysisRunId)).toEqual(clean);
    expect(readIndependent(clean.analysisRunId).note).toBe(
      JSON.stringify(f.note),
    );
    const db = new DatabaseSync(join(f.root, 'library.sqlite'));
    try {
      db.prepare('UPDATE analysis_runs SET body=? WHERE id=?').run(
        JSON.stringify(invalid),
        clean.analysisRunId,
      );
    } finally {
      db.close();
    }
    expect(() => f.db.getAnalysisRun(clean.analysisRunId)).toThrow(
      'INVALID_STORED_ANALYSIS',
    );
  });
  it.each(['state', 'evidence'] as const)(
    'R24-06: shared publication and history reject contradictory %s reasons only on the same claim',
    async (kind) => {
      const s = snapshotAnalysisSource(f.db, f.documentVersionId),
        c = raw(s),
        first = c.sections[6].claims[0];
      const missingNumber = { ...structuredClone(first), numbers: [] };
      missingNumber.evidence[0].quote = 'Owned unsupported excerpt';
      const notReported = {
        ...structuredClone(first),
        state: 'not_reported',
        text: null,
        numbers: [],
      };
      const noQuote = {
        ...structuredClone(first),
        evidence: [],
        numbers: [],
        missingEvidenceReason: null,
      };
      c.sections[6].claims.push(missingNumber, notReported, noQuote);
      const budget = { maxAttempts: 1 },
        w = setup([c], budget);
      const clean = (
        await new AnalysisOrchestrator(w.service.model).run(
          {
            source: s,
            config: modelConfig,
            credentialMode: 'memory',
            contractVersion: 2,
            budget,
          },
          w.fixtureOptions,
        )
      ).result;
      expect(clean.status).toBe('partial');
      const invalid = structuredClone(clean),
        r = invalid.validationReport;
      expect(r.rejectedItems).toEqual(['s6.c1', 's6.c2', 's6.c3']);
      expect(
        r.issues
          .filter((i: any) => i.path.claimIndex === 1)
          .map((i: any) => i.ruleId),
      ).toEqual(['V02', 'V04']);
      const other = r.issues.find(
        (i: any) => i.ruleId === (kind === 'state' ? 'V03' : 'V05'),
      );
      expect(other.path.claimIndex).toBe(kind === 'state' ? 2 : 3);
      r.issues.push({ ...other, path: { ...other.path, claimIndex: 1 } });
      invalid.attemptLedger.attempts[0].validationReportDigest =
        invalid.projection.validationReportDigest = analysisContractDigest(r);
      expect
        .soft(() =>
          f.db.transaction((tx) => {
            tx.putAnalysisResult(invalid);
            throw Error('OWNED_ROLLBACK_IF_NOT_REJECTED');
          }),
        )
        .toThrow('INVALID_ANALYSIS_RESULT');
      f.db.transaction((tx) => tx.putAnalysisResult(clean));
      expect(f.db.getAnalysisRun(clean.analysisRunId)).toEqual(clean);
      expect(readIndependent(clean.analysisRunId).note).toBe(
        JSON.stringify(f.note),
      );
      const db = new DatabaseSync(join(f.root, 'library.sqlite'));
      try {
        db.prepare('UPDATE analysis_runs SET body=? WHERE id=?').run(
          JSON.stringify(invalid),
          clean.analysisRunId,
        );
      } finally {
        db.close();
      }
      expect(() => f.db.getAnalysisRun(clean.analysisRunId)).toThrow(
        'INVALID_STORED_ANALYSIS',
      );
    },
  );
  it.each([1, 2])(
    'R23-E1: Host accounting retains first cause and unknown totals at attempt %s',
    async (index) => {
      const s = snapshotAnalysisSource(f.db, f.documentVersionId),
        first = raw(s);
      first.sections[6].claims[0].numbers[0].unit = 'wrong';
      const unknown = { candidate: raw(s), receipt: receipt({ usage: null }) };
      const w = setup(index === 1 ? [unknown] : [first, unknown], {
        maxAttempts: 2,
        maxRequests: 4,
      });
      let accounting: any, domain: any;
      await expect(
        w.run({
          ...w.fixtureOptions,
          onAttemptAccounting: (s: unknown) => {
            accounting = s;
          },
          onDomainEvidence: ({ ledger }: any) => {
            domain = ledger;
          },
        }),
      ).rejects.toMatchObject({ code: 'ANALYSIS_USAGE_INVALID' });
      expect(w.calls).toHaveLength(index);
      expect(accounting.records).toHaveLength(index);
      expect(accounting.records[index - 1]).toMatchObject({
        firstFailure: 'ANALYSIS_USAGE_INVALID',
        settlement: 'unknown',
        knownUsage: null,
      });
      expect(accounting.totals).toMatchObject({
        known: false,
        complete: null,
        knownSubtotal: { requests: index === 1 ? 0 : 2 },
        reservations: { requests: index === 1 ? 4 : 2 },
      });
      expect(domain).toMatchObject({
        schemaVersion: 2,
        totals: accounting.totals,
      });
      expect(domain.attempts).toHaveLength(index);
      expect(domain.attempts.at(-1)).toMatchObject({
        firstFailure: 'ANALYSIS_USAGE_INVALID',
        settlement: 'unknown',
        receiptDigest: null,
      });
    },
  );
  it('R25-02: a wrong known estimate cannot release the second attempt’s reservation or publish', async () => {
    const s = snapshotAnalysisSource(f.db, f.documentVersionId),
      first = raw(s);
    first.sections[6].claims[0].numbers[0].unit = 'wrong';
    const w = setup(
      [first, { candidate: raw(s), receipt: receipt({ estimatedCostUsd: 0 }) }],
      { maxAttempts: 2, maxRequests: 4, maxCostUsd: 0.1 },
    );
    let accounting: any;
    await expect(
      w.run({
        ...w.fixtureOptions,
        onAttemptAccounting: (v: any) => {
          accounting = v;
        },
      }),
    ).rejects.toMatchObject({ code: 'ANALYSIS_USAGE_INVALID' });
    expect(w.calls).toHaveLength(2);
    expect(accounting.records[1]).toMatchObject({
      firstFailure: 'ANALYSIS_USAGE_INVALID',
      settlement: 'unknown',
      knownUsage: null,
    });
    expect(accounting.totals).toMatchObject({
      known: false,
      complete: null,
      knownSubtotal: { requests: 2, costUsd: 0.0001 },
      reservations: { requests: 2 },
    });
    const db = f.read();
    try {
      expect(db.prepare('SELECT count(*) n FROM analysis_runs').get()?.n).toBe(
        0,
      );
    } finally {
      db.close();
    }
  });
  it.each(['rounding', 'zero-price', 'unpriced'] as const)(
    'R25-02: preserves legitimate %s usage and money semantics',
    async (kind) => {
      const s = snapshotAnalysisSource(f.db, f.documentVersionId);
      const config = { ...modelConfig };
      if (kind === 'zero-price')
        config.pricing = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
      if (kind === 'unpriced') delete config.pricing;
      const expected =
        kind === 'rounding'
          ? 0.00010000000000000002
          : kind === 'zero-price'
            ? 0
            : null;
      const w = setup(
        [
          {
            candidate: raw(s),
            receipt: receipt({
              configSha256: sha(JSON.stringify(validateModelConfig(config))),
              estimatedCostUsd: expected,
              priceSource: kind === 'unpriced' ? 'unknown' : 'user-provided',
            }),
          },
        ],
        { maxAttempts: 1, ...(kind === 'unpriced' ? {} : { maxCostUsd: 0.1 }) },
      );
      w.input.config = config;
      expect((await w.run()).result.usage).toMatchObject({
        usageKnown: true,
        requests: 2,
        costUsd: expected,
      });
    },
  );
  it.each(['single', 'cumulative', 'with-cap', 'below-legacy-bound'] as const)(
    'R27-02: distinguishes finance representation from authorization (%s)',
    async (kind) => {
      const source = snapshotAnalysisSource(f.db, f.documentVersionId),
        config = {
          ...modelConfig,
          pricing: { input: 60000, output: 0, cacheRead: 0, cacheWrite: 0 },
        };
      const cumulative = kind === 'cumulative';
      const input = cumulative || kind === 'below-legacy-bound' ? 1000 : 2000;
      const money = (input * config.pricing.input) / 1_000_000;
      const accepted = raw(source),
        rejected = structuredClone(accepted);
      rejected.sections[6].claims[0].numbers[0].unit = 'wrong';
      const item = (candidate: any) => ({
        candidate,
        receipt: receipt({
          configSha256: sha(JSON.stringify(validateModelConfig(config))),
          usage: {
            input,
            output: 10,
            cacheRead: 0,
            cacheWrite: 0,
            totalTokens: input + 10,
          },
          estimatedCostUsd: money,
        }),
      });
      const w = setup(
        cumulative ? [item(rejected), item(accepted)] : [item(accepted)],
        {
          maxAttempts: cumulative ? 2 : 1,
          ...(kind === 'with-cap' ? { maxCostUsd: 100 } : {}),
        },
      );
      w.input.config = config;
      if (kind === 'with-cap') {
        await expect(w.run()).rejects.toMatchObject({
          code: 'ANALYSIS_BUDGET_EXHAUSTED',
        });
        return;
      }
      const { result } = await w.run();
      const costUsd = cumulative ? 2 * money : money;
      expect(result.usage).toMatchObject({ usageKnown: true, costUsd });
      expect(result.attemptLedger).toMatchObject({
        schemaVersion: costUsd > 100 ? 2 : 1,
        totals: {
          known: true,
          complete: { costUsd },
          reservations: { requests: 0, costUsd: 0 },
        },
      });
      expect(w.service.get(result.analysisRunId)).toEqual(result);
      expect(readIndependent(result.analysisRunId).run.usage.costUsd).toBe(
        costUsd,
      );
    },
  );
  it.each(['unreachable-count', 'exceeds-bound-matches'] as const)(
    'R28-05: bound detail cannot claim %s for initial selection',
    async (kind) => {
      const s = snapshotAnalysisSource(f.db, f.documentVersionId),
        c = raw(s);
      c.sections = c.sections.filter(
        (section: any) => section.kind === 'background',
      );
      // Exercise the transaction with a new ID, not a second write of a Run
      // already published by AnalysisService.
      const clean = await oneOwnedRun(s, c, 'background'),
        invalid = structuredClone(clean);
      expect(clean.context.indexTotal).toBeGreaterThanOrEqual(3);
      expect(clean.context.selectedBlockCount).toBe(1);
      invalid.context.selectedBlockCount = kind === 'unreachable-count' ? 3 : 2;
      expectRejectedRun(clean, invalid);
    },
  );
  it.each([
    ['one-match', 1, false],
    ['no-match', 0, false],
    ['two-matches', 2, false],
    ['indexed-prefix', 1, true],
    ['body-prefix', 0, true],
  ] as const)(
    'R29-06: bound detail coverage and historical selection (%s)',
    async (mode, count, truncated) => {
      const owned = [...texts];
      if (mode === 'no-match') owned[1] = 'Owned neutral evidence.';
      if (mode === 'body-prefix') owned[1] = 'Background. ' + 'a'.repeat(18000);
      if (mode === 'two-matches')
        owned.push('Introduction. An owned second block.');
      if (mode === 'indexed-prefix')
        owned.push(
          ...Array.from(
            { length: 18 },
            (_, i) => `Owned neutral evidence ${i}.`,
          ),
        );
      f.close();
      f = await analysisLibrary({ sourceTexts: owned });
      const s = snapshotAnalysisSource(f.db, f.documentVersionId),
        c = raw(s);
      c.sections = c.sections.filter(
        (section: any) => section.kind === 'background',
      );
      c.sections[0].claims[0].text = s.blocks[0]!.text;
      c.sections[0].claims[0].evidence = [
        { blockId: s.blocks[0]!.id, quote: s.blocks[0]!.text },
      ];
      const clean = await oneOwnedRun(s, c, 'background');
      expect(clean.context).toMatchObject({
        selectedBlockCount: count,
        truncated,
      });
      if (mode === 'no-match') {
        f.db.transaction((tx) => tx.putAnalysisResult(clean));
        expect(f.db.getAnalysisRun(clean.analysisRunId)).toEqual(clean);
        expect(readIndependent(clean.analysisRunId).run.context).toEqual(
          clean.context,
        );
        return;
      }
      const invalid = structuredClone(clean);
      if (!truncated) invalid.context.selectedBlockCount--;
      else invalid.context.truncated = false;
      expectRejectedRun(clean, invalid);
    },
  );
  it('R29-07: Host label admission and stored reading share the evidence-reason rule; manual override remains visible', async () => {
    const library = new LibraryService(f.db);
    library.setClassification(f.paperId, { articleForm: ['review'] });
    const s = snapshotAnalysisSource(f.db, f.documentVersionId),
      c = raw(s);
    c.classification[0].evidenceBlockIds = [];
    const noReason = await oneOwnedRun(s, structuredClone(c));
    expect(noReason.validationReport.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ ruleId: 'V05' })]),
    );
    expect(noReason.validationReport.acceptedItems).not.toContain('l0');
    c.classification[0].missingEvidenceReason = 'Owned evidence absent';
    const clean = await oneOwnedRun(s, c),
      invalid = structuredClone(clean);
    expect(clean.status).toBe('partial');
    expect(clean.validationReport.acceptedItems).toContain('l0');
    expect(clean.classification.articleForm).toMatchObject({
      manual: true,
      values: ['review'],
    });
    invalid.classification.articleForm.candidates.find(
      (l: any) => l.sourceRef === invalid.analysisRunId,
    ).missingEvidenceReason = null;
    expectRejectedRun(clean, invalid);
  });
  it('R28-04: refuses to store or read a v2 estimate no rate could produce from its tokens', async () => {
    const s = snapshotAnalysisSource(f.db, f.documentVersionId),
      clean = await oneOwnedRun(s, raw(s)),
      invalid = structuredClone(clean),
      l = invalid.attemptLedger;
    l.schemaVersion = 2;
    l.kind = 'pov-analysis-attempt-ledger-2';
    const usage = { ...l.totals.complete, tokens: 1000, costUsd: 120 };
    l.attempts[0].knownUsage =
      l.totals.complete =
      l.totals.knownSubtotal =
        usage;
    Object.assign(invalid.attempts[0], { tokens: 1000, costUsd: 120 });
    Object.assign(invalid.usage, { tokens: 1000, costUsd: 120 });
    expectRejectedRun(clean, invalid);
  });
  it('R28-07: a real missing ref and wrong unit can coexist only on different numbers', async () => {
    const s = snapshotAnalysisSource(f.db, f.documentVersionId),
      c = raw(s);
    const claim = c.sections[6].claims[0],
      original = { ...claim.numbers[0] };
    const other = s.blocks.find((b) => b.id !== original.evidenceBlockId)!;
    claim.numbers[0].evidenceBlockId = other.id;
    claim.numbers.push({ ...original, unit: 'wrong' });
    const clean = await oneOwnedRun(s, c),
      invalid = structuredClone(clean);
    const report = invalid.validationReport;
    expect(
      report.issues.map((i: any) => [i.ruleId, i.path.numberIndex]),
    ).toEqual([
      ['N01', 0],
      ['N03', 1],
    ]);
    report.issues[1].path.numberIndex = 0;
    invalid.attemptLedger.attempts[0].validationReportDigest =
      invalid.projection.validationReportDigest =
        analysisContractDigest(report);
    expectRejectedRun(clean, invalid);
  });
  it('R27-03: storage does not accept coverage counts that agree with each other but not the bound parse', async () => {
    const s = snapshotAnalysisSource(f.db, f.documentVersionId);
    const clean = await oneOwnedRun(s, raw(s)),
      invalid = structuredClone(clean);
    expect(clean.context).toMatchObject({
      selectedBlockCount: s.blocks.length,
      indexTotal: s.blocks.length,
      truncated: false,
    });
    invalid.context.selectedBlockCount--;
    invalid.context.indexTotal--;
    expectRejectedRun(clean, invalid);
  });
  it.each([24, 25])(
    'R27-03: real overview keeps the index truncation boundary at %i blocks',
    async (count) => {
      const s = snapshotAnalysisSource(f.db, f.documentVersionId),
        example = s.blocks[0]!;
      s.blocks = [
        ...s.blocks,
        ...Array.from({ length: count - s.blocks.length }, () => ({
          ...example,
          id: randomUUID(),
        })),
      ];
      const r = await oneOwnedRun(s, raw(s));
      expect(r).toMatchObject({
        status: count === 24 ? 'completed' : 'partial',
        context: {
          selectedBlockCount: count,
          indexTotal: count,
          truncated: count === 25,
        },
      });
    },
  );
  it.each(['rule order', 'number index'] as const)(
    'R27-05: rejects changing the first cause inside one claim (%s)',
    async (kind) => {
      const s = snapshotAnalysisSource(f.db, f.documentVersionId),
        c = raw(s);
      const claim = c.sections[6].claims[0],
        old = structuredClone(claim.numbers[0]);
      claim.numbers[0].unit = 'wrong';
      if (kind === 'rule order')
        claim.numbers[0].condition = 'Owned condition not in the quote';
      else
        claim.numbers.push({
          ...old,
          condition: 'Owned condition not in the quote',
        });
      const clean = await oneOwnedRun(s, c),
        invalid = structuredClone(clean),
        report = invalid.validationReport;
      expect(
        report.issues.map((i: any) => [i.ruleId, i.path.numberIndex]),
      ).toEqual([
        ['N03', 0],
        ['N04', kind === 'rule order' ? 0 : 1],
      ]);
      report.issues.reverse();
      invalid.attemptLedger.attempts[0].validationReportDigest =
        invalid.projection.validationReportDigest =
          analysisContractDigest(report);
      invalid.attemptLedger.attempts[0].firstFailure =
        'ANALYSIS_CONDITION_MISMATCH';
      invalid.attempts[0].codes = ['ANALYSIS_CONDITION_MISMATCH'];
      invalid.failureCodes.reverse();
      expectRejectedRun(clean, invalid);
    },
  );
  it('R27-06: history rejects a body mismatch on the immutable AI revision reference', async () => {
    const w = setup([raw(snapshotAnalysisSource(f.db, f.documentVersionId))], {
      maxAttempts: 1,
    });
    const { result } = await w.run();
    expect(w.service.get(result.analysisRunId)).toEqual(result);
    const id = result.sections[0]!.revisionId,
      db = new DatabaseSync(join(f.root, 'library.sqlite'));
    try {
      const row = db
        .prepare('SELECT source,body FROM card_revisions WHERE id=?')
        .get(id)!;
      expect(row.source).toBe('ai');
      const revision = JSON.parse(String(row.body));
      expect(revision.content).toEqual(result.sections[0]);
      revision.validation.numbers = 'unknown';
      db.prepare('UPDATE card_revisions SET body=? WHERE id=?').run(
        JSON.stringify(revision),
        id,
      );
    } finally {
      db.close();
    }
    expect(() => w.service.get(result.analysisRunId)).toThrow(
      'INVALID_STORED_ANALYSIS',
    );
  });
  it('R27-N1: initial accepted result cannot declare an unsupported operation failure', async () => {
    const s = snapshotAnalysisSource(f.db, f.documentVersionId);
    const clean = await oneOwnedRun(s, raw(s)),
      invalid = structuredClone(clean);
    expect(clean.failureCodes).toEqual([]);
    invalid.failureCodes.push('MODEL_RESOURCE_DENIED');
    expectRejectedRun(clean, invalid);
  });
  it.each([
    'priced-null',
    'unpriced-user-source',
    'untrusted-over-cap',
    'verified-over-cap',
  ] as const)(
    'R26-02: Host refuses %s without releasing a reservation or misclassifying the failure',
    async (kind) => {
      const config = { ...modelConfig };
      if (kind === 'unpriced-user-source') delete config.pricing;
      const cap =
        kind === 'untrusted-over-cap'
          ? 0.1
          : kind === 'verified-over-cap'
            ? 0.00005
            : undefined;
      const w = setup(
        [
          {
            candidate: raw(snapshotAnalysisSource(f.db, f.documentVersionId)),
            receipt: receipt({
              configSha256: sha(JSON.stringify(validateModelConfig(config))),
              estimatedCostUsd:
                kind === 'untrusted-over-cap'
                  ? 0.2
                  : kind === 'verified-over-cap'
                    ? 0.0001
                    : null,
              priceSource: 'user-provided',
            }),
          },
        ],
        {
          maxAttempts: 1,
          maxRequests: 4,
          ...(cap !== undefined ? { maxCostUsd: cap } : {}),
        },
      );
      w.input.config = config;
      let accounting: any;
      const firstFailure =
        kind === 'verified-over-cap'
          ? 'ANALYSIS_BUDGET_EXHAUSTED'
          : 'ANALYSIS_USAGE_INVALID';
      await expect
        .soft(
          w.run({
            ...w.fixtureOptions,
            onAttemptAccounting: (v: unknown) => {
              accounting = v;
            },
          }),
        )
        .rejects.toMatchObject({ code: firstFailure });
      expect(w.calls).toHaveLength(1);
      expect.soft(accounting.records[0]).toMatchObject({
        firstFailure,
        settlement: 'unknown',
        knownUsage: null,
      });
      expect.soft(accounting.totals).toMatchObject({
        complete: null,
        knownSubtotal: { requests: 0 },
        reservations: { requests: 4 },
      });
      const db = f.read();
      try {
        expect(
          ['analysis_runs', 'card_revisions'].map(
            (t) => db.prepare(`SELECT count(*) n FROM ${t}`).get()?.n,
          ),
        ).toEqual([0, 0]);
      } finally {
        db.close();
      }
    },
  );
  it('R26-04: a C01 dimension reason cannot point to a label with a recorded valid dimension', async () => {
    const s = snapshotAnalysisSource(f.db, f.documentVersionId),
      c = raw(s);
    c.classification[0].dimension = 'owned_invalid_dimension';
    const clean = await oneOwnedRun(s, c),
      invalid = structuredClone(clean),
      r = invalid.validationReport;
    expect(r.layout.labelDimensions).toEqual([null]);
    expect(r.issues[0]).toMatchObject({
      ruleId: 'C01',
      path: { field: 'dimension', labelIndex: 0 },
    });
    r.layout.labelDimensions[0] = 'articleForm';
    invalid.attemptLedger.attempts[0].validationReportDigest =
      invalid.projection.validationReportDigest = analysisContractDigest(r);
    expectRejectedRun(clean, invalid);
  });
  it.each(['overview', 'D1'] as const)(
    'R26-04: retains a valid %s layout without reordering it',
    async (scope) => {
      const c = raw(snapshotAnalysisSource(f.db, f.documentVersionId));
      c.sections =
        scope === 'D1'
          ? c.sections.filter((s: any) => s.kind === scope)
          : c.sections.reverse();
      const w = setup([c], { maxAttempts: 1 });
      w.input.scope = scope;
      const { result } = await w.run();
      expect(result.scope).toBe(scope);
      expect(result.sections.map((s: any) => s.kind)).toEqual(
        c.sections.map((s: any) => s.kind),
      );
      expect(w.service.get(result.analysisRunId)).toEqual(result);
    },
  );
  it('R26-05: transaction and history reject a first cause taken from a later slot', async () => {
    const s = snapshotAnalysisSource(f.db, f.documentVersionId),
      c = raw(s);
    c.sections[1].claims[0].evidence[0].quote = 'Owned unsupported excerpt';
    c.sections[6].claims[0].numbers[0].unit = 'wrong';
    const clean = await oneOwnedRun(s, c),
      invalid = structuredClone(clean),
      r = invalid.validationReport;
    expect(r.issues.map((x: any) => x.ruleId)).toEqual(['V02', 'N03']);
    expect(clean.attemptLedger.attempts[0].firstFailure).toBe(
      'ANALYSIS_QUOTE_MISMATCH',
    );
    r.issues.reverse();
    invalid.attemptLedger.attempts[0].validationReportDigest =
      invalid.projection.validationReportDigest = analysisContractDigest(r);
    invalid.attemptLedger.attempts[0].firstFailure = 'ANALYSIS_UNIT_MISMATCH';
    invalid.attempts[0].codes = ['ANALYSIS_UNIT_MISMATCH'];
    expectRejectedRun(clean, invalid);
  });
  it('R26-07: storage cannot call a bound partial parser artifact completed', async () => {
    const partial = await analysisLibrary({ partialParse: true });
    f.close();
    f = partial;
    const s = snapshotAnalysisSource(f.db, f.documentVersionId);
    expect(s.artifact.status).toBe('partial');
    const clean = await oneOwnedRun(s, raw(s)),
      invalid = structuredClone(clean);
    expect(clean).toMatchObject({
      status: 'partial',
      context: { truncated: false },
      validation: { evidence: 'passed', numbers: 'unknown' },
    });
    invalid.status = 'completed';
    invalid.validation.numbers = 'passed';
    expectRejectedRun(clean, invalid);
  });
  it('R25-05: transaction and history reject an impossible field on the same rejected number', async () => {
    const s = snapshotAnalysisSource(f.db, f.documentVersionId),
      c = raw(s);
    c.sections[6].claims[0].numbers[0].unit = 'wrong';
    const clean = await oneOwnedRun(s, c),
      invalid = structuredClone(clean),
      report = invalid.validationReport;
    const issue = report.issues.find((v: any) => v.ruleId === 'N03');
    expect(issue.path.field).toBe('unit');
    issue.path.field = 'rawText';
    invalid.attemptLedger.attempts[0].validationReportDigest =
      invalid.projection.validationReportDigest =
        analysisContractDigest(report);
    expectRejectedRun(clean, invalid);
  });
  it.each(['short reasons', 'hole before the cutoff'] as const)(
    'R25-06: refuses a truncated report with %s',
    async (kind) => {
      const s = snapshotAnalysisSource(f.db, f.documentVersionId),
        c = raw(s);
      const bad = () => ({
        ...structuredClone(c.sections[1].claims[0]),
        state: 'owned_invalid_state',
        evidence: Array.from({ length: 8 }, () => ({
          ...c.sections[1].claims[0].evidence[0],
          quote: 'Owned unsupported excerpt',
        })),
      });
      c.sections[1].claims.push(...Array.from({ length: 7 }, bad));
      c.sections[2].claims.push(bad());
      const clean = await oneOwnedRun(s, c),
        invalid = structuredClone(clean),
        r = invalid.validationReport;
      expect(clean.status).toBe('partial');
      expect(r.truncated).toBe(true);
      expect(r.issues).toHaveLength(64);
      expect(r.unvalidatedItems[0]).toBe('s2.c1');
      if (kind === 'short reasons') {
        const last = r.issues.pop();
        expect(last.path).toMatchObject({ sectionIndex: 2, claimIndex: 1 });
      } else {
        r.rejectedItems = r.rejectedItems.map((slot: string) =>
          slot === 's1.c1' ? 's2.c1' : slot,
        );
        r.unvalidatedItems[0] = 's1.c1';
        for (const issue of r.issues) {
          const { sectionIndex, claimIndex } = issue.path;
          if (claimIndex === 1 && (sectionIndex === 1 || sectionIndex === 2))
            issue.path.sectionIndex = sectionIndex === 1 ? 2 : 1;
        }
        invalid.sections[1].claims[1].provenance.reason = 'unvalidated';
        invalid.sections[1].claims[1].missingEvidenceReason =
          'host_unvalidated_item';
        invalid.sections[2].claims[1].provenance.reason = 'rejected';
        invalid.sections[2].claims[1].missingEvidenceReason =
          'host_rejected_item';
      }
      invalid.attemptLedger.attempts[0].validationReportDigest =
        invalid.projection.validationReportDigest = analysisContractDigest(r);
      expectRejectedRun(clean, invalid);
    },
  );
  it.each(['numbers', 'evidence'] as const)(
    'R25-07: refuses passed %s with a numeric rejection and a retained placeholder',
    async (key) => {
      const s = snapshotAnalysisSource(f.db, f.documentVersionId),
        c = raw(s);
      c.sections[6].claims[0].numbers[0].unit = 'wrong';
      const clean = await oneOwnedRun(s, c),
        invalid = structuredClone(clean);
      expect(clean.status).toBe('partial');
      expect(clean.validation).toMatchObject({
        evidence: 'missing',
        numbers: 'unknown',
      });
      invalid.validation[key] = 'passed';
      expectRejectedRun(clean, invalid);
    },
  );
  it('R25-07: parser partiality makes numbers unknown without erasing valid evidence', async () => {
    const s = snapshotAnalysisSource(f.db, f.documentVersionId),
      first = raw(s);
    s.artifact.status = 'partial';
    const r = await oneOwnedRun(s, first);
    expect(r.status).toBe('partial');
    expect(r.validation).toMatchObject({
      evidence: 'passed',
      numbers: 'unknown',
    });
  });
  it('R18-07: reads the historical v2 manual snapshot after a later classification change', async () => {
    const lib = new LibraryService(f.db);
    lib.setClassification(f.paperId, { articleForm: ['review'] });
    const w = setup([raw(snapshotAnalysisSource(f.db, f.documentVersionId))], {
      maxAttempts: 1,
    });
    const r = await w.run();
    lib.setClassification(f.paperId, { articleForm: ['letter'] });
    expect(
      w.service.get(r.result.analysisRunId).classification.articleForm,
    ).toMatchObject({ manual: true, values: ['review'] });
    expect(
      f.db.getLibrarySettings(f.paperId).classificationOverrides.articleForm,
    ).toEqual(['letter']);
  });
  it('does not merge a later still-rejected snapshot with the first eligible one', async () => {
    const s = snapshotAnalysisSource(f.db, f.documentVersionId),
      c = raw(s);
    c.sections[6].claims[0].numbers[0].unit = 'wrong';
    const w = setup([c, structuredClone(c)], {
        maxAttempts: 2,
        maxRequests: 4,
      }),
      r = await w.run();
    expect(r.result.projection.selectionReason).toBe('fallback_previous');
    expect(r.result.attemptLedger.totals.complete.requests).toBe(4);
    expect(r.result.sections[6].claims[0].provenance.kind).toBe(
      'host_placeholder',
    );
    expect(r.result.classification.articleForm.values).toContain('letter');
    const wrongReason = structuredClone(r.result);
    wrongReason.projection.selectionReason = 'initial';
    expect(validateAnalysisResultStructure(wrongReason)).toBe(false);
  });
  it('keeps unknown first-attempt execution from creating a synthetic accepted Run or retry', async () => {
    const w = setup(
      [
        Object.assign(Error('PRIVATE_NETWORK_DETAIL'), {
          code: 'MODEL_NETWORK_ERROR',
        }),
      ],
      { maxAttempts: 2 },
    );
    await expect(w.run()).rejects.toMatchObject({
      code: 'ANALYSIS_NO_ACCEPTED_ITEMS',
    });
    expect(w.calls).toHaveLength(1);
    const r = f.read();
    try {
      expect(r.prepare('SELECT count(*) n FROM analysis_runs').get()?.n).toBe(
        0,
      );
    } finally {
      r.close();
    }
  });
  it('rejects a changed non-target repair before publication and does not mark it accepted in the Host Ledger', async () => {
    const s = snapshotAnalysisSource(f.db, f.documentVersionId),
      first = raw(s),
      second = raw(s);
    first.sections[6].claims[0].numbers[0].unit = 'wrong';
    second.sections[0].claims[0].text = 'another valid-looking statement';
    const w = setup([first, second], { maxAttempts: 2, maxRequests: 4 });
    await expect(w.run()).rejects.toMatchObject({
      code: 'ANALYSIS_INPUT_CHANGED',
    });
  });
  it('requires a proved lifecycle profile before automatic repair outside the explicit fixture boundary', async () => {
    const c = raw(snapshotAnalysisSource(f.db, f.documentVersionId));
    c.sections[6].claims[0].numbers[0].unit = 'wrong';
    const w = setup(
        [c, raw(snapshotAnalysisSource(f.db, f.documentVersionId))],
        { maxAttempts: 2, maxRequests: 4 },
      ),
      r = await w.run({});
    expect(w.calls).toHaveLength(1);
    expect(r.result.failureCodes).toContain(
      'repair_not_started_feasibility_unproven',
    );
  });
  it('refuses to start a repair whose known minimum complete path exceeds remaining requests', async () => {
    const c = raw(snapshotAnalysisSource(f.db, f.documentVersionId));
    c.sections[6].claims[0].numbers[0].unit = 'wrong';
    const w = setup([c, c], { maxAttempts: 2, maxRequests: 3 }),
      r = await w.run();
    expect(w.calls).toHaveLength(1);
    expect(r.result.failureCodes).toContain(
      'repair_not_started_budget_insufficient',
    );
  });
  it('retains complete known consumption when a malformed post-settlement candidate is globally rejected', async () => {
    const c = raw(snapshotAnalysisSource(f.db, f.documentVersionId));
    c.pdfSha256 = 'a'.repeat(64);
    const w = setup([c], { maxAttempts: 2 }),
      observations: any[] = [];
    await expect(
      w.run({
        ...w.fixtureOptions,
        onAttemptAccounting: (v: any) => observations.push(v),
      }),
    ).rejects.toMatchObject({ code: 'ANALYSIS_VERSION_MISMATCH' });
    expect(observations.at(-1).totals.complete.requests).toBe(2);
    expect(w.calls).toHaveLength(1);
  });
  it('stores an approved product budget above old v1 shape bounds without changing old v1 bytes', async () => {
    const c = raw(snapshotAnalysisSource(f.db, f.documentVersionId)),
      w = setup([{ candidate: c, receipt: receipt({ modelRequests: 9 }) }], {
        maxAttempts: 1,
        maxRequests: 9,
      }),
      r = await w.run();
    expect(r.result.schemaVersion).toBe(2);
    expect(r.result.usage.requests).toBe(9);
    expect(r.result.attempts[0].requests).toBe(9);
    expect(w.service.get(r.result.analysisRunId)).toEqual(r.result);
  });
});
