// Copyright (c) 2026 quallucan · MIT
// Build ONLY the reading-lite subset from the current sources; never build or delete old dist/artifacts.
import fs from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import ts from 'typescript';
import { build } from 'esbuild';
const here = dirname(fileURLToPath(import.meta.url)),
  repo = dirname(here),
  label = process.argv[2] ?? 'demo-win-x64';
if (!/^[a-z0-9][a-z0-9-]{0,48}$/.test(label) || process.argv.length > 3)
  throw Error('Use a new build label, e.g. windows-sample-2');
const sha = (b) => createHash('sha256').update(b).digest('hex');
if (
  process.platform !== 'win32' ||
  process.arch !== 'x64' ||
  process.version !== 'v24.22.2' ||
  sha(fs.readFileSync(process.execPath)) !==
    '1c331340fa6cac5e4294725959070a143fa0507195a78ad77eed7943f719aac9'
)
  throw Error(
    'Use the verified Windows x64 Node 24.22.2 (see reading-lite/README.md)',
  );
const dir = join(here, 'dist', label),
  pkg = join(dir, 'ReadingLite');
fs.mkdirSync(dirname(dir), { recursive: true });
fs.mkdirSync(dir);
fs.mkdirSync(pkg);
const put = (dest, data) => {
  const f = join(pkg, dest);
  fs.mkdirSync(dirname(f), { recursive: true });
  fs.writeFileSync(f, data, { flag: 'wx' });
};
const copy = (src, dest = src) => put(dest, fs.readFileSync(join(repo, src)));
const json = (f, x) => put(f, JSON.stringify(x, null, 2) + '\n');
json('package.json', {
  name: 'reading-lite-offline-sample',
  private: true,
  type: 'module',
});
copy('LICENSE');
put('runtime/node.exe', fs.readFileSync(process.execPath));
put(
  'runtime/LICENSE',
  fs.readFileSync(join(dirname(process.execPath), 'LICENSE')),
);
const metadata = {};
const hostFiles = [
  'import/errors',
  'import/doi',
  'import/pdf-inspect',
  'import/pdf-inspect-worker',
  'platform/paths',
  'platform/process-supervisor',
  'library/metadata',
  'storage/blob-store',
  'storage/safety',
  'storage/contracts',
  'storage/parsing-contracts',
  'parsing/artifacts',
  'parsing/errors',
  'parsing/worker-client',
];
for (const [service, files] of [
  ['host', hostFiles],
  [
    'parser-worker',
    ['main', 'coordinates', 'errors', 'layout', 'policy', 'pdfjs-text'],
  ],
]) {
  for (const name of files) {
    const src = `services/${service}/src/${name}.ts`,
      dest = src.replace('/src/', '/dist/').replace(/\.ts$/, '.js');
    const { outputText } = ts.transpileModule(
      fs.readFileSync(join(repo, src), 'utf8'),
      {
        compilerOptions: {
          target: ts.ScriptTarget.ES2023,
          module: ts.ModuleKind.ESNext,
        },
      },
    );
    put(dest, outputText);
    if (service === 'parser-worker') metadata[dest] = sha(outputText);
  }
}
const policy = fs.readFileSync(
  join(repo, 'docs/licenses/vendor/pdfjs-6.5.438-runtime.json'),
);
const policyPath = 'services/parser-worker/dist/pdfjs-resource-manifest.json';
put(policyPath, policy);
metadata[policyPath] = sha(policy);
json('services/host/dist/build-manifest.json', {
  schemaVersion: 2,
  scope: 'reading-lite / parser subset only',
  files: metadata,
});
for (const [f, h] of Object.entries(JSON.parse(policy).files)) {
  const path = 'node_modules/pdfjs-dist/' + f,
    b = fs.readFileSync(join(repo, path));
  if (sha(b) !== h) throw Error('PDFJS_INPUT_MISMATCH');
  put(path, b);
}
copy('node_modules/pdf-lib/dist/pdf-lib.min.js');
copy('node_modules/pdf-lib/LICENSE.md');
copy('node_modules/pdf-lib/package.json');
const contracts = 'node_modules/@pdf-of-view/contracts/',
  exports = {};
