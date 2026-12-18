import { Injectable } from '@angular/core';
import type { ValidationErrors, Validator } from '@angular/forms';

/**
 * Hands the errors of `ignt-input-date-time` to reactive forms and `ngModel` as a validator. The component cannot be
 * its own `NG_VALIDATORS` provider: the form directive would inject it while the component injects the form directive.
 * Internal to `ignt-input-date-time`.
 */
@Injectable()
export class IgntInputDateTimeValidator implements Validator {
  #errors: () => ValidationErrors | null = () => null;
  #onValidatorChange: () => void = () => undefined;

  /**
   * Sets where the errors come from.
   */
  connect(errors: () => ValidationErrors | null): void {
    this.#errors = errors;
  }

  /**
   * Asks the form to validate again, after the errors changed with no new value.
   */
  notifyChange(): void {
    this.#onValidatorChange();
  }

  registerOnValidatorChange(onValidatorChange: () => void): void {
    this.#onValidatorChange = onValidatorChange;
  }

  validate(): ValidationErrors | null {
    return this.#errors();
  }
}
