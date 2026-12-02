// Copyright (c) 2026 quallucan · MIT
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import { workerEnvironment } from '../services/host/dist/platform/process-supervisor.js';
import {
  checkedPiInput,
  checkWire,
  fields,
  fixtureRoute,
  piFailure,
  piLimits,
  piModel,
} from './pi-policy.mjs';
import { completeSse } from './pi-sse.mjs';

function runPi(request, signal, route, exchange) {
  checkedPiInput(request);
  const model = piModel(route),
    endpoint = model.baseUrl + '/chat/completions';
  const entry = fileURLToPath(new URL('./pi-worker.cjs', import.meta.url)),
    cwd = dirname(entry);
  signal?.throwIfAborted();
  return new Promise((resolve, reject) => {
    const start = performance.now();
    const child = fork(entry, [], {
      cwd,
      env: workerEnvironment(cwd),
      windowsHide: true,
      execArgv: [
        '--permission',
        '--allow-fs-read=' + entry,
        '--max-old-space-size=128',
      ],
      stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
    });
    const task = new AbortController();
    let wire = false,
      answered = false,
      closed = false,
      fault,
      result,
      exchangeDeadline;
    const stop = (reason) => {
      if (closed || fault) return;
      fault = reason;
      task.abort();
      child.kill();
    };
    const abort = () => stop('CANCELLED');
    const timer = setTimeout(() => stop('PI_TIMEOUT'), piLimits.wallMs);
    signal?.addEventListener('abort', abort, { once: true });
    const send = (m) => {
      if (!child.connected) throw Error('PI_WORKER_PROTOCOL');
      child.send(m, (error) => {
        if (error) stop('PI_WORKER_PROTOCOL');
      });
    };
    child.on('error', () => stop('PI_WORKER_PROTOCOL'));
    child.on('close', (code) => {
      closed = true;
      clearTimeout(timer);
      clearTimeout(exchangeDeadline);
      task.abort();
      signal?.removeEventListener('abort', abort);
      if (
        fault ||
        code !== 0 ||
        !result ||
        performance.now() - start >= piLimits.wallMs
      )
        reject(
          Error(
            fault ??
              (result && code === 0 ? 'PI_TIMEOUT' : 'PI_WORKER_PROTOCOL'),
          ),
        );
      else resolve(result.text);
    });
    child.on('message', async (m) => {
      if (closed || fault) return;
      try {
        if (result) throw Error('PI_WORKER_PROTOCOL');
        if (m?.kind === 'wire') {
          if (
            wire ||
            route.kind !== 'provider' ||
            typeof exchange !== 'function' ||
            !fields(m, ['kind', 'url', 'body']) ||
            m.url !== endpoint
          )
            throw Error('PI_WORKER_PROTOCOL');
          checkWire(m.body, model, request);
          const remaining = piLimits.sdkMs - (performance.now() - start);
          if (remaining <= 0) throw Error('PI_TIMEOUT');
          wire = true; // Count at the only authorized exchange boundary, before invoking it.
          exchangeDeadline = setTimeout(() => stop('PI_TIMEOUT'), remaining);
          try {
            let response;
            try {
              response = await exchange(
                {
                  url: endpoint,
                  method: 'POST',
                  redirect: 'error',
                  body: m.body,
                },
                task.signal,
              );
            } catch {
              throw Error('PI_EXCHANGE_FAILED');
            }
            const sse = await completeSse(response, task.signal);
            task.signal.throwIfAborted();
            if (performance.now() - start >= piLimits.sdkMs)
              throw Error('PI_TIMEOUT');
            answered = true;
            send({ kind: 'body', sse });
          } finally {
            clearTimeout(exchangeDeadline);
          }
          return;
        }
        if (m?.kind === 'error' && fields(m, ['kind', 'code'])) {
          stop(piFailure(Error(m.code)));
          return;
        }
        if (
          !fields(m, ['kind', 'text', 'requests', 'tools']) ||
          m.kind !== 'result' ||
          m.requests !== 1 ||
          m.tools !== 0 ||
          typeof m.text !== 'string' ||
          !m.text.trim() ||
          Buffer.byteLength(m.text) > piLimits.output ||
          Buffer.byteLength(JSON.stringify(m)) > piLimits.resultFrame ||
          (route.kind === 'provider' && !answered)
        )
          throw Error('PI_WORKER_PROTOCOL');
        result = m;
      } catch (e) {
        stop(piFailure(e));
      }
    });
    if (signal?.aborted) abort();
    else {
      try {
        send({ kind: 'job', request, route });
      } catch (e) {
        stop(piFailure(e));
      }
    }
  });
}
export const offlinePi = (request, signal) =>
  runPi(request, signal, fixtureRoute);
const routes = new WeakMap();
// Only trusted application composition can supply the exchange (and any
// eventual credential). Neither a send command nor a Skill can create one.
export function configuredPi(input, exchange) {
  const route = Object.freeze({ ...input }),
    model = piModel(route);
  if (route.kind !== 'provider' || typeof exchange !== 'function')
    throw Error('PI_PROVIDER_DISABLED');
  const run = (request, signal) => runPi(request, signal, route, exchange);
  routes.set(
    run,
    Object.freeze({
      kind: route.kind,
      provider: model.provider,
      model: model.id,
    }),
  );
  return run;
}
export function piRoute(generate) {
  return generate === offlinePi
    ? { kind: 'fixture', provider: 'reading-lite-offline', model: 'fixture-v1' }
    : (routes.get(generate) ?? {
        kind: 'fixture-callback',
        provider: 'reading-lite-test',
        model: 'local-adapter',
      });
}
