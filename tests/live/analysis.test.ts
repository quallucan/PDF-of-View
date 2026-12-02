import { it, expect } from 'vitest';
import { runAnalysisEvaluation } from '../../tools/b09-analysis-check.mjs';
it('B09 explicit authorized real endpoint annotated analysis evaluation (never default/offline)', async () => {
  const r = await runAnalysisEvaluation({
    authorizationPath: process.env.POV_B09_LIVE_AUTHORIZATION,
    output: process.env.POV_B09_LIVE_OUTPUT,
  });
  expect(r.report.status).toBe('passed');
  expect(r.report.cases).toHaveLength(2);
});
