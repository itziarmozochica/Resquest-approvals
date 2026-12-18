/**
 * A calendar day with no time and no timezone, split into numbers. `month` is 1 to 12.
 */
export interface IgntPlainDate {
  readonly day: number;
  readonly month: number;
  readonly year: number;
}

/**
 * ISO weekday: 1 is Monday, 7 is Sunday.
 */
export type IgntIsoWeekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/**
 * What the calendar shows: the days of a month, the months of a year, or a page of years.
 */
export type IgntCalendarView = 'day' | 'month' | 'year';

/**
 * One cell of a month grid.
 */
export interface IgntMonthGridDay {
  readonly date: IgntPlainDate;
  /**
   * Whether the day belongs to the month shown, rather than filling the first or last week.
   */
  readonly isInMonth: boolean;
  /**
   * The day as a native date input writes it: `'2026-11-14'`.
   */
  readonly value: string;
}

/**
 * The first and last day that can be picked, both included. `null` when that side has no limit.
 */
export interface IgntDateLimits {
  readonly max: IgntPlainDate | null;
  readonly min: IgntPlainDate | null;
}

/**
 * Everything a calendar needs from the locale. Weekday names start on the locale's first day of the week.
 */
export interface IgntCalendarLocaleInfo {
  readonly firstDayOfWeek: IgntIsoWeekday;
  /**
   * Long month names, January first: `November`.
   */
  readonly monthNames: readonly string[];
  /**
   * Short month names, January first: `Nov`.
   */
  readonly monthShortNames: readonly string[];
  /**
   * Long weekday names, for the accessible name of each column: `Monday`.
   */
  readonly weekdayNames: readonly string[];
  /**
   * Short weekday names, for the column headers: `Mon`.
   */
  readonly weekdayShortNames: readonly string[];
}

/**
 * A day cell as the calendar renders it.
 */
export interface IgntCalendarDayCell extends IgntMonthGridDay {
  readonly accessibleName: string;
  readonly isAvailable: boolean;
  readonly isFocused: boolean;
  readonly isSelected: boolean;
  readonly isToday: boolean;
  /**
   * The day number in the digits of the locale.
   */
  readonly label: string;
  /**
   * A day the range would cover if the hovered or focused day ended it. Only a range calendar sets it.
   */
  readonly isInPreview?: boolean;
  /**
   * The first or the last day of the preview, which gets half the band so the preview joins its ends. Only a range
   * calendar sets them.
   */
  readonly isPreviewEnd?: boolean;
  readonly isPreviewStart?: boolean;
  /**
   * A day strictly between the start and the end of a range. Only a range calendar sets it.
   */
  readonly isInRange?: boolean;
  /**
   * The last day of a range. Only a range calendar sets it.
   */
  readonly isRangeEnd?: boolean;
  /**
   * The first day of a range. Only a range calendar sets it.
   */
  readonly isRangeStart?: boolean;
}

/**
 * A month or a year of the month and year views.
 */
export interface IgntCalendarOption {
  readonly accessibleName: string;
  readonly isAvailable: boolean;
  readonly isFocused: boolean;
  readonly label: string;
  readonly value: number;
}

/**
 * A shortcut that picks a value in one press: `{ label: 'Tomorrow', value: (today) => ... }`. `T` is the value it
 * picks: a day, `'YYYY-MM-DD'`, for the calendar, and the shape a range picker uses for its range.
 */
export interface IgntDatePreset<T = string> {
  /**
   * The text of the button.
   */
  readonly label: string;
  /**
   * The value it picks, or a function that returns it from the day the picker treats as today, `'YYYY-MM-DD'`, so a
   * relative preset such as Tomorrow stays right on every day.
   */
  readonly value: T | ((today: string) => T);
}

/**
 * A preset as the calendar renders it, with its value worked out for today.
 */
export interface IgntCalendarPresetItem {
  readonly isAvailable: boolean;
  readonly label: string;
  readonly value: string;
}

/**
 * A weekday column header.
 */
export interface IgntCalendarWeekday {
  readonly name: string;
  readonly shortName: string;
}

/**
 * A day cell before the marks that change on every move: focus, selection and today.
 */
export type IgntCalendarMonthDay = Omit<IgntCalendarDayCell, 'isFocused' | 'isSelected' | 'isToday'>;

/**
 * The month the day view shows.
 */
export interface IgntCalendarShownMonth {
  readonly month: number;
  readonly year: number;
}

/**
 * The names a developer gave the limits and the today of a date control, as the warnings print them.
 */
export interface IgntDateInputNames {
  readonly max: string;
  readonly min: string;
  readonly today: string;
}

/**
 * The limits and the today a developer gave a date control, as written.
 */
export interface IgntDateInputValues {
  readonly max: string | null | undefined;
  readonly min: string | null | undefined;
  readonly today: string | null | undefined;
}
