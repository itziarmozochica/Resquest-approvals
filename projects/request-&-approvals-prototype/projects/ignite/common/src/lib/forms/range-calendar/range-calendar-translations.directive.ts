import { computed, Directive, inject, type Signal } from '@angular/core';

import { igntMergeTranslations } from '../../core/utils/merge-translations.util';
import {
  IGNT_RANGE_CALENDAR_TRANSLATIONS,
  RANGE_CALENDAR_DEFAULT_TRANSLATIONS,
  type IgntRangeCalendarTranslations,
} from './models/range-calendar-translations';

/**
 * Host directive of `ignt-range-calendar`: merges the `IGNT_RANGE_CALENDAR_TRANSLATIONS` layers over the English
 * defaults, so the range calendar sees the whole injector chain (root, route or feature, parent).
 */
@Directive({
  standalone: true,
})
export class IgntRangeCalendarTranslationsDirective {
  readonly #injectedTranslations = inject(IGNT_RANGE_CALENDAR_TRANSLATIONS, { optional: true });

  /**
   * Resolved range calendar translations: defaults plus every provided layer.
   */
  readonly translations: Signal<IgntRangeCalendarTranslations> = computed(() =>
    igntMergeTranslations<IgntRangeCalendarTranslations>(this.#injectedTranslations, RANGE_CALENDAR_DEFAULT_TRANSLATIONS),
  );
}
