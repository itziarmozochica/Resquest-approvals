import { computed, Directive, inject, type Signal } from '@angular/core';

import { igntMergeTranslations } from '../../core/utils/merge-translations.util';
import {
  IGNT_PILL_BUTTON_TRANSLATIONS,
  PILL_BUTTON_DEFAULT_TRANSLATIONS,
  type IgntPillButtonTranslations,
} from './models/pill-button-translations';

/**
 * Merges the layers registered under `IGNT_PILL_BUTTON_TRANSLATIONS` over the English defaults, as a host directive of
 * the pill button.
 */
@Directive({
  standalone: true,
})
export class IgntPillButtonTranslationsDirective {
  readonly #injectedTranslations = inject(IGNT_PILL_BUTTON_TRANSLATIONS, { optional: true });

  /**
   * Pill button copy with every key resolved.
   */
  readonly translations: Signal<IgntPillButtonTranslations> = computed(() =>
    igntMergeTranslations(this.#injectedTranslations, PILL_BUTTON_DEFAULT_TRANSLATIONS),
  );
}
