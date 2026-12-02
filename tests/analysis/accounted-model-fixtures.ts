// Copyright (c) 2026 quallucan
// Versioned test-code adapter only: keep the pinned original fixtures.ts bytes,
// candidate bodies, schema, annotations and scientific golden corpus unchanged.
import { validateModelConfig } from '@pdf-of-view/contracts/model-security';
import type { ModelReceipt } from '@pdf-of-view/contracts/ipc-types';
import type { AnalysisModel } from '../../services/host/src/analysis/types.js';
import {
  candidate,
  modelConfig,
  receipt as legacyReceipt,
  sha,
  source,
} from './fixtures.js';
export * from './fixtures.js';
export function receipt(patch: Partial<ModelReceipt> = {}): ModelReceipt {
  return legacyReceipt({
    configSha256: sha(JSON.stringify(validateModelConfig(modelConfig))),
    ...patch,
  });
}
export const legacyDelta = 'OWNED_V1_TEXT_SENTINEL';
// Test-only v1 lifecycle: one submit, a variable number of small deltas, then stop.
export function legacyTrace(length = 4, settled = true) {
  return [
    { type: 'model-start' },
    ...Array.from({ length: length - 4 }, () => ({
      type: 'text-delta',
      text: legacyDelta,
    })),
    { type: 'tool-start', tool: 'submit_analysis' },
    { type: 'tool-end', tool: 'submit_analysis', isError: false },
    ...(settled ? [{ type: 'model-settled' }] : []),
  ].map((e, index) => ({ ...e, sequence: index + 1 }));
}
export function modelStub(outputs: unknown[], s = source()) {
  const calls: any[] = [];
  const model: AnalysisModel = {
    async analyzeCandidate(input, options) {
      calls.push({ input, options });
      const config = validateModelConfig(input.config);
      const result = {
        candidate: outputs.shift() ?? candidate(s),
        receipt: receipt({
          provider: config.provider,
          model: config.model,
          api: config.api,
          configSha256: sha(JSON.stringify(config)),
        }),
      };
      options?.onReceipt?.(result.receipt);
      return result;
    },
  };
  return { model, calls };
}
