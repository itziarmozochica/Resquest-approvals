import { ChangeDetectionStrategy, Component, computed, input, type Signal } from '@angular/core';

import type { IgntSelectMatchPart } from '../../models/select-match.model';
import { igntSelectMatchParts } from '../../utils/select-match.util';

/**
 * Text of an option's label, with the parts that match the text the user typed in strong weight. Internal to
 * `@ignite/common`.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'ignt-select-option-label',
  },
  imports: [],
  selector: 'ignt-select-option-label',
  standalone: true,
  styleUrl: './select-option-label.component.scss',
  templateUrl: './select-option-label.component.html',
})
export class IgntSelectOptionLabelComponent {
  /**
   * The label to show.
   */
  readonly label = input.required<string>();

  /**
   * Text to find in the label, ignoring case and accents. Nothing shows in strong weight when it is empty.
   */
  readonly matchText = input('');

  protected readonly parts: Signal<readonly IgntSelectMatchPart[]> = computed(() => igntSelectMatchParts(this.label(), this.matchText()));
}
