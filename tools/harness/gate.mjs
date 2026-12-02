import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readManifest } from './run-round.mjs';

const rootDefault = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

/**
 * B01 supplies a fail-closed gate entry, not future-stage evidence policies.
 * @param {{root?: string, gateId?: string, manifest?: any}} [options]
 * @returns {any}
 */
export function verifyGate({
  root = rootDefault,
  gateId,
  manifest: suppliedManifest,
} = {}) {
  try {
    const manifest = suppliedManifest ?? readManifest(root);
    if (
      typeof gateId !== 'string' ||
      !['G-B', 'G-F', 'G-R'].includes(gateId) ||
      !Object.hasOwn(manifest.gates ?? {}, gateId)
    ) {
      return {
        gateId: gateId ?? null,
        status: 'blocked',
        reason: 'UNKNOWN_GATE',
        exitCode: 2,
      };
    }
    // A boolean in an editable manifest cannot install a missing gate policy or approve a stage.
    // B13/F06/V02 must implement and independently review the corresponding policy later.
    return {
      gateId,
      status: 'blocked',
      reason: 'GATE_NOT_IMPLEMENTED',
      exitCode: 2,
    };
  } catch {
    return {
      gateId: gateId ?? null,
      status: 'blocked',
      reason: 'INVALID_MANIFEST',
      exitCode: 2,
    };
  }
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === resolve(process.argv[1])
) {
  const args = process.argv.slice(2);
  const result =
    args.length === 1
      ? verifyGate({ gateId: args[0] })
      : { status: 'blocked', reason: 'USAGE', exitCode: 2 };
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = result.exitCode;
}
