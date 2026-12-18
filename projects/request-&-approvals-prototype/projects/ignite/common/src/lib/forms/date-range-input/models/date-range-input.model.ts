import { InjectionToken, type Signal } from '@angular/core';

import type { IgntCalendarTranslations } from '../../calendar/models/calendar-translations';
import type { IgntDateLimits, IgntPlainDate } from '../../calendar/models/calendar.model';
import type { IgntRangeCalendarTranslations } from '../../range-calendar/models/range-calendar-translations';

/**
 * Which end of the range an input of `ignt-date-range-input` holds.
 */
export type IgntDateRangeEndKind = 'end' | 'start';

/**
 * What the validator of one end of `ignt-date-range-input` checks against.
 */
export interface IgntDateRangeEndCheck {
  /**
   * Whether the input holds part of a date, or one that does not exist, which the browser reports as an empty value.
   */
  isBadInput: boolean;
  kind: IgntDateRangeEndKind;
  limits: IgntDateLimits;
  maxLength: number | null;
  /**
   * Value of the other end, `'YYYY-MM-DD'`, or anything else for none.
   */
  other: unknown;
  /**
   * Value of this end, `'YYYY-MM-DD'`, or anything else for none.
   */
  value: unknown;
}

/**
 * The texts and the date format the errors of `ignt-date-range-input` are written with.
 */
export interface IgntDateRangeErrorTexts {
  calendar: IgntCalendarTranslations;
  range: IgntRangeCalendarTranslations;
  display: (date: IgntPlainDate) => string;
  formatNumber: (value: number) => string;
}

/**
 * What the inputs of `ignt-date-range-input` read from it and tell it. Internal to `ignt-date-range-input`.
 */
export interface IgntDateRangeInputHost {
  readonly ariaControls: Signal<string | null>;
  readonly errorTexts: Signal<IgntDateRangeErrorTexts>;
  readonly isOpen: Signal<boolean>;
  readonly limits: Signal<IgntDateLimits>;
  readonly maxLength: Signal<number | null>;
  readonly rangeTranslations: Signal<IgntRangeCalendarTranslations>;
  readonly onInputBlur: (event: FocusEvent) => void;
  readonly onInputKeydown: (event: KeyboardEvent, element: HTMLInputElement) => void;
  readonly open: (origin: HTMLInputElement | null) => boolean;
  readonly valueOf: (kind: IgntDateRangeEndKind) => string | null;
}

/**
 * Hands `ignt-date-range-input` to the inputs it holds. Internal to `ignt-date-range-input`.
 */
export const IGNT_DATE_RANGE_INPUT = new InjectionToken<IgntDateRangeInputHost>('IGNT_DATE_RANGE_INPUT');
