import type { IgntCalendarLocaleInfo, IgntIsoWeekday, IgntPlainDate } from '../models/calendar.model';
import { igntAddDays } from './plain-date.util';

interface WeekInfo {
  readonly firstDay: number;
}

interface LocaleWithWeekInfo {
  readonly weekInfo?: WeekInfo;
  readonly getWeekInfo?: () => WeekInfo;
}

const monday: IgntIsoWeekday = 1;
const saturday: IgntIsoWeekday = 6;
const sunday: IgntIsoWeekday = 7;
const monthsPerYear = 12;
const daysPerWeek = 7;
// 2024-01-01 was a Monday, so day n of that week is ISO weekday n.
const referenceMonday: IgntPlainDate = { day: 1, month: 1, year: 2024 };

// CLDR regions whose week starts on Sunday or Saturday, for browsers without Intl.Locale week info (Firefox).
const sundayFirstRegions: ReadonlySet<string> = new Set([
  'AG',
  'AS',
  'BD',
  'BR',
  'BS',
  'BT',
  'BW',
  'BZ',
  'CA',
  'CN',
  'CO',
  'DM',
  'DO',
  'ET',
  'GT',
  'GU',
  'HK',
  'HN',
  'ID',
  'IL',
  'IN',
  'JM',
  'JP',
  'KE',
  'KH',
  'KR',
  'LA',
  'MH',
  'MM',
  'MO',
  'MT',
  'MX',
  'MZ',
  'NI',
  'NP',
  'PA',
  'PE',
  'PH',
  'PK',
  'PR',
  'PT',
  'PY',
  'SA',
  'SG',
  'SV',
  'TH',
  'TT',
  'TW',
  'UM',
  'US',
  'VE',
  'VI',
  'WS',
  'YE',
  'ZA',
  'ZW',
]);
const saturdayFirstRegions: ReadonlySet<string> = new Set([
  'AE',
  'AF',
  'BH',
  'DJ',
  'DZ',
  'EG',
  'IQ',
  'IR',
  'JO',
  'KW',
  'LY',
  'OM',
  'QA',
  'SD',
  'SY',
]);

function isIsoWeekday(value: number | undefined): value is IgntIsoWeekday {
  return value !== undefined && Number.isInteger(value) && value >= 1 && value <= daysPerWeek;
}

function firstDayOfRegion(region: string | undefined): IgntIsoWeekday {
  if (region === undefined) {
    return monday;
  }
  if (sundayFirstRegions.has(region)) {
    return sunday;
  }
  return saturdayFirstRegions.has(region) ? saturday : monday;
}

/**
 * The first day of the week of a locale, from `Intl.Locale` week info. When the browser does not expose it, from the
 * locale's region (`en-US` starts on Sunday); Monday when the region is not known either.
 */
export function igntFirstDayOfWeek(locale: string): IgntIsoWeekday {
  try {
    const intlLocale: Intl.Locale & LocaleWithWeekInfo = new Intl.Locale(locale);
    const firstDay: number | undefined = intlLocale.getWeekInfo?.().firstDay ?? intlLocale.weekInfo?.firstDay;
    return isIsoWeekday(firstDay) ? firstDay : firstDayOfRegion(intlLocale.maximize().region);
  } catch {
    return monday;
  }
}

/**
 * A date format that reads a day at noon UTC, so the device timezone never moves it to another day.
 */
export function igntDateFormat(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' });
}

/**
 * Writes a day with a format from `igntDateFormat`.
 */
export function igntFormatPlainDate(format: Intl.DateTimeFormat, { day, month, year }: IgntPlainDate): string {
  const instant: Date = new Date(0);
  instant.setUTCFullYear(year, month - 1, day);
  instant.setUTCHours(12);
  return format.format(instant);
}

/**
 * A number format in the digits of the locale, without grouping, for day numbers and years: `١٤` in Arabic.
 */
export function igntNumberFormat(locale: string): Intl.NumberFormat {
  return new Intl.NumberFormat(locale, { useGrouping: false });
}

/**
 * Month and weekday names and the first day of the week of a locale.
 */
export function igntCalendarLocaleInfo(locale: string): IgntCalendarLocaleInfo {
  const firstDayOfWeek: IgntIsoWeekday = igntFirstDayOfWeek(locale);
  const months: IgntPlainDate[] = Array.from({ length: monthsPerYear }, (_month: unknown, index: number) => ({
    day: 1,
    month: index + 1,
    year: referenceMonday.year,
  }));
  const weekdays: IgntPlainDate[] = Array.from({ length: daysPerWeek }, (_weekday: unknown, index: number) =>
    igntAddDays(referenceMonday, (firstDayOfWeek - 1 + index) % daysPerWeek),
  );
  const monthFormat: Intl.DateTimeFormat = igntDateFormat(locale, { month: 'long' });
  const monthShortFormat: Intl.DateTimeFormat = igntDateFormat(locale, { month: 'short' });
  const weekdayFormat: Intl.DateTimeFormat = igntDateFormat(locale, { weekday: 'long' });
  const weekdayShortFormat: Intl.DateTimeFormat = igntDateFormat(locale, { weekday: 'short' });
  return {
    firstDayOfWeek,
    monthNames: months.map((date: IgntPlainDate) => igntFormatPlainDate(monthFormat, date)),
    monthShortNames: months.map((date: IgntPlainDate) => igntFormatPlainDate(monthShortFormat, date)),
    weekdayNames: weekdays.map((date: IgntPlainDate) => igntFormatPlainDate(weekdayFormat, date)),
    weekdayShortNames: weekdays.map((date: IgntPlainDate) => igntFormatPlainDate(weekdayShortFormat, date)),
  };
}
