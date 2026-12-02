import { copyAnalysisResources, copyBackendCli } from './analysis-runtime.mjs';
import {
  cpSync,
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  realpathSync,
  readFileSync,
  writeFileSync,
  chmodSync,
} from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, relative, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  verifyBuildReceipt,
  verifyPackagedBuild,
} from './build-provenance.mjs';
import { auditWindowsImports } from './windows-imports.mjs';
import {
  projectRoot,
  jsonFile,
  shaFile,
  portablePath,
  payloadHashes,
  sourceFingerprint,
  writeJson,
  cliOptions,
} from './runtime-common.mjs';
const runtime = () =>
  jsonFile(join(projectRoot, 'platform/runtime/manifest.json'));
export function targetConfig(target) {
  const c = runtime().targets[target];
  if (!c) throw new Error('UNSUPPORTED_RUNTIME_TARGET');
  return c;
}
export function launcherText(target, entry) {
  targetConfig(target);
  if (!portablePath(entry)) throw new Error('INVALID_BUNDLE_ENTRY');
  if (target.startsWith('win32-'))
    return (
      '@echo off\r\nsetlocal DisableDelayedExpansion\r\nset "NODE_OPTIONS="\r\nset "NODE_PATH="\r\nset "NODE_TLS_REJECT_UNAUTHORIZED="\r\n"%~dp0..\\runtime\\node.exe" "%~dp0..\\' +
      entry.replaceAll('/', '\\') +
      '" %*\r\nexit /b %ERRORLEVEL%\r\n'
    );
  return (
    '#!/bin/sh\nset -eu\nunset NODE_OPTIONS NODE_PATH NODE_TLS_REJECT_UNAUTHORIZED\nscript_dir=${0%/*}\n[ "$script_dir" != "$0" ] || script_dir=.\nbase=$(CDPATH= cd -- "$script_dir/.." && pwd -P)\nexec "$base/runtime/node" "$base/' +
    entry +
    '" "$@"\n'
  );
}
function parserResourcePolicy() {
  const legal = jsonFile(
      join(projectRoot, 'docs/licenses/vendor/manifest.json'),
    ),
    file = legal.runtimeSubsets?.['pdfjs-dist@6.5.438'];
  if (typeof file !== 'string' || !portablePath(file))
    throw new Error('PARSER_RESOURCE_POLICY_REQUIRED');
  const policy = jsonFile(join(projectRoot, 'docs/licenses/vendor', file));
  const allowed = (p) =>
    [
      'package.json',
      'LICENSE',
      'legacy/build/pdf.mjs',
      'legacy/build/pdf.worker.mjs',
      'cmaps/LICENSE',
      'standard_fonts/LICENSE_FOXIT',
    ].includes(p) ||
    /^cmaps\/[A-Za-z0-9_-]+\.bcmap$/.test(p) ||
    /^standard_fonts\/Foxit[A-Za-z0-9]+\.pfb$/.test(p);
  if (
    policy.schemaVersion !== 1 ||
    policy.package !== 'pdfjs-dist' ||
    policy.version !== '6.5.438' ||
    !policy.files ||
    Array.isArray(policy.files) ||
    Object.keys(policy.files).length !== 184 ||
    Object.entries(policy.files).some(
      ([p, h]) =>
        !portablePath(p) ||
        !allowed(p) ||
        typeof h !== 'string' ||
        !/^[a-f0-9]{64}$/.test(h),
    ) ||
    [
      'package.json',
      'LICENSE',
      'legacy/build/pdf.mjs',
      'legacy/build/pdf.worker.mjs',
      'cmaps/LICENSE',
      'standard_fonts/LICENSE_FOXIT',
    ].some((p) => !Object.hasOwn(policy.files, p))
  )
    throw new Error('INVALID_PARSER_RESOURCE_POLICY');
  return policy;
}
export function includeDependencyResource(packageName, resource) {
  if (packageName !== 'pdfjs-dist') return true;
  return (
    typeof resource === 'string' &&
    portablePath(resource) &&
    Object.hasOwn(parserResourcePolicy().files, resource)
  );
}
export function includeOptionalDependency(packageName, dependencyName) {
  return !(
    packageName === 'pdfjs-dist' && dependencyName === '@napi-rs/canvas'
  );
}
export function validateParserNotices(
  vendorDirectory = join(projectRoot, 'docs/licenses/vendor'),
) {
  const required = [
    'pdfjs-6.5.438-Apache-2.0-LICENSE.txt',
    'pdfjs-6.5.438-Adobe-CMaps-LICENSE.txt',
    'pdfjs-6.5.438-Foxit-LICENSE.txt',
    'core-js-3.51.0-LICENSE.txt',
  ];
  let policy, legal;
  try {
    policy = jsonFile(join(vendorDirectory, 'pdfjs-6.5.438-runtime.json'));
    legal = jsonFile(join(vendorDirectory, 'manifest.json'));
  } catch {
    throw new Error('PARSER_NOTICE_REQUIRED');
  }
  if (
    legal.runtimeSubsets?.['pdfjs-dist@6.5.438'] !==
      'pdfjs-6.5.438-runtime.json' ||
    !Array.isArray(policy.requiredNotices) ||
    JSON.stringify(policy.requiredNotices) !== JSON.stringify(required) ||
    !Array.isArray(policy.sources) ||
    policy.sources.length !== 4 ||
    required.some(
      (name) => !legal.supplements?.['pdfjs-dist@6.5.438']?.includes(name),
    )
  )
    throw new Error('PARSER_NOTICE_REQUIRED');
  for (let i = 0; i < required.length; i++) {
    const name = required[i],
      source = policy.sources.find((s) => s.file === name),
      file = join(vendorDirectory, name);
    if (
      !source ||
      source.license !==
        ['Apache-2.0', 'BSD-3-Clause', 'BSD-3-Clause', 'MIT'][i] ||
      typeof source.sha256 !== 'string' ||
      !/^[a-f0-9]{64}$/.test(source.sha256) ||
      !existsSync(file) ||
      !lstatSync(file).isFile() ||
      lstatSync(file).isSymbolicLink()
    )
      throw new Error('PARSER_NOTICE_REQUIRED');
    if (
      createHash('sha256').update(readFileSync(file)).digest('hex') !==
      source.sha256
    )
      throw new Error('PARSER_NOTICE_HASH_MISMATCH');
  }
}
function copyTree(source, destination, stripTypes = false) {
  if (lstatSync(source).isSymbolicLink())
    throw new Error('SYMLINK_IN_BUILD_INPUT');
  if (lstatSync(source).isDirectory()) {
    mkdirSync(destination, { recursive: true });
    for (const f of readdirSync(source)) {
      if (
        ['node_modules', '.git', '.bin'].includes(f) ||
        (stripTypes && /\.map$|\.d\.(?:ts|mts|cts)$/.test(f))
      )
        continue;
      copyTree(join(source, f), join(destination, f), stripTypes);
    }
  } else {
    mkdirSync(dirname(destination), { recursive: true });
    copyFileSync(source, destination);
  }
}
export function copyDependencyResources(packageName, source, destination) {
  if (packageName !== 'pdfjs-dist')
    return copyTree(
      source,
      destination,
      packageName !== '@pdf-of-view/contracts',
    );
  validateParserNotices();
  const meta = jsonFile(join(source, 'package.json')),
    policy = parserResourcePolicy();
  if (meta.name !== 'pdfjs-dist' || meta.version !== policy.version)
    throw new Error('UNADMITTED_PARSER_PACKAGE_VERSION');
  const root = realpathSync(source),
    entries = Object.entries(policy.files);
  for (const [p] of entries) {
    const input = join(root, p);
    if (!existsSync(input) || !lstatSync(input).isFile())
      throw new Error('PARSER_RESOURCE_MISSING');
    let current = root;
    for (const segment of p.split('/')) {
      current = join(current, segment);
      if (lstatSync(current).isSymbolicLink())
        throw new Error('UNSAFE_PARSER_RESOURCE');
    }
    const rel = relative(root, realpathSync(input)).replaceAll('\\', '/');
    if (rel !== p) throw new Error('UNSAFE_PARSER_RESOURCE');
  }
  for (const [p, expected] of entries) {
    const bytes = readFileSync(join(root, p));
    if (createHash('sha256').update(bytes).digest('hex') !== expected)
      throw new Error('PARSER_RESOURCE_HASH_MISMATCH');
    const target = join(destination, p);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, bytes, { flag: 'wx' });
  }
}
function findPackage(name, from) {
  let current = from;
  while (true) {
    const path = join(current, 'node_modules', name);
    if (existsSync(join(path, 'package.json'))) return realpathSync(path);
    const next = dirname(current);
    if (next === current)
      throw new Error('PRODUCTION_DEPENDENCY_MISSING:' + name);
    current = next;
  }
}
export function productionClosure(platform) {
  const found = new Map();
  const visited = new Set();
  function visit(dir) {
    dir = realpathSync(dir);
    if (visited.has(dir)) return;
    visited.add(dir);
    const meta = jsonFile(join(dir, 'package.json'));
    const own =
      dir === join(projectRoot, 'services/host') ||
      dir === join(projectRoot, 'services/agent-worker') ||
      dir === join(projectRoot, 'services/parser-worker');
    if (!own) {
      let destination = relative(projectRoot, dir).replaceAll('\\', '/');
      if (!destination.startsWith('node_modules/'))
        destination = 'node_modules/' + meta.name;
      found.set(destination, { dir, meta });
    }
    for (const [name] of Object.entries(meta.dependencies ?? {})) {
      if (platform !== 'darwin' && name === '@napi-rs/keyring') continue;
      visit(findPackage(name, dir));
    }
    for (const [name] of Object.entries(meta.optionalDependencies ?? {})) {
      if (!includeOptionalDependency(meta.name, name)) continue;
      let p;
      try {
        p = findPackage(name, dir);
      } catch {
        continue;
      }
      visit(p);
    }
  }
  visit(join(projectRoot, 'services/host'));
  visit(join(projectRoot, 'services/agent-worker'));
  visit(join(projectRoot, 'services/parser-worker'));
  return found;
}
export async function finalizeBundle(root, metadata) {
  const files = await payloadHashes(root);
  const manifest = { schemaVersion: 1, ...metadata, files };
  writeJson(join(root, 'bundle-manifest.json'), manifest);
  return manifest;
}
export async function packageBackend(options) {
  const target = options.target ?? `${process.platform}-${process.arch}`,
    config = targetConfig(target);
  if (config.platform !== process.platform || config.arch !== process.arch)
    throw new Error('NATIVE_BUILD_TARGET_MISMATCH');
  const output = resolve(options.output ?? '');
  if (!options.output || existsSync(output))
    throw new Error('OUTPUT_MUST_BE_NEW_DIRECTORY');
  const nodeHome = resolve(options.nodeHome ?? '');
  const receipt = jsonFile(join(nodeHome, 'runtime-receipt.json'));
  const node = join(nodeHome, config.executable);
  if (
    receipt.target !== target ||
    receipt.archiveSha256 !== config.sha256 ||
    receipt.nodeVersion !== runtime().node.version ||
    (await shaFile(node)) !== receipt.binarySha256
  )
    throw new Error('UNVERIFIED_NODE_DISTRIBUTION');
  const legalPath = join(projectRoot, 'docs/licenses/vendor/manifest.json');
  if (!existsSync(legalPath))
    throw new Error('DEPENDENCY_LICENSE_ADMISSION_REQUIRED');
  const legal = jsonFile(legalPath),
    closure = productionClosure(config.platform);
  if ([...closure.values()].some((x) => x.meta.name === 'pdfjs-dist'))
    validateParserNotices();
  const components = [];
  for (const [, x] of closure) {
    const key = x.meta.name + '@' + x.meta.version;
    const licenseFiles = readdirSync(x.dir).filter(
      (f) =>
        /^(licen[cs]e|notice|copying)/i.test(f) &&
        lstatSync(join(x.dir, f)).isFile(),
    );
    const supplement = legal.supplements[key] ?? [];
    if (!licenseFiles.length && !supplement.length)
      throw new Error('LICENSE_FILE_MISSING:' + key);
    if (
      !legal.allowedSpdx.includes(
        typeof x.meta.license === 'string' ? x.meta.license : '',
      )
    )
      throw new Error('LICENSE_NOT_ADMITTED:' + key);
    components.push({
      name: x.meta.name,
      version: x.meta.version,
      license: x.meta.license,
      supplement,
      ...(x.meta.name === 'pdfjs-dist'
        ? {
            resourceSubset: 'pdfjs-6.5.438-runtime.json',
            redistributedFiles: Object.keys(parserResourcePolicy().files)
              .length,
            excludedNativeCanvasAndLiberationFonts: true,
          }
        : {}),
    });
  }
  const build = await verifyBuildReceipt(projectRoot);
  mkdirSync(output, { recursive: true });
  mkdirSync(join(output, 'runtime'));
  copyFileSync(
    node,
    join(output, 'runtime', config.platform === 'win32' ? 'node.exe' : 'node'),
  );
  if (config.platform !== 'win32')
    chmodSync(join(output, 'runtime/node'), 0o755);
  copyFileSync(join(nodeHome, 'LICENSE'), join(output, 'runtime/LICENSE'));
  for (const workspace of [
    'services/host',
    'services/agent-worker',
    'services/parser-worker',
  ]) {
    copyTree(
      join(projectRoot, workspace, 'dist'),
      join(output, workspace, 'dist'),
    );
    copyFileSync(
      join(projectRoot, workspace, 'package.json'),
      join(output, workspace, 'package.json'),
    );
  }
  copyAnalysisResources(projectRoot, output);
  copyBackendCli(projectRoot, output);
  for (const [d, x] of closure)
    copyDependencyResources(x.meta.name, x.dir, join(output, d));
  copyTree(
    join(projectRoot, 'docs/licenses/vendor'),
    join(output, 'licenses/upstream'),
  );
  copyFileSync(join(projectRoot, 'LICENSE'), join(output, 'LICENSE'));
  writeFileSync(
    join(output, 'package.json'),
    JSON.stringify({
      name: 'pdf-of-view-backend',
      version: '0.1.0',
      private: true,
      type: 'module',
    }) + '\n',
  );
  mkdirSync(join(output, 'bin'));
  const launcher = config.platform === 'win32' ? 'backend.cmd' : 'backend';
  writeFileSync(
    join(output, 'bin', launcher),
    launcherText(target, 'services/host/dist/main.js'),
  );
  if (config.platform !== 'win32')
    chmodSync(join(output, 'bin', launcher), 0o755);
  writeJson(join(output, 'component-inventory.json'), {
    schemaVersion: 1,
    node: runtime().node,
    sdk: runtime().sdk,
    components,
  });
  writeFileSync(
    join(output, 'THIRD_PARTY_NOTICES.md'),
    '# Third-party notices\n\nNode license and bundled notices: runtime/LICENSE. npm components retain their packaged licenses and notices; missing npm texts are supplemented under licenses/upstream. Exact component versions/licenses are in component-inventory.json. These are third-party licenses, not relicensed by the project MIT.\n',
  );
  const after = await verifyBuildReceipt(projectRoot);
  if (after.source.fingerprint !== build.source.fingerprint)
    throw new Error('BUILD_INPUTS_CHANGED');
  const nativeImports =
    config.platform === 'win32' ? await auditWindowsImports(output) : [];
  const source = build.source;
  const git = spawnSync('git', ['rev-parse', 'HEAD'], {
    cwd: projectRoot,
    encoding: 'utf8',
    shell: false,
  });
  if (git.status !== 0) throw new Error('BUILD_GIT_INFO_REQUIRED');
  const manifest = await finalizeBundle(output, {
    kind: 'backend',
    target,
    nodeVersion: runtime().node.version,
    nodeExecutable:
      config.platform === 'win32' ? 'runtime/node.exe' : 'runtime/node',
    hostEntry: 'services/host/dist/main.js',
    workerEntry: 'services/agent-worker/dist/bootstrap.js',
    parserEntry: 'services/parser-worker/dist/main.js',
    parserVersion: 'pdfjs-6.5.438/pov-text-1',
    parserResourceSubset: 'pdfjs-6.5.438-runtime.json',
    sourceFingerprint: source.fingerprint,
    head: git.stdout.trim(),
    dirty:
      spawnSync('git', ['status', '--porcelain'], {
        cwd: projectRoot,
        encoding: 'utf8',
        shell: false,
      }).stdout.trim().length > 0,
    runtimeValidation: config.runtimeValidation,
    signing: 'not_performed',
    buildProvenance: 'services/host/dist/build-manifest.json',
    nativeImports,
  });
  await verifyPackagedBuild(output, manifest);
  return manifest;
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    const o = cliOptions(process.argv.slice(2), [
      'target',
      'output',
      'node-home',
    ]);
    await packageBackend({
      target: o.target,
      output: o.output,
      nodeHome: o['node-home'],
    });
    console.log('BACKEND_PACKAGE_CREATED');
  } catch (e) {
    console.error(e.message);
    process.exitCode = 2;
  }
}
