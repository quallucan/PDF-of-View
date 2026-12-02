// Copyright (c) 2026 quallucan
import { describe, expect, it, vi } from 'vitest';
import { validateAnalysisCandidate } from '../../services/host/src/analysis/validator.js';
import { buildAnalysisContext } from '../../services/host/src/analysis/context-builder.js';
import { AnalysisOrchestrator } from '../../services/host/src/analysis/orchestrator.js';
import {
  candidate,
  source,
  modelConfig,
  receipt,
  sha,
} from './accounted-model-fixtures.js';

function raw(s = source()) {
  const c: any = candidate(s);
  c.schemaVersion = 2;
  for (const section of c.sections)
    for (const claim of section.claims)
      for (const n of claim.numbers) delete n.normalizedValue;
  c.classification = [
    {
      dimension: 'articleForm',
      rawValue: 'Letter',
      evidenceBlockIds: [s.blocks[0]!.id],
      missingEvidenceReason: null,
    },
  ];
  return c;
}
const check = (c: any, s = source()) =>
  (validateAnalysisCandidate as any)(c, buildAnalysisContext(s, modelConfig), {
    contractVersion: 2,
    attemptId: 'attempt-owned',
  });
const model = (c: any) => ({
  analyzeCandidate: vi.fn(async () => ({ candidate: c, receipt: receipt() })),
});
const run = (c: any) =>
  new AnalysisOrchestrator(model(c)).run({
    source: source(),
    config: modelConfig,
    credentialMode: 'memory',
    budget: { maxAttempts: 1 },
    contractVersion: 2,
  } as any);

