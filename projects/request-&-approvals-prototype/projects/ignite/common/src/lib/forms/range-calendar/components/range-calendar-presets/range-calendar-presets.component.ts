import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { IgntPillButtonComponent } from '../../../../selection/pill-button/pill-button.component';
import type { IgntRangeCalendarPresetOption } from '../../models/range-calendar.model';

/**
 * The presets of the range calendar as pill buttons, the one equal to the range drawn pressed. It only draws and
 * reports clicks; the range calendar owns the presets and the range. Internal part of the range calendar, not
 * exported.
 *
 * ### When to use
 * - Only inside `ignt-range-calendar`
 *
 * ### When NOT to use
 * - On its own: use [Range Calendar](?path=/docs/components-range-calendar--docs) instead
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'ignt-range-calendar-presets' },
  imports: [IgntPillButtonComponent],
  selector: 'ignt-range-calendar-presets',
  standalone: true,
  styleUrl: './range-calendar-presets.component.scss',
  templateUrl: './range-calendar-presets.component.html',
})
export class IgntRangeCalendarPresetsComponent {
  /**
   * The presets to draw, in order.
   */
  readonly options = input.required<readonly IgntRangeCalendarPresetOption[]>();

  /**
   * Emitted when an enabled preset is clicked, pressed or not. The payload is the preset.
   */
  readonly picked = output<IgntRangeCalendarPresetOption>();

  protected pick(option: IgntRangeCalendarPresetOption): void {
    this.picked.emit(option);
  }
}
