import { DestroyRef, inject, signal, type Signal } from '@angular/core';

import { SEARCH_DEBOUNCE_MS } from '../../core/models/search-debounce.model';

/**
 * The pause between the last keystroke and a server-side search. `ignt-select` and `igntInputSearch` share it, so both
 * wait the same time.
 *
 * Create it in an injection context: it cancels a pending search when its owner is destroyed.
 */
export class IgntSelectSearchPause {
  readonly #isPending = signal(false);
  #emit: (() => void) | null = null;
  #timer: ReturnType<typeof setTimeout> | null = null;

  /**
   * Whether a search waits for the typing to pause.
   */
  readonly isPending: Signal<boolean> = this.#isPending.asReadonly();

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.cancel();
    });
  }

  /**
   * Drops the search waiting for the typing to pause.
   */
  cancel(): void {
    if (this.#timer !== null) {
      clearTimeout(this.#timer);
      this.#timer = null;
    }
    this.#emit = null;
    this.#isPending.set(false);
  }

  /**
   * Emits the waiting search now, if there is one.
   */
  flush(): void {
    const emit: (() => void) | null = this.#emit;
    this.cancel();
    emit?.();
  }

  /**
   * Calls `emit` with `text` once the typing pauses, dropping the search that was waiting.
   */
  schedule(text: string, emit: (text: string) => void): void {
    this.cancel();
    this.#isPending.set(true);
    this.#emit = (): void => {
      emit(text);
    };
    this.#timer = setTimeout(() => {
      this.flush();
    }, SEARCH_DEBOUNCE_MS);
  }
}
