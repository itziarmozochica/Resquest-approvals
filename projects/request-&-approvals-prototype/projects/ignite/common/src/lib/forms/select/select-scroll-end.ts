import { linkedSignal, type Signal, type WritableSignal } from '@angular/core';

import type { IgntSelectOptions } from './models/select.model';

/**
 * Decides when reaching the end of a list asks for the next page: never while its options load, and once for each list
 * of options. `ignt-select` and `igntInputSearch` share it.
 */
export class IgntSelectScrollEnd<T> {
  readonly #isLoading: Signal<boolean>;
  readonly #isReported: WritableSignal<boolean>;

  constructor(options: Signal<IgntSelectOptions<T>>, isLoading: Signal<boolean>) {
    this.#isLoading = isLoading;
    this.#isReported = linkedSignal<IgntSelectOptions<T>, boolean>({ computation: () => false, source: options });
  }

  /**
   * Whether reaching the end of the list is reported now.
   */
  take(): boolean {
    const isReported: boolean = this.#isReported(); // bugbot-ignore: the spec pins scrolledToEnd to once per options array (B2BP-587, Remote lists); after a failed page the consumer gives a new array to ask again, as the scrolledToEnd doc says
    if (this.#isLoading() || isReported) {
      return false;
    }
    this.#isReported.set(true);
    return true;
  }
}
