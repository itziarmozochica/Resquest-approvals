import { computed, linkedSignal, untracked, type Signal, type WritableSignal } from '@angular/core';

import type { IgntSelectRemoteSource, IgntSelectStatusSource } from './models/select-remote.model';
import type { IgntSelectStatusRow } from './models/select-row.model';
import type { IgntSelectOption } from './models/select.model';
import { IgntSelectScrollEnd } from './select-scroll-end';
import { IgntSelectSearchPause } from './select-search-pause';
import { igntSelectFlatOptions, igntSelectKnownOptions } from './utils/select.util';

/**
 * The remote list of `ignt-select`: the options whose labels it knows, the status row under the list, the text of its
 * live region, the pause before a server-side search is emitted and the once per list rule of `scrolledToEnd`.
 *
 * Create it in a field initializer of the select: it cancels a pending search when the select is destroyed.
 */
export class IgntSelectRemote<T> {
  readonly #source: IgntSelectRemoteSource<T>;
  readonly #loadingText: Signal<string>;
  readonly #loadErrorText: Signal<string>;
  readonly #scrollEnd: IgntSelectScrollEnd<T>;
  readonly #searchPause = new IgntSelectSearchPause();

  /**
   * Text of the select's live region. It turns to the loading row, the load error row or the number of results when
   * the panel opens, the loading state changes, new options arrive or a search is emitted, and the select writes the count of its values.
   */
  readonly announcement: WritableSignal<string>;

  /**
   * Every option the select has been given and every selected option supplied, the latest first.
   */
  readonly knownOptions: Signal<readonly IgntSelectOption<T>[]>;

  /**
   * The row under the list: loading wins over the load error, which wins over no results.
   */
  readonly status: Signal<IgntSelectStatusRow | null>;

  constructor(source: IgntSelectRemoteSource<T>) {
    this.#source = source;
    this.#scrollEnd = new IgntSelectScrollEnd<T>(source.options, source.isLoading);
    this.#loadingText = computed(() => (source.loadingMessage() === '' ? source.translations().loading : source.loadingMessage()));
    this.#loadErrorText = computed(() => (source.loadErrorMessage() === '' ? source.translations().loadError : source.loadErrorMessage()));
    this.knownOptions = linkedSignal<readonly IgntSelectOption<T>[], readonly IgntSelectOption<T>[]>({
      computation: (given: readonly IgntSelectOption<T>[], previous?: { value: readonly IgntSelectOption<T>[] }) =>
        igntSelectKnownOptions(given, previous?.value ?? []),
      source: () => [...igntSelectFlatOptions(source.options()), ...source.selectedOptions()],
    });
    this.status = computed<IgntSelectStatusRow | null>(() => {
      if (source.isLoading()) {
        return { isError: false, isLoading: true, text: this.#loadingText() };
      }
      if (source.hasLoadError()) {
        return { isError: true, isLoading: false, text: this.#loadErrorText() };
      }
      return source.search.isNoResultsShown() ? { isError: false, isLoading: false, text: source.search.noResultsText() } : null;
    });
    this.announcement = linkedSignal<IgntSelectStatusSource, string>({
      computation: (state: IgntSelectStatusSource) => untracked(() => this.#statusAnnouncement(state)),
      source: () => ({
        emittedCount: source.search.emittedCount(),
        hasLoadError: source.hasLoadError(),
        isLoading: source.isLoading(),
        isOpen: source.isOpen(),
        options: source.options(),
      }),
    });
  }

  /**
   * Drops the search waiting for the typing to pause.
   */
  cancelSearch(): void {
    this.#searchPause.cancel();
  }

  /**
   * Calls `emit` with `text` once the typing pauses, dropping the search that was waiting.
   */
  searchOnPause(text: string, emit: (text: string) => void): void {
    this.#searchPause.schedule(text, emit);
  }

  /**
   * Whether reaching the end of the list is reported now: never while loading, and once for each list of options.
   */
  takeScrolledToEnd(): boolean {
    return this.#scrollEnd.take();
  }

  #statusAnnouncement(state: IgntSelectStatusSource): string {
    if (!state.isOpen) {
      return '';
    }
    if (state.isLoading) {
      return this.#loadingText();
    }
    if (state.hasLoadError) {
      return this.#loadErrorText();
    }
    return this.#source.search.hasText() ? this.#source.search.resultsAnnouncement() : '';
  }
}
