import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';

import { IgntCalendarComponent } from '../calendar.component';
import type { IgntDatePreset } from '../models/calendar.model';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IgntCalendarComponent],
  selector: 'ignt-calendar-host',
  templateUrl: './calendar-host.component.mock.html',
})
export class CalendarHostComponent {
  readonly disabled = input(false);
  readonly max = input<string | null>(null);
  readonly min = input<string | null>(null);
  readonly presets = input<readonly IgntDatePreset[] | null>(null);
  readonly showOutsideDays = input(true);
  readonly today = input<string | null>(null);
  readonly value = signal<string | null>(null);
  readonly picks = signal<readonly string[]>([]);

  onPicked(value: string): void {
    this.picks.update((picks: readonly string[]) => [...picks, value]);
  }
}
