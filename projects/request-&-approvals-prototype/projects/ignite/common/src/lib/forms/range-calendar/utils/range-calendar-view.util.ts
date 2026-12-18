import type { IgntCalendarDayCell, IgntDateLimits, IgntMonthGridDay, IgntPlainDate } from '../../calendar/models/calendar.model';
import { igntFormatPlainDate } from '../../calendar/utils/calendar-locale.util';
import { igntMonthGrid } from '../../calendar/utils/month-grid.util';
import { igntFormatDate, igntIsSameDate, igntIsWithinLimits } from '../../calendar/utils/plain-date.util';
import type { IgntRangeCalendarPresetLabel } from '../models/range-calendar-translations';
import type {
  IgntDateRangePreset,
  IgntDateRangePresetKey,
  IgntPlainDateSpan,
  IgntRangeCalendarMonth,
  IgntRangeCalendarMonthContext,
  IgntRangeCalendarPresetContext,
  IgntRangeCalendarPresetOption,
} from '../models/range-calendar.model';
import { igntDateRangePresetRange, igntReadDateRangePreset } from './date-range-presets.util';
import { igntIsBetween, igntIsInSpan, igntRangeLength } from './date-range.util';

/**
 * The days a calendar can show at all: from 1 January of year 1 to 31 December 9999.
 */
export const igntCalendarBounds: IgntDateLimits = { max: { day: 31, month: 12, year: 9999 }, min: { day: 1, month: 1, year: 1 } };

const presetLabels: Record<IgntDateRangePresetKey, IgntRangeCalendarPresetLabel> = {
  last30Days: 'presetLast30Days',
  last7Days: 'presetLast7Days',
  lastMonth: 'presetLastMonth',
  thisMonth: 'presetThisMonth',
  thisWeek: 'presetThisWeek',
  thisWeekend: 'presetThisWeekend',
  today: 'presetToday',
  yesterday: 'presetYesterday',
};

/**
 * Whether a day can be picked: inside the limits and the calendar, and, while there is an anchor, no further from it
 * than `maxLength` days, both ends counted.
 */
export function igntIsDayPickable(
  date: IgntPlainDate,
  limits: IgntDateLimits,
  anchor: IgntPlainDate | null,
  maxLength: number | null,
): boolean {
  return (
    igntIsWithinLimits(date, limits) &&
    igntIsWithinLimits(date, igntCalendarBounds) &&
    (anchor === null || maxLength === null || igntRangeLength(anchor, date) <= maxLength)
  );
}

/**
 * Whether a whole range can be picked: both ends inside the limits and the calendar, and no longer than `maxLength`.
 */
export function igntIsSpanPickable({ end, start }: IgntPlainDateSpan, limits: IgntDateLimits, maxLength: number | null): boolean {
  return igntIsDayPickable(start, limits, null, null) && igntIsDayPickable(end, limits, start, maxLength);
}

/**
 * One month of the range calendar ready to draw: the heading, and six weeks of day cells with the range, the preview,
 * today, focus and the days that cannot be picked marked.
 */
export function igntRangeCalendarMonth(first: IgntPlainDate, context: IgntRangeCalendarMonthContext): IgntRangeCalendarMonth {
  const { end, preview, start } = context.drawn;
  const weeks: readonly (readonly IgntCalendarDayCell[])[] = igntMonthGrid(first.year, first.month, context.firstDayOfWeek).map(
    (week: readonly IgntMonthGridDay[]) =>
      week.map((day: IgntMonthGridDay) => {
        const isAvailable: boolean = igntIsDayPickable(day.date, context.limits, context.anchor, context.maxLength);
        const isRangeStart: boolean = igntIsSameDate(day.date, start);
        const isRangeEnd: boolean = igntIsSameDate(day.date, end);
        const isInRange: boolean = start !== null && end !== null && igntIsBetween(day.date, start, end);
        const isPreviewSpan: boolean = preview !== null && !igntIsSameDate(preview.start, preview.end);
        const suffixes: readonly string[] = [isAvailable ? '' : context.unavailable, isInRange ? context.inRange : ''].filter(
          (suffix: string) => suffix !== '',
        );
        return {
          ...day,
          accessibleName: [igntFormatPlainDate(context.accessibleDateFormat, day.date), ...suffixes].join(', '),
          isAvailable,
          isFocused: day.isInMonth && igntIsSameDate(day.date, context.focused),
          isInPreview: preview !== null && !isRangeStart && igntIsInSpan(day.date, preview),
          isPreviewEnd: isPreviewSpan && igntIsSameDate(day.date, preview?.end ?? null),
          isPreviewStart: isPreviewSpan && igntIsSameDate(day.date, preview?.start ?? null),
          isInRange,
          isRangeEnd,
          isRangeStart,
          isSelected: isRangeStart || isRangeEnd,
          isToday: igntIsSameDate(day.date, context.today),
          label: context.numberFormat.format(day.date.day),
        };
      }),
  );
  return { heading: igntFormatPlainDate(context.monthYearFormat, first), key: igntFormatDate(first), weeks };
}

/**
 * A preset ready to draw, or `null` for a preset of the screen's own that cannot be read, so it is not shown.
 */
export function igntRangeCalendarPresetOption(
  preset: IgntDateRangePreset | IgntDateRangePresetKey,
  context: IgntRangeCalendarPresetContext,
): IgntRangeCalendarPresetOption | null {
  const range: IgntPlainDateSpan | null =
    typeof preset === 'string' ? igntDateRangePresetRange(preset, context.today, context.firstDayOfWeek) : igntReadDateRangePreset(preset);
  if (range === null) {
    return null;
  }
  return {
    isDisabled: context.disabled || !igntIsSpanPickable(range, context.limits, context.maxLength),
    isSelected: igntIsSameDate(range.start, context.drawn.start) && igntIsSameDate(range.end, context.drawn.end),
    key: typeof preset === 'string' ? preset : `custom:${preset.label}`,
    label: typeof preset === 'string' ? context.translations[presetLabels[preset]] : preset.label,
    range,
  };
}
