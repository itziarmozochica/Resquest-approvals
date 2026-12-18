import { computed, Directive, inject, type Signal } from '@angular/core';

import { igntMergeTranslations } from '../core/utils/merge-translations.util';
import {
  IGNT_PAGE_HEADER_TRANSLATIONS,
  PAGE_HEADER_DEFAULT_TRANSLATIONS,
  type IgntPageHeaderTranslations,
} from './models/page-header-translations';

/**
 * Host directive of `ignt-page-header`: merges the `IGNT_PAGE_HEADER_TRANSLATIONS` layers over the English defaults, so
 * the page header sees the whole injector chain (root, route or feature, parent).
 */
@Directive({
  standalone: true,
})
export class IgntPageHeaderTranslationsDirective {
  readonly #injectedTranslations = inject(IGNT_PAGE_HEADER_TRANSLATIONS, { optional: true });

  /**
   * Resolved page header translations: defaults plus every provided layer.
   */
  readonly translations: Signal<IgntPageHeaderTranslations> = computed(() =>
    igntMergeTranslations<IgntPageHeaderTranslations>(this.#injectedTranslations, PAGE_HEADER_DEFAULT_TRANSLATIONS),
  );
}
