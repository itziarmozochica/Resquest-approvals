import { ChangeDetectionStrategy, Component, signal } from '@angular/core';

import { IgntPillButtonComponent } from '../../../selection/pill-button/pill-button.component';
import { IgntRangeCalendarPresetsDirective } from '../directives/range-calendar-presets.directive';
import { IgntRangeCalendarComponent } from '../range-calendar.component';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IgntPillButtonComponent, IgntRangeCalendarComponent, IgntRangeCalendarPresetsDirective],
  selector: 'ignt-range-calendar-projected-host',
  templateUrl: './range-calendar-projected-host.component.mock.html',
})
export class RangeCalendarProjectedHostComponent {
  readonly start = signal<string | null>(null);
  readonly end = signal<string | null>(null);

  pickNext90Days(): void {
    this.start.set('2026-11-24');
    this.end.set('2027-02-21');
  }
}
