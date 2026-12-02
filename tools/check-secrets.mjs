import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const files = [];
const ignored = new Set([
  'node_modules',
  'dist',
  'build',
  'coverage',
  '.git',
  'artifacts',
  '.local',
]);
function walk(path) {
  if (!existsSync(path)) return;
  for (const item of readdirSync(path, { withFileTypes: true })) {
    if (ignored.has(item.name)) continue;
    const child = join(path, item.name);
    if (item.isDirectory()) walk(child);
    else if (item.isFile() && /\.(?:ts|mjs|json|ya?ml|md)$/.test(item.name))
      files.push(child);
  }
}
for (const directory of ['services', 'packages', 'tools', 'tests', '.github'])
  walk(join(root, directory));
for (const name of [
  'AGENTS.md',
  'README.md',
  'package.json',
  'package-lock.json',
  'tsconfig.base.json',
  'tsconfig.json',
  '.prettierrc.json',
  'vitest.config.ts',
  'docs/harness/rounds/B01.md',
]) {
  if (existsSync(join(root, name))) files.push(join(root, name));
}
const rules = [
  ['provider-token', /\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}/g],
  ['aws-access-id', /\bAKIA[A-Z0-9]{16}\b/g],
  ['private-key', /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g],
  [
    'authorization-header',
    /Authorization\s*:\s*(?:Bearer|Basic)\s+[A-Za-z0-9+/=_-]{12,}/gi,
  ],
];
let findings = 0;
for (const path of new Set(files)) {
  const text = readFileSync(path, 'utf8');
  for (const [name, pattern] of rules) {
    for (const match of text.matchAll(pattern)) {
      findings++;
      console.error(
        `${relative(root, path)}:${text.slice(0, match.index).split('\n').length}: ${name} (value withheld)`,
      );
    }
  }
}
console.log(
  `Limited secret scan: ${new Set(files).size} source/config files, ${findings} findings; not a complete security audit`,
);
process.exitCode = findings ? 1 : 0;
