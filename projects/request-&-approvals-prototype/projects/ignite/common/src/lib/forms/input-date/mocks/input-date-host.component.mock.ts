import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

import { IgntFormFieldComponent } from '../../form-field/form-field.component';
import type { IgntFormFieldIcon } from '../../form-field/models/form-field.model';
import { IgntInputDirective } from '../../input/input.directive';
import { IgntInputDateDirective } from '../input-date.directive';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IgntFormFieldComponent, IgntInputDateDirective, IgntInputDirective, ReactiveFormsModule],
  selector: 'ignt-input-date-host',
  templateUrl: './input-date-host.component.mock.html',
})
export class InputDateHostComponent {
  readonly calendarIcon: IgntFormFieldIcon = { name: 'calendar', variant: 'light' };
  readonly control = new FormControl<string>('', { nonNullable: true });
  readonly isReadonly = input(false);
  readonly max = input<string | undefined>(undefined);
  readonly min = input<string | undefined>(undefined);
  readonly today = input<string | undefined>(undefined);
  readonly #pickedDays = signal<readonly string[]>([]);
  readonly pickedDays = this.#pickedDays.asReadonly();

  protected onPicked(day: string): void {
    this.#pickedDays.update((days: readonly string[]) => [...days, day]);
  }
}
