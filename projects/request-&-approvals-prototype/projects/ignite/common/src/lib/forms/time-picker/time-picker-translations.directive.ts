import { computed, Directive, inject, type Signal } from '@angular/core';

import { igntMergeTranslations } from '../../core/utils/merge-translations.util';
import {
  IGNT_TIME_PICKER_TRANSLATIONS,
  TIME_PICKER_DEFAULT_TRANSLATIONS,
  type IgntTimePickerTranslations,
} from './models/time-picker-translations';

/**
 * Host directive of `ignt-time-picker` and `igntInputTime`: merges the `IGNT_TIME_PICKER_TRANSLATIONS` layers over the
 * English defaults, so both see the whole injector chain (root, route or feature, parent).
 */
@Directive({
  standalone: true,
})
export class IgntTimePickerTranslationsDirective {
  readonly #injectedTranslations = inject(IGNT_TIME_PICKER_TRANSLATIONS, { optional: true });

  /**
   * Resolved time picker translations: defaults plus every provided layer.
   */
  readonly translations: Signal<IgntTimePickerTranslations> = computed(() =>
    igntMergeTranslations<IgntTimePickerTranslations>(this.#injectedTranslations, TIME_PICKER_DEFAULT_TRANSLATIONS),
  );
}
