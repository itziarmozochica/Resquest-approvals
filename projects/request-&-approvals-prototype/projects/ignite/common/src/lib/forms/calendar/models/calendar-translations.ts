import { InjectionToken, type Signal } from '@angular/core';

/**
 * Literals the calendar renders on its own, plus the error texts of the date field that opens it. Provide any subset
 * through `IGNT_CALENDAR_TRANSLATIONS`; the host directive merges the layers over `CALENDAR_DEFAULT_TRANSLATIONS`.
 * Dates reach the error functions already written for the browser's language: `Tue, 10 Nov 2026`.
 */
export interface IgntCalendarTranslations {
  /**
   * Accessible name of the calendar.
   */
  chooseDate: string;
  /**
   * Accessible name of the month and year heading, which opens the month view.
   */
  chooseMonth: string;
  /**
   * Accessible name of the year heading of the month view, which opens the year view.
   */
  chooseYear: string;
  /**
   * Error text for a date that does not exist or is left half typed.
   */
  errorDateInvalid: string;
  /**
   * Accessible name of the button that shows the next month.
   */
  nextMonth: string;
  /**
   * Accessible name of the button that shows the next 12 years.
   */
  nextYears: string;
  /**
   * Accessible name of the button that shows the previous month.
   */
  previousMonth: string;
  /**
   * Accessible name of the button that shows the previous 12 years.
   */
  previousYears: string;
  /**
   * Accessible name of the group of presets under the grid.
   */
  shortcuts: string;
  /**
   * Label of the button that picks today.
   */
  today: string;
  /**
   * Added to the accessible name of a day outside the limits.
   */
  unavailable: string;
  /**
   * Error text for a date after the maximum, when the field has no minimum.
   */
  errorDateMax: (max: string) => string;
  /**
   * Error text for a date before the minimum, when the field has no maximum.
   */
  errorDateMin: (min: string) => string;
  /**
   * Error text for a date outside the range, when the field has a minimum and a maximum.
   */
  errorDateRange: (min: string, max: string) => string;
}

/**
 * Default copy for the calendar. Used when no provider overrides it.
 */
export const CALENDAR_DEFAULT_TRANSLATIONS: IgntCalendarTranslations = {
  chooseDate: 'Choose date',
  chooseMonth: 'Choose month',
  chooseYear: 'Choose year',
  errorDateInvalid: 'Enter a valid date',
  nextMonth: 'Next month',
  nextYears: 'Next years',
  previousMonth: 'Previous month',
  previousYears: 'Previous years',
  shortcuts: 'Shortcuts',
  today: 'Today',
  unavailable: 'unavailable',
  errorDateMax: (max: string): string => `Enter ${max} or earlier`,
  errorDateMin: (min: string): string => `Enter ${min} or later`,
  errorDateRange: (min: string, max: string): string => `Enter a date from ${min} to ${max}`,
};

/**
 * Injection token for calendar translations. Provide a `Signal<Partial<IgntCalendarTranslations>>` with
 * `multi: true`; when several layers exist the later ones win. Same contract as `IGNT_FORM_FIELD_TRANSLATIONS`.
 */
export const IGNT_CALENDAR_TRANSLATIONS = new InjectionToken<Signal<Partial<IgntCalendarTranslations>>>('IGNT_CALENDAR_TRANSLATIONS');
