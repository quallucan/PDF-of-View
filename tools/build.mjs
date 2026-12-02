import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  rmSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { captureBuildInputs, recordBuildReceipt } from './build-provenance.mjs';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
async function build() {
  const before = await captureBuildInputs(root);
  const workspaces = [
    'services/host',
    'services/agent-worker',
    'services/parser-worker',
    'packages/contracts',
  ];
  for (const workspace of workspaces)
    rmSync(join(root, workspace, 'dist'), { recursive: true, force: true });
  for (const workspace of workspaces.filter(
    (w) => w !== 'packages/contracts',
  )) {
    const child = spawnSync(
      process.execPath,
      [
        join(root, 'node_modules/typescript/bin/tsc'),
        '-p',
        workspace + '/tsconfig.json',
      ],
      { cwd: root, stdio: 'inherit', shell: false },
    );
    if (child.status !== 0) throw new Error('WORKSPACE_BUILD_FAILED');
  }
  copyFileSync(
    join(root, 'docs/licenses/vendor/pdfjs-6.5.438-runtime.json'),
    join(root, 'services/parser-worker/dist/pdfjs-resource-manifest.json'),
  );
  mkdirSync(join(root, 'services/host/dist/storage/migrations'), {
    recursive: true,
  });
  const { canonicalMigrationSql } = await import(
    pathToFileURL(join(root, 'services/host/dist/storage/migration-text.js'))
      .href
  );
  const { MIGRATION_FILES } = await import(
    pathToFileURL(join(root, 'services/host/dist/storage/migrations.js')).href
  );
  for (const file of MIGRATION_FILES)
    writeFileSync(
      join(root, 'services/host/dist/storage/migrations', file),
      canonicalMigrationSql(
        readFileSync(
          join(root, 'services/host/src/storage/migrations', file),
          'utf8',
        ),
      ),
      'utf8',
    );
  for (const workspace of workspaces) {
    mkdirSync(join(root, workspace, 'dist'), { recursive: true });
    copyFileSync(join(root, 'LICENSE'), join(root, workspace, 'dist/LICENSE'));
  }
  return JSON.stringify(await recordBuildReceipt(root, before));
}
try {
  if (process.argv.slice(2).some((a) => a !== '--reproducible'))
    throw new Error('UNKNOWN_BUILD_ARGUMENT');
  const first = await build();
  if (process.argv.includes('--reproducible') && first !== (await build()))
    throw new Error('NON_REPRODUCIBLE_BUILD');
  console.log(
    process.argv.includes('--reproducible')
      ? 'Host build repeated with identical input/output hashes'
      : 'Host build complete with input/output provenance',
  );
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
