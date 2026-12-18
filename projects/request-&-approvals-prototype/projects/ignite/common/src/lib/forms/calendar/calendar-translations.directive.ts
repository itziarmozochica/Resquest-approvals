import { computed, Directive, inject, type Signal } from '@angular/core';

import { igntMergeTranslations } from '../../core/utils/merge-translations.util';
import { CALENDAR_DEFAULT_TRANSLATIONS, IGNT_CALENDAR_TRANSLATIONS, type IgntCalendarTranslations } from './models/calendar-translations';

/**
 * Host directive of `ignt-calendar`: merges the `IGNT_CALENDAR_TRANSLATIONS` layers over the English defaults, so the
 * calendar sees the whole injector chain (root, route or feature, parent).
 */
@Directive({
  standalone: true,
})
export class IgntCalendarTranslationsDirective {
  readonly #injectedTranslations = inject(IGNT_CALENDAR_TRANSLATIONS, { optional: true });

  /**
   * Resolved calendar translations: defaults plus every provided layer.
   */
  readonly translations: Signal<IgntCalendarTranslations> = computed(() =>
    igntMergeTranslations<IgntCalendarTranslations>(this.#injectedTranslations, CALENDAR_DEFAULT_TRANSLATIONS),
  );
}
