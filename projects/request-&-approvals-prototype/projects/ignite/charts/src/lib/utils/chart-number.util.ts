import { formatNumber } from '@angular/common';

// Keeps every decimal a value has, as echarts does, instead of Angular's default of three.
const CHART_NUMBER_DIGITS = '1.0-20';

/**
 * A chart value written in the given locale, because echarts always groups thousands with a comma.
 * As in echarts' own tooltip, a number that arrives as text is formatted too, other text stays as it is and a gap shows a dash.
 */
export function chartNumber(value: unknown, locale: string): string {
  const isText = typeof value === 'string' && value.trim() !== '';
  const amount = isText ? Number(value) : value;

  if (typeof amount === 'number' && Number.isFinite(amount)) {
    return formatNumber(amount, locale, CHART_NUMBER_DIGITS);
  }

  return isText ? value : '-';
}
