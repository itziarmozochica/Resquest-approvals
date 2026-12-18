import { InjectionToken, type Signal } from '@angular/core';

/**
 * Literals the date and time field renders on its own. Provide any subset through
 * `IGNT_INPUT_DATE_TIME_TRANSLATIONS`; the host directive merges the layers over `INPUT_DATE_TIME_DEFAULT_TRANSLATIONS`.
 * Dates and times reach the error functions already written for the browser's language: `Tue, 24 Nov 2026, 08:00`.
 * The calendar and the time picker keep their own translations.
 */
export interface IgntInputDateTimeTranslations {
  /**
   * Accessible name of the date part.
   */
  date: string;
  /**
   * Error text when only the time is filled.
   */
  errorDateMissing: string;
  /**
   * Error text when the form sets a value that is not a `'YYYY-MM-DDTHH:mm'` date and time.
   */
  errorDateTimeInvalid: string;
  /**
   * Error text when the end of a start and end pair comes before the start.
   */
  errorDateTimeOrder: string;
  /**
   * Error text when only the date is filled.
   */
  errorTimeMissing: string;
  /**
   * Accessible name of the time part.
   */
  time: string;
  /**
   * Error text for a date and time after the maximum, when the field has no minimum.
   */
  errorDateTimeMax: (max: string) => string;
  /**
   * Error text for a date and time before the minimum, when the field has no maximum.
   */
  errorDateTimeMin: (min: string) => string;
  /**
   * Error text for a date and time outside the range, when the field has a minimum and a maximum.
   */
  errorDateTimeRange: (min: string, max: string) => string;
}

/**
 * Default copy for the date and time field. Used when no provider overrides it.
 */
export const INPUT_DATE_TIME_DEFAULT_TRANSLATIONS: IgntInputDateTimeTranslations = {
  date: 'Date',
  errorDateMissing: 'Enter a date',
  errorDateTimeInvalid: 'Enter a valid date and time',
  errorDateTimeOrder: 'Enter an end on or after the start',
  errorTimeMissing: 'Enter a time',
  time: 'Time',
  errorDateTimeMax: (max: string): string => `Enter ${max} or earlier`,
  errorDateTimeMin: (min: string): string => `Enter ${min} or later`,
  errorDateTimeRange: (min: string, max: string): string => `Enter a date and time from ${min} to ${max}`,
};

/**
 * Injection token for date and time field translations. Provide a `Signal<Partial<IgntInputDateTimeTranslations>>`
 * with `multi: true`; when several layers exist the later ones win. Same contract as `IGNT_FORM_FIELD_TRANSLATIONS`.
 */
export const IGNT_INPUT_DATE_TIME_TRANSLATIONS = new InjectionToken<Signal<Partial<IgntInputDateTimeTranslations>>>(
  'IGNT_INPUT_DATE_TIME_TRANSLATIONS',
);
