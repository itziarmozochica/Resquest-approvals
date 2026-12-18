import { computed, Directive, inject, type Signal } from '@angular/core';

import { igntMergeTranslations } from '../../core/utils/merge-translations.util';
import { IGNT_LINK_TRANSLATIONS, LINK_DEFAULT_TRANSLATIONS, type IgntLinkTranslations } from './models/link-translations';

/**
 * Merges the layers registered under `IGNT_LINK_TRANSLATIONS` over the English defaults, as a host directive of the link.
 */
@Directive({
  standalone: true,
})
export class IgntLinkTranslationsDirective {
  readonly #injectedTranslations = inject(IGNT_LINK_TRANSLATIONS, { optional: true });

  /**
   * Link copy with every key resolved.
   */
  readonly translations: Signal<IgntLinkTranslations> = computed(() =>
    igntMergeTranslations(this.#injectedTranslations, LINK_DEFAULT_TRANSLATIONS),
  );
}
