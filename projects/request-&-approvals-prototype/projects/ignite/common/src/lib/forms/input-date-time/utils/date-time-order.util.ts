import { FormArray, FormGroup, type AbstractControl, type ValidationErrors, type ValidatorFn } from '@angular/forms';

import { INPUT_DATE_TIME_DEFAULT_TRANSLATIONS } from '../models/input-date-time-translations';
import { igntIsDateTimeOrdered } from './date-time.util';

/**
 * Key of the error a start and end pair reports when the end comes before the start.
 */
export const igntDateTimeOrderError = 'igntDateTimeOrder';

/**
 * Group validator for a start and end pair of date and time fields: when the end comes before the start it reports
 * `igntDateTimeOrder` on the group and on the end control, so the end field shows the text. The end control loses the
 * error again once the pair is in order, and any other control of the group loses one it kept from an earlier end.
 *
 * @param startName Name of the start control in the group.
 * @param endName Name of the end control in the group.
 * @param message Text of the error, "Enter an end on or after the start" by default.
 */
export function igntDateTimeOrderValidator(
  startName: string,
  endName: string,
  message: string = INPUT_DATE_TIME_DEFAULT_TRANSLATIONS.errorDateTimeOrder,
): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const end: AbstractControl | null = group.get(endName);
    igntClearDateTimeOrderErrors(group, end);
    if (end === null) {
      return null;
    }
    const isOrdered: boolean = igntIsDateTimeOrdered(group.get(startName)?.value, end.value);
    const current: unknown = end.errors?.[igntDateTimeOrderError];
    if (isOrdered) {
      if (current !== undefined) {
        igntClearDateTimeOrderError(end);
      }
      return null;
    }
    if (current !== message) {
      end.setErrors({ ...end.errors, [igntDateTimeOrderError]: message });
    }
    return { [igntDateTimeOrderError]: message };
  };
}

/**
 * Takes `igntDateTimeOrder` off every control of a group but the one given, the end the group checks now.
 *
 * @param group The form group of the pair.
 * @param keep The control that keeps its error, or `null` to clear them all.
 */
export function igntClearDateTimeOrderErrors(group: AbstractControl, keep: AbstractControl | null = null): void {
  if (!(group instanceof FormGroup || group instanceof FormArray)) {
    return;
  }
  Object.values<AbstractControl>(group.controls)
    .filter((control: AbstractControl) => control !== keep && control.errors?.[igntDateTimeOrderError] !== undefined)
    .forEach(igntClearDateTimeOrderError);
}

/**
 * Takes `igntDateTimeOrder` off one control, a group or a field, and keeps its other errors.
 *
 * @param control The control that loses the error.
 */
export function igntClearDateTimeOrderError(control: AbstractControl): void {
  if (control.errors?.[igntDateTimeOrderError] === undefined) {
    return;
  }
  const otherErrors: [string, unknown][] = Object.entries(control.errors).filter(
    ([key]: [string, unknown]) => key !== igntDateTimeOrderError,
  );
  control.setErrors(otherErrors.length === 0 ? null : Object.fromEntries(otherErrors));
}
