import { describe, it, expect } from 'vitest';
import { PassThrough, Writable } from 'node:stream';
import { setImmediate as tick } from 'node:timers/promises';
import { serve, MAX_LINE_BYTES } from '../../services/host/src/main.js';
import { command } from './fixtures.js';
async function frames(chunks: Buffer[]) {
  const input = new PassThrough(),
    output = new PassThrough();
  let text = '';
  output.on('data', (b) => (text += b.toString('utf8')));
  serve(input, output);
  for (const chunk of chunks) input.write(chunk);
  input.end();
  await tick();
  await tick();
  return text
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((s) => JSON.parse(s));
}
describe('B07 bounded JSONL and lifecycle protocol', () => {
  it('retains legacy hello and correlates fragmented UTF-8/multi-frame commands', async () => {
    const one = Buffer.from(
        JSON.stringify(command('hello', {}, 'hello')) + '\n',
      ),
      two = Buffer.from(JSON.stringify(command('ping', {}, 'ping')) + '\n');
    const rows = await frames([
      one.subarray(0, 8),
      Buffer.concat([one.subarray(8), two]),
    ]);
    expect(rows.map((x) => x.requestId)).toEqual(['hello', 'ping']);
    expect(rows[0].type).toBe('result');
    expect(rows[1]).toMatchObject({
      type: 'result',
      method: 'ping',
      payload: { alive: true },
    });
  });
  it('answers shutdown distinctly from command acceptance', async () => {
    const rows = await frames([
      Buffer.from(JSON.stringify(command('shutdown', {}, 'bye')) + '\n'),
    ]);
    expect(rows[0]).toMatchObject({
      requestId: 'bye',
      type: 'result',
      method: 'shutdown',
      payload: { stopped: true },
    });
  });
  it('rejects invalid UTF-8 then resynchronizes without logging payload to stdout', async () => {
    const rows = await frames([
      Buffer.from([0xff, 10]),
      Buffer.from(JSON.stringify(command('hello', {}, 'next')) + '\n'),
    ]);
    expect(rows[0].error.code).toBe('INVALID_JSON');
    expect(rows[1].requestId).toBe('next');
  });
  it('discards one oversize line and recovers at the next LF', async () => {
    const rows = await frames([
      Buffer.alloc(MAX_LINE_BYTES + 1, 65),
      Buffer.from('\n' + JSON.stringify(command('hello', {}, 'next')) + '\n'),
    ]);
    expect(rows).toHaveLength(2);
    expect(rows[0].error.code).toBe('LINE_TOO_LARGE');
    expect(rows[1].type).toBe('result');
  });
  it.each(['0', '2', '999'])(
    'rejects version %s with request correlation',
    async (version) => {
      const rows = await frames([
        Buffer.from(
          JSON.stringify({
            ...command('hello', {}, 'bad'),
            protocolVersion: version,
          }) + '\n',
        ),
      ]);
      expect(rows[0]).toMatchObject({
        requestId: 'bad',
        type: 'error',
        error: { code: 'UNSUPPORTED_PROTOCOL_VERSION' },
      });
    },
  );
  it('rejects unknown command properties and incomplete JSON rather than executing them', async () => {
    const rows = await frames([
      Buffer.from(
        JSON.stringify({
          ...command('hello', {}, 'bad'),
          secret: 'must-not-echo',
        }) + '\n{',
      ),
    ]);
    expect(rows.every((x) => x.type === 'error')).toBe(true);
    expect(JSON.stringify(rows)).not.toContain('must-not-echo');
  });
});

