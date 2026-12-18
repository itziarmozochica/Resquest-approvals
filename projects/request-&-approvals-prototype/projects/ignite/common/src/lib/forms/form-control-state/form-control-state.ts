import { computed, DestroyRef, inject, signal, type Signal } from '@angular/core';
import {
  AbstractFormDirective,
  ControlContainer,
  FormResetEvent,
  FormSubmittedEvent,
  NgControl,
  NgForm,
  type AbstractControl,
  type ValidationErrors,
} from '@angular/forms';
import { FORM_FIELD } from '@angular/forms/signals';

import type { Subscription } from 'rxjs';

import type { IgntFormFieldControlError } from '../form-field/models/form-field-control.model';
import { igntToFormFieldError, igntToFormFieldErrors } from '../form-field/utils/form-field-error.util';
import type { IgntFormControlOwnState } from './models/form-control-state.model';
import { igntFormValidators } from './utils/form-validators.util';

/**
 * Reads the state of whatever binds a form control on its own element (Signal Forms `[formField]`, reactive forms,
 * `ngModel`, or nothing) and exposes it as signals for `IGNT_FORM_FIELD_CONTROL`. Signal Forms wins over everything;
 * without it the state comes from the `NgControl` and, for what a form does not own, from the control itself.
 *
 * Create it in a field initializer of the control, and call `check()` from the control's `ngDoCheck`: that re-reads
 * the form control after calls made with `emitEvent: false`, which send no event. It injects `FORM_FIELD` and
 * `NgControl` on creation, so Angular runs the hooks of the form directive before the control's own and the first
 * render already shows the form's state. A component control therefore does not provide itself as
 * `NG_VALUE_ACCESSOR`, which would be a circular dependency: it injects `NgControl` and sets itself as its
 * `valueAccessor`.
 */
export class IgntFormControlState {
  readonly #container = inject(ControlContainer, { optional: true });
  readonly #formField = inject(FORM_FIELD, { optional: true, self: true });
  readonly #ngControl = this.#formField === null ? inject(NgControl, { optional: true, self: true }) : null;
  readonly #onControlEvent: () => void;
  readonly #own: IgntFormControlOwnState;
  readonly #controlErrors = signal<ValidationErrors | null>(null);
  readonly #hasRequiredValidator = signal(false);
  readonly #isControlDirty = signal(false);
  readonly #isControlInvalid = signal(false);
  readonly #isControlPending = signal(false);
  readonly #isControlTouched = signal(false);
  readonly #isSubmitted = signal(false);
  #followedControl: AbstractControl | null = null;
  #subscription: Subscription | null = null;

  readonly dirty: Signal<boolean> = computed(() => {
    if (this.#formField !== null) {
      return this.#formField.state().dirty();
    }
    return this.#ngControl === null ? this.#own.dirty() : this.#isControlDirty();
  });

  readonly disabled: Signal<boolean> = computed(() => this.#formField?.state().disabled() ?? this.#own.disabled());

  readonly errors: Signal<readonly IgntFormFieldControlError[]> = computed(() =>
    this.#formField === null
      ? igntToFormFieldErrors(this.#controlErrors())
      : this.#formField.errors().map(error => igntToFormFieldError(error.kind, error)),
  );

  readonly invalid: Signal<boolean> = computed(() => this.#formField?.state().invalid() ?? this.#isControlInvalid());

  readonly pending: Signal<boolean> = computed(() => this.#formField?.state().pending() ?? this.#isControlPending());

  readonly readonly: Signal<boolean> = computed(() => this.#formField?.state().readonly() ?? this.#own.readonly());

  readonly required: Signal<boolean> = computed(
    () => this.#formField?.state().required() ?? (this.#own.required() || this.#hasRequiredValidator()),
  );

  readonly submitted: Signal<boolean> = this.#isSubmitted.asReadonly();

  readonly touched: Signal<boolean> = computed(() => this.#formField?.state().touched() ?? this.#isControlTouched());

  /**
   * The form's value under Signal Forms, the control's own value otherwise.
   */
  readonly value: Signal<unknown> = computed(() => (this.#formField === null ? this.#own.value() : this.#formField.state().controlValue()));

  /**
   * @param own State the control knows by itself, read whenever Signal Forms does not bind it.
   * @param onControlEvent Runs after every event of the followed form control, once its state is read, such as an input
   * re-reading its element's value.
   */
  constructor(own: IgntFormControlOwnState, onControlEvent: () => void = () => undefined) {
    this.#own = own;
    this.#onControlEvent = onControlEvent;
    inject(DestroyRef).onDestroy(() => {
      this.#subscription?.unsubscribe();
    });
  }

  /**
   * Follows the current form control, which `formControlName` resolves late and `[formControl]` can swap, and re-reads
   * its state. Call it from the control's `ngDoCheck`.
   */
  check(): void {
    const control: AbstractControl | null = this.#ngControl?.control ?? null;
    this.#followControl(control);
    if (control !== null) {
      this.#seedControlState(control);
    }
  }

  #followControl(control: AbstractControl | null): void {
    if (control === this.#followedControl) {
      return;
    }
    this.#followedControl = control;
    this.#subscription?.unsubscribe();
    this.#subscription = null;
    if (control === null) {
      return;
    }
    this.#seedControlState(control);
    this.#subscription = control.events.subscribe(() => {
      this.#seedControlState(control);
      this.#onControlEvent();
    });
    const formDirective = this.#container?.formDirective;
    const parentForm = formDirective instanceof AbstractFormDirective || formDirective instanceof NgForm ? formDirective : null;
    if (parentForm === null) {
      return;
    }
    this.#isSubmitted.set(parentForm.submitted);
    this.#subscription.add(
      parentForm.form.events.subscribe(event => {
        if (event instanceof FormSubmittedEvent) {
          this.#isSubmitted.set(true);
        } else if (event instanceof FormResetEvent) {
          this.#isSubmitted.set(false);
        }
      }),
    );
  }

  #seedControlState(control: AbstractControl): void {
    this.#controlErrors.set(control.errors);
    this.#hasRequiredValidator.set(
      control.hasValidator(igntFormValidators.required) || control.hasValidator(igntFormValidators.requiredTrue),
    );
    this.#isControlDirty.set(control.dirty);
    this.#isControlInvalid.set(control.invalid);
    this.#isControlPending.set(control.pending);
    this.#isControlTouched.set(control.touched);
  }
}
