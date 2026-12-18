import type { IgntPlainDate } from '../../calendar/models/calendar.model';
import { igntCompareDates, igntFormatDate, igntParseDate, igntToEpochDay } from '../../calendar/utils/plain-date.util';
import type { IgntPlainDateRange, IgntPlainDateSpan } from '../models/range-calendar.model';

const monthsPerYear = 12;

/**
 * The two days as a range: the earlier is the start, the later the end. The same day twice is a range of one day.
 */
export function igntOrderRange(first: IgntPlainDate, second: IgntPlainDate): IgntPlainDateSpan {
  return igntCompareDates(first, second) <= 0 ? { end: second, start: first } : { end: first, start: second };
}

/**
 * Days a range covers, counting both ends: a range of one day is 1.
 */
export function igntRangeLength(start: IgntPlainDate, end: IgntPlainDate): number {
  return Math.abs(igntToEpochDay(end) - igntToEpochDay(start)) + 1;
}

/**
 * Whether the day is strictly between the two ends of a range.
 */
export function igntIsBetween(date: IgntPlainDate, start: IgntPlainDate, end: IgntPlainDate): boolean {
  return igntCompareDates(date, start) > 0 && igntCompareDates(date, end) < 0;
}

/**
 * Reads the two values of a range as native date inputs write them, ordered. A value that is not a `'YYYY-MM-DD'` day
 * is a missing end.
 */
export function igntParseRange(start: string | null | undefined, end: string | null | undefined): IgntPlainDateRange {
  const startDate: IgntPlainDate | null = igntParseDate(start);
  const endDate: IgntPlainDate | null = igntParseDate(end);
  return startDate !== null && endDate !== null ? igntOrderRange(startDate, endDate) : { end: endDate, start: startDate };
}

/**
 * A maximum length in days that can be used: a whole number from 1. `null` for anything else, so the range has no
 * maximum.
 */
export function igntValidMaxLength(maxLength: number | null | undefined): number | null {
  return typeof maxLength === 'number' && Number.isInteger(maxLength) && maxLength >= 1 ? maxLength : null;
}

/**
 * Whether the day is inside a range, both ends included.
 */
export function igntIsInSpan(date: IgntPlainDate, { end, start }: IgntPlainDateSpan): boolean {
  return igntCompareDates(date, start) >= 0 && igntCompareDates(date, end) <= 0;
}

/**
 * Writes a day as a native date input does, `'2026-11-14'`, or `null` for no day.
 */
export function igntFormatOptionalDate(date: IgntPlainDate | null): string | null {
  return date === null ? null : igntFormatDate(date);
}

/**
 * Months since January of year 0, so two months can be compared and counted: `igntMonthIndex(December) -
 * igntMonthIndex(November)` is 1.
 */
export function igntMonthIndex({ month, year }: IgntPlainDate): number {
  return year * monthsPerYear + month - 1;
}
