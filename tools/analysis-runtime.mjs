import {
  lstatSync,
  readFileSync,
  mkdirSync,
  writeFileSync,
  realpathSync,
} from 'node:fs';
import { join, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { filesBelow } from './runtime-common.mjs';
export const ANALYSIS_RUNTIME_FILES = Object.freeze([
  'packages/harness/manifest-v2.json',
  'packages/harness/manifest.json',
  'packages/harness/prompts/overview-v2.md',
  'packages/harness/prompts/overview.md',
  'packages/harness/prompts/section-detail-v2.md',
  'packages/harness/prompts/section-detail.md',
]);
const sha = (b) => createHash('sha256').update(b).digest('hex');
export function copyAnalysisResources(root, output) {
  const source = join(realpathSync(root), 'packages/harness'),
    actual = filesBelow(source),
    expected = ANALYSIS_RUNTIME_FILES.map((p) =>
      p.slice('packages/harness/'.length),
    );
  if (JSON.stringify(actual) !== JSON.stringify(expected))
    throw Error('ANALYSIS_HARNESS_FILES_INVALID');
  const manifest = JSON.parse(
    readFileSync(join(source, 'manifest.json'), 'utf8'),
  );
  if (
    manifest.schemaVersion !== 1 ||
    manifest.id !== 'pdf-of-view-analysis' ||
    manifest.harnessVersion !== 'b09-analysis-3' ||
    Object.keys(manifest.resources ?? {})
      .sort()
      .join('|') !== 'prompts/overview.md|prompts/section-detail.md'
  )
    throw Error('ANALYSIS_HARNESS_INVALID');
  const buffers = new Map(
    ANALYSIS_RUNTIME_FILES.map((f) => [f, readFileSync(join(root, f))]),
  );
  for (const f of ['prompts/overview.md', 'prompts/section-detail.md'])
    if (sha(buffers.get('packages/harness/' + f)) !== manifest.resources[f])
      throw Error('ANALYSIS_HARNESS_INVALID');
  for (const [file, key] of [
    ['analysis-result', 'analysisSchemaSha256'],
    ['classification', 'classificationSchemaSha256'],
  ])
    if (
      sha(
        readFileSync(
          join(root, 'packages/contracts/schema/' + file + '.schema.json'),
        ),
      ) !== manifest[key]
    )
      throw Error('ANALYSIS_HARNESS_INVALID');
  const v2 = JSON.parse(buffers.get('packages/harness/manifest-v2.json'));
  if (
    v2.schemaVersion !== 1 ||
    v2.id !== 'pdf-of-view-analysis' ||
    v2.harnessVersion !== 'b09-analysis-4' ||
    Object.keys(v2.resources ?? {})
      .sort()
      .join('|') !== 'prompts/overview-v2.md|prompts/section-detail-v2.md'
  )
    throw Error('ANALYSIS_HARNESS_INVALID');
  for (const f of ['prompts/overview-v2.md', 'prompts/section-detail-v2.md'])
    if (sha(buffers.get('packages/harness/' + f)) !== v2.resources[f])
      throw Error('ANALYSIS_HARNESS_INVALID');
  for (const [file, key] of [
    ['analysis-result-v2', 'analysisSchemaSha256'],
    ['analysis-candidate-v2', 'candidateSchemaSha256'],
    ['classification', 'classificationSchemaSha256'],
  ])
    if (
      sha(
        readFileSync(
          join(root, 'packages/contracts/schema/' + file + '.schema.json'),
        ),
      ) !== v2[key]
    )
      throw Error('ANALYSIS_HARNESS_INVALID');
  for (const [file, bytes] of buffers) {
    const target = join(output, file);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, bytes, { flag: 'wx' });
  }
  return Object.fromEntries([...buffers].map(([f, b]) => [f, sha(b)]));
}

export function copyBackendCli(root, output) {
  const from = join(root, 'tools/backend-cli.mjs');
  if (lstatSync(from).isSymbolicLink() || !lstatSync(from).isFile())
    throw Error('UNSAFE_BACKEND_CLI');
  const bytes = readFileSync(from),
    to = join(output, 'tools/backend-cli.mjs');
  mkdirSync(dirname(to), { recursive: true });
  writeFileSync(to, bytes, { flag: 'wx' });
  return sha(bytes);
}
