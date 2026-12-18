import { effect, type Signal } from '@angular/core';

import type { Table } from '@tanstack/table-core';

import type { IgntTableRowData } from '../models';

export function igntTableResetPageOnSizeChange(params: { pageSize: Signal<number>; reset: () => void }): void {
  let previous: number | null = null;
  effect(() => {
    const current = params.pageSize();
    const last = previous;
    previous = current;
    if (last !== null && last !== current) params.reset();
  });
}

export function igntTableEmitServerPageChange(params: {
  enabled: Signal<boolean>;
  pageIndex: Signal<number>;
  emit: (pageIndex: number) => void;
}): void {
  let last: number | null = null;
  effect(() => {
    if (!params.enabled()) return;
    const current = params.pageIndex();
    const previous = last;
    last = current;
    if (previous === null || previous === current) return;
    params.emit(current);
  });
}

export interface IgntTablePaginationState {
  pageIndex: number;
  pageSize: number;
  totalRows: number;
}

export function igntTablePaginationState<TData extends IgntTableRowData>(params: {
  paginated: boolean;
  table: Table<TData> | null;
  totalRowCount: number | undefined;
}): IgntTablePaginationState | null {
  const { paginated, table, totalRowCount } = params;
  if (!table || !paginated) return null;
  const { pageIndex, pageSize } = table.getState().pagination;
  return { pageIndex, pageSize, totalRows: totalRowCount ?? table.getRowCount() };
}
