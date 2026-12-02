import { DatabaseSync } from 'node:sqlite';
import { resolve, relative, isAbsolute } from 'node:path';
let input = '';
for await (const chunk of process.stdin) {
  input += chunk;
  if (Buffer.byteLength(input) > 4096) throw new Error('INPUT_LIMIT');
}
try {
  const command = JSON.parse(input),
    file = resolve(command.path),
    base = resolve(process.cwd(), '.pov-state'),
    within = relative(base, file);
  if (isAbsolute(within) || within.startsWith('..') || !within)
    throw new Error('INVALID_POC_DATABASE_PATH');
  const db = new DatabaseSync(file);
  try {
    if (command.operation === 'write')
      db.exec(
        'CREATE TABLE poc(value INTEGER NOT NULL); INSERT INTO poc VALUES(42)',
      );
    else if (command.operation !== 'read')
      throw new Error('INVALID_POC_OPERATION');
    const result = db.prepare('SELECT value FROM poc').get();
    console.log(
      JSON.stringify({
        passed: result?.value === 42,
        sqliteVersion: process.versions.sqlite,
      }),
    );
  } finally {
    db.close();
  }
} catch {
  process.stderr.write('SQLITE_POC_FAILED\n');
  process.exitCode = 1;
}
