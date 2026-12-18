import { InjectionToken, type Signal } from '@angular/core';

/**
 * Literals the phone input renders on its own. Provide any subset through `IGNT_INPUT_PHONE_TRANSLATIONS`; the host
 * directive merges the layers over `INPUT_PHONE_DEFAULT_TRANSLATIONS`.
 */
export interface IgntInputPhoneTranslations {
  /**
   * Title of the group that lists every country.
   */
  allCountries: string;
  /**
   * Accessible name of the country button with no country chosen.
   */
  countryButtonEmpty: string;
  /**
   * Error text for a number with an unknown calling code.
   */
  errorCountryCode: string;
  /**
   * Error text for a number with more digits than any number of its country.
   */
  errorTooLong: string;
  /**
   * Error text for a number with fewer digits than any number of its country.
   */
  errorTooShort: string;
  /**
   * Row the country list shows when the search matches no country.
   */
  noResults: string;
  /**
   * Title of the group that lists the preferred countries.
   */
  preferredCountries: string;
  /**
   * Placeholder of the search box of the country list.
   */
  searchPlaceholder: string;
  /**
   * Accessible name of the country button, with the name and the calling code of the chosen country.
   */
  countryButton: (name: string, callingCode: string) => string;
  /**
   * Announced when typing or pasting a number changes the country.
   */
  countryChanged: (name: string, callingCode: string) => string;
}

/**
 * Default copy for the phone input. Used when no provider overrides it.
 */
export const INPUT_PHONE_DEFAULT_TRANSLATIONS: IgntInputPhoneTranslations = {
  allCountries: 'All countries',
  countryButtonEmpty: 'Choose a country code',
  errorCountryCode: 'Enter a valid country code',
  errorTooLong: 'This phone number is too long',
  errorTooShort: 'This phone number is too short',
  noResults: 'No countries found',
  preferredCountries: 'Suggested',
  searchPlaceholder: 'Search country or code',
  countryButton: (name: string, callingCode: string): string => `Country code: ${name}, +${callingCode}`,
  countryChanged: (name: string, callingCode: string): string => `Country changed to ${name}, +${callingCode}`,
};

/**
 * Injection token for phone input translations. Provide a `Signal<Partial<IgntInputPhoneTranslations>>` with
 * `multi: true`; when several layers exist the later ones win. Same contract as `IGNT_FORM_FIELD_TRANSLATIONS`.
 */
export const IGNT_INPUT_PHONE_TRANSLATIONS = new InjectionToken<Signal<Partial<IgntInputPhoneTranslations>>>(
  'IGNT_INPUT_PHONE_TRANSLATIONS',
);
