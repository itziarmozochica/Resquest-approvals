import type { IgntIsoWeekday, IgntMonthGridDay, IgntPlainDate } from '../models/calendar.model';
import { igntAddDays, igntFormatDate, igntIsoWeekday } from './plain-date.util';

const daysPerWeek = 7;

/**
 * Weeks of every month grid: always six, so a calendar keeps its height from month to month.
 */
export const igntMonthGridWeeks = 6;

/**
 * Column of a day in a week that starts on `firstDayOfWeek`: 0 for the first column, 6 for the last.
 */
export function igntWeekColumn(date: IgntPlainDate, firstDayOfWeek: IgntIsoWeekday): number {
  return (igntIsoWeekday(date) - firstDayOfWeek + daysPerWeek) % daysPerWeek;
}

/**
 * The six weeks that show a month, each starting on `firstDayOfWeek`, with the days of the months around it filling
 * the first and last week.
 */
export function igntMonthGrid(year: number, month: number, firstDayOfWeek: IgntIsoWeekday): readonly (readonly IgntMonthGridDay[])[] {
  const first: IgntPlainDate = { day: 1, month, year };
  const start: IgntPlainDate = igntAddDays(first, -igntWeekColumn(first, firstDayOfWeek));
  return Array.from({ length: igntMonthGridWeeks }, (_week: unknown, week: number) =>
    Array.from({ length: daysPerWeek }, (_weekday: unknown, weekday: number) => {
      const date: IgntPlainDate = igntAddDays(start, week * daysPerWeek + weekday);
      return { date, isInMonth: date.month === month && date.year === year, value: igntFormatDate(date) };
    }),
  );
}
