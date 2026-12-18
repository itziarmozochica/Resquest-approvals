import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';

import { IgntFormFieldComponent } from '../../form-field/form-field.component';
import { IgntInputDirective } from '../../input/input.directive';
import type { IgntSelectOption, IgntSelectOptions } from '../../select/models/select.model';
import { IgntInputSearchDirective } from '../input-search.directive';
import type { IgntInputSearchStatus } from '../models/input-search.model';

export const citiesMock: IgntSelectOptions<string> = [
  { label: 'Barcelona', value: 'barcelona' },
  { label: 'Bilbao', value: 'bilbao' },
];

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IgntFormFieldComponent, IgntInputDirective, IgntInputSearchDirective],
  selector: 'ignt-input-search-host',
  templateUrl: './input-search-host.component.mock.html',
})
export class InputSearchHostComponent {
  readonly isCreatable = input(false);
  readonly isDisabled = input(false);
  readonly isReadonly = input(false);
  readonly isServerSide = input(false);
  readonly newValues = input<readonly string[]>([]);
  readonly options = input<IgntSelectOptions<string>>(citiesMock);
  readonly selectedValue = input<string | null>(null);
  readonly status = input<IgntInputSearchStatus | null>(null);
  readonly statusMessage = input('');
  readonly ancestorKeys = signal<readonly string[]>([]);
  readonly createdTexts = signal<readonly string[]>([]);
  readonly pickedValues = signal<readonly string[]>([]);
  readonly scrolledToEndCount = signal(0);
  readonly searches = signal<readonly string[]>([]);
  readonly texts = signal<readonly string[]>([]);

  protected onPicked(option: IgntSelectOption<string>): void {
    this.pickedValues.set([...this.pickedValues(), option.value]);
  }
}
