import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { IgntFormFieldComponent } from '../../form-field/form-field.component';
import { IgntDateRangeInputComponent } from '../date-range-input.component';
import { IgntDateRangeEndDirective } from '../directives/date-range-end.directive';
import { IgntDateRangeStartDirective } from '../directives/date-range-start.directive';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, IgntDateRangeEndDirective, IgntDateRangeInputComponent, IgntDateRangeStartDirective, IgntFormFieldComponent],
  selector: 'ignt-date-range-input-ng-model-host',
  templateUrl: './date-range-input-ng-model-host.component.mock.html',
})
export class DateRangeInputNgModelHostComponent {
  readonly end = signal('');
  readonly start = signal('');
}
