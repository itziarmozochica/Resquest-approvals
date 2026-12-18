import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';

import type { IgntDateRange, IgntDateRangePreset, IgntDateRangePresetKey, IgntRangeCalendarMonths } from '../models/range-calendar.model';
import { IgntRangeCalendarComponent } from '../range-calendar.component';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IgntRangeCalendarComponent],
  selector: 'ignt-range-calendar-host',
  templateUrl: './range-calendar-host.component.mock.html',
})
export class RangeCalendarHostComponent {
  readonly disabled = input(false);
  readonly max = input<string | null>(null);
  readonly maxLength = input<number | null>(null);
  readonly min = input<string | null>(null);
  readonly months = input<IgntRangeCalendarMonths>(2);
  readonly presets = input<readonly (IgntDateRangePreset | IgntDateRangePresetKey)[]>(IgntRangeCalendarComponent.defaultPresets);
  readonly today = input<string | null>(null);
  readonly start = signal<string | null>(null);
  readonly end = signal<string | null>(null);
  readonly picks = signal<readonly IgntDateRange[]>([]);

  onRangePicked(range: IgntDateRange): void {
    this.picks.update((picks: readonly IgntDateRange[]) => [...picks, range]);
  }
}
