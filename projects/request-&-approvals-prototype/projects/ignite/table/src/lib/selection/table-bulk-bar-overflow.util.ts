export interface IgntTableBulkBarLayout {
  readonly availableWidth: number;
  readonly gap: number;
  readonly moreWidth: number;
  readonly widths: readonly number[];
}

/**
 * How many of the candidate buttons fit in the row, in order from the first. When some action already goes to the
 * menu (`hasOverflow`), or when the buttons do not all fit, the More button and one gap are reserved first.
 */
export function igntTableBulkBarFittingCount(layout: IgntTableBulkBarLayout, hasOverflow: boolean): number {
  const { availableWidth, gap, moreWidth, widths } = layout;
  const totalWidth = widths.reduce((sum, width) => sum + width, 0) + gap * Math.max(widths.length - 1, 0);

  if (!hasOverflow && totalWidth <= availableWidth) {
    return widths.length;
  }
  const budget = availableWidth - moreWidth - gap;
  let usedWidth = 0;
  let count = 0;

  for (const width of widths) {
    const addedWidth = (count > 0 ? gap : 0) + width;

    if (usedWidth + addedWidth > budget) {
      break;
    }
    usedWidth += addedWidth;
    count += 1;
  }

  return count;
}

export function igntIsSameTableBulkBarLayout(first: IgntTableBulkBarLayout | null, second: IgntTableBulkBarLayout | null): boolean {
  if (first === null || second === null) {
    return first === second;
  }

  return (
    first.availableWidth === second.availableWidth &&
    first.gap === second.gap &&
    first.moreWidth === second.moreWidth &&
    first.widths.length === second.widths.length &&
    first.widths.every((width, index) => width === second.widths[index])
  );
}
