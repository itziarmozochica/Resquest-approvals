import { InjectionToken, type Signal } from '@angular/core';

/**
 * Literals the link renders on its own. Provide any subset through `IGNT_LINK_TRANSLATIONS`; the directive merges
 * the layers over `LINK_DEFAULT_TRANSLATIONS`.
 */
export interface IgntLinkTranslations {
  /**
   * Text announced by assistive technology after the link text when the link opens in a new tab.
   */
  opensInNewTab: string;
}

/**
 * Default copy for the link. Used when no provider overrides it.
 */
export const LINK_DEFAULT_TRANSLATIONS: IgntLinkTranslations = {
  opensInNewTab: '(opens in a new tab)',
};

/**
 * Injection token for link translations. Provide a `Signal<Partial<IgntLinkTranslations>>` with `multi: true`; when
 * several layers exist the later ones win. Same contract as `IGNT_DIALOG_TRANSLATIONS` and `IGNT_TOAST_TRANSLATIONS`.
 */
export const IGNT_LINK_TRANSLATIONS = new InjectionToken<Signal<Partial<IgntLinkTranslations>>>('IGNT_LINK_TRANSLATIONS');
