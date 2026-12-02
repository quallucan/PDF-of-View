// Copyright (c) 2026 quallucan · MIT
import { generateOnce } from './pi-once.mjs';
import { fields, piFailure, piLimits, piModel } from './pi-policy.mjs';
import { fixedResponse } from './fixed-provider.mjs';

function receive() {
  return new Promise((resolve, reject) => {
    const message = (m) => {
      process.off('disconnect', closed);
      resolve(m);
    };
    const closed = () => {
      process.off('message', message);
      reject(Error('PI_WORKER_PROTOCOL'));
    };
    process.once('message', message);
    process.once('disconnect', closed);
  });
}
function send(m) {
  return new Promise((resolve, reject) => {
    if (!process.connected) return reject(Error('PI_WORKER_PROTOCOL'));
    process.send(m, (e) =>
      e ? reject(Error('PI_WORKER_PROTOCOL')) : resolve(),
    );
  });
}
async function main() {
  if (
    !process.connected ||
    !process.permission ||
    ['child', 'worker', 'addons'].some((k) => process.permission.has(k)) ||
    process.permission.has('fs.write')
  )
    throw Error('PI_PERMISSIONS');
  globalThis.fetch = async () => {
    throw Error('PI_PROVIDER_DISABLED');
  };
  const job = await receive();
  if (!fields(job, ['kind', 'route', 'request']) || job.kind !== 'job')
    throw Error('PI_WORKER_PROTOCOL');
  piModel(job.route);
  const respond =
    job.route.kind === 'fixture'
      ? fixedResponse
      : async (body, { url }) => {
          const incoming = receive();
          // This is a request to the trusted parent, not an SDK or worker network call.
          const [reply] = await Promise.all([
            incoming,
            send({ kind: 'wire', url, body }),
          ]);
          if (
            !fields(reply, ['kind', 'sse']) ||
            reply.kind !== 'body' ||
            typeof reply.sse !== 'string' ||
            Buffer.byteLength(reply.sse) > piLimits.response
          )
            throw Error('PI_WORKER_PROTOCOL');
          return new Response(reply.sse, {
            headers: { 'content-type': 'text/event-stream' },
          });
        };
  const result = {
    kind: 'result',
    ...(await generateOnce(job.request, respond, { route: job.route })),
  };
  if (Buffer.byteLength(JSON.stringify(result)) > piLimits.resultFrame)
    throw Error('PI_OUTPUT_SIZE');
  await send(result);
}
main()
  .catch(async (error) => {
    process.exitCode = 1;
    await send({ kind: 'error', code: piFailure(error) }).catch(() => {});
  })
  .finally(() => {
    if (process.connected) process.disconnect();
  });