import { MethodRegistry } from '../../services/host/src/ipc/methods.js';
describe('B07 asynchronous isolation and bounded output', () => {
  it('correlates out-of-order completions instead of assuming response order', async () => {
    const input = new PassThrough(),
      output = new PassThrough(),
      registry = new MethodRegistry();
    let release!: () => void;
    registry.handlers.set(
      'ping',
      () =>
        new Promise((resolve) => {
          release = () => resolve({ alive: true });
        }),
    );
    let text = '';
    output.on('data', (s) => (text += s));
    serve(input, output, { registry });
    input.write(
      JSON.stringify(command('ping', {}, 'slow')) +
        '\n' +
        JSON.stringify(command('hello', {}, 'fast')) +
        '\n',
    );
    await tick();
    expect(text).toContain('fast');
    expect(text).not.toContain('slow');
    release();
    input.end();
    await tick();
    await tick();
    const rows = text
      .trim()
      .split('\n')
      .map((s) => JSON.parse(s));
    expect(rows.map((x) => x.requestId)).toEqual(['fast', 'slow']);
  });
  it('times out a dispatch and never emits a late success', async () => {
    const input = new PassThrough(),
      output = new PassThrough(),
      registry = new MethodRegistry();
    let release!: () => void,
      aborted = false;
    registry.handlers.set(
      'ping',
      (_, context) =>
        new Promise((resolve) => {
          context.signal.addEventListener('abort', () => (aborted = true));
          release = () => resolve({ alive: true });
        }),
    );
    let text = '';
    output.on('data', (s) => (text += s));
    serve(input, output, { registry, requestTimeoutMs: 10 });
    input.write(JSON.stringify(command('ping', {}, 'late')) + '\n');
    await new Promise((resolve) => setTimeout(resolve, 25));
    release();
    input.end();
    await tick();
    await tick();
    const rows = text
      .trim()
      .split('\n')
      .map((s) => JSON.parse(s));
    expect(aborted).toBe(true);
    expect(rows).toHaveLength(1);
    expect(rows[0].error.code).toBe('REQUEST_TIMEOUT');
  });
  it('rejects duplicate in-flight IDs without invoking a handler twice', async () => {
    const input = new PassThrough(),
      output = new PassThrough(),
      registry = new MethodRegistry();
    let release!: () => void,
      calls = 0;
    registry.handlers.set('ping', () => {
      calls++;
      return new Promise(
        (resolve) => (release = () => resolve({ alive: true })),
      );
    });
    let text = '';
    output.on('data', (s) => (text += s));
    serve(input, output, { registry });
    input.write((JSON.stringify(command('ping', {}, 'same')) + '\n').repeat(2));
    await tick();
    expect(calls).toBe(1);
    release();
    input.end();
    await tick();
    await tick();
    expect(text).toContain('REQUEST_ID_IN_USE');
  });
  it('returns a bounded correlated error for oversized results, without echoing raw values', async () => {
    const input = new PassThrough(),
      output = new PassThrough(),
      registry = new MethodRegistry();
    registry.handlers.set('ping', () => ({
      secret: 'sensitive-fixture'.repeat(10000),
    }));
    let text = '';
    output.on('data', (s) => (text += s));
    serve(input, output, { registry });
    input.end(JSON.stringify(command('ping', {}, 'large')) + '\n');
    await tick();
    await tick();
    expect(Buffer.byteLength(text)).toBeLessThan(MAX_LINE_BYTES);
    expect(JSON.parse(text)).toMatchObject({
      requestId: 'large',
      type: 'error',
      error: { code: 'RESULT_TOO_LARGE' },
    });
    expect(text).not.toContain('sensitive-fixture');
  });
  it('bounds the write queue when a consumer stops draining stdout', async () => {
    const input = new PassThrough(),
      stderr = new PassThrough(),
      output = new Writable({ write(_b, _e, _done) {} });
    let logs = '';
    stderr.on('data', (b) => (logs += b));
    serve(input, output, { maxOutputBytes: 500, stderr });
    input.write((JSON.stringify(command('hello')) + '\n').repeat(32));
    await tick();
    await tick();
    expect(logs).toContain('HOST_OUTPUT_LIMIT');
    input.destroy();
    output.destroy();
  });
});

it('cancels registry work immediately on stdout disconnect even while a write callback is stuck', async () => {
  const input = new PassThrough(),
    stderr = new PassThrough(),
    output = new Writable({ write(_b, _e, _done) {} }),
    registry = new MethodRegistry();
  let closed = 0;
  registry.close = async (reason) => {
    if (reason === 'disconnect') closed++;
  };
  serve(input, output, { registry, stderr, maxOutputBytes: 300 });
  input.write((JSON.stringify(command('hello')) + '\n').repeat(20));
  await tick();
  await tick();
  expect(closed).toBe(1);
  input.destroy();
  output.destroy();
});

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { project } from './fixtures.js';
it.each([
  'services/host/dist/ipc/server.js',
  'services/host/dist/ipc/methods.js',
  'services/host/dist/jobs/state-machine.js',
  'services/host/dist/jobs/job-runner.js',
  'packages/contracts/schema/commands.schema.json',
  'packages/contracts/schema/events.schema.json',
])(
  'binds runtime IPC input/output %s in the actual compilation receipt',
  (path) => {
    const receipt = JSON.parse(
      readFileSync(
        join(project, 'services/host/dist/build-manifest.json'),
        'utf8',
      ),
    );
    expect(receipt.files[path]).toMatch(/^[a-f0-9]{64}$/);
  },
);

