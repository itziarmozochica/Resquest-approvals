import { InjectionToken, type Signal } from '@angular/core';

/**
 * Literals the copy to clipboard directive announces on its own. Provide any subset through
 * `IGNT_COPY_TO_CLIPBOARD_TRANSLATIONS`; the host directive merges the layers over
 * `COPY_TO_CLIPBOARD_DEFAULT_TRANSLATIONS`.
 */
export interface IgntCopyToClipboardTranslations {
  /**
   * Announced to assistive technology when the copy succeeded.
   */
  copied: string;
  /**
   * Announced to assistive technology when the copy failed.
   */
  failed: string;
}

/**
 * Default copy for the copy to clipboard directive. Used when no provider overrides it.
 */
export const COPY_TO_CLIPBOARD_DEFAULT_TRANSLATIONS: IgntCopyToClipboardTranslations = {
  copied: 'Copied to clipboard',
  failed: 'Could not copy to clipboard',
};

/**
 * Injection token for copy to clipboard translations. Provide a `Signal<Partial<IgntCopyToClipboardTranslations>>`
 * with `multi: true`; when several layers exist the later ones win. Same contract as `IGNT_LINK_TRANSLATIONS` and
 * `IGNT_PAGE_HEADER_TRANSLATIONS`.
 */
export const IGNT_COPY_TO_CLIPBOARD_TRANSLATIONS = new InjectionToken<Signal<Partial<IgntCopyToClipboardTranslations>>>(
  'IGNT_COPY_TO_CLIPBOARD_TRANSLATIONS',
);
