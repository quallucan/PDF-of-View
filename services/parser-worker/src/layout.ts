import type {
  CandidateBlock,
  Layout,
} from '@pdf-of-view/contracts/parsing-types';
function byPosition(a: CandidateBlock, b: CandidateBlock): number {
  return (
    a.rect!.top - b.rect!.top ||
    a.rect!.left - b.rect!.left ||
    a.sourceItemIndex - b.sourceItemIndex
  );
}
function ambiguous(input: CandidateBlock[]) {
  return {
    layout: 'ambiguous' as Layout,
    blocks: input.map((b, order) => ({
      ...b,
      order,
      coordinateQuality: 'page_only' as const,
      rect: null,
      coordinateReason: 'COORDINATES_UNRELIABLE' as const,
    })),
  };
}
export function readingOrder(
  input: CandidateBlock[],
  rotation: number,
): { layout: Layout; blocks: CandidateBlock[] } {
  if (!input.length) return { layout: 'no_text', blocks: [] };
  if (
    input.some((b) => b.rect === null) ||
    (rotation !== 0 && input.length > 1)
  )
    return ambiguous(input);
  const sorted = [...input].sort(byPosition),
    heights = sorted
      .map((b) => b.rect!.bottom - b.rect!.top)
      .sort((a, b) => a - b),
    tolerance = Math.max(
      0.003,
      (heights[Math.floor(heights.length / 2)] ?? 0.01) * 0.5,
    ),
    rows: CandidateBlock[][] = [];
  for (const b of sorted) {
    const row = rows.find(
      (r) => Math.abs(r[0]!.rect!.top - b.rect!.top) <= tolerance,
    );
    if (row) row.push(b);
    else rows.push([b]);
  }
  // Repeated3+-cell rows are not reconstructed as a trustworthy table or columns.
  if (rows.filter((r) => r.length >= 3).length >= 2) return ambiguous(input);
  const left = sorted.filter((b) => b.rect!.right <= 0.51),
    right = sorted.filter((b) => b.rect!.left >= 0.49),
    spans = sorted.filter((b) => !left.includes(b) && !right.includes(b));
  if (
    left.length >= 2 &&
    right.length >= 2 &&
    left.length + right.length + spans.length === input.length
  ) {
    const output: CandidateBlock[] = [];
    let remaining = sorted.filter((b) => !spans.includes(b));
    const columns = (items: CandidateBlock[]) => [
      ...items.filter((b) => left.includes(b)).sort(byPosition),
      ...items.filter((b) => right.includes(b)).sort(byPosition),
    ];
    for (const span of spans) {
      const before = remaining.filter(
        (b) => b.rect!.top < span.rect!.top - tolerance,
      );
      output.push(...columns(before), span);
      remaining = remaining.filter((b) => !before.includes(b));
    }
    output.push(...columns(remaining));
    return {
      layout: 'two_column',
      blocks: output.map((b, order) => ({ ...b, order })),
    };
  }
  return {
    layout: 'single_column',
    blocks: sorted.map((b, order) => ({ ...b, order })),
  };
}
