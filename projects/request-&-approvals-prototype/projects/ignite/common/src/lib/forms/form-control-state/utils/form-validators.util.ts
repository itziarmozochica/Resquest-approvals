import { Validators, type ValidatorFn } from '@angular/forms';

/**
 * The built-in required rules, read as plain functions so `hasValidator()` can look them up by reference.
 */
export const igntFormValidators: { readonly required: ValidatorFn; readonly requiredTrue: ValidatorFn } = Validators;
