import { afterEach, describe, expect, it, vi } from 'vitest';
import { Server } from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';
import { EventEmitter } from 'node:events';
import { join, relative } from 'node:path';
import ts from 'typescript';
import { fileURLToPath } from 'node:url';
import { providerFixture } from '../agent/fixtures.js';
import {
  FETCH_FORBIDDEN_PORTS,
  FETCH_LISTEN_ATTEMPTS,
  isFetchCompatiblePort,
  listenForFetch,
} from '../agent/fetch-server.js';

const owned = new Set<Server>();
const fixtures: Awaited<ReturnType<typeof providerFixture>>[] = [];
afterEach(async () => {
  vi.restoreAllMocks();
  while (fixtures.length) await fixtures.pop()!.close();
  for (const server of owned) {
    if (!server.listening) continue;
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
      server.closeAllConnections();
    });
  }
  owned.clear();
});
function allocatedAddress(port: number, forever = false) {
  const original = Server.prototype.address;
  let rejected = false;
  return vi.spyOn(Server.prototype, 'address').mockImplementation(function (
    this: Server,
  ) {
    const address = original.call(this);
    owned.add(this);
    if (address && typeof address === 'object' && (!rejected || forever)) {
      rejected = true;
      return { ...address, port };
    }
    return address;
  });
}
async function fixture() {
  const server = await providerFixture(
    'openai-completions',
    'owned-port-fixture-fake-key',
  );
  fixtures.push(server);
  return server;
}

describe('Fetch-compatible local provider endpoint allocation', () => {
  it.each([4190, 6000, 6667, 10080])(
    'does not publish a Fetch-forbidden allocated port %i before any request',
    async (port) => {
      const address = allocatedAddress(port);
      const server = await fixture();
      const url = new URL(server.baseUrl);
      expect(Number(url.port || '80')).not.toBe(port);
      expect(address.mock.calls.length).toBeGreaterThanOrEqual(2);
      expect(server.requests).toHaveLength(0);
      expect(url.hostname).toBe('127.0.0.1');
      expect(url.pathname).toBe('/v1');
      expect(owned.size).toBe(1);
    },
  );
  it('fails after eight forbidden allocations without publishing an endpoint or leaking a listener', async () => {
    const address = allocatedAddress(4190, true);
    await expect(fixture()).rejects.toThrow('FIXTURE_FETCH_PORT_UNAVAILABLE');
    expect(address).toHaveBeenCalledTimes(8);
    expect(owned.size).toBe(1);
    expect([...owned].every((server) => !server.listening)).toBe(true);
  });
  it('preserves a normal owned Fetch request and the original fixture response', async () => {
    const server = await fixture();
    expect(server.requests).toHaveLength(0);
    const response = await fetch(server.baseUrl + '/chat/completions', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: 'Bearer owned-port-fixture-fake-key',
      },
      body: JSON.stringify({
        model: 'fixture-text-v1',
        messages: [],
        stream: true,
      }),
    });
    expect(response.status).toBe(200);
    expect(await response.text()).toContain('connected 科研');
    expect(server.requests).toHaveLength(1);
    expect(server.requests[0]).toMatchObject({
      authMatched: true,
      bodySecretFree: true,
      model: 'fixture-text-v1',
    });
  });
  it.each([
    'tests/agent/fixtures.ts',
    'tests/analysis/output-diagnostics.test.ts',
    'tests/analysis/phase-diagnostics.test.ts',
  ])('routes Fetch-backed fixture %s through the shared allocator', (path) => {
    const source = readFileSync(
      fileURLToPath(new URL('../../' + path, import.meta.url)),
      'utf8',
    );
    expect(source).toMatch(
      /import\s+\{\s*listenForFetch\s*\}\s+from\s+['"][^'"]*fetch-server\.js['"]/,
    );
    expect(source).toContain('await listenForFetch(server)');
    expect(source).not.toMatch(/server\.listen\s*\(\s*0\s*,/);
  });
});

