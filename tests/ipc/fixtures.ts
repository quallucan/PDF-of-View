import {
  spawn,
  spawnSync,
  type ChildProcessWithoutNullStreams,
} from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
export const project = resolve(
  fileURLToPath(new URL('../../', import.meta.url)),
);
export const command = (
  method: string,
  payload: unknown = {},
  requestId = 'r-' + Math.random().toString(16).slice(2),
) => ({ protocolVersion: '1', requestId, type: 'command', method, payload });
export function temporary() {
  const root = mkdtempSync(join(tmpdir(), 'pov-B07 中文 & '));
  return {
    root,
    dispose: () => rmSync(root, { recursive: true, force: true }),
  };
}
export function batchHost(root: string, commands: unknown[]) {
  const r = spawnSync(
    process.execPath,
    [join(project, 'services/host/dist/main.js'), '--library-root', root],
    {
      cwd: project,
      input: commands.map((x) => JSON.stringify(x)).join('\n') + '\n',
      encoding: 'utf8',
      timeout: 15000,
      killSignal: 'SIGKILL',
      shell: false,
    },
  );
  return {
    process: r,
    rows: (r.stdout ?? '')
      .trim()
      .split(/\r?\n/)
      .filter(Boolean)
      .map((s) => JSON.parse(s)),
  };
}
export class HostClient {
  readonly child: ChildProcessWithoutNullStreams;
  readonly rows: any[] = [];
  stderr = '';
  #buffer = '';
  #waiters = new Set<() => void>();
  constructor(readonly root: string) {
    this.child = spawn(
      process.execPath,
      [join(project, 'services/host/dist/main.js'), '--library-root', root],
      { cwd: project, shell: false, stdio: ['pipe', 'pipe', 'pipe'] },
    );
    this.child.stdout.setEncoding('utf8');
    this.child.stderr.setEncoding('utf8');
    this.child.stdout.on('data', (s) => {
      this.#buffer += s;
      let i;
      while ((i = this.#buffer.indexOf('\n')) >= 0) {
        this.rows.push(JSON.parse(this.#buffer.slice(0, i)));
        this.#buffer = this.#buffer.slice(i + 1);
      }
      for (const f of this.#waiters) f();
    });
    this.child.stderr.on('data', (s) => (this.stderr += s));
  }
  async wait(
    predicate: (value: any) => boolean,
    timeout = 10000,
  ): Promise<any> {
    const old = this.rows.find(predicate);
    if (old) return old;
    return new Promise((resolve, reject) => {
      const done = () => {
          const item = this.rows.find(predicate);
          if (item) {
            clearTimeout(timer);
            this.#waiters.delete(done);
            resolve(item);
          }
        },
        timer = setTimeout(() => {
          this.#waiters.delete(done);
          reject(Error('TEST_HOST_REPLY_TIMEOUT'));
        }, timeout);
      this.#waiters.add(done);
      done();
    });
  }
  async request(
    method: string,
    payload: unknown = {},
    id = 'r-' + Math.random().toString(16).slice(2),
  ) {
    this.child.stdin.write(JSON.stringify(command(method, payload, id)) + '\n');
    return this.wait((x) => x.requestId === id && x.type !== 'event');
  }
  async stop() {
    if (this.child.exitCode !== null) return;
    const done = new Promise<void>((resolve) =>
      this.child.once('exit', () => resolve()),
    );
    this.child.stdin.end();
    const timer = setTimeout(() => this.child.kill('SIGKILL'), 2000);
    await done;
    clearTimeout(timer);
  }
}

import { PassThrough } from 'node:stream';
import { serve } from '../../services/host/src/ipc/server.js';
import type { MethodRegistry } from '../../services/host/src/ipc/methods.js';
export function protocolClient(registry: MethodRegistry) {
  const input = new PassThrough(),
    output = new PassThrough(),
    rows: any[] = [],
    waiters = new Set<() => void>();
  let text = '';
  output.on('data', (b) => {
    text += b;
    let i;
    while ((i = text.indexOf('\n')) >= 0) {
      rows.push(JSON.parse(text.slice(0, i)));
      text = text.slice(i + 1);
    }
    for (const f of waiters) f();
  });
  serve(input, output, { registry });
  const wait = async (
    predicate: (row: any) => boolean,
    timeout = 10000,
  ): Promise<any> => {
    const old = rows.find(predicate);
    if (old) return old;
    return new Promise((resolve, reject) => {
      const check = () => {
          const r = rows.find(predicate);
          if (r) {
            clearTimeout(timer);
            waiters.delete(check);
            resolve(r);
          }
        },
        timer = setTimeout(() => {
          waiters.delete(check);
          reject(Error('PROTOCOL_FIXTURE_TIMEOUT'));
        }, timeout);
      waiters.add(check);
      check();
    });
  };
  return {
    rows,
    wait,
    request: async (
      method: string,
      payload: unknown = {},
      id = 'r-' + Math.random().toString(16).slice(2),
    ) => {
      input.write(JSON.stringify(command(method, payload, id)) + '\n');
      return wait((x) => x.requestId === id && x.type !== 'event');
    },
    stop: async () => {
      if (output.writableFinished) return;
      const ended = new Promise<void>((resolve) =>
        output.once('finish', () => resolve()),
      );
      input.end();
      await ended;
    },
  };
}
