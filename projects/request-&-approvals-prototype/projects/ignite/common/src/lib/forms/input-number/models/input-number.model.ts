/**
 * Where an input number puts its value, following the writing direction: `end` is the right in a left-to-right page.
 */
export type IgntInputNumberAlign = 'start' | 'end';

/**
 * How a locale writes numbers: its marks and the size of its digit groups.
 */
export interface IgntNumberNotation {
  /**
   * Mark between the whole part and the decimals, such as `,` in `es-ES`.
   */
  readonly decimal: string;
  /**
   * Mark between digit groups, such as `.` in `es-ES`.
   */
  readonly group: string;
  /**
   * Digits in the last group of the whole part: `3` in most locales.
   */
  readonly groupSize: number;
  /**
   * Sign of a negative number when it is shown, such as `−` (U+2212) in `sv-SE`. Typed text always uses `-`.
   */
  readonly minus: string;
  /**
   * Digits in every group before the last one: `3` in most locales, `2` in `en-IN` (`12,50,000`).
   */
  readonly secondaryGroupSize: number;
}

/**
 * What a keystroke may add to the text of an input number.
 */
export interface IgntTypedNumberRules {
  /**
   * Number of decimals the value keeps. `0` accepts no decimal mark.
   */
  readonly decimals: number;
  /**
   * Whether a leading minus is kept.
   */
  readonly isNegativeAllowed: boolean;
  /**
   * Notation of the page's locale.
   */
  readonly notation: IgntNumberNotation;
}
