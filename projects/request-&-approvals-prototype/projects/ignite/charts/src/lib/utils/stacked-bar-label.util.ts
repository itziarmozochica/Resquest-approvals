// Thousands separators as ECharts writes a tooltip value by default.
const numberFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const compactFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1, notation: 'compact' });

/** A value with thousands separators, as `1,234`. */
export function formatStackedBarValue(value: number): string {
  return numberFormat.format(value);
}

/** A share of 1 as a percentage with one decimal at most, as `12.3%`. */
export function formatStackedBarShare(share: number): string {
  return `${Math.round(share * 1000) / 10}%`;
}

/** A value and its share of the stack's total, as `1,234 · 45.6%`; the value alone when the stack holds nothing. */
export function formatStackedBarValueAndShare(value: number, total: number): string {
  const formatted = formatStackedBarValue(value);
  return total > 0 ? `${formatted} · ${formatStackedBarShare(value / total)}` : formatted;
}

/** A stack's total above its bar, short enough to fit narrow bars: `1.2K`, `3.4M`. */
export function formatStackedBarTotal(total: number): string {
  return compactFormat.format(total);
}
