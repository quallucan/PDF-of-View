import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';

// Test infrastructure only. The pinned Node24.22.2 / Undici7.30.1 Fetch
// bad-port set is audited in fetch-fixture-ports.test.ts without network probes.
// TCP bind(0) only chooses a free port; it does not enforce this HTTP policy.
// Port0 and non-integer/out-of-range values are rejected separately.
export const FETCH_FORBIDDEN_PORTS: readonly number[] = Object.freeze([
  1, 7, 9, 11, 13, 15, 17, 19, 20, 21, 22, 23, 25, 37, 42, 43, 53, 69, 77, 79,
  87, 95, 101, 102, 103, 104, 109, 110, 111, 113, 115, 117, 119, 123, 135, 137,
  139, 143, 161, 179, 389, 427, 465, 512, 513, 514, 515, 526, 530, 531, 532,
  540, 548, 554, 556, 563, 587, 601, 636, 989, 990, 993, 995, 1719, 1720, 1723,
  2049, 3659, 4045, 4190, 5060, 5061, 6000, 6566, 6665, 6666, 6667, 6668, 6669,
  6679, 6697, 10080,
]);
export const FETCH_LISTEN_ATTEMPTS = 8;
const forbidden = new Set(FETCH_FORBIDDEN_PORTS);

export function isFetchCompatiblePort(port: unknown): port is number {
  return (
    typeof port === 'number' &&
    Number.isSafeInteger(port) &&
    port >= 1 &&
    port <= 65535 &&
    !forbidden.has(port)
  );
}
function bindOwnedLoopback(server: Server): Promise<void> {
  return new Promise((resolve, reject) => {
    const remove = () => {
      server.off('listening', ready);
      server.off('error', failed);
    };
    const ready = () => {
      remove();
      resolve();
    };
    const failed = (error: unknown) => {
      remove();
      reject(error);
    };
    server.once('listening', ready);
    server.once('error', failed);
    try {
      server.listen(0, '127.0.0.1');
    } catch (error) {
      failed(error);
    }
  });
}
async function closeOwnedListener(server: Server): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    // Stop accepting before closing connections; never rebind before close ends.
    server.close((error) => (error ? reject(error) : resolve()));
    server.closeAllConnections();
  });
}

/** Allocate a Fetch-compatible endpoint before any caller can publish/use it.
 * Only rejected local listener allocations are repeated, never HTTP/model work.
 * A successful listener remains caller-owned. Bind/close failures do not retry.
 */
export async function listenForFetch(
  server: Server,
): Promise<Readonly<AddressInfo>> {
  if (server.listening) throw new Error('FIXTURE_SERVER_ALREADY_LISTENING');
  for (let attempt = 0; attempt < FETCH_LISTEN_ATTEMPTS; attempt++) {
    await bindOwnedLoopback(server);
    let address: AddressInfo;
    try {
      const candidate = server.address();
      if (
        !candidate ||
        typeof candidate !== 'object' ||
        candidate.address !== '127.0.0.1' ||
        candidate.family !== 'IPv4' ||
        !Number.isSafeInteger(candidate.port) ||
        candidate.port < 1 ||
        candidate.port > 65535
      ) {
        throw new Error('FIXTURE_FETCH_ADDRESS_INVALID');
      }
      address = candidate;
    } catch (error) {
      try {
        await closeOwnedListener(server);
      } catch (cleanup) {
        throw new AggregateError(
          [error, cleanup],
          'FIXTURE_FETCH_LISTENER_CLEANUP_FAILED',
          { cause: error },
        );
      }
      throw error;
    }
    if (isFetchCompatiblePort(address.port))
      return Object.freeze({ ...address });
    await closeOwnedListener(server);
  }
  throw new Error('FIXTURE_FETCH_PORT_UNAVAILABLE');
}
