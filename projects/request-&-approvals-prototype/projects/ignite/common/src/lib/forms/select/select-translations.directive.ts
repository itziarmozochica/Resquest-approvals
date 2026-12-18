import { computed, Directive, inject, type Signal } from '@angular/core';

import { igntMergeTranslations } from '../../core/utils/merge-translations.util';
import { IGNT_SELECT_TRANSLATIONS, SELECT_DEFAULT_TRANSLATIONS, type IgntSelectTranslations } from './models/select-translations';

/**
 * Host directive of `ignt-select`: merges the `IGNT_SELECT_TRANSLATIONS` layers over the English defaults, so the
 * select sees the whole injector chain (root, route or feature, parent).
 */
@Directive({
  standalone: true,
})
export class IgntSelectTranslationsDirective {
  readonly #injectedTranslations = inject(IGNT_SELECT_TRANSLATIONS, { optional: true });

  /**
   * Resolved select translations: defaults plus every provided layer.
   */
  readonly translations: Signal<IgntSelectTranslations> = computed(() =>
    igntMergeTranslations<IgntSelectTranslations>(this.#injectedTranslations, SELECT_DEFAULT_TRANSLATIONS),
  );
}
