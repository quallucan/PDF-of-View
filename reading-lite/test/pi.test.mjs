// Copyright (c) 2026 quallucan · MIT
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateOnce } from '../app/pi-once.mjs';
import { fixedResponse, quote } from '../app/fixed-provider.mjs';
const request = {
  system: '只读本篇',
  messages: [
    {
      role: 'user',
      timestamp: 1,
      content: JSON.stringify({
        action: 'card',
        blocks: [{ block: 'b8', text: quote }],
      }),
    },
  ],
};
test('真实 Pi 消息转换和 SSE 读回，wire 零工具、单次调用、无套接字', async () => {
  const seen = [];
  const result = await generateOnce(request, (body) => {
    seen.push(body);
    return fixedResponse(body);
  });
  assert.equal(seen.length, 1);
  assert.equal(seen[0].messages[0].content, request.system);
  assert.equal(seen[0].tool_choice, 'none');
  assert.equal(seen[0].tools, undefined);
  assert.equal(result.requests, 1);
  assert.equal(result.tools, 0);
  assert.equal(JSON.parse(result.text).evidence[0].block, 'b8');
});
const sse = (body) =>
  new Response(body, { headers: { 'content-type': 'text/event-stream' } });
const stopFrame =
  'data: ' +
  JSON.stringify({
    choices: [{ index: 0, delta: { content: 'test' }, finish_reason: 'stop' }],
  }) +
  '\n\n';
for (const [label, response] of [
  ['503', () => new Response('fixture unavailable', { status: 503 })],
  ['重定向', () => Response.redirect('https://fixture.invalid/other', 307)],
  ['有 finish 但没有终止帧', () => sse(stopFrame)],
  [
    '终止帧之后仍有错误',
    () => sse(stopFrame + 'data: [DONE]\n\ndata: {"error":{}}\n\n'),
  ],
  [
    '累计超响应限制',
    () => sse(':' + 'a'.repeat(49152) + '\n' + stopFrame + 'data: [DONE]\n\n'),
  ],
  ['截断在终止帧内', () => sse(stopFrame + 'data: [DONE]')],
  [
    '截断',
    () =>
      new Response('data: [DONE]\n\n', {
        headers: { 'content-type': 'text/event-stream' },
      }),
  ],
  [
    '工具调用',
    () =>
      new Response(
        'data: ' +
          JSON.stringify({
            choices: [
              {
                index: 0,
                delta: {
                  tool_calls: [
                    {
                      index: 0,
                      id: 't',
                      type: 'function',
                      function: { name: 'not_available', arguments: '{}' },
                    },
                  ],
                },
                finish_reason: 'tool_calls',
              },
            ],
          }) +
          '\n\ndata: [DONE]\n\n',
        { headers: { 'content-type': 'text/event-stream' } },
      ),
  ],
])
  test(label + ' 不执行工具也不重发', async () => {
    let calls = 0;
    await assert.rejects(
      generateOnce(request, () => {
        calls++;
        return response();
      }),
    );
    assert.equal(calls, 1);
  });

test('终止后先消费尾部，再将完整 SSE 交给 Pi；UTF-8 与帧可跨分片', async () => {
  const data = Buffer.from(
    stopFrame.replace('test', '测试') +
      'data: {"choices":[],"usage":{"prompt_tokens":1,"completion_tokens":1,"total_tokens":2}}\n\ndata: [DONE]\n\n',
  );
  const r = await generateOnce(request, () =>
    sse(
      new ReadableStream({
        start(c) {
          for (const byte of data) c.enqueue(Uint8Array.of(byte));
          c.close();
        },
      }),
    ),
  );
  assert.equal(r.text, '测试');
});

test('工具消息和带未验证 URL 的供应商配置在交换前拒绝', async () => {
  let calls = 0;
  const exchange = () => {
    calls++;
    return sse(stopFrame + 'data: [DONE]\n\n');
  };
  await assert.rejects(
    generateOnce(
      {
        ...request,
        messages: [{ ...request.messages[0], role: 'toolResult' }],
      },
      exchange,
    ),
    /PI_REQUEST_INVALID/,
  );
  await assert.rejects(
    generateOnce(request, exchange, {
      route: {
        kind: 'provider',
        provider: 'openai',
        model: 'gpt-4.1-mini',
        baseUrl: 'https://fixture.invalid',
      },
    }),
    /PI_PROVIDER_CONFIG/,
  );
  assert.equal(calls, 0);
});
