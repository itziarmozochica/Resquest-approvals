import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { IgntIconComponent } from '@ignite/icon';

import type { IgntOptionTileFooterSentiment } from '../../models/option-tile.model';

/**
 * Renders the preset status footer of an option tile: a tinted strip with a ticket icon and a label,
 * or a short coloured line. Internal to `ignt-option-tile` and not exported: set it through the tile inputs.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.ignt-option-tile-footer--availability]': 'availability()', '[class]': 'hostClass()' },
  imports: [IgntIconComponent],
  selector: 'ignt-option-tile-footer',
  standalone: true,
  styleUrl: './option-tile-footer.component.scss',
  templateUrl: './option-tile-footer.component.html',
})
export class IgntOptionTileFooterComponent {
  /**
   * Shows the short coloured line instead of the ticket icon.
   */
  readonly availability = input(false);
  /**
   * Status text, such as the tickets left.
   */
  readonly label = input<string>();
  /**
   * Colour intent of the strip and the line: `info`, `positive`, `accent`, `warning`, `danger` or `neutral`.
   */
  readonly sentiment = input<IgntOptionTileFooterSentiment>('info');

  protected readonly hostClass = computed(() => `ignt-option-tile-footer ignt-option-tile-footer--${this.sentiment()}`);
}