for (const s of [
  'paper',
  'document-version',
  'classification',
  'history-card',
  'parse-artifact',
  'evidence-block',
]) {
  const src = 'packages/contracts/schema/' + s + '.schema.json',
    dest = contracts + 'schema/' + s + '.json';
  if (s === 'parse-artifact' || s === 'evidence-block') {
    // Only these private copies admit the opt-in local page profile.
    const schema = JSON.parse(fs.readFileSync(join(repo, src), 'utf8')),
      profiles = [schema.properties.configVersion];
    if (s === 'parse-artifact')
      profiles.push(
        schema.$defs.config.properties.version,
        schema.$defs.candidate.properties.configVersion,
      );
    for (const prop of profiles) {
      if (prop.const !== 'digital-text-v1') throw Error('LITE_SCHEMA_DRIFT');
      prop.enum = [prop.const, 'reading-lite-page-v1'];
      delete prop.const;
    }
    json(dest, schema);
  } else copy(src, dest);
  exports['./schema/' + s] = './schema/' + s + '.json';
}
json(contracts + 'package.json', { name: '@pdf-of-view/contracts', exports });
const deps = new Set();
async function bundle(entry, out) {
  const r = await build({
    absWorkingDir: repo,
    entryPoints: [entry],
    outfile: join(pkg, out),
    bundle: true,
    platform: 'node',
    target: 'node24',
    format: 'cjs',
    minify: true,
    metafile: true,
    logLevel: 'silent',
  });
  for (const o of Object.values(r.metafile.outputs))
    for (const [k, x] of Object.entries(o.inputs))
      if (x.bytesInOutput && k.startsWith('node_modules/'))
        deps.add(k.match(/^node_modules\/((?:@[^/]+\/)?[^/]+)/)[1]);
}
await bundle('node_modules/ajv/dist/ajv.js', 'node_modules/ajv/impl.cjs');
json('node_modules/ajv/package.json', {
  name: 'ajv',
  type: 'module',
  exports: './index.js',
});
put(
  'node_modules/ajv/index.js',
  "import ajv from './impl.cjs'; export const Ajv=ajv.Ajv;\n",
);
await bundle('reading-lite/app/pi-worker.mjs', 'app/pi-worker.cjs');
for (const name of [
  'archive',
  'card',
  'fixed-provider',
  'host',
  'pdf',
  'pi-bridge',
  'pi-policy',
  'pi-sse',
  'presentation',
  'reader',
  'reading-profile',
  'store',
])
  copy('reading-lite/app/' + name + '.mjs', 'app/' + name + '.mjs');
copy(
  'docs/design/reading-lite/first-card.prompt.md',
  'app/first-card.prompt.md',
);
copy(
  'tests/fixtures/analysis/conference-review.pdf',
  'sample/conference-review.pdf',
);
for (const name of [
  'pdfjs-6.5.438-Adobe-CMaps-LICENSE.txt',
  'pdfjs-6.5.438-Apache-2.0-LICENSE.txt',
  'pdfjs-6.5.438-Foxit-LICENSE.txt',
  'core-js-3.51.0-LICENSE.txt',
  'pako-1.0.11-zlib-NOTICE.txt',
  'pi-1.4.0-LICENSE.txt',
])
  copy('docs/licenses/vendor/' + name, 'notices/' + name);
for (const [src, dest] of [
  ['@pdf-lib/standard-fonts/LICENSE.md', 'standard-fonts-MIT.md'],
  ['@pdf-lib/upng/LICENSE', 'upng-MIT.txt'],
  ['pdf-lib/node_modules/tslib/LICENSE.txt', 'tslib-LICENSE.txt'],
  [
    'pdf-lib/node_modules/tslib/CopyrightNotice.txt',
    'tslib-CopyrightNotice.txt',
  ],
])
  copy('node_modules/' + src, 'notices/' + dest);
const components = [];
for (const d of [...deps].sort()) {
  const p = 'node_modules/' + d,
    def = JSON.parse(fs.readFileSync(join(repo, p, 'package.json')));
  components.push({ name: d, version: def.version, license: def.license });
  const matches = fs
    .readdirSync(join(repo, p))
    .filter((x) => /^(?:licen[cs]e|notice)(?:\..*|$)/i.test(x));
  for (const l of matches)
    copy(p + '/' + l, 'notices/' + d.replace(/[@/]/g, '_') + '-' + l);
}
json('notices/bundled-js.json', components);
copy('reading-lite/QUICKSTART.txt', 'QUICKSTART.txt');
const sys = process.env.SystemRoot;
execFileSync(
  join(sys, 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'),
  [
    '/nologo',
    '/utf8output',
    '/codepage:65001',
    '/target:winexe',
    '/platform:x64',
    '/optimize+',
    '/r:System.Windows.Forms.dll',
    '/r:System.Drawing.dll',
    '/r:System.Web.Extensions.dll',
    '/out:' + join(pkg, 'ReadingLite.exe'),
    join(here, 'ui/ReadingLite.cs'),
  ],
  { stdio: 'inherit' },
);
const zip = join(dir, 'ReadingLite-win-x64.zip');
const programFiles = fs
  .readdirSync(pkg, { recursive: true })
  .filter((f) => fs.statSync(join(pkg, f)).isFile())
  .map((f) => f.split(/[\\/]/).join('/'))
  .sort();
json('program-files.json', {
  schemaVersion: 1,
  files: programFiles.map((path) => ({
    path,
    sha256: sha(fs.readFileSync(join(pkg, path))),
  })),
});
execFileSync(join(sys, 'System32/tar.exe'), [
  '-a',
  '-cf',
  zip,
  '-C',
  dir,
  'ReadingLite',
]);
const sizes = {};
for (const f of fs.readdirSync(pkg, { recursive: true })) {
  const p = join(pkg, f),
    st = fs.statSync(p);
  if (st.isFile()) {
    const g = f.split(/[\\/]/)[0];
    sizes[g] = (sizes[g] ?? 0) + st.size;
  }
}
const report = {
  node: process.version,
  zipBytes: fs.statSync(zip).size,
  unpackedBytes: Object.values(sizes).reduce((a, b) => a + b, 0),
  zipSha256: sha(fs.readFileSync(zip)),
  sizes,
};
fs.writeFileSync(
  join(dir, 'sizes.json'),
  JSON.stringify(report, null, 2) + '\n',
  { flag: 'wx' },
);
console.log(relative(repo, zip), JSON.stringify(report));