describe('F04 actual Host raw-v2 validation and fixed-slot projection (synthetic model, no SDK)', () => {
  it('keeps a valid classification and independent claims when one numeric tuple is rejected', async () => {
    const c = raw();
    c.sections[6].claims[0].numbers[0].condition =
      'PRIVATE_UNSUPPORTED_CONDITION';
    const r = await run(c);
    expect(r.result.classification.articleForm.values).toContain('letter');
    expect(r.result.schemaVersion).toBe(2);
    expect(r.result.validationReport.rejectedItems).toEqual(['s6.c0']);
    expect(r.result.validationReport.acceptedItems).toContain('l0');
    expect(r.result.sections[6].claims[0]).toMatchObject({
      state: 'unknown',
      text: null,
      numbers: [],
      provenance: {
        kind: 'host_placeholder',
        originalSlot: 's6.c0',
        reason: 'rejected',
      },
    });
    expect(JSON.stringify(r.result)).not.toContain(
      'PRIVATE_UNSUPPORTED_CONDITION',
    );
    expect(r.result.status).toBe('partial');
  });
  it('derives canonical values without letting the model choose them', () => {
    const v = check(raw());
    expect(v.report?.outcome).toBe('accepted');
    expect(
      v.normalizedCandidate.sections[6].claims[0].numbers[0],
    ).toMatchObject({ rawText: '10.5', normalizedValue: 10.5 });
    expect(v.normalizedCandidate.classification[0]).toMatchObject({
      rawValue: 'Letter',
      normalizedValue: 'letter',
      normalizationReason: 'canonical',
    });
    expect(v.report.issues).toEqual([]);
    expect(v.report.layout.sections).toHaveLength(7);
  });
  it('does not compact a head rejection or merge duplicate label provenance', async () => {
    const c = raw();
    c.sections[0].claims.push(structuredClone(c.sections[0].claims[0]));
    c.sections[0].claims[0].state = 'bogus';
    c.classification.push(structuredClone(c.classification[0]));
    const r = await run(c);
    expect(r.result.sections[0].claims).toHaveLength(2);
    expect(
      r.result.sections[0].claims.map((x: any) => x.provenance.originalSlot),
    ).toEqual(['s0.c0', 's0.c1']);
    expect(
      r.result.classification.articleForm.candidates.map(
        (x: any) => x.provenance.originalSlot,
      ),
    ).toEqual(['l0', 'l1']);
    expect(r.result.classification.articleForm.values).toEqual(['letter']);
  });
  it.each(['documentVersionId', 'parseArtifactId', 'pdfSha256'])(
    'treats %s drift as global fatal with no accepted items',
    (field) => {
      const c = raw();
      c[field] = field === 'pdfSha256' ? sha('wrong') : 'other';
      const v = check(c);
      expect(v.report?.outcome).toBe('fatal');
      expect(v.report.acceptedItems).toEqual([]);
      expect(v.report.issues[0].ruleId).toBe('G02');
    },
  );
  it('treats an unowned evidence block as fatal, not a repairable local quote error', () => {
    const c = raw();
    c.sections[0].claims[0].evidence[0].blockId = 'foreign-block';
    expect(check(c).report?.outcome).toBe('fatal');
    expect(check(c).report?.issues[0].ruleId).toBe('G02');
  });
  it.each(['reported', 'not_reported', 'unknown'])(
    'keeps the original state semantics for %s',
    (state) => {
      const c = raw();
      const claim = c.sections[0].claims[0];
      claim.state = state;
      if (state === 'unknown') {
        claim.text = null;
        claim.numbers = [];
        claim.evidence = [];
        claim.missingEvidenceReason = 'not established';
      }
      const v = check(c);
      expect(v.report?.outcome).toBe(
        state === 'not_reported' ? 'partial' : 'accepted',
      );
      expect(v.report.rejectedItems.includes('s0.c0')).toBe(
        state === 'not_reported',
      );
    },
  );
  it('reports a bounded local path with no raw candidate/error text', () => {
    const c = raw();
    c.sections[6].claims[0].numbers[0].unit = 'PRIVATE_BAD_UNIT';
    const v = check(c);
    expect(v.report?.issues).toContainEqual({
      ruleId: 'N03',
      stage: 'number',
      path: {
        area: 'claim',
        sectionIndex: 6,
        claimIndex: 0,
        numberIndex: 0,
        labelIndex: null,
        field: 'unit',
      },
      severity: 'rejection',
      repairability: 'domain',
    });
    expect(JSON.stringify(v.report)).not.toContain('PRIVATE_BAD_UNIT');
    expect(v.report.candidateDigest).toMatch(/^[a-f0-9]{64}$/);
  });
  it('does not splice two quotes supporting different tuple fragments', () => {
    const s = source(),
      c = raw(s),
      claim = c.sections[6].claims[0];
    s.blocks[6]!.text = 'D1. 10.5 mV. Different 10.5 after 2 h.';
    claim.evidence = [
      { blockId: s.blocks[6]!.id, quote: '10.5 mV.' },
      { blockId: s.blocks[6]!.id, quote: '10.5 after 2 h.' },
    ];
    const v = check(c, s);
    expect(v.report?.issues.some((x: any) => x.ruleId === 'N05')).toBe(true);
  });
  it.each([
    '1e309',
    '1e-400',
    '9007199254740993',
    '0.10000000000000001',
    '1,000',
    '1-2',
    '1.2 ± 0.1',
  ])('retains %s raw and conservatively derives null', (text) => {
    const s = source(),
      c = raw(s),
      claim = c.sections[6].claims[0],
      n = claim.numbers[0];
    s.blocks[6]!.text = `D1. ${text} mV after 2 h.`;
    claim.evidence[0].quote = s.blocks[6]!.text;
    n.rawText = text;
    const v = check(c, s);
    expect(
      v.normalizedCandidate?.sections[6].claims[0].numbers[0].normalizedValue,
    ).toBeNull();
  });
  it('never invokes getters or proxy traps before rejection', () => {
    const get = vi.fn(() => {
        throw Error('PRIVATE_GETTER');
      }),
      c = raw();
    Object.defineProperty(c, 'sections', { enumerable: true, get });
    expect(check(c).report?.outcome).toBe('fatal');
    expect(get).not.toHaveBeenCalled();
    const trap = vi.fn(() => {
      throw Error('PRIVATE_PROXY');
    });
    expect(check(new Proxy({}, { getPrototypeOf: trap })).report?.outcome).toBe(
      'fatal',
    );
    expect(trap).not.toHaveBeenCalled();
  });
  it('applies the 24576-byte limit to the entire submit wrapper, not only candidate JSON', () => {
    const c = raw();
    while (c.sections[0].claims.length < 8)
      c.sections[0].claims.push(structuredClone(c.sections[0].claims[0]));
    for (const s of c.sections)
      for (const claim of s.claims) {
        const remaining = 24570 - Buffer.byteLength(JSON.stringify(c));
        if (remaining <= 0) break;
        claim.text += 'x'.repeat(Math.min(2048 - claim.text.length, remaining));
      }
    expect(Buffer.byteLength(JSON.stringify(c))).toBe(24570);
    const v = check(c);
    expect(v.report?.outcome).toBe('fatal');
    expect(v.report?.issues[0].ruleId).toBe('G04');
  });
  it('rejects a returned receipt different from the already-settled notification without erasing known consumption', async () => {
    const observations: any[] = [],
      original = receipt(),
      c = raw();
    const m = {
      analyzeCandidate: vi.fn(async (_i: any, o: any) => {
        o.onReceipt(original);
        return { candidate: c, receipt: receipt({ modelRequests: 1 }) };
      }),
    };
    await expect(
      new AnalysisOrchestrator(m).run(
        {
          source: source(),
          config: modelConfig,
          credentialMode: 'memory',
          contractVersion: 2,
        },
        { onAttemptAccounting: (v) => observations.push(v) },
      ),
    ).rejects.toBeDefined();
    expect(observations.at(-1).totals.complete.requests).toBe(2);
    expect(m.analyzeCandidate).toHaveBeenCalledTimes(1);
  });
  it('rejects a model-supplied derived value rather than dropping it', () => {
    const c = raw();
    c.classification[0].normalizedValue = 'letter';
    expect(check(c).report?.outcome).toBe('fatal');
    expect(check(c).report?.issues[0].ruleId).toBe('G01');
  });
});
