import type { AbstractControl, ValidationErrors } from '@angular/forms';
import { validate, type PathKind, type SchemaPath, type SchemaPathRules } from '@angular/forms/signals';

import { IGNT_PHONE_NUMBER_ERROR_KIND } from '../models/input-phone.model';
import { igntIsPhoneNumberValid } from './input-phone.util';

/**
 * Signal Forms rule for a field bound to `ignt-input-phone`: a non-empty value that is not a valid phone number fails
 * with the `phone` kind, which the form field shows with its phone error text. Reactive forms and `ngModel` need no
 * rule, the phone input validates itself there.
 *
 * ```ts
 * readonly contactForm = form(this.contact, path => {
 *   igntPhoneNumber(path.phone);
 * });
 * ```
 */
export function igntPhoneNumber<TPathKind extends PathKind = PathKind.Root>(
  path: SchemaPath<string, SchemaPathRules.Supported, TPathKind>,
): void {
  validate(path, ({ value }) => (igntIsPhoneNumberValid(value()) ? undefined : { kind: IGNT_PHONE_NUMBER_ERROR_KIND }));
}

/**
 * The reactive validation of the phone input, `{ phone: true }` for a non-empty value that is not a valid number.
 */
export function igntPhoneNumberErrors(control: AbstractControl): ValidationErrors | null {
  return igntIsPhoneNumberValid(control.value) ? null : { [IGNT_PHONE_NUMBER_ERROR_KIND]: true };
}
