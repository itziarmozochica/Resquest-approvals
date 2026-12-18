import { computed, linkedSignal, type Signal } from '@angular/core';

import { igntTableWidthStyles, type IgntTableColumnDrag } from './table-column-width.util';

/** A drag in progress, with the column it resizes and the width style its header cell renders meanwhile. */
export type IgntTableColumnDragState = IgntTableColumnDrag & { readonly columnId: string; readonly widthStyle: string };

/**
 * Resizing state of a table: the drag in progress, rendered over the stored widths until the user releases or cancels
 * it, and the table's width styles, which follow that drag. The drag is dropped when the headers change, the card view
 * included, which has none, since a handle removed mid-drag can no longer report the end of its drag, and a column that
 * is not resizable still hosts the start-edge handle of the column before it.
 */
export function igntTableColumnResizing(params: {
  headers: Signal<readonly { columnId: string; columnSize: number | undefined; isResizable: boolean }[]>;
  resizable: Signal<boolean>;
}): {
  drag: Signal<IgntTableColumnDragState | null>;
  widths: Signal<{ minWidth: string | null; width: string | null }>;
  updateDrag: (columnId: string, drag: IgntTableColumnDrag | null) => void;
} {
  const handleHosts = computed(() =>
    params
      .headers()
      .map(header => `${header.columnId}:${header.isResizable}`)
      .join(),
  );
  const drag = linkedSignal<string, IgntTableColumnDragState | null>({ source: handleHosts, computation: () => null });

  return {
    drag: drag.asReadonly(),
    widths: computed(() => igntTableWidthStyles({ drag: drag(), headers: params.headers(), resizable: params.resizable() })),
    updateDrag: (columnId, next) => {
      drag.set(next === null ? null : { ...next, columnId, widthStyle: `${next.width}px` });
    },
  };
}
