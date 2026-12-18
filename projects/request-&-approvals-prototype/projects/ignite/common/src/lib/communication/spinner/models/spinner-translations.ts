import { InjectionToken, type Signal } from '@angular/core';

/**
 * Literals the spinner renders on its own. Provide any subset through `IGNT_SPINNER_TRANSLATIONS`; the host directive
 * merges the layers over `SPINNER_DEFAULT_TRANSLATIONS`.
 */
export interface IgntSpinnerTranslations {
  /**
   * Accessible name, and visible text when `showLabel` is on, used when no `label` is given.
   */
  loadingLabel: string;
}

/**
 * Default copy for the spinner. Used when no provider overrides it.
 */
export const SPINNER_DEFAULT_TRANSLATIONS: IgntSpinnerTranslations = {
  loadingLabel: 'Loading',
};

/**
 * Injection token for spinner translations. Provide a `Signal<Partial<IgntSpinnerTranslations>>` with `multi: true`; when
 * several layers exist the later ones win. Same contract as `IGNT_DIALOG_TRANSLATIONS` and `IGNT_TABLE_TRANSLATIONS`.
 */
export const IGNT_SPINNER_TRANSLATIONS = new InjectionToken<Signal<Partial<IgntSpinnerTranslations>>>('IGNT_SPINNER_TRANSLATIONS');