it.each(['B01', 'B03', 'B04', 'B05', 'B06'])(
  'binds new imported lifecycle inputs in affected %s harness leaves',
  (round) => {
    const j = JSON.parse(
      readFileSync(join(project, 'tools/harness/rounds.json'), 'utf8'),
    );
    for (const file of [
      'services/host/src/ipc/server.ts',
      'services/host/src/ipc/methods.ts',
      'services/host/src/jobs/state-machine.ts',
      'services/host/src/jobs/job-runner.ts',
      'packages/contracts/schema/commands.schema.json',
      'packages/contracts/schema/events.schema.json',
      'packages/contracts/src/ipc.d.ts',
    ])
      expect(j.rounds[round].sourceFiles).toContain(file);
  },
);

describe('B07 R1-01 bounded output inactivity independent of queue size', () => {
  it.each(['eof', 'shutdown'] as const)(
    'releases once when a small write stalls during %s',
    async (reason) => {
      const input = new PassThrough(),
        stderr = new PassThrough(),
        output = new Writable({
          write(_bytes, _encoding, done) {
            late = done;
          },
        }),
        registry = new MethodRegistry();
      let late: ((error?: Error | null) => void) | undefined,
        closed = 0,
        fatal = 0,
        logs = '';
      stderr.on('data', (b) => (logs += b));
      output.on('error', () => {});
      serve(input, output, {
        registry,
        stderr,
        maxOutputBytes: 1024 * 1024,
        ...{ outputTimeoutMs: 20 },
        onClosed: () => {
          closed++;
        },
        onFatal: () => {
          fatal++;
        },
      });
      try {
        input.write(
          JSON.stringify(
            command(reason === 'eof' ? 'hello' : 'shutdown', {}, 'stalled'),
          ) + '\n',
        );
        if (reason === 'eof') input.end();
        await new Promise((resolve) => setTimeout(resolve, 100));
        expect(closed).toBe(1);
        expect(fatal).toBe(1);
        expect(output.destroyed).toBe(true);
        expect(logs).toContain('HOST_OUTPUT_TIMEOUT');
        expect(logs).not.toContain('HOST_OUTPUT_LIMIT');
        late?.();
        await tick();
        await tick();
        expect(closed).toBe(1);
        expect(fatal).toBe(1);
      } finally {
        input.destroy();
        output.destroy();
      }
    },
  );
  it('permits a slow consumer to recover before the inactivity cutoff', async () => {
    const input = new PassThrough(),
      output = new Writable({
        write(bytes, _encoding, done) {
          seen.push(JSON.parse(bytes.toString()));
          setTimeout(done, 15);
        },
      }),
      seen: any[] = [];
    let closed = 0,
      fatal = 0;
    const finished = new Promise<void>((resolve) =>
      output.once('finish', resolve),
    );
    serve(input, output, {
      ...{ outputTimeoutMs: 200 },
      onClosed: () => {
        closed++;
      },
      onFatal: () => {
        fatal++;
      },
    });
    input.end(
      JSON.stringify(command('hello', {}, 'slow-hello')) +
        '\n' +
        JSON.stringify(command('ping', {}, 'slow-ping')) +
        '\n',
    );
    await finished;
    expect(seen.map((v) => v.requestId)).toEqual(['slow-hello', 'slow-ping']);
    expect(closed).toBe(1);
    expect(fatal).toBe(0);
  });
  it('cancels active registry work even without EOF or queue overflow', async () => {
    const input = new PassThrough(),
      output = new Writable({ write(_b, _e, _done) {} }),
      registry = new MethodRegistry(),
      stderr = new PassThrough();
    let disconnected = 0,
      closed = 0;
    registry.close = async (reason) => {
      if (reason === 'disconnect') disconnected++;
    };
    serve(input, output, {
      registry,
      stderr,
      ...{ outputTimeoutMs: 20 },
      onClosed: () => {
        closed++;
      },
    });
    try {
      input.write(JSON.stringify(command('hello', {}, 'one-only')) + '\n');
      await new Promise((resolve) => setTimeout(resolve, 100));
      expect(disconnected).toBe(1);
      expect(closed).toBe(1);
    } finally {
      input.destroy();
      output.destroy();
    }
  });
  it.each([0, -1, 120001, Number.POSITIVE_INFINITY])(
    'rejects invalid output inactivity limit %s',
    (outputTimeoutMs) => {
      const input = new PassThrough(),
        output = new PassThrough();
      try {
        expect(() => serve(input, output, { ...{ outputTimeoutMs } })).toThrow(
          'INVALID_SERVER_OPTIONS',
        );
      } finally {
        input.destroy();
        output.destroy();
      }
    },
  );
});
import { spawn } from 'node:child_process';
import { temporary } from './fixtures.js';
import { openLibrary } from '../../services/host/src/storage/database.js';
it('B07 R1-01 actual paused stdout pipe below 1MiB exits and releases its owned library', async () => {
  const f = temporary(),
    child = spawn(
      process.execPath,
      [join(project, 'services/host/dist/main.js'), '--library-root', f.root],
      { cwd: project, shell: false, stdio: ['pipe', 'pipe', 'pipe'] },
    );
  let logs = '',
    timedOut = false;
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (s) => (logs += s));
  child.stdin.on('error', () => {});
  const exit = new Promise<number | null>((resolve) =>
      child.once('exit', resolve),
    ),
    timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, 10000);
  try {
    const requests = Array.from(
      { length: 3000 },
      (_, i) => JSON.stringify(command('hello', {}, 'blocked-' + i)) + '\n',
    ).join('');
    child.stdin.end(requests);
    const code = await exit;
    clearTimeout(timer);
    child.stdout.resume();
    expect(timedOut).toBe(false);
    expect(code).not.toBe(0);
    expect(logs).toContain('HOST_OUTPUT_TIMEOUT');
    expect(logs).not.toContain('HOST_OUTPUT_LIMIT');
    const db = await openLibrary(f.root);
    expect(db).toBeDefined();
    db.close();
  } finally {
    clearTimeout(timer);
    if (child.exitCode === null && child.signalCode === null) {
      child.kill('SIGKILL');
      await exit;
    }
    child.stdout.destroy();
    child.stderr.destroy();
    child.stdin.destroy();
    f.dispose();
  }
}, 20000);

