import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
const source = readFileSync(
  new URL('../../services/agent-worker/src/pi-adapter.ts', import.meta.url),
  'utf8',
);
describe('B09 pinned SDK startup load-path contract, no runtime prewarming', () => {
  it('uses the same published1.4 prebuilt SDK API image without source-module fanout', () => {
    expect(source).toContain('./bundle/index.js');
    expect(source).not.toContain(
      "await import('@earendil-works/pi-coding-agent')",
    );
  });
  it('pins and checks the SDK distribution version rather than silently falling back', () => {
    expect(source).toContain('sdk.VERSION !== SDK_VERSION');
    expect(source).toContain('MODEL_SDK_VERSION_MISMATCH');
  });
});
