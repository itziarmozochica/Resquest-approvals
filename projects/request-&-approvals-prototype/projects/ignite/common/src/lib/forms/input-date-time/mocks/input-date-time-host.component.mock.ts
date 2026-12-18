import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

import { IgntFormFieldComponent } from '../../form-field/form-field.component';
import type { IgntFormFieldIcon } from '../../form-field/models/form-field.model';
import { IgntInputDateTimeComponent } from '../input-date-time.component';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IgntInputDateTimeComponent, IgntFormFieldComponent, ReactiveFormsModule],
  selector: 'ignt-input-date-time-host',
  templateUrl: './input-date-time-host.component.mock.html',
})
export class InputDateTimeHostComponent {
  readonly calendarIcon: IgntFormFieldIcon = { name: 'calendar', variant: 'light' };
  readonly control = new FormControl<string>('', { nonNullable: true });
  readonly isReadonly = input(false);
  readonly max = input<string | undefined>(undefined);
  readonly min = input<string | undefined>(undefined);
  readonly today = input<string | undefined>(undefined);
}
