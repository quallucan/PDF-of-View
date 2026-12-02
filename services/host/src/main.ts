import { createWriteStream } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openLibrary } from './storage/database.js';
import {
  MethodRegistry,
  envelopeSchema,
  validateEnvelope,
  errorEnvelope,
  helloPayload,
  type Envelope,
} from './ipc/methods.js';
import { serve, MAX_LINE_BYTES } from './ipc/server.js';
export { envelopeSchema, validateEnvelope, serve, MAX_LINE_BYTES };
export type ErrorEnvelope = {
  protocolVersion: '1';
  requestId: string | null;
  type: 'error';
  error: { code: string; message: string };
};
export type HelloResult = {
  protocolVersion: '1';
  requestId: string;
  type: 'result';
  method: 'hello';
  payload: { appName: string; hostVersion: string; capabilities: string[] };
};
export type HostResponse = ErrorEnvelope | HelloResult;
export function handleEnvelope(value: unknown): HostResponse {
  const v =
      value !== null && typeof value === 'object' && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : null,
    id =
      typeof v?.requestId === 'string' &&
      /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(v.requestId)
        ? v.requestId
        : null;
  if (typeof v?.protocolVersion === 'string' && v.protocolVersion !== '1')
    return errorEnvelope('UNSUPPORTED_PROTOCOL_VERSION', id) as ErrorEnvelope;
  if (!validateEnvelope(value) || v?.type !== 'command' || v.method !== 'hello')
    return errorEnvelope('INVALID_ENVELOPE', id) as ErrorEnvelope;
  return {
    protocolVersion: '1',
    requestId: id!,
    type: 'result',
    method: 'hello',
    payload: helloPayload(),
  };
}
async function main() {
  const args = process.argv.slice(2);
  if (
    args.length !== 0 &&
    (args.length !== 2 || args[0] !== '--library-root' || !args[1])
  )
    throw Error('INVALID_HOST_ARGUMENT');
  const database = args[1] ? await openLibrary(args[1]) : undefined;
  if (database) database.interruptPendingJobs();
  // Windows process.stdout pipe writes can block the JS event loop itself.
  // The public fs async writer keeps the output deadline able to run.
  const output = createWriteStream('', { fd: 1, autoClose: false });
  let fatal = false;
  serve(process.stdin, output, {
    registry: new MethodRegistry(database),
    onClosed: () => {
      try {
        database?.close();
      } finally {
        // A Windows fs write can remain blocked in libuv even through exit()
        // teardown. Only after managed cleanup/library close, terminate this
        // host itself; this is a hard failure, never successful task/flush.
        if (fatal) process.kill(process.pid, 'SIGKILL');
      }
    },
    onFatal: () => {
      fatal = true;
      process.exitCode = 1;
    },
  });
}
if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === resolve(process.argv[1])
)
  main().catch(() => {
    process.stderr.write('HOST_START_FAILED\n');
    process.exitCode = 1;
  });
