import { computed, DestroyRef, Directive, effect, inject, input, untracked, type Signal } from '@angular/core';
import { NG_VALIDATORS, type AbstractControl, type ValidationErrors, type Validator, type ValidatorFn } from '@angular/forms';

import { IgntInputDateTimeTranslationsDirective } from '../input-date-time-translations.directive';
import { igntClearDateTimeOrderError, igntClearDateTimeOrderErrors, igntDateTimeOrderValidator } from '../utils/date-time-order.util';

/**
 * Checks that the end of a start and end pair of [Input Date Time](?path=/docs/components-input-date-time--docs)
 * fields comes on or after the start, and shows "Enter an end on or after the start" on the end field. Write it on the
 * element that holds the form group, with the names of the start and the end controls.
 *
 * ### When to use
 * - A period with times, built as two date and time fields in a reactive form group or an `ngModelGroup`
 *
 * ### When NOT to use
 * - A form group built in code: add `igntDateTimeOrderValidator('starts', 'ends')` to its validators instead
 * - Signal Forms: add a `validate()` rule with `igntIsDateTimeOrdered` instead
 *
 * Do not give the end field the start as its `inputDateTimeMin`: its own minimum error would show instead of this one.
 */
@Directive({
  hostDirectives: [IgntInputDateTimeTranslationsDirective],
  providers: [{ multi: true, provide: NG_VALIDATORS, useExisting: IgntDateTimeOrderDirective }],
  selector: '[igntDateTimeOrder]',
  standalone: true,
})
export class IgntDateTimeOrderDirective implements Validator {
  static readonly nameSeparator = /\s+/u;

  readonly #translations = inject(IgntInputDateTimeTranslationsDirective).translations;
  #group: AbstractControl | null = null;
  #hasValidatedNames = false;
  #onValidatorChange: () => void = () => undefined;

  /**
   * Names of the start and the end controls of the group, separated by a space: `'starts ends'`.
   */
  readonly igntDateTimeOrder = input.required<string>();

  readonly #validator: Signal<ValidatorFn> = computed(() => {
    const [start = '', end = '']: string[] = this.igntDateTimeOrder().trim().split(IgntDateTimeOrderDirective.nameSeparator);
    return igntDateTimeOrderValidator(start, end, this.#translations().errorDateTimeOrder);
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      if (this.#group !== null) {
        igntClearDateTimeOrderErrors(this.#group);
        igntClearDateTimeOrderError(this.#group);
      }
    });
    effect(() => {
      this.#validator();
      if (!this.#hasValidatedNames) {
        this.#hasValidatedNames = true;
        return;
      }
      untracked(() => {
        this.#onValidatorChange();
      });
    });
  }

  registerOnValidatorChange(onValidatorChange: () => void): void {
    this.#onValidatorChange = onValidatorChange;
  }

  validate(control: AbstractControl): ValidationErrors | null {
    this.#group = control;
    return this.#validator()(control);
  }
}
