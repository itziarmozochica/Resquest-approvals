import { ChangeDetectionStrategy, Component, signal, type WritableSignal } from '@angular/core';
import { form, FormField, type FieldTree } from '@angular/forms/signals';

import { IgntFormFieldComponent } from '../../form-field/form-field.component';
import { IgntDateRangeInputComponent } from '../date-range-input.component';
import { IgntDateRangeEndDirective } from '../directives/date-range-end.directive';
import { IgntDateRangeStartDirective } from '../directives/date-range-start.directive';

interface PeriodModel {
  end: string;
  start: string;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField, IgntDateRangeEndDirective, IgntDateRangeInputComponent, IgntDateRangeStartDirective, IgntFormFieldComponent],
  selector: 'ignt-date-range-input-signal-forms-host',
  templateUrl: './date-range-input-signal-forms-host.component.mock.html',
})
export class DateRangeInputSignalFormsHostComponent {
  readonly period: WritableSignal<PeriodModel> = signal({ end: '', start: '' });
  readonly periodForm: FieldTree<PeriodModel> = form(this.period);
}
