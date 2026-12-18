import { InjectionToken, type Signal } from '@angular/core';

/**
 * Literals the time picker renders on its own. Provide any subset through `IGNT_TIME_PICKER_TRANSLATIONS`; the host
 * directive merges the layers over `TIME_PICKER_DEFAULT_TRANSLATIONS`. Times reach the functions already written
 * with the clock the input draws.
 */
export interface IgntTimePickerTranslations {
  /**
   * Accessible name of the panel.
   */
  chooseTime: string;
  /**
   * Error text while a time is left half typed.
   */
  errorTimeIncomplete: string;
  /**
   * Name of the hour column.
   */
  hours: string;
  /**
   * Name of the AM and PM column.
   */
  meridiem: string;
  /**
   * Name of the minute column.
   */
  minutes: string;
  /**
   * Error text for a time after the maximum, when the field has no minimum.
   */
  errorTimeMax: (max: string) => string;
  /**
   * Error text for a time before the minimum, when the field has no maximum.
   */
  errorTimeMin: (min: string) => string;
  /**
   * Error text for a time outside the range, when the field has a minimum and a maximum.
   */
  errorTimeRange: (min: string, max: string) => string;
}

/**
 * Default copy for the time picker. Used when no provider overrides it.
 */
export const TIME_PICKER_DEFAULT_TRANSLATIONS: IgntTimePickerTranslations = {
  chooseTime: 'Choose time',
  errorTimeIncomplete: 'Enter a complete time',
  hours: 'Hours',
  meridiem: 'AM or PM',
  minutes: 'Minutes',
  errorTimeMax: (max: string): string => `Enter ${max} or earlier`,
  errorTimeMin: (min: string): string => `Enter ${min} or later`,
  errorTimeRange: (min: string, max: string): string => `Enter a time from ${min} to ${max}`,
};

/**
 * Injection token for time picker translations. Provide a `Signal<Partial<IgntTimePickerTranslations>>` with
 * `multi: true`; when several layers exist the later ones win. Same contract as `IGNT_FORM_FIELD_TRANSLATIONS`.
 */
export const IGNT_TIME_PICKER_TRANSLATIONS = new InjectionToken<Signal<Partial<IgntTimePickerTranslations>>>(
  'IGNT_TIME_PICKER_TRANSLATIONS',
);
