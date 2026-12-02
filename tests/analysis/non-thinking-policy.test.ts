import { describe, it, expect, afterEach, vi } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import * as adapter from '../../services/agent-worker/src/pi-adapter.js';
const cfg = (
  baseUrl = 'https://api.deepseek.com',
  model = 'deepseek-flash',
  api = 'openai-completions',
) => ({ provider: 'user-owned-opaque-id', model, api, baseUrl });
// Fallback deliberately leaves the old payload unchanged, so the missing policy
// has a business assertion RED rather than an import/setup failure.
const apply = (config: any, payload: any) =>
  (adapter as any).applyNonThinkingPolicy?.(config, payload) ?? payload;
describe('B09 explicit off policy for documented DeepSeek API, no limit increase', () => {
  it.each([
    'https://api.deepseek.com',
    'https://api.deepseek.com/v1',
    'https://api.deepseek.com/v1/',
  ])(
    'sends explicit disabled for canonical %s independent of provider-id',
    (url) => {
      const payload = {
        model: 'deepseek-flash',
        stream: true,
        max_tokens: 2048,
        messages: [],
      };
      const next = apply(cfg(url), payload);
      expect(next.thinking).toEqual({ type: 'disabled' });
      expect(payload).not.toHaveProperty('thinking');
      expect(next.max_tokens).toBe(2048);
      expect(next.stream).toBe(true);
      expect(next.messages).toEqual([]);
    },
  );
  it('overrides implicit enabled thinking when the audited session policy is off', () => {
    expect(
      apply(cfg(), { thinking: { type: 'enabled' }, max_tokens: 2048 })
        .thinking,
    ).toEqual({ type: 'disabled' });
  });
  it('also enforces off for the documented DeepSeek Pro alias, without changing selected model', () => {
    const p = apply(cfg('https://api.deepseek.com', 'deepseek-pro'), {
      model: 'deepseek-pro',
      max_tokens: 32,
    });
    expect(p.thinking).toEqual({ type: 'disabled' });
    expect(p.model).toBe('deepseek-pro');
  });
  it.each([
    cfg('https://api.deepseek.com.evil.invalid'),
    cfg('https://not-deepseek.invalid'),
    cfg('http://api.deepseek.com'),
    cfg('https://api.deepseek.com:444'),
    cfg('https://api.deepseek.com/unreviewed-prefix'),
    cfg('https://api.deepseek.com', 'other-model'),
    cfg(
      'https://api.deepseek.com/anthropic',
      'deepseek-flash',
      'anthropic-messages',
    ),
  ])(
    'does not send vendor-specific parameters to an unreviewed endpoint/model/API %j',
    (config) => {
      const payload = { model: config.model, max_tokens: 16 };
      expect(apply(config, payload)).toBe(payload);
      expect(payload).not.toHaveProperty('thinking');
    },
  );
});
afterEach(() => vi.restoreAllMocks());
it('actual pinned SDK honors off at request serialization; mock default-thinking stream exceeds the approved2MiB otherwise (no real provider)', async () => {
  const cwd = mkdtempSync(join(tmpdir(), 'pov-off-policy ')),
    key = 'pov-owned-off-policy-key',
    seen: any[] = [];
  let calls = 0;
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (resource, init) => {
    const req = new Request(resource, init),
      body = JSON.parse(await req.clone().text());
    calls++;
    seen.push({
      thinking: body.thinking,
      max_tokens: body.max_tokens,
      max_completion_tokens: body.max_completion_tokens,
      bodySecretFree: !JSON.stringify(body).includes(key),
    });
    const base = {
        id: 'off-policy-fixture',
        object: 'chat.completion.chunk',
        created: 1,
        model: body.model,
      },
      frames: any[] = [];
    const add = (value: any) =>
      frames.push(
        'data: ' +
          JSON.stringify({
            ...base,
            ...(body.thinking?.type !== 'disabled'
              ? { transportPadding: 'x'.repeat(512) }
              : {}),
            ...value,
          }) +
          '\n\n',
      );
    if (body.thinking?.type !== 'disabled') {
      add({
        choices: [
          {
            index: 0,
            delta: { role: 'assistant', reasoning_content: 'r' },
            finish_reason: null,
          },
        ],
      });
      for (let i = 0; i < 4000; i++)
        add({
          choices: [
            {
              index: 0,
              delta: { reasoning_content: 'r' },
              finish_reason: null,
            },
          ],
        });
    } else
      add({
        choices: [
          {
            index: 0,
            delta: { role: 'assistant', content: 'connected' },
            finish_reason: null,
          },
        ],
      });
    add({ choices: [{ index: 0, delta: {}, finish_reason: 'stop' }] });
    add({
      choices: [],
      usage: { prompt_tokens: 32, completion_tokens: 8, total_tokens: 40 },
    });
    frames.push('data: [DONE]\n\n');
    return new Response(frames.join(''), {
      status: 200,
      headers: { 'content-type': 'text/event-stream' },
    });
  });
  try {
    let receipt: any, error: any;
    try {
      receipt = await adapter.runModelSession(
        {
          config: cfg() as any,
          apiKey: key,
          limits: {
            maxRequests: 1,
            maxOutputTokens: 2048,
            maxTotalTokens: 65536,
            timeoutMs: 10000,
          },
        },
        { cwd },
      );
    } catch (e) {
      error = e;
    }
    expect(error?.code).toBeUndefined();
    expect(receipt?.status).toBe('completed');
    expect(calls).toBe(1);
    expect(seen[0]?.thinking).toEqual({ type: 'disabled' });
    expect(seen[0]?.max_tokens ?? seen[0]?.max_completion_tokens).toBe(2048);
    expect(seen[0]?.bodySecretFree).toBe(true);
    expect(receipt?.usage?.output).toBe(8);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
