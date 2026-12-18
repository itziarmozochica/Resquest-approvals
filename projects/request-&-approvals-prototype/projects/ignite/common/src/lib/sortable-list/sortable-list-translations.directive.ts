import { computed, Directive, inject, type Signal } from '@angular/core';

import { igntMergeTranslations } from '../core/utils/merge-translations.util';
import {
  IGNT_SORTABLE_LIST_TRANSLATIONS,
  SORTABLE_LIST_DEFAULT_TRANSLATIONS,
  type IgntSortableListTranslations,
} from './models/sortable-list-translations';

/**
 * Host directive of `ignt-sortable-list`: merges the `IGNT_SORTABLE_LIST_TRANSLATIONS` layers over the English defaults,
 * so the list sees the whole injector chain (root, route or feature, parent).
 */
@Directive({
  standalone: true,
})
export class IgntSortableListTranslationsDirective {
  readonly #injectedTranslations = inject(IGNT_SORTABLE_LIST_TRANSLATIONS, { optional: true });

  /**
   * Resolved sortable list translations: defaults plus every provided layer.
   */
  readonly translations: Signal<IgntSortableListTranslations> = computed(() =>
    igntMergeTranslations<IgntSortableListTranslations>(this.#injectedTranslations, SORTABLE_LIST_DEFAULT_TRANSLATIONS),
  );
}
