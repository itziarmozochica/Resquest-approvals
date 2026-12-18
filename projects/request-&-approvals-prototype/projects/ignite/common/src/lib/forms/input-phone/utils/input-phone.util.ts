import {
  AsYouType,
  getCountries,
  getCountryCallingCode,
  getExampleNumber,
  isSupportedCountry,
  isValidPhoneNumber,
  parsePhoneNumberFromString,
  validatePhoneNumberLength,
  type CountryCode,
  type PhoneNumber,
  type ValidatePhoneNumberLengthResult,
} from 'libphonenumber-js';
import metadata from 'libphonenumber-js/metadata.min.json';
import examples from 'libphonenumber-js/mobile/examples';

import type { IgntSelectOption, IgntSelectOptionGroup } from '../../select/models/select.model';
import type { IgntInputPhoneState, IgntPhoneCountry, IgntPhoneNumberProblem } from '../models/input-phone.model';

const INTERNATIONAL_PREFIX = '+';
const INTERNATIONAL_DIALING_PREFIX = '00';
const MAX_CALLING_CODE_LENGTH = 3;
const NON_DIGITS = /\D/gu;
const LEADING_NOISE = /^[^+\d]+/u;
const DIGIT = /\d/u;
const REGIONAL_INDICATOR_A = 0x1f1e6;
const LATIN_A = 'A'.charCodeAt(0);
const PROBLEMS: Readonly<Partial<Record<ValidatePhoneNumberLengthResult, IgntPhoneNumberProblem>>> = {
  INVALID_COUNTRY: 'countryCode',
  TOO_LONG: 'tooLong',
  TOO_SHORT: 'tooShort',
};
const COUNTRY_ALIASES: Readonly<Record<string, string | undefined>> = { UK: 'GB' };
const COUNTRIES_BY_CALLING_CODE: Readonly<Record<string, readonly string[] | undefined>> = metadata.country_calling_codes;

/**
 * The supported country for an ISO 3166-1 alpha-2 code in any case, with `UK` read as `GB`, or `null`.
 */
export function igntPhoneCountryCode(iso: string | null | undefined): CountryCode | null {
  const upperIso: string = (iso ?? '').toUpperCase();
  const code: string = COUNTRY_ALIASES[upperIso] ?? upperIso;
  return isSupportedCountry(code) ? code : null;
}

/**
 * The flag of a country, built from the regional indicator symbols of its code.
 */
export function igntPhoneFlag(country: CountryCode): string {
  return String.fromCodePoint(
    REGIONAL_INDICATOR_A + country.charCodeAt(0) - LATIN_A,
    REGIONAL_INDICATOR_A + country.charCodeAt(1) - LATIN_A,
  );
}

/**
 * Every country with a calling code, named in `locale` and sorted by that name. A country the browser cannot name
 * keeps its code as its name.
 */
export function igntPhoneCountries(locale: string): readonly IgntPhoneCountry[] {
  const names = new Intl.DisplayNames([locale, 'en'], { fallback: 'code', type: 'region' });
  const collator = new Intl.Collator(locale, { sensitivity: 'base' });
  return getCountries()
    .map(
      (country: CountryCode): IgntPhoneCountry => ({
        callingCode: getCountryCallingCode(country),
        country,
        flag: igntPhoneFlag(country),
        name: names.of(country) ?? country,
      }),
    )
    .sort((first: IgntPhoneCountry, second: IgntPhoneCountry) => collator.compare(first.name, second.name));
}

/**
 * The groups of the country list: the preferred countries in the given order, then every country. With no preferred
 * country, one group with every country.
 */
