import type { Signal } from '@angular/core';

import type { IgntSelectSearch } from '../select-search';
import type { IgntSelectTranslations } from './select-translations';
import type { IgntSelectOption, IgntSelectOptions } from './select.model';

/**
 * What `IgntSelectRemote` reads from the select. Internal to `ignt-select`.
 */
export interface IgntSelectRemoteSource<T> {
  /**
   * The select's `hasLoadError`.
   */
  readonly hasLoadError: Signal<boolean>;
  /**
   * The select's `isLoading`.
   */
  readonly isLoading: Signal<boolean>;
  /**
   * Whether the panel is open: the announcement is cleared whenever it opens or closes.
   */
  readonly isOpen: Signal<boolean>;
  /**
   * The select's `loadErrorMessage`, empty for the translation.
   */
  readonly loadErrorMessage: Signal<string>;
  /**
   * The select's `loadingMessage`, empty for the translation.
   */
  readonly loadingMessage: Signal<string>;
  /**
   * The select's options, before the search.
   */
  readonly options: Signal<IgntSelectOptions<T>>;
  /**
   * The search of the select, for the no results row and the results announcement.
   */
  readonly search: IgntSelectSearch<T>;
  /**
   * The select's `selectedOptions`.
   */
  readonly selectedOptions: Signal<readonly IgntSelectOption<T>[]>;
  /**
   * The merged translations of the select.
   */
  readonly translations: Signal<IgntSelectTranslations>;
}

/**
 * What resets the announcement of the select's live region: opening or closing the panel, the loading and load error
 * states, a new list of options and each emitted search. Internal to `ignt-select`.
 */
export interface IgntSelectStatusSource {
  emittedCount: number;
  hasLoadError: boolean;
  isLoading: boolean;
  isOpen: boolean;
  options: unknown;
}
