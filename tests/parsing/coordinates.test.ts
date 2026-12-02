import { describe, expect, it } from 'vitest';
import {
  createPageGeometry,
  pdfPointToPage,
  normalizePdfRect,
  normalizedRectToPdf,
  type PdfBox,
  type NormalizedRect,
} from '../../services/parser-worker/src/coordinates.js';

const media: PdfBox = [0, 0, 300, 200];
const crop: PdfBox = [10, 20, 210, 120];
const source: PdfBox = [30, 40, 70, 60];
const cases = [
  {
    rotation: 0,
    width: 200,
    height: 100,
    rect: { left: 0.1, top: 0.6, right: 0.3, bottom: 0.8 },
    origin: [0, 100],
  },
  {
    rotation: 90,
    width: 100,
    height: 200,
    rect: { left: 0.2, top: 0.1, right: 0.4, bottom: 0.3 },
    origin: [0, 0],
  },
  {
    rotation: 180,
    width: 200,
    height: 100,
    rect: { left: 0.7, top: 0.2, right: 0.9, bottom: 0.4 },
    origin: [200, 0],
  },
  {
    rotation: 270,
    width: 100,
    height: 200,
    rect: { left: 0.6, top: 0.7, right: 0.8, bottom: 0.9 },
    origin: [100, 200],
  },
];
function closeRect(actual: NormalizedRect, expected: NormalizedRect): void {
  for (const key of ['left', 'top', 'right', 'bottom'] as const)
    expect(actual[key]).toBeCloseTo(expected[key], 10);
}

describe('B05.a rotated visible-page coordinate convention', () => {
  it.each(cases)(
    'normalizes known CropBox rectangle at $rotation degrees',
    (c) => {
      const page = createPageGeometry({
        mediaBox: media,
        cropBox: crop,
        rotation: c.rotation,
      });
      expect(page).toMatchObject({
        cropBox: crop,
        width: c.width,
        height: c.height,
        origin: 'top_left',
        unit: 'pt',
        userUnit: 1,
      });
      const located = normalizePdfRect(source, page, 'exact');
      expect(located.quality).toBe('exact');
      expect(located.reason).toBeNull();
      closeRect(located.rect!, c.rect);
    },
  );
  it.each(cases)(
    'uses correct visible-page point origin at $rotation degrees',
    (c) => {
      const page = createPageGeometry({
        mediaBox: media,
        cropBox: crop,
        rotation: c.rotation,
      });
      expect(pdfPointToPage([10, 20], page)).toEqual(c.origin);
    },
  );
  it.each(
    cases.flatMap((c) => [0.5, 2, 7.5].map((userUnit) => ({ ...c, userUnit }))),
  )(
    'round-trips $rotation degrees and UserUnit $userUnit without pixel assumptions',
    (c) => {
      const page = createPageGeometry({
        mediaBox: media,
        cropBox: crop,
        rotation: c.rotation,
        userUnit: c.userUnit,
      });
      expect(page.width).toBe(c.width * c.userUnit);
      expect(page.height).toBe(c.height * c.userUnit);
      const normalized = normalizePdfRect(source, page, 'exact');
      closeRect(normalized.rect!, c.rect);
      const back = normalizedRectToPdf(normalized.rect!, page);
      source.forEach((n, i) => expect(back[i]).toBeCloseTo(n, 9));
    },
  );
  it('preserves negative media/crop origins and non-integer units', () => {
    const page = createPageGeometry({
      mediaBox: [-100, -200, 500, 600],
      cropBox: [-50, -100, 150, 200],
      userUnit: 1.25,
    });
    expect([page.width, page.height]).toEqual([250, 375]);
    closeRect(normalizePdfRect([0, 0, 100, 100], page).rect!, {
      left: 0.25,
      top: 1 / 3,
      right: 0.75,
      bottom: 2 / 3,
    });
  });
  it('intersects an overhanging CropBox with MediaBox rather than inventing dimensions', () => {
    const page = createPageGeometry({
      mediaBox: [-40, -30, 260, 170],
      cropBox: [-90, -50, 210, 300],
    });
    expect(page.cropBox).toEqual([-40, -30, 210, 170]);
    expect([page.width, page.height]).toEqual([250, 200]);
  });
  it('defaults to visible MediaBox and normalizes negative/multiple full rotations', () => {
    expect(createPageGeometry({ mediaBox: media }).cropBox).toEqual(media);
    expect(
      createPageGeometry({ mediaBox: media, rotation: -90 }).rotation,
    ).toBe(270);
    expect(
      createPageGeometry({ mediaBox: media, rotation: 450 }).rotation,
    ).toBe(90);
    expect(
      createPageGeometry({ mediaBox: media, rotation: 720 }).rotation,
    ).toBe(0);
  });
  it('does not mutate or alias the caller boxes', () => {
    const box: [number, number, number, number] = [0, 0, 100, 200];
    const page = createPageGeometry({ mediaBox: box });
    box[2] = 999;
    expect(page.mediaBox).toEqual([0, 0, 100, 200]);
    expect(page.cropBox).toEqual([0, 0, 100, 200]);
    expect(page.width).toBe(100);
  });
});

