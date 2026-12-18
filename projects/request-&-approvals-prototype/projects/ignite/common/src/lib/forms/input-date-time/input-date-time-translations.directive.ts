import { computed, Directive, inject, type Signal } from '@angular/core';

import { igntMergeTranslations } from '../../core/utils/merge-translations.util';
import {
  IGNT_INPUT_DATE_TIME_TRANSLATIONS,
  INPUT_DATE_TIME_DEFAULT_TRANSLATIONS,
  type IgntInputDateTimeTranslations,
} from './models/input-date-time-translations';

/**
 * Host directive of `ignt-input-date-time` and `igntDateTimeOrder`: merges the `IGNT_INPUT_DATE_TIME_TRANSLATIONS`
 * layers over the English defaults, so both see the whole injector chain (root, route or feature, parent).
 */
@Directive({
  standalone: true,
})
export class IgntInputDateTimeTranslationsDirective {
  readonly #injectedTranslations = inject(IGNT_INPUT_DATE_TIME_TRANSLATIONS, { optional: true });

  /**
   * Resolved date and time field translations: defaults plus every provided layer.
   */
  readonly translations: Signal<IgntInputDateTimeTranslations> = computed(() =>
    igntMergeTranslations<IgntInputDateTimeTranslations>(this.#injectedTranslations, INPUT_DATE_TIME_DEFAULT_TRANSLATIONS),
  );
}
