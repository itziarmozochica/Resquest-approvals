import { computed, type Signal, type TemplateRef } from '@angular/core';

import type { Column, ColumnDef, Table } from '@tanstack/table-core';

import type { IgntTableFooterCellComponent } from '../footer-row/table-footer-cell.component';
import type { IgntTableFooterRowComponent } from '../footer-row/table-footer-row.component';
import type { IgntTableFooterCellView, IgntTableFooterSummaryItemView, IgntTableRowData } from '../models';
import { getIgntTableColumnMeta } from './table-card-cells.util';
import {
  igntTableApplyColSpans,
  igntTableCoveredColumnCount,
  igntTableNormalizeColSpan,
  igntTableTargetColumnId,
} from './table-column-span.util';

export interface IgntTableFooterTarget {
  colSpan: number;
  template: TemplateRef<unknown>;
}

export function resolveIgntTableFooterTargets<TData extends IgntTableRowData>(params: {
  cells: readonly IgntTableFooterCellComponent[];
  columnDefs: ColumnDef<TData>[];
}): Map<string, IgntTableFooterTarget> {
  const { cells, columnDefs } = params;
  const targets = new Map<string, IgntTableFooterTarget>();

  for (const cell of cells) {
    const template = cell.cellTemplate();
    const columnId = igntTableTargetColumnId({ columnDefs, columnType: cell.columnType(), key: cell.key() });

    if (template !== undefined && columnId !== undefined) {
      targets.set(columnId, { colSpan: igntTableNormalizeColSpan(cell.colSpan()), template });
    }
  }

  return targets;
}

export function buildIgntTableFooterCellViews<TData extends IgntTableRowData>(params: {
  columnOrder: readonly string[];
  columns: readonly Column<TData>[];
  targets: ReadonlyMap<string, IgntTableFooterTarget>;
}): IgntTableFooterCellView[] {
  const { columnOrder, columns, targets } = params;
  const views = columns.map(column => {
    const meta = getIgntTableColumnMeta(column);

    return {
      align: meta?.align,
      columnId: column.id,
      isAction: meta?.columnType === 'action',
      isPrimary: meta?.columnType === 'primary',
      pinned: meta?.pinned ?? null,
      template: targets.get(column.id)?.template,
    };
  });
  const spans = new Map([...targets].map(([columnId, target]) => [columnId, target.colSpan]));

  return igntTableApplyColSpans({ columnOrder, spans, views });
}

export function buildIgntTableFooterSummaryItems<TData extends IgntTableRowData>(params: {
  columnOrder: readonly string[];
  columns: readonly Column<TData>[];
  targets: ReadonlyMap<string, IgntTableFooterTarget>;
}): IgntTableFooterSummaryItemView[] {
  const { columnOrder, columns, targets } = params;
  const columnIds = columns.map(column => column.id);
  const items: IgntTableFooterSummaryItemView[] = [];
  let coveredUntil = 0;

  columns.forEach((column, index) => {
    const target = targets.get(column.id);
    if (target === undefined || index < coveredUntil) return;
    const covered = igntTableCoveredColumnCount({ columnIds, columnOrder, index, requested: target.colSpan });
    coveredUntil = index + covered;
    const header = column.columnDef.header;
    const isTitle = covered > 1 || getIgntTableColumnMeta(column)?.columnType === 'primary';
    items.push({
      columnId: column.id,
      isTitle,
      label: !isTitle && typeof header === 'string' ? header : '',
      template: target.template,
    });
  });

  return items;
}

export function createIgntTableFooter<TData extends IgntTableRowData>(params: {
  columnDefs: Signal<ColumnDef<TData>[]>;
  footerRow: Signal<IgntTableFooterRowComponent | undefined>;
  isCardListEmpty: Signal<boolean>;
  isTableEmpty: Signal<boolean>;
  selectable: Signal<boolean>;
  showsSkeleton: Signal<boolean>;
  table: Signal<Table<TData> | null>;
}): {
  cellViews: Signal<IgntTableFooterCellView[]>;
  summaryItems: Signal<IgntTableFooterSummaryItemView[]>;
  summaryTemplate: Signal<TemplateRef<{ $implicit: IgntTableFooterSummaryItemView[] }> | null>;
  tfootTemplate: Signal<TemplateRef<{ $implicit: IgntTableFooterCellView[] }> | null>;
} {
  const { columnDefs, footerRow, isCardListEmpty, isTableEmpty, selectable, showsSkeleton, table } = params;
  const targets = computed(() => resolveIgntTableFooterTargets<TData>({ cells: footerRow()?.cells() ?? [], columnDefs: columnDefs() }));
  const columns = (isEmpty: boolean): Column<TData>[] =>
    isEmpty || showsSkeleton() || targets().size === 0 ? [] : (table()?.getVisibleLeafColumns() ?? []);

  const columnOrder = computed(
    () =>
      table()
        ?.getAllLeafColumns()
        .map(column => column.id) ?? [],
  );
  const cellViews = computed(() => {
    const views = buildIgntTableFooterCellViews({ columnOrder: columnOrder(), columns: columns(isTableEmpty()), targets: targets() });
    if (!selectable() || views.length === 0) return views;
    const selectCell: IgntTableFooterCellView = {
      align: undefined,
      columnId: '__select',
      isAction: false,
      isPrimary: false,
      isSelect: true,
      pinned: null,
      template: undefined,
    };
    return [selectCell, ...views.map(view => (view.isPrimary || view.pinned === 'start' ? { ...view, afterSelect: true } : view))];
  });
  const summaryItems = computed(() =>
    buildIgntTableFooterSummaryItems({ columnOrder: columnOrder(), columns: columns(isCardListEmpty()), targets: targets() }),
  );

  return {
    cellViews,
    summaryItems,
    summaryTemplate: computed(() => (summaryItems().length > 0 ? (footerRow()?.summaryTemplate() ?? null) : null)),
    tfootTemplate: computed(() => (cellViews().some(view => view.template !== undefined) ? (footerRow()?.tfootTemplate() ?? null) : null)),
  };
}
