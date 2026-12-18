import { ChangeDetectionStrategy, Component, input, output, viewChild } from '@angular/core';

import type { IgntTimePickerHourCycle, IgntTimePickerStep } from '../../../time-picker/models/time-picker.model';
import { IgntTimePickerComponent } from '../../../time-picker/time-picker.component';

/**
 * Floating surface `igntInputTime` opens under its field, holding the time picker. Internal to `igntInputTime`.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[id]': 'panelId()',
    class: 'ignt-input-time-panel',
  },
  imports: [IgntTimePickerComponent],
  selector: 'ignt-input-time-panel',
  standalone: true,
  styleUrl: './input-time-panel.component.scss',
  templateUrl: './input-time-panel.component.html',
})
export class IgntInputTimePanelComponent {
  /**
   * Id of the panel, referenced by `aria-controls` on the input.
   */
  readonly panelId = input.required<string>();

  /**
   * Clock of the hour column, the one the input draws.
   */
  readonly hourCycle = input<IgntTimePickerHourCycle>('h23');

  /**
   * Last time that can be picked, included.
   */
  readonly max = input<string | null>(null);

  /**
   * First time that can be picked, included.
   */
  readonly min = input<string | null>(null);

  /**
   * Minutes between two offered times.
   */
  readonly step = input<IgntTimePickerStep>(15);

  /**
   * Time the input holds, `'HH:mm'`, or `null` when it holds none.
   */
  readonly value = input<string | null>(null);

  /**
   * Emits the time each pick leaves, `'HH:mm'`.
   */
  readonly picked = output<string>();

  protected readonly timePicker = viewChild.required(IgntTimePickerComponent);

  /**
   * Moves focus to the picked hour, or else the first available one.
   */
  focus(): void {
    this.timePicker().focus();
  }

  protected onValueChange(value: string | null): void {
    if (value !== null) {
      this.picked.emit(value);
    }
  }
}
