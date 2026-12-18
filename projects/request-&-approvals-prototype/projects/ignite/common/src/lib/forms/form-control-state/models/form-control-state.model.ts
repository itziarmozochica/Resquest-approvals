import type { Signal } from '@angular/core';

/**
 * State a control knows by itself, from its native attributes or its own inputs. `IgntFormControlState` reads it
 * whenever Signal Forms does not bind the control.
 */
export interface IgntFormControlOwnState {
  /**
   * Whether the user changed the value. Read only when no form binds the control.
   */
  readonly dirty: Signal<boolean>;
  /**
   * Whether the control is disabled. Reactive forms and `ngModel` disable it through its value accessor.
   */
  readonly disabled: Signal<boolean>;
  /**
   * Whether the control is read-only.
   */
  readonly readonly: Signal<boolean>;
  /**
   * Whether the control requires a value on its own, such as the native `required` attribute.
   */
  readonly required: Signal<boolean>;
  /**
   * Current value of the control.
   */
  readonly value: Signal<unknown>;
}
