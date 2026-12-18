import { computed, Directive, inject, type Signal } from '@angular/core';

import { igntMergeTranslations } from '../../../core/utils/merge-translations.util';
import {
  IGNT_SEGMENTED_CONTROL_TRANSLATIONS,
  SEGMENTED_CONTROL_DEFAULT_TRANSLATIONS,
  type IgntSegmentedControlTranslations,
} from '../models/segmented-control-translations';

@Directive({
  standalone: true,
})
export class IgntSegmentedControlTranslationsDirective {
  readonly #injectedTranslations = inject(IGNT_SEGMENTED_CONTROL_TRANSLATIONS, { optional: true });

  readonly translations: Signal<IgntSegmentedControlTranslations> = computed(() =>
    igntMergeTranslations<IgntSegmentedControlTranslations>(this.#injectedTranslations, SEGMENTED_CONTROL_DEFAULT_TRANSLATIONS),
  );
}
