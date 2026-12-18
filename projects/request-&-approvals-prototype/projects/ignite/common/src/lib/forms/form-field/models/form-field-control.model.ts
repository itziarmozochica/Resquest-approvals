import { InjectionToken, type Signal, type TemplateRef } from '@angular/core';

/**
 * One validation error of the control, normalised from Signal Forms or from reactive forms.
 */
export interface IgntFormFieldControlError {
  /**
   * Error key, lower case for the built-in ones (`required`, `email`, `min`, `max`, `minlength`, `maxlength`,
   * `pattern`) whatever form API produced it.
   */
  kind: string;
  /**
   * Bound the rule checks against (`min`, `max`, `minlength`, `maxlength`), when the error carries one.
   */
  limit: number | undefined;
  /**
   * Text carried by the error itself. Signal Forms errors can carry one; reactive form errors carry none.
   */
  message: string | undefined;
}

/**
 * Contract a control projected into `ignt-form-field` implements and provides through `IGNT_FORM_FIELD_CONTROL`.
 * The field reads only this contract, never Angular Forms, so a new control plugs in without changing the field.
 */
export interface IgntFormFieldControl {
  /**
   * Whether the browser filled the control in on its own.
   */
  readonly autofilled: Signal<boolean>;
  /**
   * Whether the user has changed the value.
   */
  readonly dirty: Signal<boolean>;
  /**
   * Whether the control is disabled.
   */
  readonly disabled: Signal<boolean>;
  /**
   * Whether the control holds no value.
   */
  readonly empty: Signal<boolean>;
  /**
   * Validation errors, in the order the form returns them.
   */
  readonly errors: Signal<readonly IgntFormFieldControlError[]>;
  /**
   * Whether the control has focus.
   */
  readonly focused: Signal<boolean>;
  /**
   * Id of the focusable element, used by the field's `<label for>`.
   */
  readonly id: Signal<string>;
  /**
   * Whether the form considers the value invalid.
   */
  readonly invalid: Signal<boolean>;
  /**
   * Whether the control takes several lines of text, such as a `<textarea>`. The field then grows with it and keeps its
   * label above the box.
   */
  readonly multiline: Signal<boolean>;
  /**
   * Whether an async validation of the value is still running.
   */
  readonly pending: Signal<boolean>;
  /**
   * Whether the control is read-only.
   */
  readonly readonly: Signal<boolean>;
  /**
   * Whether the form requires a value.
   */
  readonly required: Signal<boolean>;
  /**
   * Whether the parent form was submitted. Always `false` under Signal Forms, where submitting marks fields touched.
   */
  readonly submitted: Signal<boolean>;
  /**
   * Whether the user has left the control at least once.
   */
  readonly touched: Signal<boolean>;
  /**
   * Number of characters of the current value, for the counter.
   */
  readonly valueLength: Signal<number>;
  /**
   * Whether `onContainerClick()` moves focus into the control itself, so the field calls it without focusing the
   * control first. A control with more than one input sets it to focus the input on the side of the click. Optional,
   * `false` when unset.
   */
  readonly focusesOnContainerClick?: boolean;
  /**
   * Moves focus into the control.
   */
  readonly focus: () => void;
  /**
   * Ids of the field elements that describe the control (hint, message, counter), merged into its `aria-describedby`.
   */
  readonly setDescribedByIds: (ids: readonly string[]) => void;
  /**
   * Whether the field shows the control in error, so the control announces itself as invalid.
   */
  readonly setErrorState: (hasErrorState: boolean) => void;
  /**
   * Whether the field marks the control as required, so the control announces itself as required.
   */
  readonly setRequiredState: (isRequired: boolean) => void;
  /**
   * Id the field gives its `<label>`, for a control that points `aria-labelledby` at it, such as the list of
   * suggestions of a search. The label has no id for `null`. Optional.
   */
  readonly fieldLabelId?: Signal<string | null>;
  /**
   * Called on a click in the box, after the field moves focus into the control. A control that opens a panel, such as
   * a time picker, opens it here, so a click on the leading icon opens it too. Optional.
   */
  readonly onContainerClick?: (event: MouseEvent) => void;
  /**
   * Whether the control has its panel open, such as the list of a select or a calendar. The field keeps its selected
   * border while it is open, also when the focus moves into the panel. Optional, `false` when unset.
   */
  readonly panelOpen?: Signal<boolean>;
  /**
   * Content the control places at the end of the box, such as the chevron of a select. The field renders it in its
   * trailing area, before the content projected with `igntFormFieldTrailing`, and renders nothing for `null`. A click
   * on it counts as a click in the box; an element that must not reach `onContainerClick()`, such as a clear button,
   * carries the `igntFormFieldTrailing` attribute. Optional.
   */
  readonly trailing?: Signal<TemplateRef<unknown> | null>;
}

/**
 * Injection token through which a projected control hands its `IgntFormFieldControl` to `ignt-form-field`.
 */
export const IGNT_FORM_FIELD_CONTROL = new InjectionToken<IgntFormFieldControl>('IGNT_FORM_FIELD_CONTROL');
