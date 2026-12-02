import {
  cpSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
  unlinkSync,
  rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateParserNotices } from '../../tools/package-backend.mjs';
const notices = [
  'pdfjs-6.5.438-Apache-2.0-LICENSE.txt',
  'pdfjs-6.5.438-Adobe-CMaps-LICENSE.txt',
  'pdfjs-6.5.438-Foxit-LICENSE.txt',
  'core-js-3.51.0-LICENSE.txt',
];
function owned(action: (vendor: string) => void) {
  const temp = mkdtempSync(join(tmpdir(), 'pov-parser-notices-')),
    vendor = join(temp, 'vendor');
  try {
    cpSync(new URL('../../docs/licenses/vendor', import.meta.url), vendor, {
      recursive: true,
      errorOnExist: true,
    });
    action(vendor);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}
describe('B05 actual four-notice obligation, not top-level Apache relabeling', () => {
  it('accepts the actual four source-hash-bound notices', () => {
    expect(() => validateParserNotices()).not.toThrow();
  });
  it.each(notices)('refuses missing %s before distribution', (name) => {
    owned((v) => {
      unlinkSync(join(v, name));
      expect(() => validateParserNotices(v)).toThrow('PARSER_NOTICE_REQUIRED');
    });
  });
  it.each(notices)(
    'refuses replaced %s rather than trusting a filename',
    (name) => {
      owned((v) => {
        writeFileSync(join(v, name), 'wrong-owned-test-notice');
        expect(() => validateParserNotices(v)).toThrow(
          'PARSER_NOTICE_HASH_MISMATCH',
        );
      });
    },
  );
  it('does not lose embedded core-js MIT obligations by removing only its component mapping', () => {
    owned((v) => {
      const p = join(v, 'manifest.json'),
        m = JSON.parse(readFileSync(p, 'utf8'));
      m.supplements['pdfjs-dist@6.5.438'] = m.supplements[
        'pdfjs-dist@6.5.438'
      ].filter((x: string) => x !== 'core-js-3.51.0-LICENSE.txt');
      writeFileSync(p, JSON.stringify(m));
      expect(() => validateParserNotices(v)).toThrow('PARSER_NOTICE_REQUIRED');
    });
  });
});
