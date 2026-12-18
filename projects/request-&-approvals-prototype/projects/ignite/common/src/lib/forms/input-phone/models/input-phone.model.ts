import type { CountryCode } from 'libphonenumber-js';

/**
 * Error kind the phone input reports for a value that is not a valid phone number.
 */
export const IGNT_PHONE_NUMBER_ERROR_KIND = 'phone';

/**
 * Why a phone number is not valid, when its length or its calling code tells: `null` when it is valid or when nothing
 * more specific than "not a valid number" explains it.
 */
export type IgntPhoneNumberProblem = 'countryCode' | 'tooLong' | 'tooShort';

/**
 * One country the phone input offers.
 */
export interface IgntPhoneCountry {
  /**
   * Calling code without the plus sign, such as `34`.
   */
  callingCode: string;
  /**
   * ISO 3166-1 alpha-2 code, upper case.
   */
  country: CountryCode;
  /**
   * Flag built from the regional indicator symbols of the code.
   */
  flag: string;
  /**
   * Name of the country in the locale of the page.
   */
  name: string;
}

/**
 * What the phone input holds: the chosen country, the text the number input shows and the value the form receives.
 */
export interface IgntInputPhoneState {
  /**
   * Chosen country, or `null` when there is none.
   */
  country: CountryCode | null;
  /**
   * Text of the number input, formatted for the country.
   */
  nationalNumber: string;
  /**
   * Value the form receives: the number in E.164 when it is complete, the calling code and the typed digits while it is
   * not, and `''` when nothing is typed.
   */
  value: string;
}
