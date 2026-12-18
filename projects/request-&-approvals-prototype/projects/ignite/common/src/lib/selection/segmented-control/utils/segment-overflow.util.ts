import type { SegmentOverflowLayout } from '../models/segmented-control.model';

export function overflowedSegmentIndexes(layout: SegmentOverflowLayout): number[] {
  const { availableWidth, gap, moreWidth, selectedIndex, widths } = layout;
  const totalWidth = widths.reduce((sum, width) => sum + width, 0) + gap * Math.max(widths.length - 1, 0);

  if (totalWidth <= availableWidth) {
    return [];
  }
  const budget = availableWidth - moreWidth - gap;
  const keptIndexes = new Set<number>(selectedIndex >= 0 && selectedIndex < widths.length ? [selectedIndex] : []);
  let usedWidth = keptIndexes.size > 0 ? widths[selectedIndex] : 0;

  for (const [index, width] of widths.entries()) {
    const addedWidth = keptIndexes.has(index) ? 0 : (keptIndexes.size > 0 ? gap : 0) + width;

    if (usedWidth + addedWidth > budget) {
      break;
    }
    keptIndexes.add(index);
    usedWidth += addedWidth;
  }

  return Array.from(widths.keys()).filter(index => !keptIndexes.has(index));
}

export function parsePixels(value: string): number {
  const pixels = Number.parseFloat(value);

  return Number.isNaN(pixels) ? 0 : pixels;
}

export function isSameSegmentValues(first: readonly unknown[], second: readonly unknown[]): boolean {
  return first.length === second.length && first.every((value, index) => value === second[index]);
}
