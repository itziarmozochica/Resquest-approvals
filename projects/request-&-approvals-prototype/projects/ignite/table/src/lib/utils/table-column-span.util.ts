import type { ColumnDef } from '@tanstack/table-core';

import type { IgntTableColumnType, IgntTableRowData } from '../models';
import { getIgntTableColumnMeta } from './table-card-cells.util';

export function igntTableTargetColumnId<TData extends IgntTableRowData>(params: {
  columnDefs: ColumnDef<TData>[];
  columnType: IgntTableColumnType | undefined;
  key: string | undefined;
}): string | undefined {
  const { columnDefs, columnType, key } = params;
  const target =
    key !== undefined && key !== ''
      ? columnDefs.find(def => def.id === key)
      : columnDefs.find(def => columnType !== undefined && getIgntTableColumnMeta({ columnDef: def })?.columnType === columnType);

  return target?.id;
}

export function igntTableNormalizeColSpan(colSpan: number | undefined): number {
  return colSpan === undefined || !Number.isFinite(colSpan) ? 1 : Math.max(1, Math.trunc(colSpan));
}

export function igntTableCoveredColumnCount(params: {
  columnIds: readonly string[];
  columnOrder: readonly string[];
  index: number;
  requested: number;
}): number {
  const { columnIds, columnOrder, index, requested } = params;
  const start = columnOrder.indexOf(columnIds[index] ?? '');
  if (requested <= 1 || start === -1) return 1;
  const spanned = new Set(columnOrder.slice(start, start + requested));
  let covered = 1;
  while (index + covered < columnIds.length && spanned.has(columnIds[index + covered] ?? '')) covered += 1;

  return covered;
}

export function igntTableApplyColSpans<TView extends { columnId: string }>(params: {
  columnOrder: readonly string[];
  spans: ReadonlyMap<string, number>;
  views: readonly TView[];
}): (TView & { colSpan?: number })[] {
  const { columnOrder, spans, views } = params;
  const columnIds = views.map(view => view.columnId);
  const result: (TView & { colSpan?: number })[] = [];
  let index = 0;

  while (index < views.length) {
    const view = views[index];
    const colSpan = igntTableCoveredColumnCount({ columnIds, columnOrder, index, requested: spans.get(view.columnId) ?? 1 });
    result.push(colSpan > 1 ? { ...view, colSpan } : view);
    index += colSpan;
  }

  return result;
}
