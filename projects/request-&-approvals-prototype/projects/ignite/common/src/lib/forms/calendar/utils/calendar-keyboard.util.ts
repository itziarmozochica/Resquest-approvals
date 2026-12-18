import type { I18nDirection } from '../../../core/models/i18n-direction.model';
import type { IgntIsoWeekday, IgntPlainDate } from '../models/calendar.model';
import { igntWeekColumn } from './month-grid.util';
import { igntAddDays, igntAddMonths } from './plain-date.util';

const rightToLeft: I18nDirection = 'rtl';
const daysPerWeek = 7;
const monthsPerYear = 12;
const optionsPerRow = 3;
const arrowDown = 'ArrowDown';
const arrowLeft = 'ArrowLeft';
const arrowRight = 'ArrowRight';
const arrowUp = 'ArrowUp';
const end = 'End';
const home = 'Home';
const pageDown = 'PageDown';
const pageUp = 'PageUp';

/**
 * The day a key moves the focus of a month grid to, as the WAI-ARIA date picker dialog does: the arrows move by day
 * and by week (mirrored right to left), Home and End go to the start and end of the week, Page Up and Page Down change
 * the month (with Shift, the year). `null` for any other key.
 */
export function igntGridKeyTarget(
  event: Pick<KeyboardEvent, 'key' | 'shiftKey'>,
  date: IgntPlainDate,
  direction: I18nDirection,
  firstDayOfWeek: IgntIsoWeekday,
): IgntPlainDate | null {
  const forward: number = direction === rightToLeft ? -1 : 1;
  const column: number = igntWeekColumn(date, firstDayOfWeek);
  const monthsPerPage: number = event.shiftKey ? monthsPerYear : 1;
  switch (event.key) {
    case arrowRight:
      return igntAddDays(date, forward);
    case arrowLeft:
      return igntAddDays(date, -forward);
    case arrowDown:
      return igntAddDays(date, daysPerWeek);
    case arrowUp:
      return igntAddDays(date, -daysPerWeek);
    case home:
      return igntAddDays(date, -column);
    case end:
      return igntAddDays(date, daysPerWeek - 1 - column);
    case pageDown:
      return igntAddMonths(date, monthsPerPage);
    case pageUp:
      return igntAddMonths(date, -monthsPerPage);
    default:
      return null;
  }
}

/**
 * The option a key moves the focus of a month or year view to, three options per row (the arrows mirrored right to
 * left), Home and End to the first and last. The index can fall outside `0` to `count - 1`; `null` for any other key.
 */
export function igntOptionKeyIndex(key: string, index: number, count: number, direction: I18nDirection): number | null {
  const forward: number = direction === rightToLeft ? -1 : 1;
  switch (key) {
    case arrowRight:
      return index + forward;
    case arrowLeft:
      return index - forward;
    case arrowDown:
      return index + optionsPerRow;
    case arrowUp:
      return index - optionsPerRow;
    case home:
      return 0;
    case end:
      return count - 1;
    default:
      return null;
  }
}
