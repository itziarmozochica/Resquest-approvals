import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, contentChildren, viewChild, type TemplateRef } from '@angular/core';

import type { IgntTableFooterCellView, IgntTableFooterSummaryItemView } from '../models';
import { IgntTableFooterCellComponent } from './table-footer-cell.component';

/**
 * Footer row definition for `ignt-table` (layer 2 – configuration).
 *
 * Purely declarative: projects the cells of a single totals row rendered in the table's `<tfoot>`,
 * aligned to the column grid. In the card layout the same cells render as a summary card after the
 * list: a cell that spans columns or targets the primary column is the card title, the others are
 * labelled with their column header.
 *
 * The footer shows whatever the host passes. With pagination it does not sum the page: pass the
 * grand total, or the page's own total, as the host decides. It is hidden while loading and when the
 * table has no rows.
 *
 * ### When to use
 * - A table ends with a totals row — e.g. tickets issued, available and capacity across a session.
 *
 * ### When NOT to use
 * - Per-parent totals in a nested table → use `ignt-table-parent-cell`.
 *
 * ### Related
 * - [Table](?path=/docs/components-table--docs) — the host table
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  selector: 'ignt-table-footer-row',
  standalone: true,
  styleUrl: './table-footer-row.component.scss',
  templateUrl: './table-footer-row.component.html',
})
export class IgntTableFooterRowComponent {
  readonly cells = contentChildren(IgntTableFooterCellComponent);

  readonly tfootTemplate = viewChild<TemplateRef<{ $implicit: IgntTableFooterCellView[] }>>('tfoot');

  readonly summaryTemplate = viewChild<TemplateRef<{ $implicit: IgntTableFooterSummaryItemView[] }>>('summary');
}
