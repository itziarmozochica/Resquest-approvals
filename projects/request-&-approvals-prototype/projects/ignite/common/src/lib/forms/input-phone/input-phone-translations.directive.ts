import { computed, Directive, inject, type Signal } from '@angular/core';

import { igntMergeTranslations } from '../../core/utils/merge-translations.util';
import {
  IGNT_INPUT_PHONE_TRANSLATIONS,
  INPUT_PHONE_DEFAULT_TRANSLATIONS,
  type IgntInputPhoneTranslations,
} from './models/input-phone-translations';

/**
 * Host directive of `ignt-input-phone`: merges the `IGNT_INPUT_PHONE_TRANSLATIONS` layers over the English defaults, so
 * the phone input sees the whole injector chain (root, route or feature, parent).
 */
@Directive({
  standalone: true,
})
export class IgntInputPhoneTranslationsDirective {
  readonly #injectedTranslations = inject(IGNT_INPUT_PHONE_TRANSLATIONS, { optional: true });

  /**
   * Resolved phone input translations: defaults plus every provided layer.
   */
  readonly translations: Signal<IgntInputPhoneTranslations> = computed(() =>
    igntMergeTranslations<IgntInputPhoneTranslations>(this.#injectedTranslations, INPUT_PHONE_DEFAULT_TRANSLATIONS),
  );
}
