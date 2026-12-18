import { computed, Directive, inject, type Signal } from '@angular/core';

import { igntMergeTranslations } from '../../core/utils/merge-translations.util';
import {
  COPY_TO_CLIPBOARD_DEFAULT_TRANSLATIONS,
  IGNT_COPY_TO_CLIPBOARD_TRANSLATIONS,
  type IgntCopyToClipboardTranslations,
} from './models/copy-to-clipboard-translations';

/**
 * Host directive of `igntCopyToClipboard`: merges the `IGNT_COPY_TO_CLIPBOARD_TRANSLATIONS` layers over the English
 * defaults, so the directive sees the whole injector chain (root, route or feature, parent).
 */
@Directive({
  standalone: true,
})
export class IgntCopyToClipboardTranslationsDirective {
  readonly #injectedTranslations = inject(IGNT_COPY_TO_CLIPBOARD_TRANSLATIONS, { optional: true });

  /**
   * Resolved copy to clipboard translations: defaults plus every provided layer.
   */
  readonly translations: Signal<IgntCopyToClipboardTranslations> = computed(() =>
    igntMergeTranslations<IgntCopyToClipboardTranslations>(this.#injectedTranslations, COPY_TO_CLIPBOARD_DEFAULT_TRANSLATIONS),
  );
}
