import type { ColumnDef, VisibilityState } from '@tanstack/table-core';

import type { IgntTableColumnMeta, IgntTableManagedColumn, IgntTableRowData } from '../models';

/**
 * Columns the columns panel lists, in declaration order. Action columns and columns without a header text (a selection
 * checkbox, an unnamed actions column) are left out: they are not data, and a switch needs a label. `fixedColumnId`
 * is the column that labels parent rows in a nested table, which stays fixed so parent rows keep their label and chevron.
 */
export function igntTableManagedColumns<TData extends IgntTableRowData>(
  columns: readonly ColumnDef<TData>[],
  fixedColumnId?: string,
): IgntTableManagedColumn[] {
  return columns
    .filter(column => (column.meta as IgntTableColumnMeta<TData> | undefined)?.columnType !== 'action')
    .map(column => ({
      hideable: column.enableHiding !== false && column.id !== fixedColumnId,
      id: column.id ?? '',
      label: typeof column.header === 'string' ? column.header.trim() : (column.id ?? ''),
    }))
    .filter(column => column.label !== '');
}

function isUnnamed(header: unknown): boolean {
  return typeof header === 'string' && header.trim() === '';
}

/**
 * TanStack visibility state for the ids the host hides. An id that names no column, a column that cannot be hidden, a
 * column without header text (the panel does not list it, so it could never be shown again) or `fixedColumnId` is
 * ignored, so a stale stored id never hides the column that identifies a row. When the ids would hide every data column,
 * the first of them stays shown, so the table is never left empty.
 */
export function igntTableColumnVisibility<TData extends IgntTableRowData>(
  params: { columns: readonly ColumnDef<TData>[]; hiddenColumnIds: readonly string[] },
  fixedColumnId?: string,
): VisibilityState {
  const hidden = new Set(params.hiddenColumnIds);
  const hiddenIds = params.columns.flatMap(({ enableHiding, header, id }) =>
    id !== undefined && enableHiding !== false && id !== fixedColumnId && !isUnnamed(header) && hidden.has(id) ? [id] : [],
  );
  const shownData = params.columns.some(
    column =>
      (column.meta as IgntTableColumnMeta<TData> | undefined)?.columnType !== 'action' &&
      !isUnnamed(column.header) &&
      !hiddenIds.includes(column.id ?? ''),
  );
  const kept = shownData ? hiddenIds : hiddenIds.slice(1);

  return Object.fromEntries(kept.map(id => [id, false]));
}

/**
 * Hidden ids after the panel applies its draft: the listed toggleable columns switched off, plus the ids
 * already hidden for columns the table does not render right now. A host that shows a column only in some
 * contexts keeps the user's choice for it while it is absent.
 */
export function igntTableHiddenColumnIds(params: {
  columns: readonly IgntTableManagedColumn[];
  currentHiddenColumnIds: readonly string[];
  visibleColumnIds: ReadonlySet<string>;
}): string[] {
  const listedIds = new Set(params.columns.map(column => column.id));
  const absent = params.currentHiddenColumnIds.filter(id => !listedIds.has(id));
  const switchedOff = params.columns.filter(column => column.hideable && !params.visibleColumnIds.has(column.id)).map(column => column.id);

  return [...absent, ...switchedOff];
}

export function igntTableNormalizeSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/gu, '')
    .toLowerCase()
    .replace(/ı/gu, 'i')
    .trim();
}
