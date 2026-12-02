import { createServer, type ServerResponse } from 'node:http';
import { listenForFetch } from './fetch-server.js';
import type { ModelApi } from '@pdf-of-view/contracts/ipc-types';
export async function providerFixture(
  api: ModelApi,
  secret: string,
  options: {
    mode?:
      | 'text'
      | 'tool'
      | 'auth'
      | 'rate'
      | 'length'
      | 'malformed'
      | 'wait'
      | 'echo'
      | 'redirect';
    toolName?: string;
    toolArgs?: unknown;
    redirectTo?: string;
  } = {},
) {
  const requests: {
    path: string;
    authMatched: boolean;
    bodySecretFree: boolean;
    tools: string[];
    toolResult: boolean;
    model: string;
  }[] = [];
  const event = (r: ServerResponse, type: string, value: unknown) =>
    r.write(
      (api === 'anthropic-messages' ? 'event: ' + type + '\n' : '') +
        'data: ' +
        JSON.stringify(value) +
        '\n\n',
    );
  const server = createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    let length = 0;
    for await (const chunk of req) {
      length += chunk.length;
      if (length > 1024 * 1024) {
        res.writeHead(413);
        res.end();
        return;
      }
      chunks.push(chunk);
    }
    let body: any;
    try {
      body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
      res.writeHead(400);
      res.end();
      return;
    }
    const toolResult =
        JSON.stringify(body.messages ?? []).includes('tool_result') ||
        (body.messages ?? []).some((x: any) => x.role === 'tool'),
      mode = options.mode ?? 'text';
    requests.push({
      path: req.url ?? '',
      authMatched:
        req.headers.authorization === 'Bearer ' + secret ||
        req.headers['x-api-key'] === secret,
      bodySecretFree: !JSON.stringify(body).includes(secret),
      tools: (body.tools ?? []).map((x: any) => x.name ?? x.function?.name),
      toolResult,
      model: body.model,
    });
    if (mode === 'wait') return;
    if (mode === 'redirect') {
      res.writeHead(307, {
        Location: options.redirectTo ?? 'http://127.0.0.1:1/outside',
      });
      res.end();
      return;
    }
    if (mode === 'auth' || mode === 'rate') {
      res.writeHead(mode === 'auth' ? 401 : 429, {
        'content-type': 'application/json',
        'retry-after': '5',
      });
      res.end(
        JSON.stringify({
          error: {
            type: mode === 'auth' ? 'authentication_error' : 'rate_limit_error',
            message: secret,
          },
        }),
      );
      return;
    }
    res.writeHead(200, {
      'content-type': 'text/event-stream',
      'cache-control': 'no-cache',
      connection: 'close',
    });
    if (mode === 'malformed') {
      res.end('data: {"truncated":\n\n');
      return;
    }
    const useTool = mode === 'tool' && !toolResult,
      name = options.toolName ?? 'get_paper_metadata',
      args = options.toolArgs ?? { paperId: 'paper-owned' },
      text =
        mode === 'echo' ? 'prefix ' + secret + ' suffix' : 'connected 科研',
      parts =
        mode === 'echo'
          ? ['prefix ' + secret.slice(0, 8), secret.slice(8) + ' suffix']
          : [text],
      stop = mode === 'length' ? 'length' : 'stop';
    if (api === 'openai-completions') {
      const base = {
        id: 'chat-fixture',
        object: 'chat.completion.chunk',
        created: 1,
        model: body.model,
      };
      if (useTool)
        event(res, '', {
          ...base,
          choices: [
            {
              index: 0,
              delta: {
                role: 'assistant',
                tool_calls: [
                  {
                    index: 0,
                    id: 'call-fixture',
                    type: 'function',
                    function: { name, arguments: JSON.stringify(args) },
                  },
                ],
              },
              finish_reason: null,
            },
          ],
        });
      else
        for (const part of parts)
          event(res, '', {
            ...base,
            choices: [
              { index: 0, delta: { content: part }, finish_reason: null },
            ],
          });
      event(res, '', {
        ...base,
        choices: [
          { index: 0, delta: {}, finish_reason: useTool ? 'tool_calls' : stop },
        ],
      });
      event(res, '', {
        ...base,
        choices: [],
        usage: { prompt_tokens: 11, completion_tokens: 7, total_tokens: 18 },
      });
      res.write('data: [DONE]\n\n');
    } else {
      event(res, 'message_start', {
        type: 'message_start',
        message: {
          id: 'msg-fixture',
          type: 'message',
          role: 'assistant',
          model: body.model,
          content: [],
          stop_reason: null,
          stop_sequence: null,
          usage: { input_tokens: 11, output_tokens: 0 },
        },
      });
      event(res, 'content_block_start', {
        type: 'content_block_start',
        index: 0,
        content_block: useTool
          ? { type: 'tool_use', id: 'call-fixture', name, input: {} }
          : { type: 'text', text: '' },
      });
      if (useTool)
        event(res, 'content_block_delta', {
          type: 'content_block_delta',
          index: 0,
          delta: {
            type: 'input_json_delta',
            partial_json: JSON.stringify(args),
          },
        });
      else
        for (const part of parts)
          event(res, 'content_block_delta', {
            type: 'content_block_delta',
            index: 0,
            delta: { type: 'text_delta', text: part },
          });
      event(res, 'content_block_stop', {
        type: 'content_block_stop',
        index: 0,
      });
      event(res, 'message_delta', {
        type: 'message_delta',
        delta: {
          stop_reason: useTool
            ? 'tool_use'
            : stop === 'length'
              ? 'max_tokens'
              : 'end_turn',
          stop_sequence: null,
        },
        usage: { output_tokens: 7 },
      });
      event(res, 'message_stop', { type: 'message_stop' });
    }
    res.end();
  });
  const address = await listenForFetch(server);
  return {
    baseUrl:
      'http://127.0.0.1:' +
      address.port +
      (api === 'openai-completions' ? '/v1' : ''),
    requests,
    close: async () => {
      server.closeAllConnections();
      await new Promise<void>((r) => server.close(() => r()));
    },
  };
}
