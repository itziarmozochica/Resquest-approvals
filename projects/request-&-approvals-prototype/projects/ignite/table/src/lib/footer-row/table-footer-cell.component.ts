import { ChangeDetectionStrategy, Component, contentChild, input, numberAttribute, TemplateRef } from '@angular/core';

import type { IgntTableColumnType } from '../models';

/**
 * Per-column cell of the table footer row (layer 2 – configuration).
 *
 * Purely declarative: projects the template rendered in one column of the footer `<tfoot>` row, so a
 * total sits under the header it sums. Declare it inside `ignt-table-footer-row`.
 *
 * Target a column with `key`; columns declared without one (typically the action column) are targeted
 * with `columnType`. A footer cell that names neither is dropped. Columns left untargeted render an
 * empty footer cell. Set `colSpan` to let a cell cover the columns after it, e.g. a "Total" label under
 * the name and type columns; the covered columns render nothing, and a footer cell targeting one of them
 * is dropped.
 *
 * The table never aggregates: the template renders whatever the host passes.
 *
 * ### When to use
 * - The table ends with a totals row aligned to its columns.
 *
 * ### When NOT to use
 * - A summary that belongs to one parent row → use `ignt-table-parent-cell`.
 * - A summary unrelated to the columns → render it next to the table.
 *
 * ### Related
 * - [Table](?path=/docs/components-table--docs) — the host table
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'ignt-table-footer-cell',
  standalone: true,
  template: '<ng-content />',
})
export class IgntTableFooterCellComponent {
  /** Number of columns this cell covers, starting at the targeted one. Clamped to the columns left. */
  readonly colSpan = input(1, { transform: numberAttribute });

  /** Type of the column this cell fills. Use for columns declared without a key, e.g. columnType="action". Ignored when key is set. */
  readonly columnType = input<IgntTableColumnType>();

  /** Key of the column this cell fills, matching the `key` of an `ignt-table-column`. */
  readonly key = input<string>();

  readonly cellTemplate = contentChild<TemplateRef<unknown>>(TemplateRef);
}
