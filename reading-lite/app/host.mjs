// Copyright (c) 2026 quallucan · MIT
// Private stdio of the WinForms shell; no HTTP listener, path for a DB, or generic SQL/agent command.
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { openStore } from './store.mjs';
import { Reader, safeError } from './reader.mjs';
import { view } from './presentation.mjs';
import { exportLibrary, restoreLibrary } from './archive.mjs';
import { fields } from './pi-policy.mjs';
const root = fileURLToPath(
  new URL('../../reading-lite-test-library', import.meta.url),
);
let store;
try {
  store = openStore(root);
} catch (e) {
  process.stdout.write(JSON.stringify({ error: safeError(e) }) + '\n');
  process.exitCode = 1;
}
if (store) {
  const reader = new Reader(store),
    input = createInterface({ input: process.stdin, crlfDelay: Infinity });
  let pending = null,
    controller = null,
    closed = false;
  const reply = (r) => {
    if (!closed) process.stdout.write(JSON.stringify(r) + '\n');
  };
  async function run(m) {
    switch (m.op) {
      case 'list':
        return store.list();
      case 'open':
        return view(store, m.version, m.includeBlocks);
      case 'page':
        return store.page(m.version, m.page);
      case 'import':
        return await store.importFile(m.path, controller.signal);
      case 'edit':
        store.editHeader(m.version, m.header);
        return true;
      case 'archiveExport':
        if (!fields(m, ['op', 'path'])) throw Error('INVALID_ARCHIVE_REQUEST');
        return await exportLibrary(store, root, m.path, controller.signal);
      case 'archiveRestore':
        if (!fields(m, ['op', 'path', 'into']))
          throw Error('INVALID_ARCHIVE_REQUEST');
        return await restoreLibrary(root, m.path, m.into, controller.signal);
      case 'capabilities':
        return { ...reader.capabilities(), externalExchange: false };
      case 'send':
        if (
          Object.keys(m).some(
            (key) =>
              ![
                'op',
                'id',
                'version',
                'action',
                'page',
                'question',
                'profile',
              ].includes(key),
          )
        )
          throw Error('INVALID_TURN');
        return await reader.send(m);
      case 'locate':
        return store.locate(m.version, m.turn, m.e);
      default:
        throw Error('UNKNOWN_READER_COMMAND');
    }
  }
  for await (const line of input) {
    let m;
    try {
      if (line.length > 12000) throw Error();
      m = JSON.parse(line);
      if (!m || typeof m.op !== 'string') throw Error();
    } catch {
      reply({ error: 'BAD_COMMAND' });
      continue;
    }
    if (m.op === 'cancel') {
      reader.cancel(m.id);
      continue;
    }
    if (pending) {
      reply({ error: 'READER_BUSY' });
      continue;
    }
    controller = new AbortController();
    pending = run(m)
      .then(
        (value) => reply({ value }),
        (e) => reply({ error: safeError(e) }),
      )
      .finally(() => {
        pending = null;
      });
  }
  closed = true;
  controller?.abort();
  if (reader.active) reader.cancel(reader.active.id);
  await pending;
  store.close();
}
