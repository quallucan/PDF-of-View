import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { randomUUID, createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';
import {
  AnalysisService,
  snapshotAnalysisSource,
} from '../../services/host/src/analysis/service.js';
import {
  validateAnalysisResultStructure,
  diagnoseAnalysisCandidateNumbers,
  diagnoseAnalysisCandidateRules,
} from '../../services/host/src/analysis/validator.js';
import { validateAttemptAccounting } from '../../services/host/src/analysis/attempt-ledger.js';
import {
  analysisClassificationRules,
  normalizeAnalysisLabel,
} from '../../services/host/src/analysis/classification.js';
import { createAnalysisAttemptCollector } from '../../tools/b09-analysis-check.mjs';
import { commandError } from '../../services/host/src/ipc/methods.js';
import {
  candidate,
  modelConfig,
  modelStub,
  receipt,
} from './accounted-model-fixtures.js';
import { analysisLibrary } from './storage-fixture.js';
import { LibraryService } from '../../services/host/src/library/library-service.js';
let f: Awaited<ReturnType<typeof analysisLibrary>>;
beforeEach(async () => {
  f = await analysisLibrary();
});
afterEach(() => f?.close());
const input = () => ({
  documentVersionId: f.documentVersionId,
  config: modelConfig,
  credentialMode: 'memory' as const,
});
describe('B09 real temporary SQLite with controlled parsed evidence (not native PDF or live model)', () => {
  it('control: storage fixture is complete and owned before new analysis is exercised', () => {
    expect(f.db.listEvidenceBlocks(f.parsed.artifact.id)).toHaveLength(7);
    const r = f.read();
    try {
      expect(r.prepare('PRAGMA integrity_check').get()?.integrity_check).toBe(
        'ok',
      );
    } finally {
      r.close();
    }
  });
  it('publishes only schema-valid run, cards and immutable AI revisions without overwriting user four metadata or notes', async () => {
    const before = f.db.getPaper(f.paperId),
      s = snapshotAnalysisSource(f.db, f.documentVersionId),
      m = modelStub([candidate(s)], s),
      service = new AnalysisService(f.db, m.model),
      r = await service.run(input());
    expect(validateAnalysisResultStructure(r.result)).toBe(true);
    expect(f.db.getPaper(f.paperId)).toEqual(before);
    const raw = f.read();
    try {
      expect(raw.prepare('SELECT count(*) n FROM analysis_runs').get()?.n).toBe(
        1,
      );
      expect(
        raw.prepare('SELECT count(*) n FROM card_revisions').get()?.n,
      ).toBe(7);
      expect(
        raw.prepare('SELECT body FROM user_notes WHERE id=?').get(f.note.id)
          ?.body,
      ).toBe(JSON.stringify(f.note));
    } finally {
      raw.close();
    }
    expect(service.get(r.result.analysisRunId).analysisRunId).toBe(
      r.result.analysisRunId,
    );
  });
  it('exact cache reuse does not read a Key, call a model, create a second run or duplicate the paper', async () => {
    const s = snapshotAnalysisSource(f.db, f.documentVersionId),
      m = modelStub([candidate(s)], s),
      service = new AnalysisService(f.db, m.model),
      a = await service.run(input()),
      b = await service.run(input());
    expect(b.cacheHit).toBe(true);
    expect(b.result.analysisRunId).toBe(a.result.analysisRunId);
    expect(m.calls).toHaveLength(1);
    const raw = f.read();
    try {
      expect(raw.prepare('SELECT count(*) n FROM papers').get()?.n).toBe(1);
      expect(raw.prepare('SELECT count(*) n FROM analysis_runs').get()?.n).toBe(
        1,
      );
    } finally {
      raw.close();
    }
  });
  it('explicit force creates a new AI revision with stable card IDs, not another Paper', async () => {
    const s = snapshotAnalysisSource(f.db, f.documentVersionId),
      m = modelStub([candidate(s), candidate(s)], s),
      service = new AnalysisService(f.db, m.model),
      a = await service.run(input()),
      b = await service.run({ ...input(), force: true });
    expect(b.result.analysisRunId).not.toBe(a.result.analysisRunId);
    expect(b.result.sections.map((x: any) => x.cardId)).toEqual(
      a.result.sections.map((x: any) => x.cardId),
    );
    const raw = f.read();
    try {
      expect(raw.prepare('SELECT count(*) n FROM cards').get()?.n).toBe(7);
      expect(
        raw.prepare('SELECT count(*) n FROM card_revisions').get()?.n,
      ).toBe(14);
    } finally {
      raw.close();
    }
  });
  it('partial unknown is persisted honestly and is readable offline without automatic reanalysis', async () => {
    const s = snapshotAnalysisSource(f.db, f.documentVersionId),
      m = modelStub(['{bad', '{bad'], s),
      service = new AnalysisService(f.db, m.model),
      r = await service.run(input());
    expect(r.status).toBe('partial');
    expect(service.get(r.result.analysisRunId).status).toBe('partial');
    expect((await service.run(input())).cacheHit).toBe(true);
    expect(m.calls).toHaveLength(2);
  });
  it('rejects stale source after a manual title edit during an awaited model operation', async () => {
    const s = snapshotAnalysisSource(f.db, f.documentVersionId),
      m = modelStub([candidate(s)], s);
    m.model.analyzeCandidate = async () => {
      const lib = new LibraryService(f.db);
      lib.reviseMetadata(f.paperId, { title: 'Manual change' });
      return {
        candidate: candidate(s),
        receipt: (await import('./accounted-model-fixtures.js')).receipt(),
      };
    };
    await expect(
      new AnalysisService(f.db, m.model).run(input()),
    ).rejects.toMatchObject({ code: 'ANALYSIS_INPUT_CHANGED' });
    const raw = f.read();
    try {
      expect(raw.prepare('SELECT count(*) n FROM analysis_runs').get()?.n).toBe(
        0,
      );
    } finally {
      raw.close();
    }
  });
  it('never persists a cancelled late candidate', async () => {
    const s = snapshotAnalysisSource(f.db, f.documentVersionId),
      c = new AbortController(),
      m = modelStub([candidate(s)], s);
    m.model.analyzeCandidate = async () => {
      c.abort();
      return {
        candidate: candidate(s),
        receipt: (await import('./accounted-model-fixtures.js')).receipt(),
      };
    };
    await expect(
      new AnalysisService(f.db, m.model).run(input(), { signal: c.signal }),
    ).rejects.toMatchObject({ code: 'ANALYSIS_CANCELLED' });
    const raw = f.read();
    try {
      expect(raw.prepare('SELECT count(*) n FROM analysis_runs').get()?.n).toBe(
        0,
      );
    } finally {
      raw.close();
    }
  });
  it('keeps the visible human card revision while appending a rerun AI branch', async () => {
    const s = snapshotAnalysisSource(f.db, f.documentVersionId),
      m = modelStub([candidate(s), candidate(s)], s),
      service = new AnalysisService(f.db, m.model),
      a = await service.run(input()),
      first = a.result.sections[0],
      human = 'human-' + randomUUID();
    const raw: any = f.read();
    raw.close();
    const { DatabaseSync } = await import('node:sqlite');
    const { join } = await import('node:path');
    const owned = new DatabaseSync(join(f.root, 'library.sqlite'));
    try {
      owned.exec('BEGIN');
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
            text: 'Manual preserved',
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
      owned.exec('COMMIT');
    } finally {
      owned.close();
    }
    await service.run({ ...input(), force: true });
    const check = f.read();
    try {
      expect(
        check
          .prepare('SELECT current_revision_id FROM cards WHERE id=?')
          .get(first.cardId)?.current_revision_id,
      ).toBe(human);
    } finally {
      check.close();
    }
  });
  it('registers bounded analysis.start/get protocol without accepting untrusted prompt or SQL', () => {
    const cmd: any = {
      protocolVersion: '1',
      type: 'command',
      requestId: 'analysis-request',
      method: 'analysis.start',
      payload: {
        ...input(),
        scope: 'overview',
        idempotencyKey: 'owned-analysis',
      },
    };
    expect(commandError(cmd)).toBeNull();
    expect(
      commandError({ ...cmd, payload: { ...cmd.payload, prompt: 'run SQL' } })
        ?.error,
    ).toBeTruthy();
    expect(
      commandError({
        ...cmd,
        method: 'analysis.get',
        payload: { analysisRunId: 'analysis-' + randomUUID() },
      }),
    ).toBeNull();
  });
});

describe('R4-01 real owned SQLite publication and independent process readback (controlled model only)', () => {
  it.each(['observer', 'receipt-write'] as const)(
    'persists settled attempt detail after %s failure without replacing the human branch or notes',
    async (kind) => {
      const paperBefore = f.db.getPaper(f.paperId);
      const s = snapshotAnalysisSource(f.db, f.documentVersionId),
        initialModel = modelStub([candidate(s)], s);
      const initial = await new AnalysisService(f.db, initialModel.model).run(
        input(),
      );
      const first = initial.result.sections[0],
        human = 'human-' + randomUUID();
      const manualBody = JSON.stringify({
        id: human,
        cardId: first.cardId,
        source: 'human',
        text: 'R4 owned manual revision must remain visible',
      });
      const owned = new DatabaseSync(join(f.root, 'library.sqlite'), {
        allowExtension: false,
      });
      let oldBodySha: string;
      try {
        oldBodySha = createHash('sha256')
          .update(
            String(
              owned
                .prepare('SELECT body FROM analysis_runs WHERE id=?')
                .get(initial.result.analysisRunId)!.body,
            ),
          )
          .digest('hex');
        // Deliberate fixture setup in this owned temporary library, not old SQL
        // migration edits or production/model-issued SQL.
        owned.exec('BEGIN');
        owned
          .prepare(
            'INSERT INTO card_revisions(id,card_id,parent_revision_id,source,body) VALUES(?,?,?,?,?)',
          )
          .run(human, first.cardId, first.revisionId, 'human', manualBody);
        const card = JSON.parse(
          String(
            owned
              .prepare('SELECT body FROM cards WHERE id=?')
              .get(first.cardId)!.body,
          ),
        );
        card.currentRevisionId = human;
        owned
          .prepare('UPDATE cards SET current_revision_id=?,body=? WHERE id=?')
          .run(human, JSON.stringify(card), first.cardId);
        owned.exec('COMMIT');
      } finally {
        owned.close();
      }
      let calls = 0;
      const collection = createAnalysisAttemptCollector(
        {
          analyzeCandidate: async (_i: unknown, options: any) => {
            calls++;
            const r = receipt();
            options.onReceipt?.(r);
            return { candidate: candidate(s), receipt: r };
          },
        },
        {
          prefix: 'cases/r4-owned-library',
          active() {},
          save(p: string) {
            if (kind === 'receipt-write' && p.endsWith('/model-receipt.json'))
              throw Object.assign(new Error('controlled write failure'), {
                code: 'EACCES',
              });
          },
          inspect: diagnoseAnalysisCandidateRules,
          numeric: diagnoseAnalysisCandidateNumbers,
          normalize: normalizeAnalysisLabel,
          rules: analysisClassificationRules,
          ...(kind === 'observer'
            ? {
                observer() {
                  throw Object.assign(
                    new Error('controlled observer failure'),
                    { code: 'EACCES' },
                  );
                },
              }
            : {}),
        },
      );
      const service = new AnalysisService(f.db, collection.wrapped);
      const out = await service.run({
        ...input(),
        force: true,
        budget: {
          maxAttempts: 2,
          maxRequests: 4,
          maxTotalTokens: 1000,
          maxCostUsd: 0.01,
        },
      });
      const book = validateAttemptAccounting(
        'attemptAccounting' in out ? out.attemptAccounting : undefined,
      );
      expect(calls).toBe(1);
      expect(out.result.status).toBe('partial');
      expect(out.result.failureCodes).toContain('EACCES');
      expect(book.records[0]).toMatchObject({
        settlement: 'known',
        firstFailure: 'EACCES',
      });
      expect(book.totals.reservations).toEqual({
        requests: 0,
        toolCalls: 0,
        tokens: 0,
        costUsd: 0,
      });
      // The real Host reader validates the persisted run without invoking a model.
      const offline = new AnalysisService(f.db, {
        analyzeCandidate: async () => {
          throw Error('MODEL_MUST_NOT_RUN_ON_READ');
        },
      });
      expect(offline.get(out.result.analysisRunId)).toEqual(out.result);
      expect(offline.get(initial.result.analysisRunId)).toEqual(initial.result);
      expect(f.db.getPaper(f.paperId)).toEqual(paperBefore);
      const script = `
      import { DatabaseSync } from 'node:sqlite';
      import { createHash } from 'node:crypto';
      const [file, run, old, card, ai, human, note] = process.argv.slice(1);
      const db = new DatabaseSync(file, { readOnly: true, allowExtension: false });
      try {
        const body = db.prepare('SELECT body FROM analysis_runs WHERE id=?').get(run).body;
        const value = JSON.parse(String(body));
        const oldBody = String(db.prepare('SELECT body FROM analysis_runs WHERE id=?').get(old).body);
        const current = db.prepare('SELECT current_revision_id FROM cards WHERE id=?').get(card);
        const branch = db.prepare('SELECT source,parent_revision_id,body FROM card_revisions WHERE id=?').get(ai);
        console.log(JSON.stringify({ pid: process.pid, node: process.version,
          run: { analysisRunId: value.analysisRunId, status: value.status, usage: value.usage, attempts: value.attempts, failureCodes: value.failureCodes },
          oldBodySha: createHash('sha256').update(oldBody).digest('hex'), current,
          human: db.prepare('SELECT source,body FROM card_revisions WHERE id=?').get(human),
          ai: { source: branch.source, parent: branch.parent_revision_id, analysisRunId: JSON.parse(String(branch.body)).analysisRunId },
          note: db.prepare('SELECT body FROM user_notes WHERE id=?').get(note).body,
          cards: db.prepare('SELECT count(*) n FROM cards').get().n,
          runs: db.prepare('SELECT count(*) n FROM analysis_runs').get().n,
          revisions: db.prepare('SELECT count(*) n FROM card_revisions').get().n,
          integrity: db.prepare('PRAGMA integrity_check').get().integrity_check,
          foreignKeyViolations: db.prepare('PRAGMA foreign_key_check').all().length }));
      } finally { db.close(); }
    `;
      const child = spawnSync(
        process.execPath,
        [
          '--input-type=module',
          '-e',
          script,
          join(f.root, 'library.sqlite'),
          out.result.analysisRunId,
          initial.result.analysisRunId,
          first.cardId,
          out.result.sections[0].revisionId,
          human,
          f.note.id,
        ],
        { encoding: 'utf8', shell: false, timeout: 5000, maxBuffer: 65536 },
      );
      expect(child.error).toBeUndefined();
      expect(child.signal).toBeNull();
      expect(child.status).toBe(0);
      const readback = JSON.parse(child.stdout);
      expect(readback.pid).not.toBe(process.pid);
      expect(readback.node).toBe(process.version);
      expect(readback.integrity).toBe('ok');
      expect(readback.foreignKeyViolations).toBe(0);
      expect(readback.cards).toBe(7);
      expect(readback.runs).toBe(2);
      expect(readback.revisions).toBe(15);
      expect(readback.oldBodySha).toBe(oldBodySha!);
      expect(readback.current.current_revision_id).toBe(human);
      expect(readback.human).toEqual({ source: 'human', body: manualBody });
      expect(readback.ai).toEqual({
        source: 'ai',
        parent: first.revisionId,
        analysisRunId: out.result.analysisRunId,
      });
      expect(readback.note).toBe(JSON.stringify(f.note));
      expect(readback.run.status).toBe('partial');
      expect(readback.run.failureCodes).toContain('EACCES');
      expect(readback.run.usage).toMatchObject({
        usageKnown: true,
        requests: 2,
        tokens: 100,
        costUsd: 0.0001,
      });
      expect(readback.run.attempts[0].requests).toBe(
        book.records[0]!.knownUsage!.requests,
      );
      expect(readback.run.attempts).toEqual([
        {
          index: 1,
          accepted: false,
          codes: ['EACCES'],
          requests: book.records[0]!.knownUsage!.requests,
          tokens: book.records[0]!.knownUsage!.tokens,
          costUsd: book.records[0]!.knownUsage!.costUsd,
        },
      ]);
      expect(calls).toBe(1);
    },
  );
});

describe('B09 storage revalidates host-generated citation identity', () => {
  it('rejects a forged parser page even if JSON schema and source SHA are valid', async () => {
    const s = snapshotAnalysisSource(f.db, f.documentVersionId),
      m = modelStub([candidate(s)], s),
      r = await new AnalysisService(f.db, m.model).run(input()),
      forged = structuredClone(r.result);
    forged.analysisRunId = randomUUID();
    forged.sections.forEach((x: any) => (x.revisionId = randomUUID()));
    forged.sections[0].citations[0].pageIndex = 999;
    expect(() =>
      f.db.transaction((w) => w.putAnalysisResult(forged)),
    ).toThrow();
  });
});

it('B09 a cache-hit Job summary reports zero new usage and retains the old run reference', async () => {
  const s = snapshotAnalysisSource(f.db, f.documentVersionId),
    m = modelStub([candidate(s)], s),
    service = new AnalysisService(f.db, m.model),
    r = await service.run(input());
  expect(service.summary(r.result, true)).toMatchObject({
    analysisRunId: r.result.analysisRunId,
    cacheHit: true,
    modelRequests: 0,
    totalTokens: 0,
    estimatedCostUsd: 0,
  });
});

it('B09 rejects a stored citation page tampered after publication rather than locating fabricated geometry', async () => {
  const s = snapshotAnalysisSource(f.db, f.documentVersionId),
    m = modelStub([candidate(s)], s),
    service = new AnalysisService(f.db, m.model),
    r = await service.run(input()),
    bad = structuredClone(r.result);
  bad.sections[0].citations[0].pageIndex = 999;
  const { DatabaseSync } = await import('node:sqlite');
  const { join } = await import('node:path');
  const owned = new DatabaseSync(join(f.root, 'library.sqlite'));
  try {
    owned
      .prepare('UPDATE analysis_runs SET body=? WHERE id=?')
      .run(JSON.stringify(bad), bad.analysisRunId);
  } finally {
    owned.close();
  }
  expect(() => service.get(bad.analysisRunId)).toThrow();
});
