import type { ValidationErrors } from '@angular/forms';

import type { IgntNumberNotation, IgntTypedNumberRules } from '../models/input-number.model';

/**
 * Most digits a JavaScript number keeps exactly. A keystroke that would type more is refused.
 */
export const igntMaxNumberDigits = 15;

const asciiMinus = '-';
const groupSize = 3;
const minusSigns: readonly string[] = [asciiMinus, '\u2212'];
const typedDecimalMarks: readonly string[] = ['.', ','];
const digitPattern = /[0-9]/u;
const pastedMarkPattern = /[.,]/gu;
const pastedNoisePattern = /[^0-9.,]/gu;
const leadingMinusPattern = /^[^0-9]*[-\u2212]/u;
const notationSample = -1234567890.5;

/**
 * The notation `locale` writes numbers with, always with Latin digits. The group sizes come from how the locale groups
 * a ten-digit number, so `en-IN` gets its lakh grouping (`1,23,45,67,890`).
 */
export function igntNumberNotation(locale: string): IgntNumberNotation {
  const parts: Intl.NumberFormatPart[] = new Intl.NumberFormat(locale, { numberingSystem: 'latn', useGrouping: true }).formatToParts(
    notationSample,
  );
  const integerSizes: number[] = parts
    .filter((part: Intl.NumberFormatPart) => part.type === 'integer')
    .map((part: Intl.NumberFormatPart) => part.value.length);
  const isGrouped: boolean = integerSizes.length > 2;
  return {
    decimal: parts.find((part: Intl.NumberFormatPart) => part.type === 'decimal')?.value ?? '.',
    group: parts.find((part: Intl.NumberFormatPart) => part.type === 'group')?.value ?? ',',
    groupSize: isGrouped ? integerSizes[integerSizes.length - 1] : groupSize,
    minus: parts.find((part: Intl.NumberFormatPart) => part.type === 'minusSign')?.value ?? asciiMinus,
    secondaryGroupSize: isGrouped ? integerSizes[integerSizes.length - 2] : groupSize,
  };
}

/**
 * `value` rounded to `decimals`, halves away from zero. Works on the decimal text of the number, so `10.005` rounds to
 * `10.01` although its binary value is slightly under it.
 */
export function igntRoundNumber(value: number, decimals: number): number {
  const magnitude: number = Math.abs(value);
  const decimalRounded = Number(`${Math.round(Number(`${magnitude}e${decimals}`))}e-${decimals}`);
  const rounded: number = Number.isNaN(decimalRounded) ? Math.round(magnitude * 10 ** decimals) / 10 ** decimals : decimalRounded;
  return value < 0 && rounded !== 0 ? -rounded : rounded;
}

/**
 * `value` as an unfocused input number shows it: rounded and grouped with the locale's notation, such as `1.250,50` in
 * `es-ES`. Groups four-digit numbers too, which `Intl` leaves ungrouped in some locales, as Angular's number and
 * currency pipes and the design do.
 */
export function igntFormatNumber(value: number, decimals: number, notation: IgntNumberNotation): string {
  const rounded: number = igntRoundNumber(value, decimals);
  const [whole, fraction]: string[] = Math.abs(rounded).toFixed(decimals).split('.');
  const groupedWhole: string = groupDigits(whole, notation);
  const text: string = decimals === 0 ? groupedWhole : `${groupedWhole}${notation.decimal}${fraction}`;
  return rounded < 0 ? `${notation.minus}${text}` : text;
}

/**
 * `value` as a focused input number shows it for editing: rounded, with the locale's decimal mark and no grouping,
 * such as `1250,50` in `es-ES`.
 */
export function igntFormatEditableNumber(value: number, decimals: number, notation: IgntNumberNotation): string {
  const rounded: number = igntRoundNumber(value, decimals);
  const text: string = Math.abs(rounded).toFixed(decimals).replace('.', notation.decimal);
  return rounded < 0 ? `${asciiMinus}${text}` : text;
}

/**
 * The text of a focused input number after a keystroke, cleaned: letters dropped, `,` and `.` written as the locale's
 * decimal mark, a minus kept only at the start and only when allowed. `null` when the keystroke cannot make a number
 * (a second decimal mark, a decimal beyond `decimals`, more than `igntMaxNumberDigits` digits), so the input keeps
 * its previous text.
 */
export function igntSanitizeTypedNumber(text: string, rules: IgntTypedNumberRules): string | null {
  let sanitized = '';
  let digitCount = 0;
  let fractionDigitCount = 0;
  let hasDecimalMark = false;
  for (const character of text) {
    if (digitPattern.test(character)) {
      sanitized += character;
      digitCount += 1;
      fractionDigitCount += hasDecimalMark ? 1 : 0;
    } else if (minusSigns.includes(character)) {
      sanitized += sanitized === '' && rules.isNegativeAllowed ? asciiMinus : '';
    } else if (rules.decimals > 0 && isTypedDecimalMark(character, rules.notation)) {
      if (hasDecimalMark) {
        return null;
      }
      hasDecimalMark = true;
      sanitized += rules.notation.decimal;
    }
  }
  return fractionDigitCount > rules.decimals || digitCount > igntMaxNumberDigits ? null : sanitized;
}

