import { describe, it, expect } from 'vitest';
import { AnalysisBudget } from '../../services/host/src/analysis/budget.js';
import { receipt } from './fixtures.js';
describe('B09 cumulative budget and finite repair limits', () => {
  it('counts paid work from rejected candidates before a repair', () => {
    const b = new AnalysisBudget({ maxAttempts: 2 });
    b.begin();
    b.finish(receipt());
    b.begin();
    b.finish(receipt());
    expect(b.snapshot()).toMatchObject({
      attempts: 2,
      requests: 4,
      tokens: 200,
      costUsd: 0.0002,
    });
    expect(b.canRepair()).toBe(false);
  });
  it('never starts another attempt when request allowance is exhausted', () => {
    const b = new AnalysisBudget({ maxRequests: 2 });
    b.begin();
    b.finish(receipt());
    expect(b.canRepair()).toBe(false);
    expect(() => b.begin()).toThrow();
  });
  it('grants only the remaining token budget', () => {
    const b = new AnalysisBudget({ maxTotalTokens: 150 });
    b.begin();
    b.finish(receipt());
    expect(b.begin().maxTotalTokens).toBe(50);
  });
  it('does not invent known prices when usage/cost is unknown', () => {
    const b = new AnalysisBudget();
    b.begin();
    b.finish(
      receipt({ usage: null, estimatedCostUsd: null, priceSource: 'unknown' }),
    );
    expect(b.snapshot().costUsd).toBeNull();
    expect(b.canRepair()).toBe(false);
  });
  it('conservatively accounts a failed attempt with no trustworthy receipt, no blind replay', () => {
    const b = new AnalysisBudget({ maxRequests: 4, maxTotalTokens: 1000 });
    b.begin();
    b.fail();
    expect(b.snapshot().requests).toBe(4);
    expect(b.snapshot().tokens).toBe(1000);
    expect(b.canRepair()).toBe(false);
  });
  it('never exceeds aggregate cost allowance over schema repairs', () => {
    const b = new AnalysisBudget({ maxCostUsd: 0.0001 });
    b.begin();
    b.finish(receipt());
    expect(b.canRepair()).toBe(false);
  });
  it('rejects starting with an already-cancelled scope', () => {
    const c = new AbortController();
    c.abort();
    expect(() => new AnalysisBudget({}, c.signal).begin()).toThrow();
  });
  it('checks synchronous absolute time before dispatch and after settlement, not just a timer', () => {
    let now = 100;
    const b = new AnalysisBudget({ timeoutMs: 10 }, undefined, () => now);
    b.begin();
    now = 111;
    expect(() => b.finish(receipt())).toThrow();
    expect(() => b.begin()).toThrow();
  });
  for (const config of [
    { maxAttempts: 0 },
    { maxAttempts: 10 },
    { maxRequests: 0 },
    { maxTotalTokens: -1 },
    { maxOutputTokens: 8193 },
    { timeoutMs: 0 },
    { maxCostUsd: -1 },
  ])
    it('rejects invalid budget ' + JSON.stringify(config), () =>
      expect(() => new AnalysisBudget(config)).toThrow(),
    );
});
