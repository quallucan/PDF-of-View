import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  cpSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  mkdtempSync,
  rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import {
  canonicalMigrationSql,
  MIGRATION_TEXT_FORMAT,
} from '../../services/host/src/storage/migration-text.js';
import { MIGRATION_FILES } from '../../services/host/src/storage/migrations.js';
import { fixture, hash } from './fixtures.js';
let f: ReturnType<typeof fixture>;
// This is a compiler/build fixture, not the Unicode/& library-path acceptance fixture.
// Control Node24.13 cannot resolve copied TypeScript under that non-ASCII temp prefix.
beforeEach(() => {
  const root = mkdtempSync(join(tmpdir(), 'pov-b03-migration-text-'));
  f = { root, dispose: () => rmSync(root, { recursive: true, force: true }) };
});
afterEach(() => f.dispose());
describe('B03-R1-01 versioned migration text and real build emission', () => {
  it.each(['LF', 'CRLF', 'CR'])('uses canonical LF v1 for %s text', (kind) => {
    const lf = '-- synthetic migration\nSELECT 1;\n',
      input =
        kind === 'LF' ? lf : lf.replace(/\n/g, kind === 'CRLF' ? '\r\n' : '\r');
    expect(MIGRATION_TEXT_FORMAT).toBe('utf8-lf-v1');
    expect(canonicalMigrationSql(input)).toBe(lf);
  });
  it.each(['\ufeffSELECT 1;', 'SELECT \0;'])(
    'rejects ambiguous BOM/NUL text rather than changing migration identity',
    (sql) => {
      expect(() => canonicalMigrationSql(sql)).toThrow(
        'INVALID_MIGRATION_TEXT',
      );
    },
  );
  it('preserves actual DDL differences in the canonical checksum', () => {
    expect(hash(Buffer.from(canonicalMigrationSql('SELECT 1;\r\n')))).not.toBe(
      hash(Buffer.from(canonicalMigrationSql('SELECT 2;\n'))),
    );
  });
  it('emits identical migration bytes from isolated LF and CRLF source trees using the actual build', () => {
    const repo = fileURLToPath(new URL('../../', import.meta.url));
    const put = (path: string, data: string | Buffer) => {
      mkdirSync(dirname(join(f.root, path)), { recursive: true });
      writeFileSync(join(f.root, path), data);
    };
    mkdirSync(join(f.root, 'node_modules'), { recursive: true });
    cpSync(
      dirname(
        createRequire(import.meta.url).resolve('typescript/package.json'),
      ),
      join(f.root, 'node_modules/typescript'),
      { recursive: true },
    );
    for (const name of [
      'build.mjs',
      'build-provenance.mjs',
      'analysis-runtime.mjs',
      'backend-cli.mjs',
      'runtime-common.mjs',
    ])
      put('tools/' + name, readFileSync(join(repo, 'tools', name)));
    put('LICENSE', readFileSync(join(repo, 'LICENSE')));
    put('package.json', '{"private":true,"type":"module"}');
    put('package-lock.json', '{}');
    put('tsconfig.json', '{}');
    put('tsconfig.base.json', '{}');
    put('vitest.config.ts', 'export {};');
    put('vitest.live.config.ts', 'export {};');
    put(
      'packages/contracts/src/model-security.mjs',
      'export const fixture=true;',
    );
    put(
      'packages/contracts/src/model-security.d.mts',
      'export const fixture:boolean;',
    );
    for (const workspace of ['host', 'agent-worker', 'parser-worker']) {
      put(
        `services/${workspace}/package.json`,
        JSON.stringify({ private: true, type: 'module' }),
      );
      put(
        `services/${workspace}/tsconfig.json`,
        JSON.stringify({
          compilerOptions: {
            rootDir: 'src',
            outDir: 'dist',
            declaration: true,
            target: 'ES2022',
            module: 'NodeNext',
            moduleResolution: 'NodeNext',
            types: [],
            lib: ['ES2022'],
          },
          include: ['src/**/*.ts'],
        }),
      );
      put(
        `services/${workspace}/src/${workspace === 'agent-worker' ? 'bootstrap' : 'main'}.ts`,
        'export const fixture = true;\n',
      );
    }
    put(
      'services/host/src/storage/database.ts',
      'export const storage = true;\n',
    );
    // Build-only fixture modules, not fake parser acceptance results.
    for (const path of [
      'services/parser-worker/coordinates',
      'services/parser-worker/pdfjs-text',
      'services/parser-worker/layout',
      'services/parser-worker/policy',
      'services/parser-worker/errors',
      'services/host/parsing/artifacts',
      'services/host/parsing/parser-service',
      'services/host/parsing/worker-client',
      'services/host/parsing/errors',
      'services/host/storage/parsing-contracts',
      'services/host/library/metadata',
      'services/host/library/history-query',
      'services/host/library/library-service',
      'services/host/ipc/server',
      'services/host/ipc/methods',
      'services/host/jobs/state-machine',
      'services/host/jobs/job-runner',
      'services/host/models/model-service',
      'services/host/models/credential-broker',
      'services/host/analysis/types',
      'services/host/analysis/context-builder',
      'services/host/analysis/candidate-rules',
      'services/host/analysis/validator',
      'services/host/analysis/validation-report',
      'services/host/analysis/result-v2',
      'services/host/analysis/orchestrator-v2',
      'services/host/analysis/repair-feedback',
      'services/host/analysis/budget',
      'services/host/analysis/classification',
      'services/host/analysis/orchestrator',
      'services/host/analysis/source',
      'services/host/analysis/service',
      'services/agent-worker/pi-adapter',
      'services/agent-worker/response-budget',
      'services/agent-worker/resource-loader',
      'services/agent-worker/tools',
    ]) {
      const slash = path.indexOf('/', path.indexOf('/') + 1);
      put(
        path.slice(0, slash) + '/src/' + path.slice(slash + 1) + '.ts',
        'export const fixture = true;\n',
      );
    }
    // Build-only constant list; the real build must copy every declared migration.
    put(
      'services/host/src/storage/migrations.ts',
      'export const MIGRATION_FILES=' +
        JSON.stringify(MIGRATION_FILES) +
        ' as const;\n',
    );
    put('docs/licenses/vendor/pdfjs-6.5.438-runtime.json', '{}');
    put(
      'services/host/src/storage/migration-text.ts',
      readFileSync(join(repo, 'services/host/src/storage/migration-text.ts')),
    );
    put(
      'packages/contracts/package.json',
      '{"name":"@pdf-of-view/contracts","private":true,"type":"module"}',
    );
    for (const name of [
      'envelope',
      'paper',
      'document-version',
      'parse-artifact',
      'evidence-block',
      'history-card',
      'classification',
      'analysis-result',
      'commands',
      'events',
    ])
      put(`packages/contracts/schema/${name}.schema.json`, '{}');
    // Current required contract bytes; this remains a build-only migration test.
    for (const file of [
      'schema/analysis-candidate-v2.schema.json',
      'schema/analysis-result-v2.schema.json',
      'src/analysis-contract.mjs',
      'src/analysis-contract.d.mts',
      'schema/analysis-attempt-ledger-v1.schema.json',
      'src/analysis-attempt-ledger.mjs',
      'src/analysis-attempt-ledger.d.mts',
    ])
      put(
        'packages/contracts/' + file,
        readFileSync(join(repo, 'packages/contracts', file)),
      );
    // Build-only synthetic resources; no parser/model semantic acceptance.
    for (const file of [
      'packages/harness/manifest-v2.json',
      'packages/harness/prompts/overview-v2.md',
      'packages/harness/prompts/section-detail-v2.md',
      'packages/harness/manifest.json',
      'packages/harness/prompts/overview.md',
      'packages/harness/prompts/section-detail.md',
    ])
      put(file, 'fixture');
    const lf = Object.fromEntries(
      MIGRATION_FILES.map((file) => [
        file,
        readFileSync(
          join(repo, 'services/host/src/storage/migrations', file),
          'utf8',
        ).replace(/\r\n?/g, '\n'),
      ]),
    );
    const build = () => {
      const r = spawnSync(process.execPath, ['tools/build.mjs'], {
        cwd: f.root,
        encoding: 'utf8',
        timeout: 30000,
        killSignal: 'SIGKILL',
        shell: false,
      });
      expect(r.error).toBeUndefined();
      expect(r.status, (r.stdout ?? '') + (r.stderr ?? '')).toBe(0);
      return Object.fromEntries(
        MIGRATION_FILES.map((file) => [
          file,
          readFileSync(
            join(f.root, 'services/host/dist/storage/migrations', file),
          ),
        ]),
      );
    };
    for (const file of MIGRATION_FILES)
      put('services/host/src/storage/migrations/' + file, lf[file]!);
    const fromLF = build();
    for (const file of MIGRATION_FILES)
      put(
        'services/host/src/storage/migrations/' + file,
        lf[file]!.replace(/\n/g, '\r\n'),
      );
    const fromCRLF = build();
    for (const file of MIGRATION_FILES) {
      expect(fromLF[file]).toEqual(Buffer.from(lf[file]!));
      expect(fromCRLF[file]).toEqual(fromLF[file]);
      expect(hash(fromLF[file]!)).toBe(hash(fromCRLF[file]!));
    }
  }, 90000);
});
