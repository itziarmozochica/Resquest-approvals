import type { IgntTabsMeasurement } from '../models/tabs.model';

const SUBPIXEL_TOLERANCE = 0.5;

export function igntTabsHiddenIndexes(measurement: IgntTabsMeasurement, pinned: readonly number[]): readonly number[] {
  const { available, more, tabs } = measurement;
  const total = tabs.reduce((sum, width) => sum + width, 0);
  if (total <= available + SUBPIXEL_TOLERANCE) {
    return [];
  }
  const pinnedWidth = tabs.reduce((sum, width, index) => (pinned.includes(index) ? sum + width : sum), 0);
  let budget = available - more - pinnedWidth + SUBPIXEL_TOLERANCE;
  const firstHidden = tabs.findIndex((width, index) => {
    if (pinned.includes(index)) {
      return false;
    }
    budget -= width;
    return budget < 0;
  });
  if (firstHidden < 0) {
    return [];
  }
  return Array.from(tabs.keys()).filter(index => index >= firstHidden && !pinned.includes(index));
}

export function igntIsSameTabsMeasurement(previous: IgntTabsMeasurement | undefined, next: IgntTabsMeasurement | undefined): boolean {
  if (previous === undefined || next === undefined) {
    return previous === next;
  }
  return (
    previous.available === next.available &&
    previous.more === next.more &&
    previous.tabs.length === next.tabs.length &&
    previous.tabs.every((width, index) => width === next.tabs[index])
  );
}
