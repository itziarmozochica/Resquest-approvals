import { InjectionToken, type Signal } from '@angular/core';

/**
 * Literals the page header renders on its own. Provide any subset through `IGNT_PAGE_HEADER_TRANSLATIONS`; the
 * host directive merges the layers over `PAGE_HEADER_DEFAULT_TRANSLATIONS`.
 */
export interface IgntPageHeaderTranslations {
  /**
   * Visible label of the back control, also its accessible name.
   */
  back: string;
}

/**
 * Default copy for the page header. Used when no provider overrides it.
 */
export const PAGE_HEADER_DEFAULT_TRANSLATIONS: IgntPageHeaderTranslations = {
  back: 'Back',
};

/**
 * Injection token for page header translations. Provide a `Signal<Partial<IgntPageHeaderTranslations>>` with
 * `multi: true`; when several layers exist the later ones win. Same contract as `IGNT_LINK_TRANSLATIONS` and
 * `IGNT_DIALOG_TRANSLATIONS`.
 */
export const IGNT_PAGE_HEADER_TRANSLATIONS = new InjectionToken<Signal<Partial<IgntPageHeaderTranslations>>>(
  'IGNT_PAGE_HEADER_TRANSLATIONS',
);
