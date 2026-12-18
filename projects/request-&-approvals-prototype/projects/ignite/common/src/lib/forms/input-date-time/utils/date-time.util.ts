import type { IgntPlainDate } from '../../calendar/models/calendar.model';
import { igntFormatDate, igntParseDate } from '../../calendar/utils/plain-date.util';
import type { IgntTime } from '../../time-picker/models/time-picker.model';
import { igntFormatTime, igntParseTime } from '../../time-picker/utils/time.util';
import type { IgntDateTimeLimits, IgntDateTimeParts, IgntInputDateTimeSettings } from '../models/input-date-time.model';

const separator = 'T';
const dateLength = 10;
const timeLength = 5;
const valueLength: number = dateLength + separator.length + timeLength;

/**
 * Splits a `'YYYY-MM-DDTHH:mm'` value into its date and its time. An empty value, `null` or `undefined` gives two
 * empty parts; anything else that is not a real day and time gives `null`.
 */
export function igntSplitDateTime(value: unknown): IgntDateTimeParts | null {
  if (value === '' || value === null || value === undefined) {
    return { date: '', time: '' };
  }
  if (typeof value !== 'string' || value.length !== valueLength || value[dateLength] !== separator) {
    return null;
  }
  const date: string = value.slice(0, dateLength);
  const time: string = value.slice(dateLength + separator.length);
  return igntParseDate(date) === null || igntParseTime(time) === null ? null : { date, time };
}

/**
 * Joins a `'YYYY-MM-DD'` date and an `'HH:mm'` time into `'YYYY-MM-DDTHH:mm'`, or `''` when either is missing or not
 * well formed.
 */
export function igntJoinDateTime(date: string, time: string): string {
  const day: IgntPlainDate | null = igntParseDate(date);
  const clock: IgntTime | null = igntParseTime(time);
  return day === null || clock === null ? '' : `${igntFormatDate(day)}${separator}${igntFormatTime(clock)}`;
}

/**
 * Reads the limits of a date and time field. A limit that is not `'YYYY-MM-DDTHH:mm'` is ignored, and a minimum after
 * the maximum ignores both, so the field stays usable.
 */
export function igntDateTimeLimits(min: string | null | undefined, max: string | null | undefined): IgntDateTimeLimits {
  const minValue: string | null = wellFormed(min);
  const maxValue: string | null = wellFormed(max);
  if (minValue !== null && maxValue !== null && minValue > maxValue) {
    return { max: null, min: null };
  }
  return { max: maxValue, min: minValue };
}

/**
 * The date and the time of a limit, or `null` when there is no limit.
 */
export function igntDateTimeLimitParts(limit: string | null): IgntDateTimeParts | null {
  return limit === null ? null : igntSplitDateTime(limit);
}

/**
 * Whether a `'YYYY-MM-DDTHH:mm'` value is inside `min` and `max`, both included. A value that is not a date and time
 * is never in range; a limit that is not one, or a minimum after the maximum, does not bound the value.
 */
export function igntIsDateTimeInRange(value: string, min?: string | null, max?: string | null): boolean {
  const date: string | null = wellFormed(value);
  if (date === null) {
    return false;
  }
  const limits: IgntDateTimeLimits = igntDateTimeLimits(min, max);
  return (limits.min === null || date >= limits.min) && (limits.max === null || date <= limits.max);
}

/**
 * Whether an end comes on or after its start, both `'YYYY-MM-DDTHH:mm'`. A missing or malformed side is never out of
 * order, so the fields report their own errors instead.
 */
export function igntIsDateTimeOrdered(start: unknown, end: unknown): boolean {
  const startValue: string | null = wellFormed(start);
  const endValue: string | null = wellFormed(end);
  return startValue === null || endValue === null || endValue >= startValue;
}

/**
 * The developer warnings for a date and time field that cannot be used: a limit that is not `'YYYY-MM-DDTHH:mm'`, a
 * today that is not `'YYYY-MM-DD'`, and a minimum after the maximum.
 */
export function igntInputDateTimeWarnings(owner: string, settings: IgntInputDateTimeSettings): string[] {
  const limits: readonly (readonly [string, string | null | undefined])[] = [
    ['inputDateTimeMin', settings.min],
    ['inputDateTimeMax', settings.max],
  ];
  const limitWarnings: string[] = limits
    .filter(([, value]: readonly [string, string | null | undefined]) => isSet(value) && wellFormed(value) === null)
    .map(
      ([name, value]: readonly [string, string | null | undefined]) =>
        `${owner}: ${name} "${value}" is not a YYYY-MM-DDTHH:mm date and time, so it is ignored.`,
    );
  const isTodayWrong: boolean = isSet(settings.today) && igntParseDate(settings.today) === null;
  const hasBothLimits: boolean = wellFormed(settings.min) !== null && wellFormed(settings.max) !== null;
  const isMinAfterMax: boolean = hasBothLimits && igntDateTimeLimits(settings.min, settings.max).min === null;
  return [
    ...limitWarnings,
    ...(isTodayWrong ? [`${owner}: inputDateTimeToday "${settings.today}" is not a YYYY-MM-DD day, so it is ignored.`] : []),
    ...(isMinAfterMax
      ? [`${owner}: inputDateTimeMin "${settings.min}" is after inputDateTimeMax "${settings.max}", so both are ignored.`]
      : []),
  ];
}

function wellFormed(value: unknown): string | null {
  const parts: IgntDateTimeParts | null = igntSplitDateTime(value);
  const joined: string = parts === null ? '' : igntJoinDateTime(parts.date, parts.time);
  return joined === '' ? null : joined;
}

function isSet(value: string | null | undefined): value is string {
  return value !== null && value !== undefined && value !== '';
}
