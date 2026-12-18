import { InjectionToken, type Signal } from '@angular/core';

import type { IgntSortableListOrientation } from '../models/sortable-list.model';

/**
 * Contract an `ignt-sortable-list` exposes to the items it contains. Deliberately narrow: an item never sees the
 * list itself. `item` is the `ignt-sortable-item` that asks.
 */
export interface IgntSortableListContext {
  readonly disabled: Signal<boolean>;
  readonly orientation: Signal<IgntSortableListOrientation>;
  readonly showPosition: Signal<boolean>;
  canMove: (item: object, offset: -1 | 1) => boolean;
  indexOf: (item: object) => number;
  move: (item: object, offset: -1 | 1) => void;
}

export const IGNT_SORTABLE_LIST = new InjectionToken<IgntSortableListContext>('IGNT_SORTABLE_LIST');

/**
 * Contract an `ignt-sortable-item` exposes to the content it wraps, such as `ignt-list-item`, which shows its lock
 * from `isDisabled` and drops its own `listitem` role.
 */
export interface IgntSortableItemState {
  readonly isDisabled: Signal<boolean>;
}

export const IGNT_SORTABLE_ITEM = new InjectionToken<IgntSortableItemState>('IGNT_SORTABLE_ITEM');
