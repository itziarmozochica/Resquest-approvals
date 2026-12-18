import type { IgntSelectKeyboardSource } from './models/select-keyboard.model';

/**
 * The keys of the field of `ignt-select`. With the panel closed, Enter, Space and the arrows open it on the chosen
 * option, and a letter opens it on the first match, or in the search box with search. With the panel open, Enter and
 * Space choose the active option, Tab moves to the footer's Clear or closes, the arrows, Home and End move the active
 * option, and a letter jumps to a match, or goes into the search box with search.
 */
export class IgntSelectKeyboard<T> {
  static readonly arrowDown = 'ArrowDown';
  static readonly arrowUp = 'ArrowUp';
  static readonly end = 'End';
  static readonly enter = 'Enter';
  static readonly home = 'Home';
  static readonly space = ' ';
  static readonly tab = 'Tab';

  readonly #source: IgntSelectKeyboardSource<T>;

  constructor(source: IgntSelectKeyboardSource<T>) {
    this.#source = source;
  }

  /**
   * Handles a key pressed on the field while the panel is closed.
   */
  handleClosed(event: KeyboardEvent): void {
    if (this.#source.isReadonly()) {
      return;
    }
    switch (event.key) {
      case IgntSelectKeyboard.arrowDown:
      case IgntSelectKeyboard.arrowUp:
      case IgntSelectKeyboard.enter:
      case IgntSelectKeyboard.space:
        event.preventDefault();
        if (!event.repeat) {
          this.#source.open();
          this.#source.panel()?.activateInitial();
        }
        break;
      default:
        if (this.#isPrintableKey(event)) {
          this.#onClosedPrintableKey(event);
        }
    }
  }

  /**
   * Handles a key pressed on the field while the panel is open.
   */
  handleOpen(event: KeyboardEvent): void {
    switch (event.key) {
      case IgntSelectKeyboard.enter:
      case IgntSelectKeyboard.space:
        event.preventDefault();
        if (!event.repeat && this.#source.panel()?.pickActive() !== true) {
          this.#source.close();
        }
        break;
      case IgntSelectKeyboard.tab:
        if (!event.shiftKey && this.#source.panel()?.focusClear() === true) {
          event.preventDefault();
        } else {
          this.#source.close();
        }
        break;
      case IgntSelectKeyboard.arrowDown:
      case IgntSelectKeyboard.arrowUp:
      case IgntSelectKeyboard.end:
      case IgntSelectKeyboard.home:
        this.#source.panel()?.handleKeydown(event);
        break;
      default:
        this.#onOpenPrintableKey(event);
    }
  }

  #isPrintableKey(event: KeyboardEvent): boolean {
    return event.key.length === 1 && !event.altKey && !event.ctrlKey && !event.metaKey;
  }

  #onClosedPrintableKey(event: KeyboardEvent): void {
    this.#source.open();
    if (this.#source.isSearchable()) {
      this.#source.panel()?.activateInitial();
      this.#source.panel()?.focusSearch();
      return;
    }
    event.preventDefault();
    if (this.#source.panel()?.typeahead(event.key) === false) {
      this.#source.panel()?.activateInitial();
    }
  }

  #onOpenPrintableKey(event: KeyboardEvent): void {
    if (!this.#isPrintableKey(event)) {
      return;
    }
    if (this.#source.isSearchable()) {
      this.#source.panel()?.focusSearch();
    } else {
      event.preventDefault();
      this.#source.panel()?.typeahead(event.key);
    }
  }
}