const localAddress = (port: unknown = 4191) => ({
  address: '127.0.0.1',
  family: 'IPv4',
  port,
});
class ControlledListener extends EventEmitter {
  listening = false;
  binds = 0;
  closes = 0;
  connectionsClosed = 0;
  readonly trace: string[] = [];
  readonly bindArguments: unknown[][] = [];
  bindFailure: 'throw' | 'event' | undefined;
  bindError = new Error('OWNED_BIND_ERROR');
  closeError: Error | undefined;
  holdClose = false;
  finishClose: (() => void) | undefined;
  private closeBegan!: () => void;
  readonly closeStarted = new Promise<void>((resolve) => {
    this.closeBegan = resolve;
  });
  constructor(readonly addresses: unknown[] = [localAddress()]) {
    super();
  }
  get server() {
    return this as unknown as Server;
  }
  listen(port: number, host: string) {
    this.binds++;
    this.bindArguments.push([port, host]);
    this.trace.push('listen');
    if (this.bindFailure === 'throw') throw this.bindError;
    queueMicrotask(() => {
      if (this.bindFailure === 'event') this.emit('error', this.bindError);
      else {
        this.listening = true;
        this.emit('listening');
      }
    });
    return this;
  }
  address() {
    this.trace.push('address');
    const value = this.addresses[this.binds - 1];
    return typeof value === 'function' ? value() : value;
  }
  close(callback: (error?: Error) => void) {
    this.closes++;
    this.trace.push('close');
    this.closeBegan();
    const finish = () => {
      if (!this.closeError) this.listening = false;
      this.trace.push('closed');
      callback(this.closeError);
    };
    if (this.holdClose) this.finishClose = finish;
    else queueMicrotask(finish);
    return this;
  }
  closeAllConnections() {
    this.connectionsClosed++;
    this.trace.push('close-connections');
  }
}

