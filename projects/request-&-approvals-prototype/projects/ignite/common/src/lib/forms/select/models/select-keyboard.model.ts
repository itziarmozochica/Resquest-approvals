import type { Signal } from '@angular/core';

import type { IgntSelectPanelComponent } from '../components/select-panel/select-panel.component';

/**
 * What `IgntSelectKeyboard` reads from, and calls on, the select. Internal to `ignt-select`.
 */
export interface IgntSelectKeyboardSource<T> {
  /**
   * Whether the select is read-only: keys do not open the panel.
   */
  readonly isReadonly: Signal<boolean>;
  /**
   * Whether the panel has a search box, which takes the letters typed.
   */
  readonly isSearchable: Signal<boolean>;
  /**
   * The panel, while it is open.
   */
  readonly panel: Signal<IgntSelectPanelComponent<T> | undefined>;
  /**
   * Closes the panel.
   */
  readonly close: () => void;
  /**
   * Opens the panel, unless the select is disabled or read-only.
   */
  readonly open: () => void;
}
