// Copyright (c) 2026 quallucan · MIT
// Unzip into a fresh directory OUTSIDE the repo/node_modules. No PATH Node, downloads, UI mocks or test switch in the product.
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
const here = dirname(fileURLToPath(import.meta.url)),
  label = process.argv[2] ?? 'demo-win-x64';
if (!/^[a-z0-9][a-z0-9-]{0,48}$/.test(label)) throw Error('INVALID_LABEL');
const stage = process.argv[3] === '--stage';
if (process.argv.length > (stage ? 4 : 3)) throw Error('INVALID_ARGUMENTS');
const dir = join(here, '../dist', label),
  scratch = fs.mkdtempSync(join(tmpdir(), 'reading-lite 解包-')),
  work = stage ? dir : scratch;
const sys = process.env.SystemRoot,
  zip = join(dir, 'ReadingLite-win-x64.zip');
if (fs.existsSync(join(work, 'reading-lite-test-library')))
  throw Error('TEST_LIBRARY_ALREADY_EXISTS');
if (!stage)
  execFileSync(join(sys, 'System32/tar.exe'), ['-xf', zip, '-C', work]);
const driver = join(scratch, 'NativeSmoke.exe');
execFileSync(
  join(sys, 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'),
  [
    '/nologo',
    '/codepage:65001',
    '/platform:x64',
    '/out:' + driver,
    join(here, 'NativeSmoke.cs'),
  ],
  { stdio: 'inherit' },
);
const result = execFileSync(
  driver,
  [join(work, 'ReadingLite/ReadingLite.exe')],
  { encoding: 'utf8', timeout: 95000 },
);
console.log(result.trim());
const root = join(work, 'reading-lite-test-library'),
  files = fs
    .readdirSync(root, { recursive: true })
    .filter((f) => fs.statSync(join(root, f)).isFile());
const data = Object.fromEntries(
  files.map((f) => [f, fs.statSync(join(root, f)).size]),
);
console.log(
  'test library bytes:',
  Object.values(data).reduce((a, b) => a + b, 0),
  JSON.stringify(data),
);