describe('B05.a conservative quality and coordinate validation', () => {
  it('defaults measured typographic boxes to approximate, never claims glyph ink precision', () => {
    const page = createPageGeometry({ mediaBox: media, cropBox: crop });
    expect(normalizePdfRect(source, page).quality).toBe('approximate');
  });
  it('clips a partly invisible rectangle and downgrades even an exact source', () => {
    const page = createPageGeometry({ mediaBox: media, cropBox: crop });
    const v = normalizePdfRect([0, 30, 40, 80], page, 'exact');
    expect(v).toMatchObject({ quality: 'approximate', reason: 'CLIPPED' });
    closeRect(v.rect!, { left: 0, top: 0.4, right: 0.15, bottom: 0.9 });
  });
  it('keeps unreliable coordinates page-only with no fake rectangle', () => {
    const page = createPageGeometry({ mediaBox: media });
    expect(normalizePdfRect(source, page, 'page_only')).toEqual({
      quality: 'page_only',
      rect: null,
      reason: 'COORDINATES_UNRELIABLE',
    });
  });
  it.each([
    [0, 0, 5, 5],
    [0, 30, 10, 80],
    [220, 30, 250, 80],
  ] as PdfBox[])(
    'does not turn a fully cropped-out source %j into a visible highlight',
    (...box) => {
      const page = createPageGeometry({ mediaBox: media, cropBox: crop });
      expect(normalizePdfRect(box as unknown as PdfBox, page, 'exact')).toEqual(
        { quality: 'page_only', rect: null, reason: 'OUTSIDE_CROPBOX' },
      );
    },
  );
  it.each([
    [30, 40, 30, 60],
    [70, 40, 30, 60],
    [30, 60, 70, 40],
    [30, 40, Infinity, 60],
    [30, NaN, 70, 60],
  ] as PdfBox[])(
    'downgrades invalid raw rectangle %j rather than emitting NaN or a guessed box',
    (...box) => {
      const page = createPageGeometry({ mediaBox: media });
      expect(normalizePdfRect(box as unknown as PdfBox, page)).toEqual({
        quality: 'page_only',
        rect: null,
        reason: 'INVALID_RECT',
      });
    },
  );
  it.each([
    { mediaBox: [0, 0, 0, 20] },
    { mediaBox: [0, 0, 20, NaN] },
    { mediaBox: [0, 0, 20, 30], cropBox: [40, 40, 50, 50] },
    { mediaBox: media, rotation: 45 },
    { mediaBox: media, rotation: Infinity },
    { mediaBox: media, userUnit: 0 },
    { mediaBox: media, userUnit: -1 },
    { mediaBox: media, userUnit: Infinity },
    { mediaBox: media, userUnit: 75001 },
  ])('rejects invalid page geometry %#', (value) => {
    expect(() =>
      createPageGeometry(value as Parameters<typeof createPageGeometry>[0]),
    ).toThrow('INVALID_PAGE_GEOMETRY');
  });
  it.each([
    { left: -0.1, top: 0, right: 0.3, bottom: 0.4 },
    { left: 0.1, top: 0, right: 1.1, bottom: 0.4 },
    { left: 0.3, top: 0, right: 0.1, bottom: 0.4 },
    { left: 0.1, top: 0, right: 0.3, bottom: NaN },
  ])('rejects invalid normalized rectangle %# for inverse mapping', (rect) => {
    const page = createPageGeometry({ mediaBox: media });
    expect(() => normalizedRectToPdf(rect, page)).toThrow(
      'INVALID_NORMALIZED_RECT',
    );
  });
  it.each(['cropBox', 'rotation', 'userUnit'] as const)(
    'rejects explicit null %s rather than silently defaulting untrusted serialized geometry',
    (field) => {
      expect(() =>
        createPageGeometry({
          mediaBox: media,
          [field]: null,
        } as unknown as Parameters<typeof createPageGeometry>[0]),
      ).toThrow('INVALID_PAGE_GEOMETRY');
    },
  );
  it('rejects a non-safe integer rotation rather than normalizing lossy input', () => {
    expect(() =>
      createPageGeometry({ mediaBox: media, rotation: 360 * 2 ** 53 }),
    ).toThrow('INVALID_PAGE_GEOMETRY');
  });
  it('requires explicit UserUnit on a serialized geometry, not only on a page specification', () => {
    const page = createPageGeometry({ mediaBox: media });
    const { userUnit: _ignored, ...missing } = page;
    expect(() => pdfPointToPage([0, 0], missing as typeof page)).toThrow(
      'INVALID_PAGE_GEOMETRY',
    );
  });
  it('rejects a sparse point instead of returning NaN coordinates', () => {
    const page = createPageGeometry({ mediaBox: media });
    const point = new Array(2);
    point[1] = 20;
    expect(() =>
      pdfPointToPage(point as unknown as readonly [number, number], page),
    ).toThrow('INVALID_PDF_POINT');
  });
  it('rejects an explicitly non-finite point', () => {
    const page = createPageGeometry({ mediaBox: media });
    expect(() => pdfPointToPage([NaN, 20], page)).toThrow('INVALID_PDF_POINT');
  });
  it('rejects undeclared coordinate confidence instead of laundering it into exact', () => {
    const page = createPageGeometry({ mediaBox: media });
    expect(() =>
      normalizePdfRect(source, page, 'model_guess' as never),
    ).toThrow('INVALID_COORDINATE_QUALITY');
  });
  it('rejects a forged physical size rather than silently trusting a serialized geometry', () => {
    const page = createPageGeometry({ mediaBox: media });
    expect(() => pdfPointToPage([0, 0], { ...page, width: 1 })).toThrow(
      'INVALID_PAGE_GEOMETRY',
    );
  });
});
