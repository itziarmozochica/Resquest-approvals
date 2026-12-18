import { InjectionToken, type Signal } from '@angular/core';

/**
 * Literals the form field renders on its own. Provide any subset through `IGNT_FORM_FIELD_TRANSLATIONS`; the host
 * directive merges the layers over `FORM_FIELD_DEFAULT_TRANSLATIONS`.
 */
export interface IgntFormFieldTranslations {
  /**
   * Error text for an `email` error with no text of its own.
   */
  errorEmail: string;
  /**
   * Error text when nothing more specific explains the error, such as a custom rule with no text of its own.
   */
  errorInvalid: string;
  /**
   * Error text for a `pattern` error with no text of its own.
   */
  errorPattern: string;
  /**
   * Error text for a `phone` error with no text of its own, the error of a number that is not a valid phone number.
   */
  errorPhone: string;
  /**
   * Error text for a `required` error with no text of its own.
   */
  errorRequired: string;
  /**
   * Accessible name of the info button next to the label.
   */
  infoButtonLabel: string;
  /**
   * Announced once the user stops typing, while the value fits the character limit.
   */
  counterCharactersRemaining: (remaining: number) => string;
  /**
   * Announced once the user stops typing, while the value is over the character limit.
   */
  counterCharactersTooMany: (excess: number) => string;
  /**
   * Describes the character limit to assistive technology before the user types.
   */
  counterLimit: (limit: number) => string;
  /**
   * Error text while the value is over the character limit and the control reports no other error.
   */
  errorCharacterLimit: (limit: number) => string;
  /**
   * Error text for a `max` error with no text of its own.
   */
  errorMax: (max: number) => string;
  /**
   * Error text for a `maxlength` error with no text of its own.
   */
  errorMaxLength: (maxLength: number) => string;
  /**
   * Error text for a `min` error with no text of its own.
   */
  errorMin: (min: number) => string;
  /**
   * Error text for a `minlength` error with no text of its own.
   */
  errorMinLength: (minLength: number) => string;
}

/**
 * Default copy for the form field. Used when no provider overrides it.
 */
export const FORM_FIELD_DEFAULT_TRANSLATIONS: IgntFormFieldTranslations = {
  errorEmail: 'Enter a valid email address',
  errorInvalid: 'Enter a valid value',
  errorPattern: 'Enter a value in the right format',
  errorPhone: 'Enter a valid phone number',
  errorRequired: 'This field is required',
  infoButtonLabel: 'More information',
  counterCharactersRemaining: (remaining: number): string => `${remaining} characters remaining`,
  counterCharactersTooMany: (excess: number): string => `${excess} characters too many`,
  counterLimit: (limit: number): string => `Up to ${limit} characters`,
  errorCharacterLimit: (limit: number): string => `Use ${limit} characters or fewer`,
  errorMax: (max: number): string => `Enter ${max} or less`,
  errorMaxLength: (maxLength: number): string => `Use ${maxLength} characters or fewer`,
  errorMin: (min: number): string => `Enter ${min} or more`,
  errorMinLength: (minLength: number): string => `Use at least ${minLength} characters`,
};

/**
 * Injection token for form field translations. Provide a `Signal<Partial<IgntFormFieldTranslations>>` with
 * `multi: true`; when several layers exist the later ones win. Same contract as `IGNT_SPINNER_TRANSLATIONS`.
 */
export const IGNT_FORM_FIELD_TRANSLATIONS = new InjectionToken<Signal<Partial<IgntFormFieldTranslations>>>('IGNT_FORM_FIELD_TRANSLATIONS');