export function igntPhoneCountryGroups(
  countries: readonly IgntPhoneCountry[],
  preferredCountries: readonly string[],
  labels: { all: string; preferred: string },
): readonly IgntSelectOptionGroup<CountryCode>[] {
  const byCode = new Map<CountryCode, IgntPhoneCountry>(countries.map((country: IgntPhoneCountry) => [country.country, country]));
  const preferred: readonly IgntPhoneCountry[] = [
    ...new Set(preferredCountries.map(igntPhoneCountryCode).filter((code: CountryCode | null): code is CountryCode => code !== null)),
  ].flatMap((code: CountryCode): IgntPhoneCountry[] => {
    const country: IgntPhoneCountry | undefined = byCode.get(code);
    return country === undefined ? [] : [country];
  });
  const all: IgntSelectOptionGroup<CountryCode> = { label: labels.all, options: countries.map(toOption) };
  return preferred.length === 0 ? [all] : [{ label: labels.preferred, options: preferred.map(toOption) }, all];
}

/**
 * The national format of the country with every digit as `0`, such as `000 00 00 00` for Spain, for the placeholder,
 * or `''` with no country.
 */
export function igntPhoneExample(country: CountryCode | null): string {
  if (country === null) {
    return '';
  }
  const example: PhoneNumber | undefined = getExampleNumber(country, examples);
  return example === undefined ? '' : toNationalDisplay(example).replace(/\d/gu, '0');
}

/**
 * Whether a non-empty value is a valid phone number. An empty value is left to the required rule.
 */
export function igntIsPhoneNumberValid(value: unknown): boolean {
  return typeof value !== 'string' || value === '' || isValidPhoneNumber(value);
}

/**
 * Why a non-empty value is not a valid phone number, or `null` when it is valid or nothing more specific explains it.
 */
export function igntPhoneNumberProblem(value: unknown): IgntPhoneNumberProblem | null {
  if (igntIsPhoneNumberValid(value) || typeof value !== 'string') {
    return null;
  }
  const result: ValidatePhoneNumberLengthResult | undefined = validatePhoneNumberLength(value);
  return result === undefined ? null : (PROBLEMS[result] ?? null);
}

/**
 * The state of an empty input with `country` chosen.
 */
export function igntEmptyPhoneState(country: CountryCode | null): IgntInputPhoneState {
  return { country, nationalNumber: '', value: '' };
}

/**
 * The state a value written by the form gives. The number's own country wins; a shared calling code takes its main
 * country; a value that is not a number is shown as it is, with `fallbackCountry`.
 */
export function igntPhoneStateFromValue(value: string | null | undefined, fallbackCountry: CountryCode | null): IgntInputPhoneState {
  if (value === null || value === undefined || value === '') {
    return igntEmptyPhoneState(fallbackCountry);
  }
  const phoneNumber: PhoneNumber | undefined = parsePhoneNumberFromString(value);
  if (phoneNumber === undefined) {
    return { country: fallbackCountry, nationalNumber: value, value };
  }
  return {
    country: phoneNumber.country ?? toMainCountry(phoneNumber.countryCallingCode) ?? fallbackCountry,
    nationalNumber: toNationalDisplay(phoneNumber),
    value,
  };
}

/**
 * The state the text of the number input gives. A leading `+` or `00` starts an international number and switches the
 * country to the number's; a calling code shared by several countries keeps `country` when it has that code.
 */
export function igntReadPhoneInput(text: string, country: CountryCode | null): IgntInputPhoneState {
  const digits: string = text.replace(NON_DIGITS, '');
  const trimmedText: string = text.trim().replace(LEADING_NOISE, '');
  if (digits === '') {
    return { ...igntEmptyPhoneState(country), nationalNumber: trimmedText === INTERNATIONAL_PREFIX ? trimmedText : '' };
  }
  if (trimmedText.startsWith(INTERNATIONAL_PREFIX)) {
    return readInternationalNumber(digits, country, trimmedText);
  }
  if (trimmedText.startsWith(INTERNATIONAL_DIALING_PREFIX)) {
    return readInternationalNumber(digits.slice(INTERNATIONAL_DIALING_PREFIX.length), country, trimmedText);
  }
  return readNationalNumber(digits, country);
}

/**
 * The state after choosing another country: the typed digits stay and the value takes the new calling code.
 */