it('B07 R1-01 marks queue-limit disconnect as a fatal connection once', async () => {
  const input = new PassThrough(),
    output = new Writable({ write(_b, _e, _done) {} }),
    stderr = new PassThrough();
  let fatal = 0,
    closed = 0;
  serve(input, output, {
    stderr,
    maxOutputBytes: 300,
    onFatal: () => {
      fatal++;
    },
    onClosed: () => {
      closed++;
    },
  });
  try {
    input.write(
      (JSON.stringify(command('hello')) + String.fromCharCode(10)).repeat(20),
    );
    await tick();
    await tick();
    expect(fatal).toBe(1);
    expect(closed).toBe(1);
  } finally {
    input.destroy();
    output.destroy();
  }
});
it('B07 R1-01 actual queue overflow cannot leave a blocked async writer keeping its own host alive', async () => {
  const f = temporary(),
    child = spawn(
      process.execPath,
      [join(project, 'services/host/dist/main.js'), '--library-root', f.root],
      { cwd: project, shell: false, stdio: ['pipe', 'pipe', 'pipe'] },
    );
  let killed = false,
    logs = '';
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (s) => (logs += s));
  child.stdin.on('error', () => {});
  const exit = new Promise<number | null>((resolve) =>
      child.once('exit', resolve),
    ),
    timer = setTimeout(() => {
      killed = true;
      child.kill('SIGKILL');
    }, 4000);
  try {
    child.stdin.end(
      Array.from(
        { length: 7000 },
        (_, i) =>
          JSON.stringify(command('hello', {}, 'overflow-' + i)) +
          String.fromCharCode(10),
      ).join(''),
    );
    const code = await exit;
    clearTimeout(timer);
    child.stdout.resume();
    expect(killed, logs).toBe(false);
    expect(code).not.toBe(0);
    expect(logs).toContain('HOST_OUTPUT_LIMIT');
    const db = await openLibrary(f.root);
    db.close();
  } finally {
    clearTimeout(timer);
    if (child.exitCode === null && child.signalCode === null) {
      child.kill('SIGKILL');
      await exit;
    }
    child.stdin.destroy();
    child.stdout.destroy();
    child.stderr.destroy();
    f.dispose();
  }
}, 12000);
