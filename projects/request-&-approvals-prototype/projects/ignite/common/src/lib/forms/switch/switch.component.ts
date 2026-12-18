import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  isDevMode,
  model,
  signal,
  viewChild,
  type DoCheck,
  type ElementRef,
  type Signal,
} from '@angular/core';
import { NgControl, type ControlValueAccessor } from '@angular/forms';

import { IgntIconComponent } from '@ignite/icon';

import { IgntUUIDDirective } from '../../core/directives/uuid.directive';
import { IgntFormControlState } from '../form-control-state/form-control-state';
import { IgntFormFieldFooterComponent } from '../form-field/components/footer/form-field-footer.component';
import { IgntFormFieldTranslationsDirective } from '../form-field/form-field-translations.directive';
import { IGNT_ERROR_STATE_MATCHER } from '../form-field/models/error-state-matcher.model';
import type { IgntFormFieldControlError } from '../form-field/models/form-field-control.model';
import type { IgntFormFieldIds } from '../form-field/models/form-field.model';
import { igntFormFieldErrorText } from '../form-field/utils/form-field-error.util';
import { igntFormFieldIds } from '../form-field/utils/form-field-ids.util';

/**
 * Lets users turn a single setting on or off with a toggle, such as "Hide prices on tickets", and the change takes
 * effect right away.
 *
 * ### When to use
 * - For a setting that is either on or off and takes effect immediately, such as "Hide prices on tickets"
 * - When the label describes the "on" state clearly, so the user knows what turning it on will do
 * - To show a setting the user may not change, such as one they lack the permission for: set `readonly`
 *
 * ### When NOT to use
 * - A choice inside a sentence, or a consent the user must tick → use a [checkbox](?path=/docs/components-checkbox--docs) instead
 * - More than two options → use a [radio group](?path=/docs/components-radio-group--docs) or [pill buttons](?path=/docs/components-pill-button--docs) instead
 * - A destructive change that needs confirming → open a [confirm modal](?path=/docs/components-dialog-confirm--docs) between the toggle and the commit
 *
 * It needs no Save or Submit button. It can be used on its own or with a label and an optional description; when it
 * has a label, the whole row is clickable.
 *
 * ### Related
 * **Alternatives**
 * - [Checkbox](?path=/docs/components-checkbox--docs): one option saved later by a form
 * - [Pill Button](?path=/docs/components-pill-button--docs): toggle-like selection among options
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.ignt-switch--danger]': 'hasErrorState()',
    '[class.ignt-switch--disabled]': 'isDisabled()',
    '[class.ignt-switch--readonly]': 'isReadonly()',
    '[class.ignt-switch--row]': 'hasLabel()',
  },
  hostDirectives: [IgntFormFieldTranslationsDirective, IgntUUIDDirective],
  imports: [IgntFormFieldFooterComponent, IgntIconComponent, NgTemplateOutlet],
  selector: 'ignt-switch',
  styleUrl: './switch.component.scss',
  templateUrl: './switch.component.html',
})
export class IgntSwitchComponent implements ControlValueAccessor, DoCheck {
  readonly #errorStateMatcher = inject(IGNT_ERROR_STATE_MATCHER);
  readonly #ngControl = inject(NgControl, { optional: true, self: true });
  readonly #translations = inject(IgntFormFieldTranslationsDirective).translations;
  readonly #uuid = inject(IgntUUIDDirective).uuid;
  readonly #isDirty = signal(false);
  readonly #isFormDisabled = signal(false);
  #onChange: (value: boolean) => void = () => undefined;
  #onTouched: () => void = () => undefined;

  /** Whether the switch is on. Two-way bindable (`[(checked)]`); off by default. */
  readonly checked = model(false);

  /**
   * Id of an element elsewhere on the page that describes the bare switch, such as the description
   * of the row that embeds it. Ignored when the switch renders its own `description`.
   */
  readonly ariaDescribedby = input<string | undefined>(undefined);

  /**
   * Accessible name for the bare switch, which has no visible text. Required when `label` is
   * empty; ignored when `label` is set, because the visible label names the control.
   */
  readonly ariaLabel = input<string | undefined>(undefined);

  /** Secondary text under the label stating the consequence of turning it on. Needs `label`. */
  readonly description = input<string>('');

  /**
   * Prevents toggling and takes the switch out of the tab order. With reactive forms or `ngModel`, disable the form
   * control instead. With Signal Forms, use `disabled()` in the schema: the field writes its state here, and Angular
   * does not allow a `[disabled]` binding next to `[formField]`.
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Error text that wins over the text carried by the error and over the registered text for its key.
   */
  readonly errorMessage = input<string>('');

  /**
   * Shows the error state for a switch bound to no form, such as a setting whose save failed. Shows `errorMessage`,
   * or a generic text when it is empty.
   */
  readonly hasError = input(false, { transform: booleanAttribute });

  /**
   * Visible label, written as the affirmative statement the "on" state makes. Setting it
   * switches the layout to a full-width row with the switch pinned to the end.
   */
  readonly label = input<string>('');

  /**
   * Shows the setting without letting it change, such as for a user without the permission to edit it: the switch
   * keeps the focus, is announced as read-only and is not faded. With Signal Forms, use `readonly()` in the schema:
   * the field writes its state here, and Angular does not allow a `[readonly]` binding next to `[formField]`.
   */
  readonly readonly = input(false, { transform: booleanAttribute });

  protected readonly control = viewChild.required<ElementRef<HTMLButtonElement>>('control');

  protected readonly isChecked: Signal<boolean> = this.checked.asReadonly();

  readonly #formState = new IgntFormControlState({
    dirty: this.#isDirty.asReadonly(),
    disabled: computed(() => this.disabled() || this.#isFormDisabled()),
    readonly: this.readonly,
    required: signal(false).asReadonly(),
    value: this.checked,
  });

  protected readonly controlId = `ignt-switch-control-${this.#uuid}`;

  protected readonly descriptionId = `ignt-switch-description-${this.#uuid}`;

  protected readonly ids: IgntFormFieldIds = igntFormFieldIds(this.controlId);

  protected readonly labelId = `ignt-switch-label-${this.#uuid}`;

  protected readonly isDisabled: Signal<boolean> = this.#formState.disabled;

  protected readonly isReadonly: Signal<boolean> = this.#formState.readonly;

  protected readonly isRequired: Signal<boolean> = this.#formState.required;

  protected readonly hasLabel: Signal<boolean> = computed(() => this.label() !== '');

  protected readonly hasDescription: Signal<boolean> = computed(() => this.hasLabel() && this.description() !== '');

  readonly #isReportingControlErrors: Signal<boolean> = computed(() =>
    this.#errorStateMatcher.isErrorState({
      isDirty: this.#formState.dirty(),
      isInvalid: this.#formState.invalid(),
      isPending: this.#formState.pending(),
      isSubmitted: this.#formState.submitted(),
      isTouched: this.#formState.touched(),
    }),
  );

  protected readonly hasErrorState: Signal<boolean> = computed(
    () => !this.isReadonly() && !this.isDisabled() && (this.hasError() || this.#isReportingControlErrors()),
  );

  protected readonly errorText: Signal<string> = computed(() => {
    if (!this.hasErrorState()) {
      return '';
    }
    const errors: readonly IgntFormFieldControlError[] = this.#isReportingControlErrors() ? this.#formState.errors() : [];
    return igntFormFieldErrorText(this.errorMessage(), errors, this.#translations());
  });

  protected readonly accessibleLabel: Signal<string | null> = computed(() => (this.hasLabel() ? null : (this.ariaLabel() ?? null)));

  protected readonly labelledBy: Signal<string | null> = computed(() => (this.hasLabel() ? this.labelId : null));

  protected readonly describedBy: Signal<string | null> = computed(() => {
    const ownDescription: string = this.hasDescription() ? this.descriptionId : (this.ariaDescribedby() ?? '');
    const ids: readonly string[] = [ownDescription, this.errorText() === '' ? '' : this.ids.error].filter((id: string) => id !== '');
    return ids.length === 0 ? null : ids.join(' ');
  });

  constructor() {
    if (this.#ngControl !== null) {
      this.#ngControl.valueAccessor = this;
    }
    if (isDevMode()) {
      afterNextRender(() => {
        this.#warnWhenUnnamed();
      });
    }
  }

  /**
   * Moves the focus to the switch.
   */
  focus(): void {
    this.control().nativeElement.focus();
  }

  ngDoCheck(): void {
    this.#formState.check();
  }

  registerOnChange(onChange: (value: boolean) => void): void {
    this.#onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.#onTouched = onTouched;
  }

  setDisabledState(isDisabled: boolean): void {
    this.#isFormDisabled.set(isDisabled);
  }

  writeValue(value: boolean | null | undefined): void {
    this.checked.set(value === true);
  }

  protected onBlur(): void {
    this.#onTouched();
  }

  protected toggle(): void {
    if (this.isDisabled() || this.isReadonly()) {
      return;
    }
    const next = !this.checked();
    this.checked.set(next);
    this.#isDirty.set(true);
    this.#onChange(next);
  }

  #warnWhenUnnamed(): void {
    if (!this.hasLabel() && (this.ariaLabel() ?? '') === '') {
      console.warn('ignt-switch has no accessible name: set `label` or `ariaLabel`.');
    }
  }
}
