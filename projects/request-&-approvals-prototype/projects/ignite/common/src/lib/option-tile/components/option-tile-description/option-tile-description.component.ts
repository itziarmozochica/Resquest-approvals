import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { IgntIconComponent } from '@ignite/icon';

/**
 * Renders the description of an option tile, with an optional icon before it. Internal to
 * `ignt-option-tile` and not exported: set it through the tile inputs.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.ignt-option-tile-description--with-icon]': 'hasIcon()',
    class: 'ignt-option-tile-description',
  },
  imports: [IgntIconComponent],
  selector: 'ignt-option-tile-description',
  standalone: true,
  styleUrl: './option-tile-description.component.scss',
  templateUrl: './option-tile-description.component.html',
})
export class IgntOptionTileDescriptionComponent {
  /**
   * Description text.
   */
  readonly text = input.required<string>();
  /**
   * Name of an icon shown before the text.
   */
  readonly icon = input<string>();

  protected readonly hasIcon = computed(() => (this.icon() ?? '') !== '');
}
