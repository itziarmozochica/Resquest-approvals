import { getCoreRowModel, getPaginationRowModel, getSortedRowModel } from '@tanstack/angular-table';
import type { ColumnDef, ExpandedState, PaginationState, SortingState, TableOptions, Updater, VisibilityState } from '@tanstack/table-core';

import type { IgntTableRowData } from '../models';
import { igntTableNestedRowsOptions } from './table-parent-row-view.util';

/** Which TanStack features the current inputs turn on, and the values each of them reads. */
export interface IgntTableOptionsParams<TData extends IgntTableRowData> {
  clientPageIndex: number;
  columns: ColumnDef<TData>[];
  columnVisibility: VisibilityState;
  data: TData[];
  expanded: ExpandedState;
  expandedRowIds: ReadonlySet<string> | undefined;
  getRowCanExpand: ((item: TData) => boolean) | undefined;
  getRowId: ((item: TData, index: number) => string) | undefined;
  nested: boolean;
  pageIndex: number;
  pageSize: number;
  pagination: boolean;
  serverSidePageCount: number;
  serverSidePagination: boolean;
  serverSideSorting: boolean;
  sorting: SortingState;
  sortingEnabled: boolean;
  subRowsKey: string | undefined;
  onClientPaginationChange: (updater: Updater<PaginationState>) => void;
  onExpandedChange: (updater: Updater<ExpandedState>) => void;
  onServerPaginationChange: (updater: Updater<PaginationState>) => void;
  onSortingChange: (updater: Updater<SortingState>) => void;
}

interface IgntTableControlledState {
  columnVisibility?: VisibilityState;
  expanded?: ExpandedState;
  pagination?: PaginationState;
  sorting?: SortingState;
}

/** Controlled state TanStack should read, holding only the slices the enabled features own. */
function igntTableControlledState<TData extends IgntTableRowData>(
  params: IgntTableOptionsParams<TData>,
): IgntTableControlledState | undefined {
  const {
    clientPageIndex,
    columnVisibility,
    expanded,
    nested,
    pageIndex,
    pageSize,
    pagination,
    serverSidePagination,
    sorting,
    sortingEnabled,
  } = params;
  const state: IgntTableControlledState = {};

  if (Object.keys(columnVisibility).length > 0) state.columnVisibility = columnVisibility;
  if (nested) state.expanded = expanded;
  if (serverSidePagination) state.pagination = { pageIndex, pageSize };
  else if (pagination) state.pagination = { pageIndex: clientPageIndex, pageSize };
  if (sortingEnabled) state.sorting = sorting;

  return Object.keys(state).length > 0 ? state : undefined;
}

export function igntTableServerSidePageCount(params: { pageSize: number; total: number | undefined }): number {
  const { pageSize, total } = params;
  if (pageSize <= 0 || total === undefined || total < 0) return 1;

  return Math.max(1, Math.ceil(total / pageSize));
}

export function igntTablePageIndexFromUpdater(params: { current: number; pageSize: number; updater: Updater<PaginationState> }): number {
  const { current, pageSize, updater } = params;
  const state: PaginationState = { pageIndex: current, pageSize };

  return (typeof updater === 'function' ? updater(state) : updater).pageIndex;
}

/** TanStack options assembled from the table's inputs: every feature contributes only while its input turns it on. */
export function buildIgntTableOptions<TData extends IgntTableRowData>(params: IgntTableOptionsParams<TData>): TableOptions<TData> {
  const { columns, data, nested, pagination, serverSidePagination, serverSideSorting, sortingEnabled, subRowsKey } = params;
  const clientSidePagination = pagination && !serverSidePagination;
  const state = igntTableControlledState(params);

  return {
    columns,
    data,
    getCoreRowModel: getCoreRowModel(),
    ...(sortingEnabled && !serverSideSorting && { getSortedRowModel: getSortedRowModel() }),
    ...(clientSidePagination && { getPaginationRowModel: getPaginationRowModel() }),
    ...(!nested && params.getRowId !== undefined && { getRowId: params.getRowId }),
    ...(nested &&
      subRowsKey !== undefined &&
      igntTableNestedRowsOptions<TData>({
        clientSidePagination,
        expandedRowIds: params.expandedRowIds,
        getRowCanExpand: params.getRowCanExpand,
        getRowId: params.getRowId,
        onExpandedChange: params.onExpandedChange,
        parentCount: data.length,
        subRowsKey,
      })),
    ...(sortingEnabled && { enableMultiSort: false, ...(serverSideSorting && { manualSorting: true }) }),
    ...(state !== undefined && { state }),
    ...(serverSidePagination && {
      manualPagination: true,
      onPaginationChange: params.onServerPaginationChange,
      pageCount: params.serverSidePageCount,
    }),
    ...(clientSidePagination && { onPaginationChange: params.onClientPaginationChange }),
    ...(sortingEnabled && { onSortingChange: params.onSortingChange }),
  };
}
