import type { Row, Table } from '@tanstack/table-core';

import type { IgntTableCardCellView, IgntTableCardRowView, IgntTableRowData } from '../models';
import {
  getIgntTableCardActionCell,
  getIgntTableCardContentCells,
  getIgntTableCardPrimaryCell,
  getIgntTableColumnMeta,
  type IgntTableCardCell,
} from './table-card-cells.util';
import { igntTableCellRender } from './table-cell-view.util';

function buildCardCellView<TData extends IgntTableRowData>(params: {
  cell: IgntTableCardCell<TData>;
  keepCustomViews: boolean;
}): IgntTableCardCellView<TData> {
  const { cell, keepCustomViews } = params;
  const header = cell.column.columnDef.header;

  return {
    cell,
    headerLabel: typeof header === 'string' ? header : '',
    ...igntTableCellRender<TData>({ cell, keepCustomViews }),
  };
}

/**
 * View for one card: the primary cell titles it, the action cell sits in its header, and the
 * remaining cells split into the always-visible secondary ones and the rest, behind the see-more toggle.
 */
export function buildIgntTableCardRowView<TData extends IgntTableRowData>(params: {
  dataRowIndex: number;
  expandedRowIds: ReadonlySet<string>;
  keepCustomViews: boolean;
  row: Row<TData>;
  translations: { seeLess: string; seeMore: string };
}): IgntTableCardRowView<TData> {
  const { dataRowIndex, expandedRowIds, keepCustomViews, row, translations } = params;
  const toView = (cell: IgntTableCardCell<TData>): IgntTableCardCellView<TData> => buildCardCellView({ cell, keepCustomViews });
  const primaryCell = getIgntTableCardPrimaryCell(row);
  const actionCell = getIgntTableCardActionCell(row);
  const contentCells = getIgntTableCardContentCells(row);
  const visibleContentViews = contentCells.filter(cell => getIgntTableColumnMeta(cell.column)?.columnType === 'secondary').map(toView);
  const moreContentViews = contentCells.filter(cell => getIgntTableColumnMeta(cell.column)?.columnType !== 'secondary').map(toView);
  const isExpanded = expandedRowIds.has(row.id);
  const hasMore = moreContentViews.length > 0;

  return {
    actionCellView: actionCell ? toView(actionCell) : undefined,
    dataRowIndex,
    hasMore,
    isExpanded,
    moreContentViews,
    primaryCellView: primaryCell ? toView(primaryCell) : undefined,
    row,
    visibleContentViews,
    ...(hasMore && { moreButtonLabel: isExpanded ? translations.seeLess : translations.seeMore }),
  };
}

export function buildIgntTableCardRowViews<TData extends IgntTableRowData>(params: {
  expandedRowIds: ReadonlySet<string>;
  keepCustomViews: boolean;
  nested: boolean;
  table: Table<TData>;
  translations: { seeLess: string; seeMore: string };
}): IgntTableCardRowView<TData>[] {
  const { expandedRowIds, keepCustomViews, nested, table, translations } = params;
  const rows = nested ? table.getPreExpandedRowModel().flatRows.filter(row => row.depth > 0) : table.getRowModel().rows;
  return rows.map((row, index) =>
    buildIgntTableCardRowView({ dataRowIndex: nested ? index : row.index, expandedRowIds, keepCustomViews, row, translations }),
  );
}
