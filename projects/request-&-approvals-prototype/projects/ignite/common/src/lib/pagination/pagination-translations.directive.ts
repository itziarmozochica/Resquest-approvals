import { computed, Directive, inject, type Signal } from '@angular/core';

import { igntMergeTranslations } from '../core/utils/merge-translations.util';
import {
  IGNT_PAGINATION_TRANSLATIONS,
  PAGINATION_DEFAULT_TRANSLATIONS,
  type IgntPaginationTranslations,
} from './models/pagination-translations';

/**
 * Host directive of `ignt-pagination`: merges the `IGNT_PAGINATION_TRANSLATIONS` layers over the English defaults, so
 * the pagination sees the whole injector chain (root, route or feature, parent such as a table).
 */
@Directive({
  standalone: true,
})
export class IgntPaginationTranslationsDirective {
  readonly #injectedTranslations = inject(IGNT_PAGINATION_TRANSLATIONS, { optional: true });

  /**
   * Resolved pagination translations: defaults plus every provided layer.
   */
  readonly translations: Signal<IgntPaginationTranslations> = computed(() =>
    igntMergeTranslations<IgntPaginationTranslations>(this.#injectedTranslations, PAGINATION_DEFAULT_TRANSLATIONS),
  );
}
