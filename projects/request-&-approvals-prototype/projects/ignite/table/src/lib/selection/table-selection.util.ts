import type { Row } from '@tanstack/table-core';

import type { IgntTableRowData } from '../models';

export interface IgntTableSelectionState {
  checked: boolean;
  disabled: boolean;
  indeterminate: boolean;
}

export type IgntTableCanSelect<TData extends IgntTableRowData> = (item: TData) => boolean;

export const IGNT_TABLE_NO_SELECTION: ReadonlySet<string> = new Set();

export function igntTableLeafRows<TData extends IgntTableRowData>(row: Row<TData>): Row<TData>[] {
  return row.subRows.length > 0 ? row.subRows : [row];
}

export function igntTableSelectableLeaves<TData extends IgntTableRowData>(params: {
  canSelect: IgntTableCanSelect<TData>;
  leaves: readonly Row<TData>[];
}): Row<TData>[] {
  return params.leaves.filter(leaf => params.canSelect(leaf.original));
}

export function igntTableSelectionState<TData extends IgntTableRowData>(params: {
  canSelect: IgntTableCanSelect<TData>;
  leaves: readonly Row<TData>[];
  selected: ReadonlySet<string>;
}): IgntTableSelectionState {
  const { leaves, selected } = params;
  const selectable = igntTableSelectableLeaves(params);
  const disabled = selectable.length === 0;
  if (leaves.length === 1) {
    return { checked: selected.has(leaves[0].id), disabled, indeterminate: false };
  }
  const selectedCount = selectable.filter(leaf => selected.has(leaf.id)).length;

  return {
    checked: !disabled && selectedCount === selectable.length,
    disabled,
    indeterminate: selectedCount > 0 && selectedCount < selectable.length,
  };
}

export function igntTableSelectionWith<TData extends IgntTableRowData>(params: {
  canSelect: IgntTableCanSelect<TData>;
  checked: boolean;
  leaves: readonly Row<TData>[];
  selected: ReadonlySet<string>;
}): ReadonlySet<string> {
  const next = new Set(params.selected);
  for (const leaf of igntTableSelectableLeaves(params)) {
    if (params.checked) next.add(leaf.id);
    else next.delete(leaf.id);
  }

  return next;
}
