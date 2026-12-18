import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';

import { IgntFormFieldComponent } from '../../form-field/form-field.component';
import type { IgntFormFieldIcon, IgntFormFieldLabelPosition } from '../../form-field/models/form-field.model';
import type { IgntDateRangePreset, IgntDateRangePresetKey } from '../../range-calendar/models/range-calendar.model';
import { IgntDateRangeInputComponent } from '../date-range-input.component';
import { IgntDateRangeEndDirective } from '../directives/date-range-end.directive';
import { IgntDateRangeStartDirective } from '../directives/date-range-start.directive';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IgntDateRangeEndDirective,
    IgntDateRangeInputComponent,
    IgntDateRangeStartDirective,
    IgntFormFieldComponent,
    ReactiveFormsModule,
  ],
  selector: 'ignt-date-range-input-host',
  templateUrl: './date-range-input-host.component.mock.html',
})
export class DateRangeInputHostComponent {
  readonly calendarIcon: IgntFormFieldIcon = { name: 'calendar', variant: 'light' };
  readonly period = new FormGroup({
    end: new FormControl<string>('', { nonNullable: true }),
    start: new FormControl<string>('', { nonNullable: true }),
  });
  readonly isReadonly = input(false);
  readonly labelPosition = input<IgntFormFieldLabelPosition>('outside');
  readonly max = input<string | null>(null);
  readonly maxLength = input<number | null>(null);
  readonly min = input<string | null>(null);
  readonly presets = input<readonly (IgntDateRangePreset | IgntDateRangePresetKey)[]>(['today', 'thisWeek', 'thisWeekend']);
}
