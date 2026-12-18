import type { Signal } from '@angular/core';

import type { IgntSelectTranslations } from './select-translations';
import type { IgntSelectOptions } from './select.model';

/**
 * What `IgntSelectSearch` reads from the select. Internal to `ignt-select`.
 */
export interface IgntSelectSearchSource<T> {
  /**
   * Whether the consumer searches on the server: the search then lists the options as they are given.
   */
  readonly hasServerSideSearch: Signal<boolean>;
  /**
   * Whether the panel is open: the search is cleared whenever it opens or closes.
   */
  readonly isOpen: Signal<boolean>;
  /**
   * The select's `noResultsMessage`, empty for the translation.
   */
  readonly noResultsMessage: Signal<string>;
  /**
   * The select's options, before the search.
   */
  readonly options: Signal<IgntSelectOptions<T>>;
  /**
   * The select's `searchPlaceholder`, empty for the translation.
   */
  readonly searchPlaceholder: Signal<string>;
  /**
   * The merged translations of the select.
   */
  readonly translations: Signal<IgntSelectTranslations>;
}
