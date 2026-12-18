import { computed, Directive, inject, type Signal } from '@angular/core';

import { igntMergeTranslations } from '../../core/utils/merge-translations.util';
import {
  FORM_FIELD_DEFAULT_TRANSLATIONS,
  IGNT_FORM_FIELD_TRANSLATIONS,
  type IgntFormFieldTranslations,
} from './models/form-field-translations';

/**
 * Host directive of `ignt-form-field`: merges the `IGNT_FORM_FIELD_TRANSLATIONS` layers over the English defaults, so
 * the field sees the whole injector chain (root, route or feature, parent).
 */
@Directive({
  standalone: true,
})
export class IgntFormFieldTranslationsDirective {
  readonly #injectedTranslations = inject(IGNT_FORM_FIELD_TRANSLATIONS, { optional: true });

  /**
   * Resolved form field translations: defaults plus every provided layer.
   */
  readonly translations: Signal<IgntFormFieldTranslations> = computed(() =>
    igntMergeTranslations<IgntFormFieldTranslations>(this.#injectedTranslations, FORM_FIELD_DEFAULT_TRANSLATIONS),
  );
}
