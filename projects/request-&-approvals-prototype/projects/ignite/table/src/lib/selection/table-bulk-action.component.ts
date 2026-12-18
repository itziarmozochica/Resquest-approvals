import { booleanAttribute, ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import type { IgntButtonSentiment } from '@ignite/common/button';

/**
 * One action of the selection bulk bar. Purely declarative: the table renders it as a button, or as a menu item
 * when there are more actions than the bar shows, and emits `triggered` when the user picks it.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'ignt-table-bulk-action',
  standalone: true,
  template: '',
})
export class IgntTableBulkActionComponent {
  readonly label = input.required<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Colour intent. `danger` marks a destructive action, in the bar and in the overflow menu. */
  readonly sentiment = input<IgntButtonSentiment>('brand');

  readonly triggered = output();
}