describe('complete Fetch port policy without network probes', () => {
  it('matches the current native Fetch bad-port set and fails visibly on runtime policy/layout drift', () => {
    // Read-only audit of the pinned runtime, not a product API or allocator dependency.
    // Do NOT probe these ports: if policy changed, a probe could reach another local service.
    const source = (
      process as unknown as { binding(name: string): Record<string, string> }
    ).binding('natives')['internal/deps/undici/undici'];
    expect(typeof source).toBe('string');
    const begin = source!.indexOf('var badPorts =');
    const end = source!.indexOf('var badPortsSet =', begin);
    expect(begin).toBeGreaterThanOrEqual(0);
    expect(end).toBeGreaterThan(begin);
    const native = [
      ...source!.slice(begin, end).matchAll(/["'](\d+)["']/g),
    ].map((match) => Number(match[1]));
    expect(native.length).toBeGreaterThan(50);
    expect(new Set(FETCH_FORBIDDEN_PORTS)).toEqual(new Set(native));
    expect(FETCH_FORBIDDEN_PORTS).toContain(4190);
    expect(new Set(FETCH_FORBIDDEN_PORTS).size).toBe(
      FETCH_FORBIDDEN_PORTS.length,
    );
  });
  it.each(FETCH_FORBIDDEN_PORTS)(
    'rejects native Fetch-forbidden port %i',
    (port) => {
      expect(isFetchCompatiblePort(port)).toBe(false);
    },
  );
  it.each([
    undefined,
    null,
    true,
    false,
    '4191',
    '４１９１',
    -1,
    0,
    1.5,
    NaN,
    Infinity,
    -Infinity,
    65536,
    Number.MAX_SAFE_INTEGER,
  ])('rejects an invalid port without coercion: %s', (port) => {
    expect(isFetchCompatiblePort(port)).toBe(false);
  });
  it.each([80, 443, 4191, 49152, 65535])(
    'does not over-restrict permitted port %i',
    (port) => {
      expect(isFetchCompatiblePort(port)).toBe(true);
    },
  );
  it('freezes the audited table and never evaluates coercion hooks', () => {
    expect(Object.isFrozen(FETCH_FORBIDDEN_PORTS)).toBe(true);
    expect(() => (FETCH_FORBIDDEN_PORTS as number[]).push(4191)).toThrow(
      TypeError,
    );
    const valueOf = vi.fn(() => 4191);
    expect(isFetchCompatiblePort({ valueOf })).toBe(false);
    expect(valueOf).not.toHaveBeenCalled();
    expect(FETCH_LISTEN_ATTEMPTS).toBe(8);
  });
});

describe('owned listener lifetime and bounded allocation, no model or HTTP retry', () => {
  it('returns a frozen first permitted address and leaves its listener for the caller', async () => {
    const server = new ControlledListener();
    const result = await listenForFetch(server.server);
    expect(result).toEqual(localAddress());
    expect(Object.isFrozen(result)).toBe(true);
    expect(server.listening).toBe(true);
    expect(server.bindArguments).toEqual([[0, '127.0.0.1']]);
    expect(server.trace).toEqual(['listen', 'address']);
    expect(server.listenerCount('listening')).toBe(0);
    expect(server.listenerCount('error')).toBe(0);
  });
  it('closes each forbidden allocation before asking the OS for another, never hardcoding4191', async () => {
    const server = new ControlledListener([
      localAddress(4190),
      localAddress(6000),
      localAddress(49152),
    ]);
    expect((await listenForFetch(server.server)).port).toBe(49152);
    expect(server.bindArguments).toEqual(
      Array.from({ length: 3 }, () => [0, '127.0.0.1']),
    );
    expect(server.trace).toEqual([
      'listen',
      'address',
      'close',
      'close-connections',
      'closed',
      'listen',
      'address',
      'close',
      'close-connections',
      'closed',
      'listen',
      'address',
    ]);
  });
  it('waits for actual close completion without an overlapping listener', async () => {
    const server = new ControlledListener([localAddress(4190), localAddress()]);
    server.holdClose = true;
    const pending = listenForFetch(server.server);
    await server.closeStarted;
    expect(server.binds).toBe(1);
    expect(server.listening).toBe(true);
    expect(server.connectionsClosed).toBe(1);
    server.finishClose!();
    expect((await pending).port).toBe(4191);
    expect(server.binds).toBe(2);
  });
  it('exhausts exactly eight allocations, closes all and rejects rather than publishing the last port', async () => {
    const server = new ControlledListener(
      Array.from({ length: 8 }, () => localAddress(4190)),
    );
    await expect(listenForFetch(server.server)).rejects.toThrow(
      'FIXTURE_FETCH_PORT_UNAVAILABLE',
    );
    expect(server.binds).toBe(8);
    expect(server.closes).toBe(8);
    expect(server.connectionsClosed).toBe(8);
    expect(server.listening).toBe(false);
    expect(server.eventNames()).toEqual([]);
  });
  it.each(['throw', 'event'] as const)(
    'propagates %s bind failure without retry or closing a listener it did not acquire',
    async (mode) => {
      const server = new ControlledListener();
      server.bindFailure = mode;
      await expect(listenForFetch(server.server)).rejects.toBe(
        server.bindError,
      );
      expect(server.binds).toBe(1);
      expect(server.closes).toBe(0);
      expect(server.connectionsClosed).toBe(0);
      expect(server.eventNames()).toEqual([]);
    },
  );
  it('does not rebind or report success when closing a forbidden allocation fails', async () => {
    const server = new ControlledListener([localAddress(4190)]);
    server.closeError = new Error('OWNED_CLOSE_ERROR');
    await expect(listenForFetch(server.server)).rejects.toBe(server.closeError);
    expect(server.binds).toBe(1);
    expect(server.closes).toBe(1);
    expect(server.connectionsClosed).toBe(1);
  });
  it.each([
    null,
    undefined,
    'owned-pipe',
    { ...localAddress(), address: '0.0.0.0' },
    { ...localAddress(), address: '::1', family: 'IPv6' },
    ...[0, -1, 65536, 1.5, NaN, Infinity, '4191', null].map(localAddress),
  ])(
    'case%#: closes and rejects an invalid address without retry: %j',
    async (address) => {
      const server = new ControlledListener([address]);
      await expect(listenForFetch(server.server)).rejects.toThrow(
        'FIXTURE_FETCH_ADDRESS_INVALID',
      );
      expect(server.binds).toBe(1);
      expect(server.closes).toBe(1);
      expect(server.connectionsClosed).toBe(1);
      expect(server.listening).toBe(false);
    },
  );
  it('closes an acquired listener if reading its address throws, preserving the original cause', async () => {
    const error = new Error('OWNED_ADDRESS_ERROR');
    const server = new ControlledListener([
      () => {
        throw error;
      },
    ]);
    await expect(listenForFetch(server.server)).rejects.toBe(error);
    expect(server.binds).toBe(1);
    expect(server.closes).toBe(1);
    expect(server.listening).toBe(false);
  });
  it('preserves both the first address failure and a subsequent cleanup failure', async () => {
    const error = new Error('OWNED_ADDRESS_ERROR');
    const server = new ControlledListener([
      () => {
        throw error;
      },
    ]);
    server.closeError = new Error('OWNED_CLOSE_ERROR');
    const failure = await listenForFetch(server.server).catch(
      (value: unknown) => value,
    );
    expect(failure).toBeInstanceOf(AggregateError);
    expect((failure as AggregateError).cause).toBe(error);
    expect((failure as AggregateError).errors).toEqual([
      error,
      server.closeError,
    ]);
    expect(server.binds).toBe(1);
  });
  it('refuses an already-listening server without closing or rebinding it', async () => {
    const server = new ControlledListener();
    server.listening = true;
    await expect(listenForFetch(server.server)).rejects.toThrow(
      'FIXTURE_SERVER_ALREADY_LISTENING',
    );
    expect(server.binds).toBe(0);
    expect(server.closes).toBe(0);
    expect(server.listening).toBe(true);
  });
  it('preserves pre-existing event listeners while removing only its own callbacks', async () => {
    const server = new ControlledListener();
    const ready = vi.fn(),
      error = vi.fn();
    server.on('listening', ready);
    server.on('error', error);
    await listenForFetch(server.server);
    expect(ready).toHaveBeenCalledOnce();
    expect(error).not.toHaveBeenCalled();
    expect(server.listeners('listening')).toEqual([ready]);
    expect(server.listeners('error')).toEqual([error]);
  });
  it('keeps public direct listener allocation centralized, with only the non-Fetch nodeHttpTransport test exempt', () => {
    const root = fileURLToPath(new URL('../../', import.meta.url));
    const direct: string[] = [];
    const inspect = (directory: string) => {
      for (const entry of readdirSync(directory, { withFileTypes: true })) {
        const path = join(directory, entry.name);
        if (entry.isDirectory()) {
          inspect(path);
          continue;
        }
        if (!entry.name.endsWith('.ts')) continue;
        const source = ts.createSourceFile(
          path,
          readFileSync(path, 'utf8'),
          ts.ScriptTarget.Latest,
          true,
        );
        const visit = (node: ts.Node) => {
          if (ts.isCallExpression(node)) {
            const callee = node.expression;
            if (
              (ts.isPropertyAccessExpression(callee) &&
                callee.name.text === 'listen') ||
              (ts.isElementAccessExpression(callee) &&
                ts.isStringLiteral(callee.argumentExpression) &&
                callee.argumentExpression.text === 'listen')
            ) {
              direct.push(relative(root, path).replaceAll('\\', '/'));
            }
          }
          ts.forEachChild(node, visit);
        };
        visit(source);
      }
    };
    inspect(join(root, 'tests'));
    expect(direct.sort()).toEqual([
      'tests/agent/fetch-server.ts',
      'tests/import/download-policy.test.ts',
    ]);
  });
});
