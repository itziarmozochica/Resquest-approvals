import type { IgntIsoWeekday, IgntPlainDate } from '../../calendar/models/calendar.model';
import { igntWeekColumn } from '../../calendar/utils/month-grid.util';
import {
  igntAddDays,
  igntAddMonths,
  igntCompareDates,
  igntDaysInMonth,
  igntIsoWeekday,
  igntParseDate,
} from '../../calendar/utils/plain-date.util';
import type { IgntDateRangePreset, IgntDateRangePresetKey, IgntPlainDateSpan } from '../models/range-calendar.model';

const daysPerWeek = 7;
const saturday: IgntIsoWeekday = 6;
const sunday: IgntIsoWeekday = 7;

/**
 * The range a preset key stands for, counted from `today`:
 * - `today` and `yesterday`: that one day
 * - `last7Days` and `last30Days`: today and the 6 or 29 days before
 * - `thisWeek`: the week that holds today, from the locale's first day of the week
 * - `thisWeekend`: the coming Saturday and Sunday; on a Saturday today and tomorrow, on a Sunday yesterday and today
 * - `thisMonth` and `lastMonth`: from the first to the last day of the month
 */
export function igntDateRangePresetRange(
  key: IgntDateRangePresetKey,
  today: IgntPlainDate,
  firstDayOfWeek: IgntIsoWeekday,
): IgntPlainDateSpan {
  switch (key) {
    case 'today':
      return { end: today, start: today };
    case 'yesterday': {
      const yesterday: IgntPlainDate = igntAddDays(today, -1);
      return { end: yesterday, start: yesterday };
    }
    case 'last7Days':
      return { end: today, start: igntAddDays(today, 1 - daysPerWeek) };
    case 'last30Days':
      return { end: today, start: igntAddDays(today, -29) };
    case 'thisWeek': {
      const start: IgntPlainDate = igntAddDays(today, -igntWeekColumn(today, firstDayOfWeek));
      return { end: igntAddDays(start, daysPerWeek - 1), start };
    }
    case 'thisWeekend':
      return weekend(today);
    case 'thisMonth':
      return month(today);
    default:
      return month(igntAddMonths({ ...today, day: 1 }, -1));
  }
}

/**
 * The range of a preset of the screen's own. `null` when an end is not a `'YYYY-MM-DD'` day or the end is before the
 * start, so the preset is not shown.
 */
export function igntReadDateRangePreset({ end, start }: IgntDateRangePreset): IgntPlainDateSpan | null {
  const startDate: IgntPlainDate | null = igntParseDate(start);
  const endDate: IgntPlainDate | null = igntParseDate(end);
  if (startDate === null || endDate === null || igntCompareDates(startDate, endDate) > 0) {
    return null;
  }
  return { end: endDate, start: startDate };
}

function weekend(today: IgntPlainDate): IgntPlainDateSpan {
  const weekday: IgntIsoWeekday = igntIsoWeekday(today);
  if (weekday === sunday) {
    return { end: today, start: igntAddDays(today, -1) };
  }
  const start: IgntPlainDate = igntAddDays(today, saturday - weekday);
  return { end: igntAddDays(start, 1), start };
}

function month({ month: monthNumber, year }: IgntPlainDate): IgntPlainDateSpan {
  return { end: { day: igntDaysInMonth(year, monthNumber), month: monthNumber, year }, start: { day: 1, month: monthNumber, year } };
}
