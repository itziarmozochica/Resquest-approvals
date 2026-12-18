/**
 * The two parts of a date and time value: `'YYYY-MM-DD'` and `'HH:mm'`, each `''` when empty.
 */
export interface IgntDateTimeParts {
  date: string;
  time: string;
}

/**
 * What the two inputs of the field hold: their values, and whether each is left half typed, when the browser reports
 * no value but a bad input.
 */
export interface IgntInputDateTimeParts extends IgntDateTimeParts {
  isDateBadInput: boolean;
  isTimeBadInput: boolean;
}

/**
 * What the parts of a date and time field follow: its value, and whether the form counts the field as used (dirty or
 * touched). A used field that stops being used was reset.
 */
export interface IgntInputDateTimePartsSource {
  isUsed: boolean;
  value: string;
}

/**
 * The limits of a date and time field, each a well formed `'YYYY-MM-DDTHH:mm'` or `null` when it does not bound that
 * side.
 */
export interface IgntDateTimeLimits {
  max: string | null;
  min: string | null;
}

/**
 * The error the field reports by itself, with its text already written.
 */
export interface IgntInputDateTimeError {
  kind: string;
  message: string;
}

/**
 * What the developer wrote for the limits and the today override, for the dev mode warnings.
 */
export interface IgntInputDateTimeSettings {
  max: string | null | undefined;
  min: string | null | undefined;
  today: string | null | undefined;
}
