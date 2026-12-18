/**
 * Number of characters a control value shows, for any value a text-like control holds.
 */
export function igntValueLength(value: unknown): number {
  if (typeof value === 'string') {
    return value.length;
  }
  if (typeof value === 'number' || typeof value === 'bigint') {
    return String(value).length;
  }
  return 0;
}
