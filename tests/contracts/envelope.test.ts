import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import {
  handleEnvelope,
  validateEnvelope,
} from '../../services/host/src/main.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const command = (requestId = 'req-test') => ({
  protocolVersion: '1',
  requestId,
  type: 'command',
  method: 'hello',
  payload: {},
});

function cli(input: string | Buffer) {
  const child = spawnSync(
    process.execPath,
    [join(root, 'services/host/dist/main.js')],
    {
      cwd: root,
      input,
      encoding: 'utf8',
      timeout: 5000,
      maxBuffer: 2 * 1024 * 1024,
      shell: false,
    },
  );
  expect(child.error).toBeUndefined();
  expect(child.status).toBe(0);
  const lines = child.stdout.trim() ? child.stdout.trim().split(/\r?\n/) : [];
  return {
    replies: lines.map((line) => JSON.parse(line)),
    stdout: child.stdout,
    stderr: child.stderr,
  };
}

describe('protocol 1 envelope and hello', () => {
  it('accepts an explicit versioned hello command', () => {
    expect(validateEnvelope(command())).toBe(true);
  });
  it.each([
    [
      'missing request correlation',
      { protocolVersion: '1', type: 'command', method: 'hello', payload: {} },
    ],
    ['unsupported version', { ...command(), protocolVersion: '2' }],
    ['numeric version', { ...command(), protocolVersion: 1 }],
    ['unknown method', { ...command(), method: 'analysis.start' }],
    ['arbitrary payload', { ...command(), payload: { path: '../outside' } }],
    ['extra envelope field', { ...command(), arbitrary: true }],
    ['overlong request ID', { ...command(), requestId: 'x'.repeat(129) }],
    [
      'missing type',
      {
        protocolVersion: '1',
        requestId: 'req-test',
        method: 'hello',
        payload: {},
      },
    ],
    ['array instead of object', []],
    ['null instead of object', null],
  ])('rejects %s', (_label, input) => {
    expect(validateEnvelope(input)).toBe(false);
  });
  it('returns a correlated, schema-valid result with only implemented capabilities', () => {
    const result = handleEnvelope(command('req-hello'));
    expect(result).toEqual({
      protocolVersion: '1',
      requestId: 'req-hello',
      type: 'result',
      method: 'hello',
      payload: {
        appName: 'PDF of View',
        hostVersion: '0.1.0',
        capabilities: ['hello'],
      },
    });
    expect(validateEnvelope(result)).toBe(true);
  });
  it('reports version mismatch explicitly, without accepting a new protocol', () => {
    expect(
      handleEnvelope({ ...command(), protocolVersion: '9' }),
    ).toMatchObject({
      protocolVersion: '1',
      requestId: 'req-test',
      type: 'error',
      error: { code: 'UNSUPPORTED_PROTOCOL_VERSION' },
    });
  });
  it('does not echo rejected content or turn result envelopes into commands', () => {
    const result = handleEnvelope({
      ...command(),
      payload: { value: 'SENSITIVE_SENTINEL_DO_NOT_ECHO' },
    });
    expect(result).toMatchObject({
      type: 'error',
      error: { code: 'INVALID_ENVELOPE' },
    });
    expect(JSON.stringify(result)).not.toContain('SENSITIVE_SENTINEL');
    const response = handleEnvelope(command());
    expect(handleEnvelope(response)).toMatchObject({
      type: 'error',
      error: { code: 'INVALID_ENVELOPE' },
    });
  });
});

describe('built host real JSONL stdin/stdout', () => {
  it('starts the real built host, correlates multiple requests, and keeps stdout protocol-only', () => {
    const { replies, stderr } = cli(
      JSON.stringify(command('req-1')) +
        '\r\n' +
        JSON.stringify(command('req-2')) +
        '\n',
    );
    expect(replies).toHaveLength(2);
    expect(replies.map((r) => r.requestId)).toEqual(['req-1', 'req-2']);
    expect(
      replies.every((r) => r.type === 'result' && validateEnvelope(r)),
    ).toBe(true);
    expect(stderr).toBe('');
  });
  it('recovers from malformed JSON without losing the next request', () => {
    const { replies } = cli(
      '{not json}\n' + JSON.stringify(command('after-error')) + '\n',
    );
    expect(replies).toHaveLength(2);
    expect(replies[0]).toMatchObject({
      requestId: null,
      type: 'error',
      error: { code: 'INVALID_JSON' },
    });
    expect(replies[1]).toMatchObject({
      requestId: 'after-error',
      type: 'result',
    });
  });
  it('bounds an oversized line and can still process the next line', () => {
    const { replies } = cli(
      'x'.repeat(65537) + '\n' + JSON.stringify(command('after-large')) + '\n',
    );
    expect(replies).toHaveLength(2);
    expect(replies[0]).toMatchObject({
      type: 'error',
      error: { code: 'LINE_TOO_LARGE' },
    });
    expect(replies[1]).toMatchObject({
      requestId: 'after-large',
      type: 'result',
    });
  });
  it('rejects invalid UTF-8 rather than silently replacing bytes', () => {
    const input = Buffer.concat([
      Buffer.from('{"x":"'),
      Buffer.from([0xc3, 0x28]),
      Buffer.from('"}\n'),
    ]);
    expect(cli(input).replies[0]).toMatchObject({
      type: 'error',
      error: { code: 'INVALID_JSON' },
    });
  });
  it('ignores blank lines and accepts the final complete JSON frame at EOF', () => {
    const { replies } = cli('\n  \r\n' + JSON.stringify(command('last-frame')));
    expect(replies).toHaveLength(1);
    expect(replies[0]).toMatchObject({
      requestId: 'last-frame',
      type: 'result',
    });
  });
});
