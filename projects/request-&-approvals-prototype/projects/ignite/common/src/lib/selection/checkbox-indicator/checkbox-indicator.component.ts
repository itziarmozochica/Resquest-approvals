import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { IgntIconComponent } from '@ignite/icon';

/**
 * Shows a checkbox icon, checked, partial or empty, as a visual cue only: it is hidden from assistive technology,
 * and the control that hosts it carries the state (`aria-pressed` on the option tile). Internal and not exported.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.ignt-checkbox-indicator--checked]': 'checked()',
    '[class.ignt-checkbox-indicator--indeterminate]': 'indeterminate()',
    'aria-hidden': 'true',
    class: 'ignt-checkbox-indicator',
  },
  imports: [IgntIconComponent],
  selector: 'ignt-checkbox-indicator',
  standalone: true,
  styleUrl: './checkbox-indicator.component.scss',
  templateUrl: './checkbox-indicator.component.html',
})
export class IgntCheckboxIndicatorComponent {
  /**
   * Shows the checked square instead of the empty one.
   */
  readonly checked = input(false);

  /**
   * Shows the partial square, for a choice that covers several items when only some of them are chosen, such as a
   * select all row. Wins over `checked`.
   */
  readonly indeterminate = input(false);
}
