import { InjectionToken, type Signal } from '@angular/core';

/**
 * What `ignt-tabs` shares with the tabs it contains. Internal: only `ignt-tabs` provides it.
 */
export interface IgntTabsContext {
  /**
   * Value of the tab that is selected, or `undefined` when no tab can be.
   */
  readonly activeValue: Signal<string | undefined>;

  /**
   * Value of the tab that sits in the tab order: the selected one, or the first enabled one when the selected tab is
   * disabled.
   */
  readonly focusableValue: Signal<string | undefined>;

  /**
   * Whether the sliding indicator of `ignt-tabs` paints the selected line, so the selected tab does not paint its own.
   */
  readonly isIndicatorShown: Signal<boolean>;

  /**
   * Whether the tabs are loading: every tab shows a skeleton in place of its content and cannot be used.
   */
  readonly isLoading: Signal<boolean>;

  /**
   * Routes an arrow, Home or End key press on the tab with the given value.
   */
  readonly handleKeydown: (event: KeyboardEvent, value: string | undefined) => void;

  readonly isOverflowing: (tab: object) => boolean;

  /**
   * Id of the panel of the tab with the given value, or `null` when it has no panel.
   */
  readonly panelIdOf: (value: string | undefined) => string | null;

  /**
   * Selects the tab with the given value.
   */
  readonly select: (value: string) => void;

  /**
   * Id of the tab with the given value, or `null` when there is none.
   */
  readonly tabIdOf: (value: string | undefined) => string | null;
}

export const IGNT_TABS_CONTEXT = new InjectionToken<IgntTabsContext>('IGNT_TABS_CONTEXT');
