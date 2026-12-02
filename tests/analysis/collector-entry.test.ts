// Copyright (c) 2026 quallucan
import { describe, expect, it } from 'vitest';
import type { ModelReceipt } from '@pdf-of-view/contracts/ipc-types';
import { AnalysisBudget } from '../../services/host/src/analysis/budget.js';
import * as collector from '../../tools/b09-analysis-check.mjs';
import { receipt } from './fixtures.js';

describe('F03 receipt completeness before semantic repair', () => {
  for (const [name, patch] of [
    ['worker not actually exited', { workerExited: false }],
    ['non-stop response', { finishReason: 'length' }],
  ] as const)
    it(`never treats ${name} as a settled payable repair basis`, () => {
      const budget = new AnalysisBudget({ maxAttempts: 2 });
      budget.begin();
      // Deliberately malformed runtime data at the receipt trust boundary.
      expect(() =>
        budget.finish(receipt(patch as unknown as Partial<ModelReceipt>)),
      ).toThrowError('ANALYSIS_USAGE_INVALID');
      expect(budget.snapshot().usageKnown).toBe(false);
      expect(budget.canRepair()).toBe(false);
    });
});

describe('F03 production entry availability (structural, not business RED)', () => {
  it('exports the same callable attempt collector used by the production CLI', () => {
    expect(
      typeof (collector as Record<string, unknown>)
        .createAnalysisAttemptCollector,
    ).toBe('function');
  });
});
