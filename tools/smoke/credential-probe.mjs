import { createHash } from 'node:crypto';
import { createCredentialStore } from '../services/host/dist/platform/credential-store.js';
// The relative import intentionally targets the paired smoke-package layout.
// This source file is not a standalone source-tree credential CLI.
let input = '';
for await (const chunk of process.stdin) {
  input += chunk;
  if (Buffer.byteLength(input) > 8192) throw new Error('INPUT_LIMIT');
}
let store;
try {
  const command = JSON.parse(input);
  if (
    command.allowSyntheticFixture !== true ||
    !/^b02-fixture-[a-f0-9-]{36}$/.test(command.profileId) ||
    command.account !== 'poc'
  )
    throw new Error('SYNTHETIC_FIXTURE_AUTHORIZATION_REQUIRED');
  store = await createCredentialStore({
    profileId: command.profileId,
    mode: process.platform === 'linux' ? 'auto' : 'system',
    allowMemoryFallback: process.platform === 'linux',
  });
  let result;
  if (command.operation === 'write') {
    await store.set(command.account, command.secret);
    result = { written: true };
  } else if (command.operation === 'read') {
    const value = await store.get(command.account);
    result = {
      matches:
        value !== null &&
        createHash('sha256').update(value).digest('hex') ===
          command.expectedSha256,
    };
  } else if (command.operation === 'delete')
    result = { deleted: await store.delete(command.account) };
  else throw new Error('INVALID_POC_OPERATION');
  console.log(
    JSON.stringify({ ...result, mode: store.mode, reason: store.reason }),
  );
} catch {
  process.stderr.write('CREDENTIAL_POC_FAILED\n');
  process.exitCode = 1;
} finally {
  store?.close();
}
