import { afterRenderEffect, effect, untracked, type Signal } from '@angular/core';

import type { SortingState, Updater, VisibilityState } from '@tanstack/table-core';

import type { IgntTableSortIconName } from '../models';

export function nextSortingFromUpdater(currentSorting: SortingState, updater: Updater<SortingState>): SortingState {
  return typeof updater === 'function' ? updater(currentSorting) : updater;
}

/**
 * Drops a sort on a column the table hides, on load or once the user hides it, so no hidden column orders the rows with
 * no header showing it. Register it after the effect that emits `sortingChange`, so a server-side host hears the change.
 * It runs after render: the column definitions read the columns' inputs, which are not set on the first change detection.
 */
export function igntTableDropHiddenSort(params: {
  apply: (next: SortingState) => void;
  sorting: Signal<SortingState>;
  visibility: Signal<VisibilityState>;
}): void {
  afterRenderEffect(() => {
    const visibility = params.visibility();
    const sorting = params.sorting();
    const visible = sorting.filter(entry => visibility[entry.id] !== false);
    if (visible.length === sorting.length) return;
    untracked(() => {
      params.apply(visible);
    });
  });
}

/** Emits each sort change while sorting is server-side, skipping the sort the table starts with. */
export function igntTableEmitServerSorting(params: {
  enabled: Signal<boolean>;
  sorting: Signal<SortingState>;
  emit: (sorting: SortingState) => void;
}): void {
  let last: SortingState | null = null;
  effect(() => {
    if (!params.enabled()) return;
    const current = params.sorting();
    const previous = last;
    last = current;
    if (previous === null || isSortingEqual(current, previous)) return;
    params.emit(current);
  });
}

export function isSortingEqual(left: SortingState, right: SortingState): boolean {
  if (left.length !== right.length) return false;
  return left.every((item, index) => item.id === right[index]?.id && item.desc === right[index]?.desc);
}

export function ariaSortForState(sorted: false | 'asc' | 'desc'): 'ascending' | 'descending' | 'none' {
  if (sorted === 'asc') return 'ascending';
  if (sorted === 'desc') return 'descending';
  return 'none';
}

export function sortDirectionForState(sorted: false | 'asc' | 'desc'): 'asc' | 'desc' | 'none' {
  if (sorted === 'asc') return 'asc';
  if (sorted === 'desc') return 'desc';
  return 'none';
}

export function sortIconForState(sorted: false | 'asc' | 'desc'): IgntTableSortIconName {
  if (sorted === 'asc') return 'sort-amount-up-alt';
  if (sorted === 'desc') return 'sort-amount-down-alt';
  return 'sort-alt';
}
