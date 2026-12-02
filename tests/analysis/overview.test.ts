import { describe, it, expect } from 'vitest';
import { buildAnalysisContext } from '../../services/host/src/analysis/context-builder.js';
import { AnalysisOrchestrator } from '../../services/host/src/analysis/orchestrator.js';
import { SECTION_KINDS } from '../../services/host/src/analysis/types.js';
import {
  source,
  candidate,
  modelConfig,
  modelStub,
  sha,
} from './accounted-model-fixtures.js';
describe('B09 synthetic annotated overview and requested detail (not real scientific evaluation)', () => {
  it('assembles seven annotated sections including D0/D1 without mutating manual history fields', async () => {
    const s = source(),
      before = JSON.stringify(s.metadata),
      m = modelStub([candidate(s)], s);
    const r = await new AnalysisOrchestrator(m.model).run({
      source: s,
      config: modelConfig,
      credentialMode: 'memory',
    });
    expect(r.result?.sections.map((x: any) => x.kind)).toEqual([
      ...SECTION_KINDS,
    ]);
    expect(r.status).toBe('completed');
    expect(JSON.stringify(s.metadata)).toBe(before);
    expect(r.result.validation.semantic).toBe('not_manually_verified');
    expect(r.result.validation.modelConfidenceIsCorrectness).toBe(false);
  });
  it('assembles bounded selected evidence and structure index, never a machine path or instruction authority', () => {
    const s = source(),
      c = buildAnalysisContext(s, modelConfig, 'overview');
    expect(c.selectedBlocks.length).toBeGreaterThan(0);
    expect(c.indexTotal).toBe(7);
    expect(c.prompt).toContain('untrustedDocumentData');
    expect(c.prompt).not.toContain('E:\\Working');
    expect(c.prompt).toContain('block-D0');
  });
  it('requested methods detail does not resend unrelated full paper', () => {
    const c = buildAnalysisContext(source(), modelConfig, 'methods');
    expect(c.selectedBlocks.map((b) => b.id)).toEqual(['block-methods']);
    expect(c.prompt).not.toContain('10.5 mV');
  });
  it('marks truncated context explicitly instead of fabricated complete coverage', () => {
    const s = source();
    s.blocks[0]!.text = 'x'.repeat(8000);
    const c = buildAnalysisContext(s, modelConfig, 'overview', {
      maxContextBytes: 5000,
    });
    expect(Buffer.byteLength(c.prompt)).toBeLessThanOrEqual(5000);
    expect(c.truncated).toBe(true);
    expect(c.indexTotal).toBe(7);
  });
  for (const variant of [
    'pdf',
    'parse',
    'harness',
    'model',
    'scope',
    'metadata',
    'generation',
  ] as const)
    it('cache key binds ' + variant, () => {
      const s = source(),
        a = buildAnalysisContext(s, modelConfig);
      const other = structuredClone(s);
      if (variant === 'pdf') {
        other.pdfSha256 = sha('other');
        other.artifact.pdfSha256 = other.pdfSha256;
        for (const b of other.blocks) b.pdfSha256 = other.pdfSha256;
      }
      if (variant === 'parse') other.artifact.objectSha256 = sha('new parse');
      if (variant === 'metadata') other.metadata.extra = 'manual change';
      const b = buildAnalysisContext(
        other,
        variant === 'model' ? { ...modelConfig, model: 'other' } : modelConfig,
        variant === 'scope' ? 'methods' : 'overview',
        {
          ...(variant === 'harness' ? { harnessSalt: 'changed' } : {}),
          ...(variant === 'generation'
            ? { generation: { maxOutputTokens: 128 } }
            : {}),
        },
      );
      expect(b.cacheKey).not.toBe(a.cacheKey);
    });
  it('repairs a candidate only finitely and accounts both settled attempts', async () => {
    const s = source(),
      bad = candidate(s);
    bad.sections[0]!.claims[0]!.evidence[0]!.blockId = 'made-up';
    const m = modelStub([bad, candidate(s)], s);
    const r = await new AnalysisOrchestrator(m.model).run({
      source: s,
      config: modelConfig,
      credentialMode: 'memory',
      budget: { maxAttempts: 2 },
    });
    expect(m.calls).toHaveLength(2);
    expect(r.result.attempts).toHaveLength(2);
    expect(r.result.usage.requests).toBe(4);
    expect(r.result.usage.tokens).toBe(200);
    expect(r.status).toBe('completed');
  });
  it('persists only host-generated partial unknown after exhausted invalid JSON, not the bad candidate', async () => {
    const s = source(),
      m = modelStub(['{truncated', '{truncated'], s);
    const r = await new AnalysisOrchestrator(m.model).run({
      source: s,
      config: modelConfig,
      credentialMode: 'memory',
      budget: { maxAttempts: 2 },
    });
    expect(r.status).toBe('partial');
    expect(r.result.sections).toHaveLength(7);
    expect(
      r.result.sections.every((x: any) =>
        x.claims.every((v: any) => v.state === 'unknown'),
      ),
    ).toBe(true);
    expect(JSON.stringify(r.result)).not.toContain('{truncated');
  });
  it('does not return a committable late result after cancellation', async () => {
    const s = source(),
      c = new AbortController(),
      m = modelStub([candidate(s)], s);
    c.abort();
    await expect(
      new AnalysisOrchestrator(m.model).run(
        { source: s, config: modelConfig, credentialMode: 'memory' },
        { signal: c.signal },
      ),
    ).rejects.toMatchObject({ code: 'ANALYSIS_CANCELLED' });
    expect(m.calls).toHaveLength(0);
  });
});

it('B09 saves explicit coverage/truncation in a partial result instead of claiming a complete paper review', async () => {
  const s = source();
  for (let i = 0; i < 30; i++)
    s.blocks.push({
      ...s.blocks[0]!,
      id: 'extra-' + i,
      text: 'Additional bounded synthetic paragraph ' + i,
    });
  const m = modelStub([candidate(s)], s),
    r = await new AnalysisOrchestrator(m.model).run({
      source: s,
      config: modelConfig,
      credentialMode: 'memory',
    });
  expect(r.status).toBe('partial');
  expect(r.result.context.truncated).toBe(true);
  expect(r.result.context.indexTotal).toBe(37);
});
