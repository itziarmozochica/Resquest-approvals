import type { IgntDateInputNames, IgntDateInputValues } from '../models/calendar.model';
import { igntDateLimits, igntParseDate } from './plain-date.util';

/**
 * The developer warnings for date inputs that cannot be used: a limit or a today that is not a `'YYYY-MM-DD'` day, and
 * a minimum after the maximum. `owner` and `names` are what the developer wrote, so the warning points at their code.
 */
export function igntDateInputWarnings(owner: string, names: IgntDateInputNames, values: IgntDateInputValues): string[] {
  const inputs: readonly (readonly [string, string | null | undefined])[] = [
    [names.min, values.min],
    [names.max, values.max],
    [names.today, values.today],
  ];
  const warnings: string[] = inputs
    .filter(([, value]: readonly [string, string | null | undefined]) => isSet(value) && igntParseDate(value) === null)
    .map(
      ([name, value]: readonly [string, string | null | undefined]) =>
        `${owner}: ${name} "${value}" is not a YYYY-MM-DD day, so it is ignored.`,
    );
  const hasBothLimits: boolean = igntParseDate(values.min) !== null && igntParseDate(values.max) !== null;
  if (hasBothLimits && igntDateLimits(values.min, values.max).min === null) {
    warnings.push(`${owner}: ${names.min} "${values.min}" is after ${names.max} "${values.max}", so both are ignored.`);
  }
  return warnings;
}

function isSet(value: string | null | undefined): value is string {
  return value !== null && value !== undefined && value !== '';
}
