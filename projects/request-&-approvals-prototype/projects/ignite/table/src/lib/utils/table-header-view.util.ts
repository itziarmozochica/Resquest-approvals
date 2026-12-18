import type { Header } from '@tanstack/table-core';

import type { IgntTableColumnMeta, IgntTableHeaderView, IgntTableRowData, IgntTableSortIconName } from '../models';
import { IGNT_TABLE_DEFAULT_COLUMN_WIDTH_BOUNDS } from './table-column-width.util';
import { ariaSortForState, sortDirectionForState, sortIconForState } from './table-sorting.util';

function buildIgntTableHeaderSortView<TData extends IgntTableRowData>(params: {
  header: Header<TData, unknown>;
  label: string;
  sortColumnAriaLabel: (params: { column: string; direction: 'asc' | 'desc' | 'none' }) => string;
}): Pick<IgntTableHeaderView<TData>, 'ariaSort' | 'canSort' | 'isSortActive' | 'sortAriaLabel' | 'sortIcon' | 'toggleSorting'> {
  const { header, label, sortColumnAriaLabel } = params;
  const canSort = header.column.getCanSort();
  const sorted = header.column.getIsSorted() as false | 'asc' | 'desc';
  const sortIcon: IgntTableSortIconName = sortIconForState(sorted);
  const toggleSortingHandler = header.column.getToggleSortingHandler() as ((event: unknown) => void) | undefined;

  return {
    ariaSort: canSort ? ariaSortForState(sorted) : null,
    canSort,
    isSortActive: sorted === 'asc' || sorted === 'desc',
    sortAriaLabel: canSort ? sortColumnAriaLabel({ column: label, direction: sortDirectionForState(sorted) }) : null,
    sortIcon,
    toggleSorting: canSort && toggleSortingHandler ? toggleSortingHandler : null,
  };
}

export function buildIgntTableHeaderView<TData extends IgntTableRowData>(params: {
  header: Header<TData, unknown>;
  resizable: boolean;
  resizeColumnAriaLabel: (column: string) => string;
  sortColumnAriaLabel: (params: { column: string; direction: 'asc' | 'desc' | 'none' }) => string;
  widthStyleFromColumnSize: (size: number | undefined) => string | null;
}): IgntTableHeaderView<TData> {
  const { header, sortColumnAriaLabel, widthStyleFromColumnSize } = params;
  const meta = header.column.columnDef.meta as IgntTableColumnMeta<TData> | undefined;
  const headerDef = header.column.columnDef.header;
  const isString = typeof headerDef === 'string';
  const label = (headerDef as string | undefined) ?? '';
  const widthStyle = widthStyleFromColumnSize(header.column.columnDef.size);
  const align = meta?.align;
  const isPrimary = meta?.columnType === 'primary';
  const sort = buildIgntTableHeaderSortView({ header, label, sortColumnAriaLabel });
  const { canSort } = sort;
  const headerTemplateRef = meta?.headerTemplateRef ?? null;
  const headerAriaLabel = headerTemplateRef !== null && !canSort ? label : null;
  const isResizable = params.resizable && meta?.resizable !== false && meta?.columnType !== 'action';

  return {
    ...sort,
    align,
    colSpan: header.colSpan,
    columnId: header.column.id,
    columnSize: header.column.columnDef.size,
    header: { column: header.column, getContext: header.getContext, id: header.id },
    headerAriaLabel,
    headerTemplateRef,
    isPrimary,
    isResizable,
    isString,
    label,
    leadingResize: null,
    othersSized: false,
    pinned: meta?.pinned ?? null,
    resizeAriaLabel: isResizable ? params.resizeColumnAriaLabel(label) : null,
    widthBounds: meta?.widthBounds ?? IGNT_TABLE_DEFAULT_COLUMN_WIDTH_BOUNDS,
    widthStyle,
  };
}

/**
 * Points every header at the resizable column before it, so the half of that column's edge inside this header resizes
 * it too and the edge reacts as far from either side.
 */
export function igntTableLinkLeadingResize<TData>(views: IgntTableHeaderView<TData>[]): IgntTableHeaderView<TData>[] {
  const othersSized = (index: number): boolean => views.every((view, other) => other === index || view.columnSize !== undefined);

  return views.map((view, index) => {
    const previous = index > 0 ? views[index - 1] : undefined;
    const linked = { ...view, othersSized: othersSized(index) };
    return previous?.isResizable === true
      ? {
          ...linked,
          leadingResize: {
            columnId: previous.columnId,
            columnSize: previous.columnSize,
            othersSized: othersSized(index - 1),
            widthBounds: previous.widthBounds,
          },
        }
      : linked;
  });
}
