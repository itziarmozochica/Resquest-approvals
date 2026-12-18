import { computed, linkedSignal, signal, type Signal, type WritableSignal } from '@angular/core';

import type { IgntSelectSearchSource } from './models/select-search.model';
import type { IgntSelectOptions } from './models/select.model';
import { igntSelectFilterOptions, igntSelectFlatOptions } from './utils/select.util';

/**
 * The search of `ignt-select`: the text typed in the panel's search box, the options it lists, and the texts of the
 * search box, the no results row and the results announcement. With server-side search it lists the options as they are
 * given. The text is cleared whenever the panel opens or closes.
 */
export class IgntSelectSearch<T> {
  readonly #source: IgntSelectSearchSource<T>;
  readonly #text: WritableSignal<string>;
  readonly #isAwaitingOptions: WritableSignal<boolean>;
  readonly #emittedCount: WritableSignal<number> = signal(0);

  /**
   * How many texts the server-side search has emitted: each one makes the select announce its results again.
   */
  readonly emittedCount: Signal<number> = this.#emittedCount.asReadonly();

  /**
   * Whether the search box holds a text other than blanks.
   */
  readonly hasText: Signal<boolean>;

  /**
   * The options whose label or description holds the text, with the groups that keep a match. With server-side search,
   * the options as they are given.
   */
  readonly listedOptions: Signal<IgntSelectOptions<T>>;

  /**
   * How many options the search lists, groups opened up.
   */
  readonly listedCount: Signal<number>;

  /**
   * Whether the list shows the no results row: there is a text and it matches no option. With server-side search, only
   * once the text has been emitted or new options have arrived, so a consumer that answers with the same array still
   * gets the row.
   */
  readonly isNoResultsShown: Signal<boolean>;

  /**
   * Text of the no results row: the select's message, or the translation.
   */
  readonly noResultsText: Signal<string>;

  /**
   * Placeholder and accessible name of the search box: the select's, or the translation.
   */
  readonly placeholderText: Signal<string>;

  /**
   * What the select announces after the text changes: the number of results, or the no results text.
   */
  readonly resultsAnnouncement: Signal<string>;

  constructor(source: IgntSelectSearchSource<T>) {
    this.#source = source;
    this.#text = linkedSignal<boolean, string>({ source: source.isOpen, computation: () => '' });
    this.#isAwaitingOptions = linkedSignal<IgntSelectOptions<T>, boolean>({ computation: () => false, source: source.options });
    this.hasText = computed(() => this.#text().trim() !== '');
    this.listedOptions = computed(() =>
      source.hasServerSideSearch() ? source.options() : igntSelectFilterOptions(source.options(), this.#text()),
    );
    this.listedCount = computed(() => igntSelectFlatOptions(this.listedOptions()).length);
    this.isNoResultsShown = computed(() => this.hasText() && !this.#isAwaitingOptions() && this.listedCount() === 0);
    this.noResultsText = computed(() => (source.noResultsMessage() === '' ? source.translations().noResults : source.noResultsMessage()));
    this.placeholderText = computed(() =>
      source.searchPlaceholder() === '' ? source.translations().searchPlaceholder : source.searchPlaceholder(),
    );
    this.resultsAnnouncement = computed(() =>
      this.listedCount() === 0 ? this.noResultsText() : this.#source.translations().resultsCount(this.listedCount()),
    );
  }

  /**
   * Sets the text typed in the search box. With server-side search, the no results row then waits until the text is
   * emitted or new options arrive.
   */
  setText(text: string): void {
    this.#text.set(text);
    if (this.#source.hasServerSideSearch()) {
      this.#isAwaitingOptions.set(true);
    }
  }

  /**
   * Ends the wait of the no results row once the text has been emitted: the consumer's answer may be the same array.
   */
  setTextEmitted(): void {
    this.#isAwaitingOptions.set(false);
    this.#emittedCount.update((count: number) => count + 1);
  }
}
