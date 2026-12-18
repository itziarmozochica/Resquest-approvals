import { InjectionToken, type Signal } from '@angular/core';

/**
 * Literals the range calendar renders on its own. The header texts, the unavailable suffix and the date errors come
 * from `IGNT_CALENDAR_TRANSLATIONS`. Provide any subset through `IGNT_RANGE_CALENDAR_TRANSLATIONS`; the host directive
 * merges the layers over `RANGE_CALENDAR_DEFAULT_TRANSLATIONS`. Numbers reach the functions already written in the
 * digits of the browser's language.
 */
export interface IgntRangeCalendarTranslations {
  /**
   * Label of the button that writes the range drawn in the calendar.
   */
  apply: string;
  /**
   * Accessible name of the range calendar.
   */
  chooseDateRange: string;
  /**
   * Label of the button that empties the range drawn in the calendar.
   */
  clear: string;
  /**
   * Accessible name of the end input of `ignt-date-range-input`.
   */
  endDate: string;
  /**
   * Error when only the start of `ignt-date-range-input` is filled.
   */
  errorDateRangeEndMissing: string;
  /**
   * Error when the end of `ignt-date-range-input` is before its start.
   */
  errorDateRangeOrder: string;
  /**
   * Error when only the end of `ignt-date-range-input` is filled.
   */
  errorDateRangeStartMissing: string;
  /**
   * Added to the accessible name of a day between the start and the end.
   */
  inRange: string;
  /**
   * Label of the `last30Days` preset.
   */
  presetLast30Days: string;
  /**
   * Label of the `last7Days` preset.
   */
  presetLast7Days: string;
  /**
   * Label of the `lastMonth` preset.
   */
  presetLastMonth: string;
  /**
   * Accessible name of the row of presets.
   */
  presets: string;
  /**
   * Label of the `thisMonth` preset.
   */
  presetThisMonth: string;
  /**
   * Label of the `thisWeek` preset.
   */
  presetThisWeek: string;
  /**
   * Label of the `thisWeekend` preset.
   */
  presetThisWeekend: string;
  /**
   * Label of the `today` preset.
   */
  presetToday: string;
  /**
   * Label of the `yesterday` preset.
   */
  presetYesterday: string;
  /**
   * Accessible name of the start input of `ignt-date-range-input`.
   */
  startDate: string;
  /**
   * Announced after the first pick.
   */
  startSelected: string;
  /**
   * Error when the range of `ignt-date-range-input` is longer than its maximum: `Choose up to 90 days`.
   */
  errorDateRangeMaxLength: (days: string) => string;
  /**
   * Footer text when the range has a maximum length: `Up to 90 days`.
   */
  maxLength: (days: string) => string;
}

/**
 * Default copy for the range calendar. Used when no provider overrides it.
 */
export const RANGE_CALENDAR_DEFAULT_TRANSLATIONS: IgntRangeCalendarTranslations = {
  apply: 'Apply',
  chooseDateRange: 'Choose date range',
  clear: 'Clear',
  endDate: 'End date',
  errorDateRangeEndMissing: 'Enter an end date',
  errorDateRangeOrder: 'Enter an end date on or after the start date',
  errorDateRangeStartMissing: 'Enter a start date',
  inRange: 'in range',
  presetLast30Days: 'Last 30 days',
  presetLast7Days: 'Last 7 days',
  presetLastMonth: 'Last month',
  presets: 'Presets',
  presetThisMonth: 'This month',
  presetThisWeek: 'This week',
  presetThisWeekend: 'This weekend',
  presetToday: 'Today',
  presetYesterday: 'Yesterday',
  startDate: 'Start date',
  startSelected: 'Start date selected, choose an end date',
  errorDateRangeMaxLength: (days: string): string => `Choose up to ${days} days`,
  maxLength: (days: string): string => `Up to ${days} days`,
};

/**
 * Injection token for range calendar translations. Provide a `Signal<Partial<IgntRangeCalendarTranslations>>` with
 * `multi: true`; when several layers exist the later ones win. Same contract as `IGNT_CALENDAR_TRANSLATIONS`.
 */
export const IGNT_RANGE_CALENDAR_TRANSLATIONS = new InjectionToken<Signal<Partial<IgntRangeCalendarTranslations>>>(
  'IGNT_RANGE_CALENDAR_TRANSLATIONS',
);

/**
 * The translation keys that label a preset key.
 */
export type IgntRangeCalendarPresetLabel = Exclude<Extract<keyof IgntRangeCalendarTranslations, `preset${string}`>, 'presets'>;
