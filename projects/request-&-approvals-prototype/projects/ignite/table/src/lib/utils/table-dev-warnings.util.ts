import { effect, isDevMode, type Signal } from '@angular/core';

import type { IgntTableColumnComponent } from '../column/table-column.component';
import type { IgntTableRowData } from '../models';
import { igntTableHasUnsupportedNesting } from './table-parent-row-view.util';

/** Inputs the development warnings read. Every one is a signal of the table, so each warning re-runs when its inputs change. */
export interface IgntTableDevWarningSources<TData extends IgntTableRowData> {
  columnComponents: Signal<readonly IgntTableColumnComponent[]>;
  data: Signal<TData[]>;
  hasNestedRows: Signal<boolean>;
  hasStableRowIds: Signal<boolean>;
  isCardView: Signal<boolean>;
  keysByPosition: Signal<boolean>;
  loadsChildrenOnDemand: Signal<boolean>;
  selectable: Signal<boolean>;
  subRows: Signal<string | undefined>;
}

/** Registers the table's development-only warnings. Call it from the table's constructor (an injection context). */
export function registerIgntTableDevWarnings<TData extends IgntTableRowData>(sources: IgntTableDevWarningSources<TData>): void {
  effect(() => {
    const subRowsKey = sources.subRows();
    if (!isDevMode() || subRowsKey === undefined || !igntTableHasUnsupportedNesting({ data: sources.data(), subRowsKey })) return;
    console.warn(
      `[ignt-table] "${subRowsKey}" nests more than one level deep. Only the first level renders as parent rows: deeper rows appear as siblings of their parent, with no toggle and no distinct index. Flatten the data to one level.`,
    );
  });
  effect(() => {
    if (!isDevMode() || !sources.keysByPosition()) return;
    console.warn(
      '[ignt-table] [expandedRowIds] is set without [getRowId], so expanded parents are keyed by their position in `data`: a reload that reorders or inserts parents expands the wrong ones. Give each parent a stable id with [getRowId].',
    );
  });
  effect(() => {
    if (!isDevMode() || !sources.hasNestedRows() || !sources.loadsChildrenOnDemand() || !sources.isCardView()) return;
    console.warn(
      '[ignt-table] [getRowCanExpand] is set on a table rendering cards. The card layout has no parent rows to expand, so children loaded on expand never arrive and the list stays empty. Set layout="table" on a table that loads its children on demand.',
    );
  });
  effect(() => {
    if (!isDevMode() || !sources.selectable() || sources.hasStableRowIds()) return;
    console.warn(
      '[ignt-table] [selectable] is set without [getRowId], so the selection is keyed by position in `data`: a sort, search, page change or reload selects the wrong rows. Give each row a stable id with [getRowId].',
    );
  });
  effect(() => {
    if (!isDevMode()) return;
    const templatedSortable = sources.columnComponents().filter(column => column.sortable() && column.headerTemplate() !== undefined);
    if (templatedSortable.length === 0) return;
    console.warn(
      `[ignt-table] ${templatedSortable
        .map(column => `"${column.header()}"`)
        .join(
          ', ',
        )} declare both [sortable] and igntTableHeaderTemplate. The sort button renders the header string, and the template is ignored: focusable content inside a button is invalid HTML, and a click on it would also toggle the sort. Drop one of the two.`,
    );
  });
}
