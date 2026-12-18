const overflowSuffix = '+';

/**
 * Whole, non-negative number a count is shown as: a fraction is cut off and a negative count is shown as 0.
 * `null` when the count is missing or not a finite number, so there is nothing to show.
 */
export function normaliseBadgeCount(count: number | null | undefined): number | null {
  if (count === null || count === undefined || !Number.isFinite(count)) {
    return null;
  }
  return Math.max(0, Math.floor(count));
}

/**
 * Whole number, at least 1, above which a count is shown as capped. `null` when the maximum is missing or unusable, so
 * the count is never capped.
 */
export function normaliseBadgeMax(max: number | null | undefined): number | null {
  if (max === null || max === undefined || !Number.isFinite(max) || max < 1) {
    return null;
  }
  return Math.floor(max);
}

/**
 * Text of a count: the number, or the maximum followed by `+` when the number is above it. `null` when there is no count.
 */
export function formatBadgeCount(count: number | null | undefined, max: number | null | undefined): string | null {
  const value = normaliseBadgeCount(count);
  if (value === null) {
    return null;
  }
  const limit = normaliseBadgeMax(max);
  return limit !== null && value > limit ? `${limit}${overflowSuffix}` : String(value);
}
