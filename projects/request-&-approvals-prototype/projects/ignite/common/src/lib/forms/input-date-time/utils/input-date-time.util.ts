import type { IgntDateTimeParts, IgntInputDateTimeError, IgntInputDateTimeParts } from '../models/input-date-time.model';

/**
 * The inputs' parts for a value set from outside: its date and time, or two empty parts for no value, never half typed.
 */
export function igntInputDateTimeParts(parts: IgntDateTimeParts | null): IgntInputDateTimeParts {
  return { date: parts?.date ?? '', isDateBadInput: false, isTimeBadInput: false, time: parts?.time ?? '' };
}

/**
 * Whether two errors of the field are the same, so a new object with the same key and text is not a change.
 */
export function igntIsSameInputDateTimeError(first: IgntInputDateTimeError | null, second: IgntInputDateTimeError | null): boolean {
  return first?.kind === second?.kind && first?.message === second?.message;
}

/**
 * Puts each value in its native input, then lets every input that changed hear an `input` event, so the directives on
 * it react as to a typed value. The events come once every value is in place, so a listener reads both parts as
 * written. An input that already holds its value changes nothing, unless it is half typed and the value is not: writing
 * clears its segments.
 */
export function igntWriteInputValues(entries: readonly (readonly [HTMLInputElement | undefined, string, boolean])[]): void {
  const changed: HTMLInputElement[] = entries
    .filter(
      (entry): entry is readonly [HTMLInputElement, string, boolean] =>
        entry[0] !== undefined && (entry[0].value !== entry[1] || (entry[0].validity.badInput && !entry[2])),
    )
    .map(([element, value]: readonly [HTMLInputElement, string, boolean]) => {
      element.value = value;
      return element;
    });
  changed.forEach((element: HTMLInputElement) => {
    element.dispatchEvent(new Event('input'));
  });
}
