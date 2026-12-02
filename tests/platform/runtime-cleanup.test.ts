import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

// Execute only the trusted fixture's registered teardown expression, not its
// beforeAll/native workers. This checks await/error propagation independently
// of Windows file locking; native comparisons are recorded separately.
const filename = new URL('./runtime-smoke.test.ts', import.meta.url);
const text = readFileSync(filename, 'utf8');
const source = ts.createSourceFile(
  filename.pathname,
  text,
  ts.ScriptTarget.Latest,
  true,
);
const hooks: ts.CallExpression[] = [];
function visit(node: ts.Node) {
  if (
    ts.isCallExpression(node) &&
    ts.isIdentifier(node.expression) &&
    node.expression.text === 'afterAll'
  )
    hooks.push(node);
  ts.forEachChild(node, visit);
}
visit(source);
const ownedRoot = 'owned fixture 中文 & root';
function load(rm: (...args: any[]) => unknown, rmSync = vi.fn()) {
  expect(hooks).toHaveLength(1);
  const callback = hooks[0]!.arguments[0]!;
  // No external/model input is evaluated: this is this repository's fixture.
  const hook = new Function(
    'temporary',
    'rm',
    'rmSync',
    `return (${callback.getText(source)});`,
  )(ownedRoot, rm, rmSync) as () => unknown;
  return { hook, rmSync };
}

describe('owned runtime fixture cleanup completion contract', () => {
  it('returns one asynchronous recursive cleanup with explicit zero application retries', async () => {
    const promise = Promise.resolve();
    const rm = vi.fn(() => promise);
    const { hook, rmSync } = load(rm);
    expect(hook()).toBe(promise);
    await promise;
    expect(rm).toHaveBeenCalledExactlyOnceWith(ownedRoot, {
      recursive: true,
      force: true,
      maxRetries: 0,
    });
    expect(rmSync).not.toHaveBeenCalled();
    const bindings = source.statements
      .filter(ts.isImportDeclaration)
      .filter(
        (x) =>
          ts.isStringLiteral(x.moduleSpecifier) &&
          x.moduleSpecifier.text === 'node:fs/promises',
      )
      .map((x) => x.getText(source))
      .join('\n');
    expect(bindings).toMatch(/\brm\b/);
  });
  it('does not finish teardown before actual asynchronous removal completes', async () => {
    let release!: () => void;
    const pending = new Promise<void>((resolve) => {
      release = resolve;
    });
    const rm = vi.fn(() => pending);
    const { hook } = load(rm);
    const result = hook();
    expect(result).toBeInstanceOf(Promise);
    let finished = false;
    const completion = (result as Promise<void>).then(() => {
      finished = true;
    });
    await Promise.resolve();
    expect(finished).toBe(false);
    release();
    await completion;
    expect(finished).toBe(true);
    expect(rm).toHaveBeenCalledTimes(1);
  });
  it.each(['EPERM', 'EACCES'])(
    'preserves %s rejection rather than reporting success or retrying',
    async (code) => {
      const error = Object.assign(new Error('owned fixture cleanup failure'), {
        code,
      });
      const rm = vi.fn(async () => {
        throw error;
      });
      const { hook, rmSync } = load(rm);
      await expect(Promise.resolve().then(hook)).rejects.toBe(error);
      expect(rm).toHaveBeenCalledTimes(1);
      expect(rmSync).not.toHaveBeenCalled();
    },
  );
  it('does not swallow a synchronous argument/dispatch error from the async API', () => {
    const error = new TypeError('owned argument failure');
    const rm = vi.fn(() => {
      throw error;
    });
    const { hook } = load(rm);
    expect(hook).toThrow(error);
    expect(rm).toHaveBeenCalledTimes(1);
  });
  it('does not override the existing hook deadline', () => {
    expect(hooks).toHaveLength(1);
    expect(hooks[0]!.arguments).toHaveLength(1);
  });
});
