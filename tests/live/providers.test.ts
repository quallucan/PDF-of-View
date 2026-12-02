import { afterAll, expect, it } from 'vitest';
import {
  runAuthorizedProviderCase,
  finalizeProviderRun,
} from '../../tools/b08-provider-check.mjs';
// Explicit live configuration only. No defaults, skip, discovered key, or mock.
it.each(['openai-completions', 'anthropic-messages'])(
  'authorized runtime %s performs real text and domain tool loop',
  async (api) => {
    const value = await runAuthorizedProviderCase(api);
    expect(value.status).toBe('passed');
    expect(value.receipt.settled).toBe(true);
    expect(value.receipt.toolCalls).toBeGreaterThan(0);
  },
  90000,
);
afterAll(async () => {
  await finalizeProviderRun();
});
