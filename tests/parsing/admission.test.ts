import {
  readFileSync,
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  includeDependencyResource,
  includeOptionalDependency,
  copyDependencyResources,
} from '../../tools/package-backend.mjs';

const allowed = [
  'package.json',
  'LICENSE',
  'legacy/build/pdf.mjs',
  'legacy/build/pdf.worker.mjs',
  'cmaps/LICENSE',
  'cmaps/UniJIS-UTF16-H.bcmap',
  'standard_fonts/LICENSE_FOXIT',
  'standard_fonts/FoxitSerif.pfb',
];
const excluded = [
  'standard_fonts/LiberationSans-Bold.ttf',
  'standard_fonts/LiberationSans-BoldItalic.ttf',
  'standard_fonts/LiberationSans-Italic.ttf',
  'standard_fonts/LiberationSans-Regular.ttf',
  'standard_fonts/LICENSE_LIBERATION',
  'wasm/jbig2.wasm',
  'wasm/quickjs-eval.js',
  'iccs/CGATS001Compat-v2-micro.icc',
  'web/pdf_viewer.mjs',
  'legacy/build/pdf.mjs.map',
  'build/pdf.mjs',
  'types/src/pdf.d.ts',
  '../legacy/build/pdf.mjs',
  'C:/engine/legacy/build/pdf.mjs',
  'legacy\\build\\pdf.mjs',
  'cmaps/../LICENSE',
  'cmaps/unreviewed.bcmap',
];
describe('B05 PDF.js text subset admission, not the complete top-level Apache-labelled tarball', () => {
  it.each(allowed)('keeps admitted actual text resource %s', (file) => {
    expect(includeDependencyResource('pdfjs-dist', file)).toBe(true);
  });
  it.each(excluded)(
    'excludes unadmitted/GPL/rendering/path resource %s',
    (file) => {
      expect(includeDependencyResource('pdfjs-dist', file)).toBe(false);
    },
  );
  it('does not automatically traverse the unnecessary native canvas optional graph', () => {
    expect(includeOptionalDependency('pdfjs-dist', '@napi-rs/canvas')).toBe(
      false,
    );
  });
  it('retains existing native credential optional behavior instead of globally omitting platform support', () => {
    expect(
      includeOptionalDependency(
        '@napi-rs/keyring',
        '@napi-rs/keyring-darwin-arm64',
      ),
    ).toBe(true);
  });
  it('does not apply a parser-specific asset subset to unrelated admitted packages', () => {
    expect(includeDependencyResource('pako', 'dist/pako.js')).toBe(true);
  });
  it.each(['version', 'missing', 'tampered'] as const)(
    'fails closed for %s parser resource input before treating a package as admitted',
    (kind) => {
      const temp = mkdtempSync(join(tmpdir(), 'pov-parser-resources-'));
      try {
        const source = join(temp, 'source'),
          destination = join(temp, 'output');
        mkdirSync(source);
        const p = JSON.parse(
          readFileSync(
            new URL(
              '../../docs/licenses/vendor/pdfjs-6.5.438-runtime.json',
              import.meta.url,
            ),
            'utf8',
          ),
        );
        if (kind === 'tampered')
          for (const file of Object.keys(p.files)) {
            const target = join(source, file);
            mkdirSync(dirname(target), { recursive: true });
            writeFileSync(target, 'tampered-owned-fixture');
          }
        writeFileSync(
          join(source, 'package.json'),
          JSON.stringify({
            name: 'pdfjs-dist',
            version: kind === 'version' ? '6.5.999' : '6.5.438',
          }),
        );
        expect(() =>
          copyDependencyResources('pdfjs-dist', source, destination),
        ).toThrow(
          {
            version: 'UNADMITTED_PARSER_PACKAGE_VERSION',
            missing: 'PARSER_RESOURCE_MISSING',
            tampered: 'PARSER_RESOURCE_HASH_MISMATCH',
          }[kind],
        );
      } finally {
        rmSync(temp, { recursive: true, force: true });
      }
    },
  );
  it('binds the exact candidate subset and all applicable Apache/BSD/MIT notices', () => {
    const p = JSON.parse(
      readFileSync(
        new URL(
          '../../docs/licenses/vendor/pdfjs-6.5.438-runtime.json',
          import.meta.url,
        ),
        'utf8',
      ),
    );
    expect(p.version).toBe('6.5.438');
    expect(Object.keys(p.files)).toHaveLength(184);
    expect(
      Object.keys(p.files).some((x) =>
        /Liberation|\.ttf$|^wasm\/|^web\//.test(x),
      ),
    ).toBe(false);
    expect(p.requiredNotices).toEqual(
      expect.arrayContaining([
        'pdfjs-6.5.438-Apache-2.0-LICENSE.txt',
        'pdfjs-6.5.438-Adobe-CMaps-LICENSE.txt',
        'pdfjs-6.5.438-Foxit-LICENSE.txt',
        'core-js-3.51.0-LICENSE.txt',
      ]),
    );
    expect(p.excluded.liberationFonts).toHaveLength(4);
    expect(
      Object.values(p.files).every(
        (x) => typeof x === 'string' && /^[a-f0-9]{64}$/.test(x),
      ),
    ).toBe(true);
  });
});
