import { InjectionToken } from '@angular/core';

/**
 * Control state the error rule decides on.
 */
export interface IgntErrorStateContext {
  isDirty: boolean;
  isInvalid: boolean;
  isPending: boolean;
  isSubmitted: boolean;
  isTouched: boolean;
}

/**
 * Rule that decides when `ignt-form-field` shows the error of its control.
 */
export interface IgntErrorStateMatcher {
  readonly isErrorState: (context: IgntErrorStateContext) => boolean;
}

/**
 * Error rule of every `ignt-form-field` below the provider. The default shows an error once the control is invalid and
 * touched, or invalid and its form submitted; Signal Forms never reports a submit, so there it is invalid and touched.
 * Provide another `IgntErrorStateMatcher` in an application, a route or a component to change it.
 */
export const IGNT_ERROR_STATE_MATCHER = new InjectionToken<IgntErrorStateMatcher>('IGNT_ERROR_STATE_MATCHER', {
  providedIn: 'root',
  factory: (): IgntErrorStateMatcher => ({
    isErrorState: ({ isInvalid, isSubmitted, isTouched }: IgntErrorStateContext): boolean => isInvalid && (isTouched || isSubmitted),
  }),
});
