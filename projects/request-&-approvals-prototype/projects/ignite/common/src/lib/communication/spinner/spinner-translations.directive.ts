import { computed, Directive, inject, type Signal } from '@angular/core';

import { igntMergeTranslations } from '../../core/utils/merge-translations.util';
import { IGNT_SPINNER_TRANSLATIONS, SPINNER_DEFAULT_TRANSLATIONS, type IgntSpinnerTranslations } from './models/spinner-translations';

/**
 * Host directive of `ignt-spinner`: merges the `IGNT_SPINNER_TRANSLATIONS` layers over the English defaults, so the
 * spinner sees the whole injector chain (root, route or feature, parent).
 */
@Directive({
  standalone: true,
})
export class IgntSpinnerTranslationsDirective {
  readonly #injectedTranslations = inject(IGNT_SPINNER_TRANSLATIONS, { optional: true });

  /**
   * Resolved spinner translations: defaults plus every provided layer.
   */
  readonly translations: Signal<IgntSpinnerTranslations> = computed(() =>
    igntMergeTranslations<IgntSpinnerTranslations>(this.#injectedTranslations, SPINNER_DEFAULT_TRANSLATIONS),
  );
}