export function igntChangePhoneCountry(state: IgntInputPhoneState, country: CountryCode): IgntInputPhoneState {
  if (state.value === '') {
    return igntEmptyPhoneState(country);
  }
  return readNationalNumber(state.nationalNumber.replace(NON_DIGITS, ''), country);
}

/**
 * The caret position in `text` right after its `digitCount`-th digit, so the caret stays on the same digit when the
 * number is formatted again.
 */
export function igntPhoneCaretAfterDigits(text: string, digitCount: number): number {
  if (digitCount <= 0) {
    return 0;
  }
  let seen = 0;
  for (let index = 0; index < text.length; index += 1) {
    if (DIGIT.test(text[index])) {
      seen += 1;
      if (seen === digitCount) {
        return index + 1;
      }
    }
  }
  return text.length;
}

/**
 * The number of digits in `text` before `position`.
 */
export function igntPhoneDigitsBefore(text: string, position: number): number {
  return text.slice(0, position).replace(NON_DIGITS, '').length;
}

function toOption(country: IgntPhoneCountry): IgntSelectOption<CountryCode> {
  const aliases: readonly string[] = Object.keys(COUNTRY_ALIASES).filter((alias: string) => COUNTRY_ALIASES[alias] === country.country);
  return {
    description: `${INTERNATIONAL_PREFIX}${country.callingCode}`,
    keywords: [country.country, ...aliases, country.callingCode, `${INTERNATIONAL_DIALING_PREFIX}${country.callingCode}`],
    label: country.name,
    value: country.country,
  };
}

function readNationalNumber(digits: string, country: CountryCode | null): IgntInputPhoneState {
  if (digits === '') {
    return igntEmptyPhoneState(country);
  }
  if (country === null) {
    return { country, nationalNumber: digits, value: `${INTERNATIONAL_PREFIX}${digits}` };
  }
  const asYouType = new AsYouType(country);
  const typedNationalNumber: string = asYouType.input(digits);
  const phoneNumber: PhoneNumber | undefined = asYouType.getNumber();
  return {
    country,
    nationalNumber: phoneNumber?.isPossible() === true ? toNationalDisplay(phoneNumber) : typedNationalNumber,
    value: phoneNumber?.number ?? `${INTERNATIONAL_PREFIX}${getCountryCallingCode(country)}${digits}`,
  };
}

function readInternationalNumber(digits: string, current: CountryCode | null, typedText: string): IgntInputPhoneState {
  const asYouType = new AsYouType();
  asYouType.input(`${INTERNATIONAL_PREFIX}${digits}`);
  const callingCode: string | undefined = asYouType.getCallingCode();
  if (callingCode === undefined && digits.length > MAX_CALLING_CODE_LENGTH) {
    return { country: current, nationalNumber: typedText, value: `${INTERNATIONAL_PREFIX}${digits}` };
  }
  const country: CountryCode | null = resolveCountry(asYouType.getCountry(), callingCode, current);
  const state: IgntInputPhoneState = readNationalNumber(callingCode === undefined ? '' : asYouType.getNationalNumber(), country);
  return state.value === '' ? { ...state, nationalNumber: typedText } : state;
}

function resolveCountry(
  detected: CountryCode | undefined,
  callingCode: string | undefined,
  current: CountryCode | null,
): CountryCode | null {
  if (detected !== undefined) {
    return detected;
  }
  if (callingCode === undefined || (current !== null && getCountryCallingCode(current) === callingCode)) {
    return current;
  }
  return toMainCountry(callingCode) ?? current;
}

function toMainCountry(callingCode: string): CountryCode | null {
  return igntPhoneCountryCode(COUNTRIES_BY_CALLING_CODE[callingCode]?.[0]);
}

function toNationalDisplay(phoneNumber: PhoneNumber): string {
  return phoneNumber.formatInternational().replace(`${INTERNATIONAL_PREFIX}${phoneNumber.countryCallingCode}`, '').trim();
}