/**
 * The number the text of a focused input number holds, or `null` when it holds none yet (empty, a lone minus or a
 * lone decimal mark).
 */
export function igntParseEditableNumber(text: string, notation: IgntNumberNotation): number | null {
  if (!digitPattern.test(text)) {
    return null;
  }
  const value = Number(text.replace('\u2212', asciiMinus).replace(notation.decimal, '.'));
  return Number.isNaN(value) ? null : value;
}

/**
 * The number in pasted text, read with the locale's rules: with both `,` and `.`, the last one is the decimal mark;
 * with one of them once, it is grouping when it is the locale's group separator followed by exactly three digits, and
 * the decimal mark otherwise; with one of them several times, it is grouping when every group has three digits.
 * Anything else (spaces, apostrophes, symbols, letters) is dropped. `null` when the text holds no readable number.
 */
export function igntParsePastedNumber(text: string, notation: IgntNumberNotation): number | null {
  const kept: string = text.replace(pastedNoisePattern, '');
  if (!digitPattern.test(kept)) {
    return null;
  }
  const decimalIndex: number | null = pastedDecimalMarkIndex(kept, notation.group);
  if (decimalIndex === null) {
    return null;
  }
  const whole: string = (decimalIndex < 0 ? kept : kept.slice(0, decimalIndex)).replace(pastedMarkPattern, '');
  const fraction: string = decimalIndex < 0 ? '' : kept.slice(decimalIndex + 1).replace(pastedMarkPattern, '');
  const magnitude = Number(`${whole === '' ? '0' : whole}.${fraction === '' ? '0' : fraction}`);
  return leadingMinusPattern.test(text) && magnitude !== 0 ? -magnitude : magnitude;
}

/**
 * Where the caret goes in `to` so it stays after the same digit it followed in `from`, when the formatted text is
 * swapped for the editable one or back. Group notation do not count; digits, the decimal mark and a minus do.
 */
export function igntMapCaret(from: string, position: number, to: string, notation: IgntNumberNotation): number {
  const target: number = countCaretCharacters(from.slice(0, position), notation);
  let count = 0;
  for (let index = 0; index < to.length; index += 1) {
    if (count === target) {
      return index;
    }
    count += isCaretCharacter(to[index], notation) ? 1 : 0;
  }
  return to.length;
}

/**
 * The form errors of a value outside `min` or `max`, keyed and shaped as Angular's own `min` and `max` validators so the
 * form field shows them with their limit. `null` for an empty value or one inside the limits.
 */
export function igntNumberRangeErrors(value: unknown, min: number | undefined, max: number | undefined): ValidationErrors | null {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return null;
  }
  if (min !== undefined && value < min) {
    return { min: { actual: value, min } };
  }
  if (max !== undefined && value > max) {
    return { max: { actual: value, max } };
  }
  return null;
}

function groupDigits(whole: string, notation: IgntNumberNotation): string {
  if (whole.length <= notation.groupSize) {
    return whole;
  }
  const head: string = whole.slice(0, -notation.groupSize);
  const headGroups: string[] = [];
  for (let end = head.length; end > 0; end -= notation.secondaryGroupSize) {
    headGroups.unshift(head.slice(Math.max(0, end - notation.secondaryGroupSize), end));
  }
  return [...headGroups, whole.slice(-notation.groupSize)].join(notation.group);
}

function isTypedDecimalMark(character: string, notation: IgntNumberNotation): boolean {
  return typedDecimalMarks.includes(character) || character === notation.decimal;
}

function isCaretCharacter(character: string, notation: IgntNumberNotation): boolean {
  return digitPattern.test(character) || character === notation.decimal || minusSigns.includes(character);
}

function countCaretCharacters(text: string, notation: IgntNumberNotation): number {
  let count = 0;
  for (const character of text) {
    count += isCaretCharacter(character, notation) ? 1 : 0;
  }
  return count;
}

/**
 * Index of the decimal mark in pasted text that holds only digits, `,` and `.`: `-1` when it has none, `null` when
 * its marks cannot be read as a number.
 */
function pastedDecimalMarkIndex(text: string, group: string): number | null {
  const lastIndex: number = Math.max(text.lastIndexOf('.'), text.lastIndexOf(','));
  if (lastIndex < 0) {
    return -1;
  }
  if (text.includes('.') && text.includes(',')) {
    return lastIndex;
  }
  const mark: string = text[lastIndex];
  const [first, ...rest]: string[] = text.split(mark);
  const isEveryGroupComplete: boolean = first !== '' && rest.every((digits: string) => digits.length === groupSize);
  if (rest.length > 1) {
    return isEveryGroupComplete ? -1 : null;
  }
  return mark === group && isEveryGroupComplete ? -1 : lastIndex;
}
