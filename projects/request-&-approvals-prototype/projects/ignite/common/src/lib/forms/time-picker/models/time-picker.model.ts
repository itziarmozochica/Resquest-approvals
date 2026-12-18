/**
 * Clock of the panel: `h12` shows hours 12 to 11 with an AM and PM column, `h23` shows hours 00 to 23.
 */
export type IgntTimePickerHourCycle = 'h12' | 'h23';

/**
 * Minutes between two offered times. Each one divides an hour, so every hour offers the same minutes.
 */
export type IgntTimePickerStep = 1 | 2 | 3 | 4 | 5 | 6 | 10 | 12 | 15 | 20 | 30 | 60;

/**
 * Column of the panel.
 */
export type IgntTimePickerColumnId = 'hour' | 'meridiem' | 'minute';

/**
 * Half of the day on a 12-hour clock.
 */
export type IgntTimePickerMeridiem = 'am' | 'pm';

/**
 * A time of day, 24-hour.
 */
export interface IgntTime {
  readonly hour: number;
  readonly minute: number;
}

/**
 * Labels of the two halves of the day, as the browser's language writes them.
 */
export interface IgntTimePickerMeridiemLabels {
  readonly am: string;
  readonly pm: string;
}

/**
 * One option of a column.
 */
export interface IgntTimePickerOption {
  readonly isAvailable: boolean;
  readonly isSelected: boolean;
  readonly label: string;
  readonly value: number;
}

/**
 * One column of the panel and its options.
 */
export interface IgntTimePickerColumn {
  readonly id: IgntTimePickerColumnId;
  readonly label: string;
  readonly options: readonly IgntTimePickerOption[];
  /**
   * Value of the option that takes the column's Tab stop: the selected one, or else the first available one.
   */
  readonly tabStop: number | null;
}
