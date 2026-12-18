import type { ValidationErrors } from '@angular/forms';

import type { IgntDateLimits, IgntPlainDate } from '../../calendar/models/calendar.model';
import { igntCompareDates, igntIsWithinLimits, igntParseDate } from '../../calendar/utils/plain-date.util';
import type { IgntFormFieldControlError } from '../../form-field/models/form-field-control.model';
import { igntRangeLength, igntValidMaxLength } from '../../range-calendar/utils/date-range.util';
import type { IgntDateRangeEndCheck, IgntDateRangeErrorTexts } from '../models/date-range-input.model';

/**
 * Error keys of `ignt-date-range-input`, in the order the field shows them. A key the screen adds goes after them.
 */
export const igntDateRangeErrorOrder: readonly string[] = [
  'igntDateInvalid',
  'required',
  'igntDateRangeStartMissing',
  'igntDateRangeEndMissing',
  'igntDateMin',
  'igntDateMax',
  'igntDateRange',
  'igntDateRangeOrder',
  'igntDateRangeMaxLength',
];

/**
 * Days a typed range covers, counting both ends: `'2026-11-10'` to `'2026-11-16'` is 7. `null` when either end is not
 * a `'YYYY-MM-DD'` day or the end is before the start. For a Signal Forms rule on the length of a range.
 */
export function igntDateRangeLength(start: string | null | undefined, end: string | null | undefined): number | null {
  const startDate: IgntPlainDate | null = igntParseDate(start);
  const endDate: IgntPlainDate | null = igntParseDate(end);
  if (startDate === null || endDate === null || igntCompareDates(startDate, endDate) > 0) {
    return null;
  }
  return igntRangeLength(startDate, endDate);
}

/**
 * Errors of one end of `ignt-date-range-input`: a date that cannot be read, a missing end while the other is filled,
 * an end outside the limits and, on the start, an end before it or a range longer than the maximum.
 */
export function igntDateRangeEndErrors(check: IgntDateRangeEndCheck, texts: IgntDateRangeErrorTexts): ValidationErrors | null {
  const other: IgntPlainDate | null = igntParseDate(typeof check.other === 'string' ? check.other : null);
  if (typeof check.value !== 'string' || check.value === '') {
    if (check.isBadInput) {
      return { igntDateInvalid: texts.calendar.errorDateInvalid };
    }
    return other === null ? null : missingError(check, texts);
  }
  const date: IgntPlainDate | null = igntParseDate(check.value);
  if (date === null) {
    return { igntDateInvalid: texts.calendar.errorDateInvalid };
  }
  return limitError(date, check.limits, texts) ?? (check.kind === 'start' && other !== null ? spanError(date, other, check, texts) : null);
}

/**
 * The errors of the two ends as the field shows them: `required` only while both ends are empty, then in the order of
 * `igntDateRangeErrorOrder`, the start's before the end's for the same key.
 */
export function igntSortDateRangeErrors(
  errors: readonly IgntFormFieldControlError[],
  isEmpty: boolean,
): readonly IgntFormFieldControlError[] {
  return errors
    .filter((error: IgntFormFieldControlError) => error.kind !== 'required' || isEmpty)
    .map((error: IgntFormFieldControlError, index: number) => ({ error, index, rank: rankOf(error.kind) }))
    .sort((first, second) => first.rank - second.rank || first.index - second.index)
    .map(({ error }) => error);
}

function limitError(date: IgntPlainDate, { max, min }: IgntDateLimits, texts: IgntDateRangeErrorTexts): ValidationErrors | null {
  if (igntIsWithinLimits(date, { max, min })) {
    return null;
  }
  if (min !== null && max !== null) {
    return { igntDateRange: texts.calendar.errorDateRange(texts.display(min), texts.display(max)) };
  }
  if (min !== null) {
    return { igntDateMin: texts.calendar.errorDateMin(texts.display(min)) };
  }
  return max === null ? null : { igntDateMax: texts.calendar.errorDateMax(texts.display(max)) };
}

function missingError({ kind }: IgntDateRangeEndCheck, texts: IgntDateRangeErrorTexts): ValidationErrors {
  return kind === 'start'
    ? { igntDateRangeStartMissing: texts.range.errorDateRangeStartMissing }
    : { igntDateRangeEndMissing: texts.range.errorDateRangeEndMissing };
}

function rankOf(kind: string): number {
  const rank: number = igntDateRangeErrorOrder.indexOf(kind);
  return rank === -1 ? igntDateRangeErrorOrder.length : rank;
}

function spanError(
  start: IgntPlainDate,
  end: IgntPlainDate,
  check: IgntDateRangeEndCheck,
  texts: IgntDateRangeErrorTexts,
): ValidationErrors | null {
  if (igntCompareDates(end, start) < 0) {
    return { igntDateRangeOrder: texts.range.errorDateRangeOrder };
  }
  const maxLength: number | null = igntValidMaxLength(check.maxLength);
  return maxLength !== null && igntRangeLength(start, end) > maxLength
    ? { igntDateRangeMaxLength: texts.range.errorDateRangeMaxLength(texts.formatNumber(maxLength)) }
    : null;
}
