import { computed, Directive, inject, type Signal } from '@angular/core';

import { igntMergeTranslations } from '../core/utils/merge-translations.util';
import { IGNT_TABS_TRANSLATIONS, TABS_DEFAULT_TRANSLATIONS, type IgntTabsTranslations } from './models/tabs-translations';

@Directive({
  standalone: true,
})
export class IgntTabsTranslationsDirective {
  readonly #injectedTranslations = inject(IGNT_TABS_TRANSLATIONS, { optional: true });

  readonly translations: Signal<IgntTabsTranslations> = computed(() =>
    igntMergeTranslations<IgntTabsTranslations>(this.#injectedTranslations, TABS_DEFAULT_TRANSLATIONS),
  );
}
