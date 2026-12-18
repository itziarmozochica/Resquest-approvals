import type { IgntTime, IgntTimePickerHourCycle, IgntTimePickerMeridiemLabels, IgntTimePickerStep } from '../models/time-picker.model';

const hoursPerDay = 24;
const minutesPerHour = 60;
const minutesPerDay = hoursPerDay * minutesPerHour;
const timePattern = /^(?<hour>[01]\d|2[0-3]):(?<minute>[0-5]\d)(?::[0-5]\d(?:\.\d+)?)?$/u;
const steps: readonly IgntTimePickerStep[] = [1, 2, 3, 4, 5, 6, 10, 12, 15, 20, 30, 60];
const twelveHourCycles: readonly string[] = ['h11', 'h12'];
const referenceYear = 2000;

/**
 * Reads a native time value (`'HH:mm'`, seconds allowed and ignored). `null` for anything else, an empty value
 * included.
 */
export function igntParseTime(value: string | null | undefined): IgntTime | null {
  const groups: Record<string, string> | undefined = timePattern.exec(value ?? '')?.groups;
  if (groups === undefined) {
    return null;
  }
  return { hour: Number(groups.hour), minute: Number(groups.minute) };
}

/**
 * Writes a time as a native time value, `'HH:mm'`.
 */
export function igntFormatTime(time: IgntTime): string {
  return `${igntPadTime(time.hour)}:${igntPadTime(time.minute)}`;
}

/**
 * Two digits, as a time shows hours and minutes.
 */
export function igntPadTime(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Minute of the day, 0 to 1439, of a native time value. `null` when the value is not a time.
 */
export function igntMinuteOfDay(value: string | null | undefined): number | null {
  const time: IgntTime | null = igntParseTime(value);
  return time === null ? null : time.hour * minutesPerHour + time.minute;
}

/**
 * Whether a minute of the day is within the limits, both included. With no limit every minute is. A minimum after the
 * maximum is a range across midnight (`22:00` to `02:00`), as on a native time input.
 */
export function igntIsMinuteInRange(minuteOfDay: number, min: string | null | undefined, max: string | null | undefined): boolean {
  const from: number = igntMinuteOfDay(min) ?? 0;
  const until: number = igntMinuteOfDay(max) ?? minutesPerDay - 1;
  if (from <= until) {
    return minuteOfDay >= from && minuteOfDay <= until;
  }
  return minuteOfDay >= from || minuteOfDay <= until;
}

/**
 * Whether a native time value is within the limits. A value that is not a time is never in range.
 */
export function igntIsTimeInRange(
  value: string | null | undefined,
  min: string | null | undefined,
  max: string | null | undefined,
): boolean {
  const minuteOfDay: number | null = igntMinuteOfDay(value);
  return minuteOfDay !== null && igntIsMinuteInRange(minuteOfDay, min, max);
}

/**
 * The minutes of an hour on the step: `[0, 15, 30, 45]` for 15.
 */
export function igntMinutesOnStep(step: IgntTimePickerStep): readonly number[] {
  return Array.from({ length: minutesPerHour / step }, (_value: unknown, index: number) => index * step);
}

/**
 * Whether a number is one of the steps a time picker accepts.
 */
export function igntIsTimeStep(value: number): value is IgntTimePickerStep {
  return (steps as readonly number[]).includes(value); // widening for the lookup only
}

/**
 * The clock a language writes times with. Languages that write AM and PM give `h12`, the others `h23`.
 */
export function igntLocaleHourCycle(locale: string): IgntTimePickerHourCycle {
  const hourCycle: string | undefined = new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions().hourCycle;
  return hourCycle !== undefined && twelveHourCycles.includes(hourCycle) ? 'h12' : 'h23';
}

/**
 * The words a language writes for the two halves of the day, such as `AM` and `PM`.
 */
export function igntMeridiemLabels(locale: string): IgntTimePickerMeridiemLabels {
  return { am: igntDayPeriod(locale, 0), pm: igntDayPeriod(locale, hoursPerDay / 2) };
}

/**
 * A time as a language writes it on the given clock: `08:00` on `h23`, `8:00 AM` on `h12` in English.
 */
export function igntFormatTimeForDisplay(value: string, hourCycle: IgntTimePickerHourCycle, locale: string): string {
  const time: IgntTime | null = igntParseTime(value);
  if (time === null) {
    return value;
  }
  return new Intl.DateTimeFormat(locale, { hour: '2-digit', hourCycle, minute: '2-digit', timeZone: 'UTC' }).format(
    Date.UTC(referenceYear, 0, 1, time.hour, time.minute),
  );
}

function igntDayPeriod(locale: string, hour: number): string {
  const parts: Intl.DateTimeFormatPart[] = new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    hourCycle: 'h12',
    timeZone: 'UTC',
  }).formatToParts(Date.UTC(referenceYear, 0, 1, hour));
  return parts.find((part: Intl.DateTimeFormatPart) => part.type === 'dayPeriod')?.value ?? (hour < hoursPerDay / 2 ? 'AM' : 'PM');
}
