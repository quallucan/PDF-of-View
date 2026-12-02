export type PdfBox = readonly [number, number, number, number];
export type Point = readonly [number, number];
export type CoordinateQuality = 'exact' | 'approximate' | 'page_only';
export type NormalizedRect = {
  left: number;
  top: number;
  right: number;
  bottom: number;
};
export type PageSpec = {
  mediaBox: PdfBox;
  cropBox?: PdfBox;
  rotation?: number;
  userUnit?: number;
};
export type PageGeometry = {
  mediaBox: PdfBox;
  cropBox: PdfBox;
  rotation: 0 | 90 | 180 | 270;
  userUnit: number;
  width: number;
  height: number;
  origin: 'top_left';
  unit: 'pt';
};
export type LocatedRect = {
  quality: CoordinateQuality;
  rect: NormalizedRect | null;
  reason:
    | null
    | 'INVALID_RECT'
    | 'OUTSIDE_CROPBOX'
    | 'CLIPPED'
    | 'COORDINATES_UNRELIABLE';
};
export class CoordinateError extends Error {
  constructor(public readonly code: string) {
    super(code);
    this.name = 'CoordinateError';
  }
}
const maxCoordinate = 10_000_000;
function finite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}
function box(value: unknown): value is PdfBox {
  return (
    Array.isArray(value) &&
    value.length === 4 &&
    [0, 1, 2, 3].every(
      (i) => finite(value[i]) && Math.abs(value[i]) <= maxCoordinate,
    ) &&
    value[0] < value[2] &&
    value[1] < value[3]
  );
}
const copyBox = (v: PdfBox): PdfBox =>
  Object.freeze([...v]) as unknown as PdfBox;
