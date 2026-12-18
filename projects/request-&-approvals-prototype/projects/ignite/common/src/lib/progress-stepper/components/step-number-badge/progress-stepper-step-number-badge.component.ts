import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import type { IgntProgressStepperItemState } from '../../models/progress-stepper.model';

/**
 * Circular badge showing the current step's ordinal number, with a status treatment.
 *
 * Internal to `IgntProgressStepperComponent` — not part of the public API.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [],
  selector: 'ignt-progress-stepper-step-number-badge',
  standalone: true,
  styleUrl: './progress-stepper-step-number-badge.component.scss',
  templateUrl: './progress-stepper-step-number-badge.component.html',
})
export class IgntProgressStepperStepNumberBadgeComponent {
  /**
   * Visual status of the current step. The header passes only `active` or `error`.
   * - `active` — brand weak fill and brand border.
   * - `error` — same as active, plus a red exclamation accent.
   */
  readonly state = input.required<IgntProgressStepperItemState>();

  /**
   * 1-based ordinal displayed inside the badge. Always visible.
   */
  readonly stepNumber = input.required<number>();
}
