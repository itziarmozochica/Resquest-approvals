import { Directive } from '@angular/core';
import { NG_VALIDATORS, type AbstractControl, type ValidationErrors, type Validator } from '@angular/forms';

import { igntPhoneNumberErrors } from '../utils/input-phone.validators';

/**
 * Host directive of `ignt-input-phone` that gives reactive forms and `ngModel` its phone number rule. It lives apart
 * from the component because the component injects `NgControl`, and a form directive that injects `NG_VALIDATORS` from
 * the component itself would be a circular dependency.
 */
@Directive({
  providers: [{ multi: true, provide: NG_VALIDATORS, useExisting: IgntInputPhoneValidatorDirective }],
  standalone: true,
})
export class IgntInputPhoneValidatorDirective implements Validator {
  validate(control: AbstractControl): ValidationErrors | null {
    return igntPhoneNumberErrors(control);
  }
}