const invalidGeometry = (): never => {
  throw new CoordinateError('INVALID_PAGE_GEOMETRY');
};
export function createPageGeometry(spec: PageSpec): PageGeometry {
  if (!spec || !box(spec.mediaBox)) return invalidGeometry();
  const declared = spec.cropBox === undefined ? spec.mediaBox : spec.cropBox,
    rotation = spec.rotation === undefined ? 0 : spec.rotation,
    userUnit = spec.userUnit === undefined ? 1 : spec.userUnit;
  if (
    !box(declared) ||
    !finite(rotation) ||
    !Number.isSafeInteger(rotation) ||
    rotation % 90 !== 0 ||
    !finite(userUnit) ||
    userUnit <= 0 ||
    userUnit > 75000
  )
    return invalidGeometry();
  const crop: PdfBox = [
    Math.max(declared[0], spec.mediaBox[0]),
    Math.max(declared[1], spec.mediaBox[1]),
    Math.min(declared[2], spec.mediaBox[2]),
    Math.min(declared[3], spec.mediaBox[3]),
  ];
  if (!box(crop)) return invalidGeometry();
  const r = (((rotation % 360) + 360) % 360) as PageGeometry['rotation'],
    w = (crop[2] - crop[0]) * userUnit,
    h = (crop[3] - crop[1]) * userUnit;
  if (!finite(w) || !finite(h) || w > maxCoordinate || h > maxCoordinate)
    return invalidGeometry();
  return Object.freeze({
    mediaBox: copyBox(spec.mediaBox),
    cropBox: copyBox(crop),
    rotation: r,
    userUnit,
    width: r === 90 || r === 270 ? h : w,
    height: r === 90 || r === 270 ? w : h,
    origin: 'top_left' as const,
    unit: 'pt' as const,
  });
}
function checked(page: PageGeometry): PageGeometry {
  if (
    !page ||
    page.origin !== 'top_left' ||
    page.unit !== 'pt' ||
    !box(page.mediaBox) ||
    !box(page.cropBox) ||
    !finite(page.userUnit) ||
    !Number.isSafeInteger(page.rotation)
  )
    return invalidGeometry();
  const expected = createPageGeometry(page);
  if (
    page.rotation !== expected.rotation ||
    page.width !== expected.width ||
    page.height !== expected.height ||
    expected.cropBox.some((n, i) => n !== page.cropBox[i])
  )
    return invalidGeometry();
  return expected;
}
function pointToPage(point: Point, page: PageGeometry): Point {
  const x = (point[0] - page.cropBox[0]) * page.userUnit,
    y = (point[1] - page.cropBox[1]) * page.userUnit,
    w = (page.cropBox[2] - page.cropBox[0]) * page.userUnit,
    h = (page.cropBox[3] - page.cropBox[1]) * page.userUnit;
  switch (page.rotation) {
    case 0:
      return [x, h - y];
    case 90:
      return [y, x];
    case 180:
      return [w - x, y];
    case 270:
      return [h - y, w - x];
  }
}
export function pdfPointToPage(point: Point, input: PageGeometry): Point {
  const page = checked(input);
  if (
    !Array.isArray(point) ||
    point.length !== 2 ||
    ![0, 1].every((i) => finite(point[i]))
  )
    throw new CoordinateError('INVALID_PDF_POINT');
  return pointToPage(point, page);
}
export function normalizePdfRect(
  rect: PdfBox,
  input: PageGeometry,
  quality: CoordinateQuality = 'approximate',
): LocatedRect {
  const page = checked(input);
  if (!['exact', 'approximate', 'page_only'].includes(quality))
    throw new CoordinateError('INVALID_COORDINATE_QUALITY');
  if (quality === 'page_only')
    return { quality, rect: null, reason: 'COORDINATES_UNRELIABLE' };
  if (!box(rect))
    return { quality: 'page_only', rect: null, reason: 'INVALID_RECT' };
  const visible: PdfBox = [
    Math.max(rect[0], page.cropBox[0]),
    Math.max(rect[1], page.cropBox[1]),
    Math.min(rect[2], page.cropBox[2]),
    Math.min(rect[3], page.cropBox[3]),
  ];
  if (!box(visible))
    return { quality: 'page_only', rect: null, reason: 'OUTSIDE_CROPBOX' };
  const points = [
      [visible[0], visible[1]],
      [visible[0], visible[3]],
      [visible[2], visible[1]],
      [visible[2], visible[3]],
    ].map((p) => pointToPage(p as unknown as Point, page)),
    xs = points.map((p) => p[0] / page.width),
    ys = points.map((p) => p[1] / page.height),
    unit = (n: number) => Math.max(0, Math.min(1, n)),
    clipped = visible.some((n, i) => n !== rect[i]);
  return {
    quality: clipped ? 'approximate' : quality,
    rect: {
      left: unit(Math.min(...xs)),
      top: unit(Math.min(...ys)),
      right: unit(Math.max(...xs)),
      bottom: unit(Math.max(...ys)),
    },
    reason: clipped ? 'CLIPPED' : null,
  };
}
export function normalizedRectToPdf(
  rect: NormalizedRect,
  input: PageGeometry,
): PdfBox {
  const page = checked(input);
  if (
    !rect ||
    ![rect.left, rect.top, rect.right, rect.bottom].every(
      (n) => finite(n) && n >= 0 && n <= 1,
    ) ||
    rect.left >= rect.right ||
    rect.top >= rect.bottom
  )
    throw new CoordinateError('INVALID_NORMALIZED_RECT');
  const w = (page.cropBox[2] - page.cropBox[0]) * page.userUnit,
    h = (page.cropBox[3] - page.cropBox[1]) * page.userUnit,
    points = [
      [rect.left, rect.top],
      [rect.left, rect.bottom],
      [rect.right, rect.top],
      [rect.right, rect.bottom],
    ].map(([nx, ny]) => {
      const x = nx! * page.width,
        y = ny! * page.height;
      let px: number, py: number;
      switch (page.rotation) {
        case 0:
          px = x;
          py = h - y;
          break;
        case 90:
          px = y;
          py = x;
          break;
        case 180:
          px = w - x;
          py = y;
          break;
        case 270:
          px = w - y;
          py = h - x;
          break;
      }
      return [
        px / page.userUnit + page.cropBox[0],
        py / page.userUnit + page.cropBox[1],
      ] as Point;
    });
  return [
    Math.min(...points.map((p) => p[0])),
    Math.min(...points.map((p) => p[1])),
    Math.max(...points.map((p) => p[0])),
    Math.max(...points.map((p) => p[1])),
  ];
}
