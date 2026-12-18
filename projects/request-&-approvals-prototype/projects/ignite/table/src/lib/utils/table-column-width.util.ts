import type { ColumnDef } from '@tanstack/table-core';

import type { IgntTableColumnMeta, IgntTableRowData } from '../models';

/** Pixels the pointer must travel before a press on the handle counts as a drag, so a click or a shaky tap resizes nothing. */
export const IGNT_TABLE_COLUMN_DRAG_THRESHOLD = 3;
/** Pixels an arrow key moves a column edge; Shift moves it three times as far. */
export const IGNT_TABLE_COLUMN_KEYBOARD_STEP = 16;
/** Narrowest a user can drag a column to, in pixels: room for two letters, the ellipsis and the sort icon, as in Design's draft. */
export const IGNT_TABLE_COLUMN_MIN_WIDTH = 96;
/** Widest a user can drag a column to, in pixels, unless the column was already wider when the drag started. */
export const IGNT_TABLE_COLUMN_MAX_WIDTH = 600;
/** Widest stored width the table renders, in pixels: only there to keep a corrupt stored value from blowing the table up. */
export const IGNT_TABLE_COLUMN_MAX_STORED_WIDTH = 4000;

/**
 * Room a resizable table keeps for each column the user has not sized, so widening one column makes
 * the table scroll sideways instead of squeezing the browser-sized columns to nothing.
 */
export const IGNT_TABLE_UNSIZED_COLUMN_MIN_WIDTH = 120;

/** Minimum width of a resizable table: its sized columns plus a floor for each unsized one. Null when not resizable. */
export function igntTableMinWidthStyle(params: { columnSizes: readonly (number | undefined)[]; resizable: boolean }): string | null {
  if (!params.resizable) return null;
  const total = params.columnSizes.reduce<number>((sum, size) => sum + (size ?? IGNT_TABLE_UNSIZED_COLUMN_MIN_WIDTH), 0);

  return `${total}px`;
}

/** Widths a drag in progress gives its column and, when the handle sits in a table, the table. */
export interface IgntTableColumnDrag {
  /** Every other visible column has a width, so the table follows the drag at its minimum width. */
  readonly sizesTable: boolean;
  readonly tableMinWidth: number | null;
  readonly width: number;
}

/**
 * Width styles of a resizable table. `width` is set only when every visible column has a width: their sum, so the table
 * leaves the free space on its right instead of stretching every column (which would make a drag jump and store a width
 * the user never saw). Otherwise the table fills its container and the columns without a width share what is left.
 * A drag in progress replaces the minimum width, and the width too when it sizes the table.
 */
export function igntTableWidthStyles(params: {
  headers: readonly { columnSize: number | undefined }[];
  resizable: boolean;
  drag?: IgntTableColumnDrag | null;
}): {
  minWidth: string | null;
  width: string | null;
} {
  const columnSizes = params.headers.map(header => header.columnSize);
  const minWidth = igntTableMinWidthStyle({ columnSizes, resizable: params.resizable });
  const fitsColumns = columnSizes.length > 0 && columnSizes.every(size => size !== undefined);
  const width = fitsColumns ? minWidth : null;
  const dragMinWidth = params.drag?.tableMinWidth;
  if (dragMinWidth === undefined || dragMinWidth === null) return { minWidth, width };
  const draggedMinWidth = `${dragMinWidth}px`;

  return { minWidth: draggedMinWidth, width: params.drag?.sizesTable === true ? draggedMinWidth : width };
}

/** Narrowest and widest a column can be dragged to: 96–600, widened to include its declared `width` when that falls outside. */
export interface IgntTableColumnWidthBounds {
  max: number;
  min: number;
}

export const IGNT_TABLE_DEFAULT_COLUMN_WIDTH_BOUNDS: IgntTableColumnWidthBounds = {
  max: IGNT_TABLE_COLUMN_MAX_WIDTH,
  min: IGNT_TABLE_COLUMN_MIN_WIDTH,
};

export function igntTableColumnWidthBounds(declaredSize: number | undefined): IgntTableColumnWidthBounds {
  if (declaredSize === undefined || !Number.isFinite(declaredSize)) return IGNT_TABLE_DEFAULT_COLUMN_WIDTH_BOUNDS;

  return {
    max: Math.max(IGNT_TABLE_COLUMN_MAX_WIDTH, declaredSize),
    min: Math.min(IGNT_TABLE_COLUMN_MIN_WIDTH, declaredSize),
  };
}

/** Bounds for a drag or key press that starts at `width`: a column the table laid out wider than the max keeps that width as its max. */
export function igntTableColumnWidthBoundsFrom(bounds: IgntTableColumnWidthBounds, width: number): IgntTableColumnWidthBounds {
  return Number.isFinite(width) ? { max: Math.max(bounds.max, Math.round(width)), min: bounds.min } : bounds;
}

export function igntTableClampColumnWidth(
  width: number,
  bounds: IgntTableColumnWidthBounds = IGNT_TABLE_DEFAULT_COLUMN_WIDTH_BOUNDS,
): number {
  return Math.round(Math.min(bounds.max, Math.max(bounds.min, width)));
}

/**
 * Width a column renders at: the one the user gave it, kept above its min (it may pass the max, since a drag can start
 * from a wider column), or else its declared `width` as is.
 * A column with neither stays browser-sized and shares the free space.
 */
export function igntTableResolvedColumnSize(params: {
  columnId: string;
  columnWidths: Readonly<Record<string, number>>;
  declaredSize: number | undefined;
  resizable: boolean;
}): number | undefined {
  if (!params.resizable) return params.declaredSize;
  const userWidth = Object.hasOwn(params.columnWidths, params.columnId) ? params.columnWidths[params.columnId] : undefined;

  return userWidth !== undefined && Number.isFinite(userWidth)
    ? igntTableClampColumnWidth(
        userWidth,
        igntTableColumnWidthBoundsFrom(igntTableColumnWidthBounds(params.declaredSize), IGNT_TABLE_COLUMN_MAX_STORED_WIDTH),
      )
    : params.declaredSize;
}

/** A column's definition with the width it renders at: the user's, while the table and the column are resizable. */
export function igntTableColumnDefWithUserWidth<TData extends IgntTableRowData>(params: {
  columnWidths: Readonly<Record<string, number>>;
  declared: ColumnDef<TData>;
  resizable: boolean;
}): ColumnDef<TData> {
  const { columnWidths, declared, resizable } = params;
  const meta = declared.meta as IgntTableColumnMeta<TData> | undefined;
  const size = igntTableResolvedColumnSize({
    columnId: declared.id ?? '',
    columnWidths,
    declaredSize: declared.size,
    resizable: resizable && meta?.resizable !== false && meta?.columnType !== 'action',
  });

  return { ...declared, size };
}
