import { ANALYSIS_RUNTIME_FILES } from './analysis-runtime.mjs';
import { createRequire } from 'node:module';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { join, relative, isAbsolute } from 'node:path';
import {
  sourceFingerprint,
  filesBelow,
  shaFile,
  shaBytes,
  writeJson,
  jsonFile,
  portablePath,
} from './runtime-common.mjs';
const receiptPath = 'services/host/dist/build-manifest.json';
const workspaces = [
  'services/host',
  'services/agent-worker',
  'services/parser-worker',
  'packages/contracts',
];
const required = [
  'tools/backend-cli.mjs',
  ...ANALYSIS_RUNTIME_FILES,
  'packages/contracts/schema/analysis-result.schema.json',
  'packages/contracts/schema/analysis-candidate-v2.schema.json',
  'packages/contracts/schema/analysis-result-v2.schema.json',
  'packages/contracts/schema/analysis-result-v3.schema.json',
  'packages/contracts/src/analysis-contract.mjs',
  'packages/contracts/src/analysis-contract.d.mts',
  'services/host/dist/analysis/validation-report.js',
  'services/host/dist/analysis/result-v2.js',
  'services/host/dist/analysis/orchestrator-v2.js',
  'services/host/dist/analysis/repair-feedback.js',
  'packages/contracts/schema/analysis-attempt-ledger-v1.schema.json',
  'packages/contracts/src/analysis-attempt-ledger.mjs',
  'packages/contracts/src/analysis-attempt-ledger.d.mts',
  'services/host/dist/analysis/types.js',
  'services/host/dist/analysis/context-builder.js',
  'services/host/dist/analysis/candidate-rules.js',
  'services/host/dist/analysis/validator.js',
  'services/host/dist/analysis/budget.js',
  'services/host/dist/analysis/fixture-operation.js',
  'services/host/dist/analysis/classification.js',
  'services/host/dist/analysis/orchestrator.js',
  'services/host/dist/analysis/source.js',
  'services/host/dist/analysis/service.js',
  'services/host/dist/main.js',
  'services/host/dist/ipc/server.js',
  'services/host/dist/ipc/methods.js',
  'services/host/dist/jobs/state-machine.js',
  'services/host/dist/jobs/job-runner.js',
  'services/agent-worker/dist/bootstrap.js',
  'services/agent-worker/dist/pi-adapter.js',
  'services/agent-worker/dist/response-budget.js',
  'services/agent-worker/dist/resource-loader.js',
  'services/agent-worker/dist/tools.js',
  'services/host/dist/models/model-service.js',
  'services/host/dist/models/credential-broker.js',
  'packages/contracts/src/model-security.mjs',
  'packages/contracts/src/model-security.d.mts',
  'services/parser-worker/dist/main.js',
  'services/parser-worker/dist/coordinates.js',
  'services/parser-worker/dist/pdfjs-text.js',
  'services/parser-worker/dist/layout.js',
  'services/parser-worker/dist/policy.js',
  'services/parser-worker/dist/errors.js',
  'services/parser-worker/dist/pdfjs-resource-manifest.json',
  'services/host/dist/parsing/artifacts.js',
  'services/host/dist/parsing/parser-service.js',
  'services/host/dist/parsing/worker-client.js',
  'services/host/dist/parsing/errors.js',
  'services/host/dist/storage/parsing-contracts.js',
  'services/host/dist/storage/database.js',
  'services/host/dist/storage/migrations/001-initial.sql',
  'services/host/dist/storage/migrations/002-library.sql',
  'services/host/dist/library/metadata.js',
  'services/host/dist/library/history-query.js',
  'services/host/dist/library/library-service.js',
  'packages/contracts/schema/history-card.schema.json',
  'packages/contracts/schema/classification.schema.json',
  'packages/contracts/schema/envelope.schema.json',
  'packages/contracts/schema/commands.schema.json',
  'packages/contracts/schema/events.schema.json',
  'packages/contracts/schema/paper.schema.json',
  'packages/contracts/schema/document-version.schema.json',
  'packages/contracts/schema/parse-artifact.schema.json',
  'packages/contracts/schema/evidence-block.schema.json',
];
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export async function captureBuildInputs(root) {
  root = realpathSync(root);
  const compiler = createRequire(join(root, 'package.json'))('typescript');
  const paths = new Set([
    'node_modules/typescript/package.json',
    'node_modules/typescript/bin/tsc',
    'node_modules/typescript/lib/tsc.js',
    'node_modules/typescript/lib/_tsc.js',
    'node_modules/typescript/lib/typescript.js',
  ]);
  for (const workspace of workspaces.filter(
    (w) => w !== 'packages/contracts',
  )) {
    const parsed = compiler.getParsedCommandLineOfConfigFile(
      join(root, workspace, 'tsconfig.json'),
      {},
      {
        ...compiler.sys,
        onUnRecoverableConfigFileDiagnostic() {
          throw new Error('INVALID_BUILD_CONFIG');
        },
      },
    );
    if (!parsed || parsed.errors.length)
      throw new Error('INVALID_BUILD_CONFIG');
    const program = compiler.createProgram({
      rootNames: parsed.fileNames,
      options: parsed.options,
      projectReferences: parsed.projectReferences,
    });
    for (const file of program.getSourceFiles()) {
      const path = relative(root, realpathSync(file.fileName)).replaceAll(
        '\\',
        '/',
      );
      if (!portablePath(path) || isAbsolute(path))
        throw new Error('BUILD_INPUT_OUTSIDE_PROJECT');
      paths.add(path);
    }
  }
  const compilerInputs = {};
  for (const p of [...paths].sort())
    compilerInputs[p] = await shaFile(join(root, p));
  return { source: await sourceFingerprint(root), compilerInputs };
}
async function outputHashes(root) {
  if (required.some((p) => !existsSync(join(root, p))))
    throw new Error('MISSING_BUILD_ENTRY');
  const paths = required.filter(
    (p) => p.startsWith('packages/') || p === 'tools/backend-cli.mjs',
  );
  for (const w of workspaces)
    for (const f of filesBelow(join(root, w, 'dist'))) {
      const p = w + '/dist/' + f;
      if (p !== receiptPath) paths.push(p);
    }
  const files = {};
  for (const p of paths.sort()) files[p] = await shaFile(join(root, p));
  return files;
}
function validate(receipt) {
  if (
    receipt?.schemaVersion !== 2 ||
    !receipt.source?.files ||
    !receipt.compilerInputs ||
    !receipt.files ||
    !Object.keys(receipt.compilerInputs).length ||
    receipt.source.fingerprint !==
      shaBytes(JSON.stringify(receipt.source.files))
  )
    throw new Error('BUILD_PROVENANCE_REQUIRED');
  for (const map of [
    receipt.source.files,
    receipt.compilerInputs,
    receipt.files,
  ])
    for (const [p, h] of Object.entries(map))
      if (!portablePath(p) || !/^[a-f0-9]{64}$/.test(h))
        throw new Error('BUILD_PROVENANCE_REQUIRED');
  if (required.some((p) => !Object.hasOwn(receipt.files, p)))
    throw new Error('MISSING_BUILD_ENTRY');
}
export async function recordBuildReceipt(root, before) {
  const after = await captureBuildInputs(root);
  if (!equal(before, after)) throw new Error('BUILD_INPUTS_CHANGED');
  const value = {
    schemaVersion: 2,
    hostVersion: '0.1.0',
    ...before,
    files: await outputHashes(root),
  };
  validate(value);
  writeJson(join(root, receiptPath), value);
  return value;
}
export async function verifyBuildReceiptEvidence(root) {
  let receipt, sha256;
  try {
    const bytes = readFileSync(join(root, receiptPath));
    receipt = JSON.parse(bytes.toString('utf8'));
    sha256 = shaBytes(bytes);
  } catch {
    throw new Error('BUILD_PROVENANCE_REQUIRED');
  }
  validate(receipt);
  if (
    !equal(
      { source: receipt.source, compilerInputs: receipt.compilerInputs },
      await captureBuildInputs(root),
    )
  )
    throw new Error('STALE_BUILD_INPUTS');
  if (!equal(receipt.files, await outputHashes(root)))
    throw new Error('BUILD_OUTPUT_MISMATCH');
  // The digest identifies the bytes used for this validation, not a second
  // path read or a serialization of the parsed object.
  return { receipt, sha256 };
}
export async function verifyBuildReceipt(root) {
  return (await verifyBuildReceiptEvidence(root)).receipt;
}
export async function verifyPackagedBuild(root, manifest) {
  let receipt;
  try {
    receipt = jsonFile(join(root, receiptPath));
  } catch {
    throw new Error('BUILD_PROVENANCE_REQUIRED');
  }
  validate(receipt);
  if (receipt.source.fingerprint !== manifest.sourceFingerprint)
    throw new Error('PACKAGED_BUILD_SOURCE_MISMATCH');
  if (
    manifest.files?.[receiptPath] !== (await shaFile(join(root, receiptPath)))
  )
    throw new Error('BUILD_OUTPUT_MISMATCH');
  for (const [p, h] of Object.entries(receipt.files)) {
    const shipped = p.startsWith('packages/contracts/')
      ? p.replace('packages/contracts/', 'node_modules/@pdf-of-view/contracts/')
      : p;
    if (manifest.files?.[shipped] !== h)
      throw new Error('BUILD_OUTPUT_MISMATCH');
  }
  return receipt;
}
