import type { IgntDateLimits, IgntIsoWeekday, IgntPlainDate } from '../models/calendar.model';

const dateValuePattern = /^(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})$/u;
const monthsPerYear = 12;
const daysPerWeek = 7;
const daysPerEra = 146_097;
const epochShift = 719_468;
const yearsPerEra = 400;

/**
 * Whether the year has a 29 February, in the proleptic Gregorian calendar.
 */
export function igntIsLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % yearsPerEra === 0;
}

/**
 * Number of days of a month, `month` from 1 to 12.
 */
export function igntDaysInMonth(year: number, month: number): number {
  if (month === 2) {
    return igntIsLeapYear(year) ? 29 : 28;
  }
  return month === 4 || month === 6 || month === 9 || month === 11 ? 30 : 31;
}

/**
 * Whether the numbers make a day that exists, from year 1 to 9999.
 */
export function igntIsValidDate({ day, month, year }: IgntPlainDate): boolean {
  return (
    Number.isInteger(year) &&
    Number.isInteger(month) &&
    Number.isInteger(day) &&
    year >= 1 &&
    year <= 9999 &&
    month >= 1 &&
    month <= monthsPerYear &&
    day >= 1 &&
    day <= igntDaysInMonth(year, month)
  );
}

/**
 * Reads a native date input value, `'2026-11-14'`. `null` for anything else, including a day that does not exist
 * (`'2026-02-31'`).
 */
export function igntParseDate(value: string | null | undefined): IgntPlainDate | null {
  const groups: Partial<Record<'day' | 'month' | 'year', string>> | undefined = dateValuePattern.exec(value ?? '')?.groups;
  if (groups === undefined) {
    return null;
  }
  const date: IgntPlainDate = { day: Number(groups.day), month: Number(groups.month), year: Number(groups.year) };
  return igntIsValidDate(date) ? date : null;
}

/**
 * Writes a day as a native date input does: `'2026-11-14'`.
 */
export function igntFormatDate({ day, month, year }: IgntPlainDate): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Days since 1970-01-01, so days can be compared and counted without a timezone (Howard Hinnant's
 * `days_from_civil`: years start in March, so the leap day is the last one).
 */
export function igntToEpochDay({ day, month, year }: IgntPlainDate): number {
  const shiftedYear: number = month <= 2 ? year - 1 : year;
  const era: number = Math.floor(shiftedYear / yearsPerEra);
  const yearOfEra: number = shiftedYear - era * yearsPerEra;
  const dayOfYear: number = Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1;
  const dayOfEra: number = yearOfEra * 365 + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100) + dayOfYear;
  return era * daysPerEra + dayOfEra - epochShift;
}

/**
 * The day `epochDay` days after 1970-01-01. The inverse of `igntToEpochDay`.
 */
export function igntFromEpochDay(epochDay: number): IgntPlainDate {
  const shifted: number = epochDay + epochShift;
  const era: number = Math.floor(shifted / daysPerEra);
  const dayOfEra: number = shifted - era * daysPerEra;
  const yearOfEra: number = Math.floor(
    (dayOfEra - Math.floor(dayOfEra / 1460) + Math.floor(dayOfEra / 36_524) - Math.floor(dayOfEra / (daysPerEra - 1))) / 365,
  );
  const dayOfYear: number = dayOfEra - (365 * yearOfEra + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100));
  const shiftedMonth: number = Math.floor((5 * dayOfYear + 2) / 153);
  const day: number = dayOfYear - Math.floor((153 * shiftedMonth + 2) / 5) + 1;
  const month: number = shiftedMonth < 10 ? shiftedMonth + 3 : shiftedMonth - 9;
  return { day, month, year: yearOfEra + era * yearsPerEra + (month <= 2 ? 1 : 0) };
}

/**
 * Moves a day by a number of days, across months and years.
 */
export function igntAddDays(date: IgntPlainDate, days: number): IgntPlainDate {
  return igntFromEpochDay(igntToEpochDay(date) + days);
}

/**
 * Moves a day by whole months, keeping the day when it exists and the month's last day otherwise (31 January plus
 * one month is 28 or 29 February).
 */
export function igntAddMonths(date: IgntPlainDate, months: number): IgntPlainDate {
  const index: number = date.year * monthsPerYear + (date.month - 1) + months;
  const year: number = Math.floor(index / monthsPerYear);
  const month: number = index - year * monthsPerYear + 1;
  return { day: Math.min(date.day, igntDaysInMonth(year, month)), month, year };
}

/**
 * Negative when `first` comes before `second`, 0 on the same day, positive after.
 */
export function igntCompareDates(first: IgntPlainDate, second: IgntPlainDate): number {
  return igntToEpochDay(first) - igntToEpochDay(second);
}

/**
 * Whether two days are the same day. `null` matches nothing.
 */
export function igntIsSameDate(first: IgntPlainDate | null, second: IgntPlainDate | null): boolean {
  return first !== null && second !== null && first.year === second.year && first.month === second.month && first.day === second.day;
}

/**
 * The ISO weekday of a day: 1 for Monday to 7 for Sunday.
 */
export function igntIsoWeekday(date: IgntPlainDate): IgntIsoWeekday {
  // 1970-01-01 was a Thursday, ISO weekday 4.
  const weekday: number = ((((igntToEpochDay(date) + 3) % daysPerWeek) + daysPerWeek) % daysPerWeek) + 1;
  return weekday as IgntIsoWeekday; // the modulo above keeps it between 1 and 7
}

/**
 * Today on the device's wall clock.
 */
export function igntToday(now: Date = new Date()): IgntPlainDate {
  return { day: now.getDate(), month: now.getMonth() + 1, year: now.getFullYear() };
}

/**
 * Whether the day is inside the limits, both included. A missing limit does not bound that side.
 */
export function igntIsWithinLimits(date: IgntPlainDate, { max, min }: IgntDateLimits): boolean {
  return (min === null || igntCompareDates(date, min) >= 0) && (max === null || igntCompareDates(date, max) <= 0);
}

/**
 * The day itself when it is inside the limits, otherwise the nearest limit.
 */
export function igntClampDate(date: IgntPlainDate, { max, min }: IgntDateLimits): IgntPlainDate {
  if (min !== null && igntCompareDates(date, min) < 0) {
    return min;
  }
  if (max !== null && igntCompareDates(date, max) > 0) {
    return max;
  }
  return date;
}

/**
 * Reads the limits of a date field. A limit that is not `'YYYY-MM-DD'` is ignored, and a minimum after the maximum
 * ignores both, so the field stays usable.
 */
export function igntDateLimits(min: string | null | undefined, max: string | null | undefined): IgntDateLimits {
  const minDate: IgntPlainDate | null = igntParseDate(min);
  const maxDate: IgntPlainDate | null = igntParseDate(max);
  if (minDate !== null && maxDate !== null && igntCompareDates(minDate, maxDate) > 0) {
    return { max: null, min: null };
  }
  return { max: maxDate, min: minDate };
}

/**
 * Whether a `'YYYY-MM-DD'` value is a day inside `min` and `max`, both included. A value that is not a day is never
 * in range; a limit that is not a day, or a minimum after the maximum, does not bound the value.
 */
export function igntIsDateInRange(value: string, min?: string | null, max?: string | null): boolean {
  const date: IgntPlainDate | null = igntParseDate(value);
  return date !== null && igntIsWithinLimits(date, igntDateLimits(min, max));
}
