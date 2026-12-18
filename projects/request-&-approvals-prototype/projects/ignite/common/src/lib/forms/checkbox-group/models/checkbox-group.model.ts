import { InjectionToken, type Signal } from '@angular/core';

import type { IgntCheckboxSize } from '../../checkbox/models/checkbox.model';

/**
 * How the options of a checkbox group are laid out: `vertical` puts one option per row, `horizontal` puts them side
 * by side and wraps.
 */
export type IgntCheckboxGroupOrientation = 'horizontal' | 'vertical';

/**
 * What an `ignt-checkbox` reads from the checkbox group it belongs to.
 */
export interface IgntCheckboxGroupContext {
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
   * Type size of every option's label and description.
   */
  readonly size: Signal<IgntCheckboxSize>;
  /**
   * Values of the checked options.
   */
  readonly value: Signal<readonly unknown[]>;
  /**
   * Checks or unchecks the option with this value, as the user did.
   */
  readonly toggle: (value: unknown, isChecked: boolean) => void;
}

/**
 * Provided by `ignt-checkbox-group` to the `ignt-checkbox` options projected into it.
 */
export const IGNT_CHECKBOX_GROUP = new InjectionToken<IgntCheckboxGroupContext>('IGNT_CHECKBOX_GROUP');
