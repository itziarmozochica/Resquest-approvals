import { InjectionToken, type Signal } from '@angular/core';

import type { I18nDirection } from '../../../core/models/i18n-direction.model';

/**
 * How the options of a radio group are laid out.
 */
export type IgntRadioGroupOrientation = 'horizontal' | 'vertical';

/**
 * Type size of every option's label and description. The circle and its 24 px target are the same in both.
 */
export type IgntRadioSize = 'large' | 'medium';

/**
 * What an `ignt-radio` reads from the radio group it belongs to.
 */
export interface IgntRadioGroupContext {
  /**
   * Whether the whole group is disabled, by its own input or by the form.
   */
  readonly isDisabled: Signal<boolean>;
  /**
   * Whether the group shows its error.
   */
  readonly isInvalid: Signal<boolean>;
  /**
   * Whether the group shows its value without letting it change.
   */
  readonly isReadonly: Signal<boolean>;
  /**
   * Name shared by the native radios of the group, generated per group.
   */
  readonly name: string;
  /**
   * Type size of the options' label and description.
   */
  readonly size: Signal<IgntRadioSize>;
  /**
   * Value of the checked option, `null` when none is.
   */
  readonly value: Signal<unknown>;
  /**
   * Checks the option with this value, as the user chose it.
   */
  readonly select: (value: unknown) => void;
}

/**
 * Provided by `ignt-radio-group` to the `ignt-radio` options projected into it.
 */
export const IGNT_RADIO_GROUP = new InjectionToken<IgntRadioGroupContext>('IGNT_RADIO_GROUP');

/**
 * Option an arrow key moves to, per text direction: `1` the next one in the DOM, `-1` the previous one.
 */
export const IGNT_RADIO_GROUP_ARROW_STEPS: Readonly<Partial<Record<string, Readonly<Record<I18nDirection, -1 | 1>>>>> = {
  ArrowDown: { ltr: 1, rtl: 1 },
  ArrowLeft: { ltr: -1, rtl: 1 },
  ArrowRight: { ltr: 1, rtl: -1 },
  ArrowUp: { ltr: -1, rtl: -1 },
};
