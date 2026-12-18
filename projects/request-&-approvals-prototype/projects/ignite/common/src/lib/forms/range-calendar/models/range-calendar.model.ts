import type { IgntCalendarDayCell, IgntDateLimits, IgntIsoWeekday, IgntPlainDate } from '../../calendar/models/calendar.model';
import type { IgntRangeCalendarTranslations } from './range-calendar-translations';

/**
 * A range of days as two native date input values, `'2026-11-14'`. Both are `null` when the range is empty.
 */
export interface IgntDateRange {
  readonly end: string | null;
  readonly start: string | null;
}

/**
 * A period the range calendar computes from today:
 * - `today`, `yesterday`: that one day
 * - `last7Days`, `last30Days`: today and the 6 or 29 days before
 * - `thisWeek`: the week that holds today, from the locale's first day of the week
 * - `thisWeekend`: the coming Saturday and Sunday; on a Saturday today and tomorrow, on a Sunday yesterday and today
 * - `thisMonth`, `lastMonth`: from the first to the last day of the month
 */
export type IgntDateRangePresetKey =
  | 'last30Days'
  | 'last7Days'
  | 'lastMonth'
  | 'thisMonth'
  | 'thisWeek'
  | 'thisWeekend'
  | 'today'
  | 'yesterday';

/**
 * A preset of a screen's own: its label and its two ends as native date input values, `'2026-11-14'`.
 */
export interface IgntDateRangePreset {
  readonly end: string;
  readonly label: string;
  readonly start: string;
}

/**
 * A preset ready to draw: its label, the range it stands for, and whether it is disabled or equal to the range drawn.
 */
export interface IgntRangeCalendarPresetOption {
  readonly isDisabled: boolean;
  readonly isSelected: boolean;
  /**
   * The preset key, or the label of a preset of the screen's own, to track it in a loop.
   */
  readonly key: string;
  readonly label: string;
  readonly range: IgntPlainDateSpan;
}

/**
 * How many months the range calendar shows at once.
 */
export type IgntRangeCalendarMonths = 1 | 2;

/**
 * What the range calendar draws before Apply: the ends of a finished range, or the anchor of the first pick while the
 * end is still to choose.
 */
export interface IgntRangeCalendarDraft {
  readonly anchor: IgntPlainDate | null;
  readonly end: IgntPlainDate | null;
  readonly start: IgntPlainDate | null;
}

/**
 * The ends of a range of days, ordered. Either end is `null` when the range does not have it.
 */
export interface IgntPlainDateRange {
  readonly end: IgntPlainDate | null;
  readonly start: IgntPlainDate | null;
}

/**
 * The two ends of a range of days that has both, ordered.
 */
export interface IgntPlainDateSpan {
  readonly end: IgntPlainDate;
  readonly start: IgntPlainDate;
}

/**
 * What the grids of the range calendar draw: the ends of the range (the anchor alone while the end is still to
 * choose), and the preview from the anchor to the hovered or focused day.
 */
export interface IgntRangeCalendarDrawn {
  readonly end: IgntPlainDate | null;
  readonly preview: IgntPlainDateSpan | null;
  readonly start: IgntPlainDate | null;
}

/**
 * One month of the day view of the range calendar, ready to draw.
 */
export interface IgntRangeCalendarMonth {
  /**
   * The month and year as the locale writes them: `November 2026`.
   */
  readonly heading: string;
  /**
   * `'2026-11'`, to track the month in a loop.
   */
  readonly key: string;
  readonly weeks: readonly (readonly IgntCalendarDayCell[])[];
}

/**
 * What a month of the range calendar needs to draw its days.
 */
export interface IgntRangeCalendarMonthContext {
  readonly accessibleDateFormat: Intl.DateTimeFormat;
  readonly anchor: IgntPlainDate | null;
  readonly drawn: IgntRangeCalendarDrawn;
  readonly firstDayOfWeek: IgntIsoWeekday;
  readonly focused: IgntPlainDate;
  /**
   * Suffix of the accessible name of a day between the ends.
   */
  readonly inRange: string;
  readonly limits: IgntDateLimits;
  readonly maxLength: number | null;
  readonly monthYearFormat: Intl.DateTimeFormat;
  readonly numberFormat: Intl.NumberFormat;
  readonly today: IgntPlainDate;
  /**
   * Suffix of the accessible name of a day that cannot be picked.
   */
  readonly unavailable: string;
}

/**
 * What the range calendar needs to turn a preset into a pill.
 */
export interface IgntRangeCalendarPresetContext {
  readonly disabled: boolean;
  /**
   * The range drawn, so the preset equal to it is pressed.
   */
  readonly drawn: IgntPlainDateRange;
  readonly firstDayOfWeek: IgntIsoWeekday;
  readonly limits: IgntDateLimits;
  readonly maxLength: number | null;
  readonly today: IgntPlainDate;
  readonly translations: IgntRangeCalendarTranslations;
}
