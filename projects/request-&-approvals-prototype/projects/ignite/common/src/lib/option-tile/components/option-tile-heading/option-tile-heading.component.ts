import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import type { IgntOptionTileMaxLines } from '../../models/option-tile.model';

/**
 * Renders the title and the supporting text of an option tile. Internal to
 * `ignt-option-tile` and not exported: set these through the tile inputs.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.ignt-option-tile-heading--strong]': 'strong()', class: 'ignt-option-tile-heading' },
  selector: 'ignt-option-tile-heading',
  standalone: true,
  styleUrl: './option-tile-heading.component.scss',
  templateUrl: './option-tile-heading.component.html',
})
export class IgntOptionTileHeadingComponent {
  /**
   * Name of the option.
   */
  readonly title = input.required<string>();
  /**
   * Leaves the title out of the view; the tile keeps it as its accessible name.
   */
  readonly hideTitle = input(false);
  /**
   * Bolds the title, as the tile does when it is selected.
   */
  readonly strong = input(false);
  /**
   * Short secondary line under the title, such as a price or a date.
   */
  readonly supportingText = input<string>();
  /**
   * Most lines the supporting text shows before it ends in an ellipsis. Unset, it wraps in full.
   */
  readonly supportingTextMaxLines = input<IgntOptionTileMaxLines>();
  /**
   * Most lines the title shows before it ends in an ellipsis. Unset, it wraps in full.
   */
  readonly titleMaxLines = input<IgntOptionTileMaxLines>();
}
