import { describe, expect, it, vi } from 'vitest';
import { createServer } from 'node:http';
import {
  isPublicAddress,
  nodeHttpTransport,
  nodeRequestOptions,
  PublicHttpClient,
  type RawResponse,
  type Transport,
} from '../../services/host/src/import/download.js';
const pdf = Buffer.from('%PDF-1.7\nowned fixture\n%%EOF');
const response = (
  status = 200,
  data = pdf,
  headers: Record<string, string> = { 'content-type': 'application/pdf' },
): RawResponse => ({
  status,
  headers,
  body: (async function* () {
    yield data;
  })(),
  dispose: vi.fn(),
});
const address = { address: '8.8.8.8', family: 4 as const };
const client = (transport: Transport, extra: object = {}) =>
  new PublicHttpClient({ resolve: async () => [address], transport, ...extra });
describe('B04 public-only network and resource budgets', () => {
  it('pins TLS certificate verification explicitly instead of accepting ambient insecure defaults', () => {
    const options = nodeRequestOptions(address, {
      signal: new AbortController().signal,
      headers: { accept: 'application/pdf' },
    });
    expect(
      (options as { rejectUnauthorized?: boolean }).rejectUnauthorized,
    ).toBe(true);
  });
  it.each([
    '8.8.8.8',
    '1.1.1.1',
    '2606:4700:4700::1111',
    '2001:4860:4860::8888',
  ])('permits global unicast %s', (ip) =>
    expect(isPublicAddress(ip)).toBe(true),
  );
  it.each([
    '0.0.0.0',
    '10.1.2.3',
    '100.64.0.1',
    '127.0.0.1',
    '169.254.169.254',
    '172.16.1.1',
    '192.168.1.1',
    '192.0.2.1',
    '198.18.0.1',
    '198.51.100.1',
    '203.0.113.1',
    '224.0.0.1',
    '255.255.255.255',
    '::',
    '::1',
    '::ffff:127.0.0.1',
    '::ffff:8.8.8.8',
    '64:ff9b::7f00:1',
    'fc00::1',
    'fe80::1',
    'ff02::1',
    '2001:db8::1',
    '2002:7f00:1::1',
    'not-an-ip',
  ])('denies special/nonpublic address %s', (ip) =>
    expect(isPublicAddress(ip)).toBe(false),
  );
  it.each([
    'file:///tmp/private',
    'ftp://example.org/file',
    'https://user:password@example.org/a',
    'http://localhost/a',
    'http://127.0.0.1/a',
    'http://2130706433/a',
    'https://[::1]/a',
    'http://example.org:8080/a',
  ])(
    'rejects private/credential/scheme URL before transport %s',
    async (url) => {
      const transport = vi.fn(async () => response());
      await expect(client(transport).bytes(url)).rejects.toThrow();
      expect(transport).not.toHaveBeenCalled();
    },
  );
  it('rejects mixed public/private DNS answers rather than allowing rebinding fallback', async () => {
    const transport = vi.fn(async () => response()),
      c = client(transport, {
        resolve: async () => [address, { address: '10.0.0.1', family: 4 }],
      });
    await expect(c.bytes('https://papers.example.org/a')).rejects.toThrow(
      'PUBLIC_ADDRESS_REQUIRED',
    );
    expect(transport).not.toHaveBeenCalled();
  });
  it('pins the checked address and revalidates each redirect without cookies/auth', async () => {
    const calls: { url: string; pin: unknown; headers: unknown }[] = [],
      disposed: RawResponse[] = [];
    const transport: Transport = async (url, pin, options) => {
      calls.push({ url: url.href, pin, headers: options.headers });
      const r =
        calls.length === 1
          ? response(302, Buffer.alloc(0), {
              location: 'https://other.example.org/pdf',
              'set-cookie': 'sensitive-cookie',
            })
          : response();
      disposed.push(r);
      return r;
    };
    const resolve = vi.fn(async () => [address]);
    expect(
      await client(transport, { resolve }).bytes(
        'https://papers.example.org/start',
      ),
    ).toEqual(pdf);
    expect(resolve).toHaveBeenCalledTimes(2);
    expect(calls[1]!.pin).toEqual(address);
    expect(Object.keys(calls[1]!.headers as object).sort()).toEqual([
      'accept',
      'accept-encoding',
      'user-agent',
    ]);
    for (const r of disposed) expect(r.dispose).toHaveBeenCalled();
  });
  it('blocks private redirect targets and releases the preceding response', async () => {
    const r = response(302, Buffer.alloc(0), {
        location: 'http://169.254.169.254/credentials',
      }),
      transport = vi.fn(async () => r);
    await expect(
      client(transport).bytes('https://papers.example.org/start'),
    ).rejects.toThrow();
    expect(transport).toHaveBeenCalledTimes(1);
    expect(r.dispose).toHaveBeenCalled();
  });
  it('rejects DNS changes on a same-origin redirect', async () => {
    let lookups = 0;
    const transport = vi.fn(async () =>
      response(302, Buffer.alloc(0), { location: '/next' }),
    );
    const c = client(transport, {
      resolve: async () =>
        ++lookups === 1 ? [address] : [{ address: '127.0.0.1', family: 4 }],
    });
    await expect(c.bytes('https://papers.example.org/start')).rejects.toThrow(
      'PUBLIC_ADDRESS_REQUIRED',
    );
    expect(transport).toHaveBeenCalledTimes(1);
  });
  it('rejects redirect loops and bounded excessive hops', async () => {
    await expect(
      client(async () =>
        response(302, Buffer.alloc(0), { location: '/start' }),
      ).bytes('https://papers.example.org/start'),
    ).rejects.toThrow('REDIRECT_LOOP');
    let hop = 0;
    await expect(
      client(
        async () =>
          response(302, Buffer.alloc(0), { location: '/next' + ++hop }),
        { maxRedirects: 2 },
      ).bytes('https://papers.example.org/start'),
    ).rejects.toThrow('REDIRECT_LIMIT');
  });
  it.each([
    [403, 'HTTP_FORBIDDEN'],
    [404, 'HTTP_NOT_FOUND'],
    [429, 'HTTP_RATE_LIMITED'],
  ])(
    'explains HTTP %s without marking content successful',
    async (status, code) => {
      const r = response(status as number, Buffer.from('not a paper'), {
        'retry-after': '30',
      });
      await expect(
        client(async () => r).bytes('https://papers.example.org/a'),
      ).rejects.toThrow(code as string);
      expect(r.dispose).toHaveBeenCalled();
    },
  );
  it('rejects HTML landing pages and fake PDF MIME headers', async () => {
    await expect(
      client(async () =>
        response(200, Buffer.from('<html>login</html>'), {
          'content-type': 'text/html',
        }),
      ).bytes('https://papers.example.org/a'),
    ).rejects.toThrow('EXPECTED_PDF');
    await expect(
      client(async () => response(200, Buffer.from('not a PDF'))).bytes(
        'https://papers.example.org/a',
      ),
    ).rejects.toThrow('INVALID_PDF_HEADER');
  });
  it('enforces declared and streamed byte limits and rejects compressed responses', async () => {
    const r = response(200, pdf, {
      'content-type': 'application/pdf',
      'content-length': '10000',
    });
    await expect(
      client(async () => r, { maxBytes: 100 }).bytes(
        'https://papers.example.org/a',
      ),
    ).rejects.toThrow('DOWNLOAD_TOO_LARGE');
    await expect(
      client(async () => response(), { maxBytes: 8 }).bytes(
        'https://papers.example.org/a',
      ),
    ).rejects.toThrow('DOWNLOAD_TOO_LARGE');
    await expect(
      client(async () =>
        response(200, pdf, {
          'content-type': 'application/pdf',
          'content-encoding': 'gzip',
        }),
      ).bytes('https://papers.example.org/a'),
    ).rejects.toThrow('UNSUPPORTED_CONTENT_ENCODING');
  });
  it('bounds stalled DNS, transport and body by the total deadline', async () => {
    const never = () => new Promise<never>(() => {});
    const transport = vi.fn(async () => response());
    await expect(
      client(transport, { resolve: never, timeoutMs: 20 }).bytes(
        'https://papers.example.org/a',
      ),
    ).rejects.toThrow('DOWNLOAD_TIMEOUT');
    expect(transport).not.toHaveBeenCalled();
    await expect(
      client(never, { timeoutMs: 20 }).bytes('https://papers.example.org/a'),
    ).rejects.toThrow('DOWNLOAD_TIMEOUT');
    const r = {
      status: 200,
      headers: { 'content-type': 'application/pdf' },
      body: {
        [Symbol.asyncIterator]() {
          return { next: never };
        },
      },
      dispose: vi.fn(),
    };
    await expect(
      client(async () => r, { timeoutMs: 20 }).bytes(
        'https://papers.example.org/a',
      ),
    ).rejects.toThrow('DOWNLOAD_TIMEOUT');
    expect(r.dispose).toHaveBeenCalled();
  });
  it('accepts bounded JSON/vendor MIME and rejects invalid JSON/HTML metadata', async () => {
    const data = Buffer.from('{"ok":true}');
    expect(
      await client(async () =>
        response(200, data, {
          'content-type': 'application/vnd.crossref-api-message+json',
        }),
      ).json('https://api.example.org/a'),
    ).toEqual({ ok: true });
    await expect(
      client(async () =>
        response(200, Buffer.from('broken'), {
          'content-type': 'application/json',
        }),
      ).json('https://api.example.org/a'),
    ).rejects.toThrow('INVALID_JSON');
    await expect(
      client(async () =>
        response(200, data, { 'content-type': 'text/html' }),
      ).json('https://api.example.org/a'),
    ).rejects.toThrow('EXPECTED_JSON');
  });
  it('pins the real Node connection without invoking DNS (owned loopback mechanism test only)', async () => {
    const server = createServer((req, res) => {
      expect(req.headers.host).toContain('never-resolve.invalid');
      res.writeHead(200, { 'content-type': 'application/pdf' });
      res.end(pdf);
    });
    await new Promise<void>((resolve) =>
      server.listen(0, '127.0.0.1', resolve),
    );
    let raw: RawResponse | undefined;
    try {
      const address = server.address() as { port: number };
      raw = await nodeHttpTransport(
        new URL(`http://never-resolve.invalid:${address.port}/fixture`),
        { address: '127.0.0.1', family: 4 },
        {
          signal: new AbortController().signal,
          headers: { accept: 'application/pdf' },
        },
      );
      const chunks: Buffer[] = [];
      for await (const c of raw.body) chunks.push(Buffer.from(c));
      expect(Buffer.concat(chunks)).toEqual(pdf);
    } finally {
      raw?.dispose();
      server.closeAllConnections();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
  it('disposes a response arriving after the deadline without reading it', async () => {
    let finish!: (r: RawResponse) => void;
    const dispose = vi.fn(),
      raw = { ...response(), dispose },
      http = client(
        () =>
          new Promise((resolve) => {
            finish = resolve;
          }),
        { timeoutMs: 10 },
      );
    const pending = http.bytes('https://papers.example.org/a');
    await expect(pending).rejects.toThrow('DOWNLOAD_TIMEOUT');
    finish(raw);
    await Promise.resolve();
    await Promise.resolve();
    expect(dispose).toHaveBeenCalledOnce();
  });
  it('rejects response length mismatch instead of accepting a truncated PDF', async () => {
    await expect(
      client(async () =>
        response(200, pdf, {
          'content-type': 'application/pdf',
          'content-length': String(pdf.length + 10),
        }),
      ).bytes('https://papers.example.org/a'),
    ).rejects.toThrow('DOWNLOAD_LENGTH_MISMATCH');
  });
  it('blocks TLS downgrade before resolving or requesting the new target', async () => {
    const next = vi.fn(async () =>
      response(302, Buffer.alloc(0), {
        location: 'http://papers.example.org/a',
      }),
    );
    await expect(
      client(next).bytes('https://papers.example.org/a'),
    ).rejects.toThrow('INSECURE_REDIRECT');
    expect(next).toHaveBeenCalledTimes(1);
  });
  it('rejects a DNS answer set with no routable addresses', async () => {
    const transport = vi.fn(async () => response());
    const http = new PublicHttpClient({ resolve: async () => [], transport });
    await expect(http.bytes('https://papers.example.org/a')).rejects.toThrow(
      'PUBLIC_ADDRESS_REQUIRED',
    );
    expect(transport).not.toHaveBeenCalled();
  });
});
