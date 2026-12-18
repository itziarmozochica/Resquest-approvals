import { InjectionToken, type Signal } from '@angular/core';

/**
 * Literals the pill button renders on its own. Provide any subset through `IGNT_PILL_BUTTON_TRANSLATIONS`; the
 * directive merges the layers over `PILL_BUTTON_DEFAULT_TRANSLATIONS`.
 */
export interface IgntPillButtonTranslations {
  /**
   * Accessible name of the close button, built from the pill label so a screen reader tells which pill it removes.
   */
  closeAriaLabel: (label: string) => string;
}

/**
 * Default copy for the pill button. Used when no provider overrides it.
 */
export const PILL_BUTTON_DEFAULT_TRANSLATIONS: IgntPillButtonTranslations = {
  closeAriaLabel: (label: string): string => `Remove ${label}`,
};

/**
 * Injection token for pill button translations. Provide a `Signal<Partial<IgntPillButtonTranslations>>` with
 * `multi: true`; when several layers exist the later ones win. Same contract as `IGNT_LINK_TRANSLATIONS`.
 */
export const IGNT_PILL_BUTTON_TRANSLATIONS = new InjectionToken<Signal<Partial<IgntPillButtonTranslations>>>(
  'IGNT_PILL_BUTTON_TRANSLATIONS',
);
