import type { TemplateRef } from '@angular/core';

import { flexRenderComponent, type FlexRenderComponent, type FlexRenderContent } from '@tanstack/angular-table';
import type { CellContext, Row } from '@tanstack/table-core';

import type {
  IgntTableCellContext,
  IgntTableCellRenderView,
  IgntTableDesktopCellView,
  IgntTableFlexRenderContent,
  IgntTableRowData,
} from '../models';
import { IgntTableCellOutletComponent } from '../table-cell-outlet.component';
import { getIgntTableColumnMeta, type IgntTableCardCell } from './table-card-cells.util';

type IgntTableSizedCell<TData extends IgntTableRowData> = IgntTableDesktopCellView<TData>['cell'];

/**
 * Inline width for a column: its explicit `width` input, or null (browser-sized) when unset.
 * Reads the raw def rather than `getSize()` — the latter falls back to TanStack's default size,
 * which is indistinguishable from an explicit width of the same value (e.g. `[width]="150"`).
 */
export function igntTableWidthStyleForColumnSize(size: number | undefined): string | null {
  return size === undefined ? null : `${size}px`;
}

/** Rendered content of a cell: the column's own `cell` definition when it has one, else the raw value. */
export function igntTableCellContent<TData extends IgntTableRowData>(cell: IgntTableCardCell<TData>): FlexRenderContent<object> {
  const cellDef = cell.column.columnDef.cell;
  const content = (typeof cellDef === 'function' ? cellDef(cell.getContext()) : cellDef) as FlexRenderContent<object>;

  return (content ?? cell.getValue()) as FlexRenderContent<object>;
}

/**
 * Template context handed to a projected column cell template. `index` is the caller's flattened
 * position rather than `row.index`, which TanStack numbers per nesting level and so repeats across
 * the children of different parents.
 */
export function buildIgntTableCellContext<TData extends IgntTableRowData>(params: {
  index: number;
  item: TData;
  getValue: () => unknown;
}): IgntTableCellContext<TData> {
  const { getValue, index, item } = params;

  return { $implicit: item, index, item, value: getValue() };
}

/**
 * Column `cell` definition for a projected cell template. It returns the same outlet content for the
 * same cell context, so change detection does not reset the outlet's inputs, and new content only
 * when TanStack builds a new context, i.e. when `data` changes.
 */
export function igntTableTemplateCellRenderer<TData extends IgntTableRowData>(params: {
  cellTemplateRef: TemplateRef<IgntTableCellContext<TData>>;
  indexOf: (row: Row<TData>) => number;
}): (ctx: CellContext<TData, unknown>) => FlexRenderComponent<IgntTableCellOutletComponent<TData>> {
  const { cellTemplateRef, indexOf } = params;
  const renderedByContext = new WeakMap<CellContext<TData, unknown>, FlexRenderComponent<IgntTableCellOutletComponent<TData>>>();

  return ctx => {
    let rendered = renderedByContext.get(ctx);
    if (!rendered) {
      rendered = flexRenderComponent(IgntTableCellOutletComponent<TData>, {
        inputs: {
          context: buildIgntTableCellContext({ getValue: ctx.getValue, index: indexOf(ctx.row), item: ctx.row.original }),
          templateRef: cellTemplateRef,
        },
      });
      renderedByContext.set(ctx, rendered);
    }

    return rendered;
  };
}

export type IgntTableTemplateCellRendererCache<TData extends IgntTableRowData> = WeakMap<
  TemplateRef<IgntTableCellContext<TData>>,
  ReturnType<typeof igntTableTemplateCellRenderer<TData>>
>;

export function igntTableCachedTemplateCellRenderer<TData extends IgntTableRowData>(params: {
  cache: IgntTableTemplateCellRendererCache<TData>;
  cellTemplateRef: TemplateRef<IgntTableCellContext<TData>>;
  indexOf: (row: Row<TData>) => number;
}): ReturnType<typeof igntTableTemplateCellRenderer<TData>> {
  const { cache, cellTemplateRef, indexOf } = params;
  // bugbot: false positive. A WeakMap value that closes over its own key does not keep the key alive (ephemeron).
  const renderer = cache.get(cellTemplateRef) ?? igntTableTemplateCellRenderer<TData>({ cellTemplateRef, indexOf });
  cache.set(cellTemplateRef, renderer);
  return renderer;
}

/**
 * What a cell renders. A custom cell goes through `flexRender` with the cell context as props. While
 * row ids are stable (`keepCustomViews`), its content is the column's own `cell` function, whose
 * reference holds across `data` changes, so TanStack updates the rendered component's inputs instead
 * of destroying and recreating it. With positional ids a different item can land in the same row, so
 * the content is the rendered component itself, new for every cell context: a `data` change then
 * rebuilds the view and no cell state carries over to another item. Other cells print their resolved content.
 */
export function igntTableCellRender<TData extends IgntTableRowData>(params: {
  cell: IgntTableCardCell<TData>;
  keepCustomViews: boolean;
}): IgntTableCellRenderView {
  const { cell, keepCustomViews } = params;
  if (!getIgntTableColumnMeta(cell.column)?.cellTemplateRef) {
    return { cellContent: igntTableCellContent<TData>(cell), isCustom: false };
  }
  const render = cell.column.columnDef.cell as (ctx: CellContext<TData, unknown>) => FlexRenderContent<object>;

  return {
    flexRenderContent: (keepCustomViews ? render : render(cell.getContext())) as IgntTableFlexRenderContent,
    flexRenderProps: cell.getContext(),
    isCustom: true,
  };
}

/** View for one cell of the desktop table body. */
export function buildIgntTableDesktopCellView<TData extends IgntTableRowData>(params: {
  cell: IgntTableSizedCell<TData>;
  keepCustomViews: boolean;
}): IgntTableDesktopCellView<TData> {
  const { cell, keepCustomViews } = params;
  const meta = getIgntTableColumnMeta(cell.column);

  return {
    align: meta?.align,
    cell,
    isAction: meta?.columnType === 'action',
    isPrimary: meta?.columnType === 'primary',
    pinned: meta?.pinned ?? null,
    widthStyle: igntTableWidthStyleForColumnSize(cell.column.columnDef.size),
    ...igntTableCellRender<TData>({ cell, keepCustomViews }),
  };
}
