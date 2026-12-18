import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  type DoCheck,
  type Signal,
} from '@angular/core';
import { NgControl, type ControlValueAccessor } from '@angular/forms';

import { IgntUUIDDirective } from '../../core/directives/uuid.directive';
import { IgntCheckboxComponent } from '../checkbox/checkbox.component';
import type { IgntCheckboxSize } from '../checkbox/models/checkbox.model';
import { IgntFormControlState } from '../form-control-state/form-control-state';
import { IgntFormFieldFooterComponent } from '../form-field/components/footer/form-field-footer.component';
import { IgntFormFieldLabelComponent } from '../form-field/components/label/form-field-label.component';
import { IgntFormFieldTranslationsDirective } from '../form-field/form-field-translations.directive';
import { IGNT_ERROR_STATE_MATCHER } from '../form-field/models/error-state-matcher.model';
import type { IgntFormFieldIds } from '../form-field/models/form-field.model';
import { igntFormFieldErrorText } from '../form-field/utils/form-field-error.util';
import { igntFormFieldIds } from '../form-field/utils/form-field-ids.util';
import { IGNT_CHECKBOX_GROUP, type IgntCheckboxGroupContext, type IgntCheckboxGroupOrientation } from './models/checkbox-group.model';
import { igntCheckboxGroupToggle } from './utils/checkbox-group.util';

/**
 * Lets users pick any number of options that answer one question, such as "Which languages do you speak?".
 *
 * ### When to use
 * - The user can pick any number of options from a short, visible list, as part of a form that is submitted later
 * - A filter panel where several values of the same field can apply at once
 *
 * ### When NOT to use
 * - Only one option can be chosen → use a [Radio Group](?path=/docs/components-radio-group--docs) instead
 * - A long list, or one the user needs to search → use a [Select](?path=/docs/components-select--docs) with `multiple` instead
 * - A single yes or no → use a [Checkbox](?path=/docs/components-checkbox--docs) on its own instead
 * - Horizontal options that do not fit in one row, or labels longer than a few words → use the vertical orientation
 *   instead
 *
 * It renders its own label, hint and one error message for the whole group, and binds to Signal Forms, reactive forms,
 * `ngModel` or `[(value)]`. The options are `ignt-checkbox` elements with a `value`, projected into it, and the group's
 * value is the list of the checked options' values, in the order the options are shown.
 *
 * ### Accessibility
 * The group has `role="group"` and is named by its label, also while `showLabel` hides it. It is described by the
 * error, or by the hint when there is no error. It sets `aria-invalid` while it shows the error state and
 * `aria-disabled` while it is disabled.
 *
 * ### Related
 * **Alternatives**
 * - [Radio Group](?path=/docs/components-radio-group--docs): exactly one option from a short list
 * - [Select](?path=/docs/components-select--docs): several values from a long list in a panel
 * **Composes**
 * - [Checkbox](?path=/docs/components-checkbox--docs): one per option
 * - [Tooltip](?path=/docs/components-tooltip--docs): the text of the label's info button
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(focusout)': 'onFocusout($event)',
    '[attr.aria-describedby]': 'describedBy()',
    '[attr.aria-disabled]': 'ariaDisabled()',
    '[attr.aria-invalid]': 'ariaInvalid()',
    '[attr.aria-labelledby]': 'labelId',
    '[class.ignt-checkbox-group--align-with-fields]': 'isAlignedWithFields()',
    '[class.ignt-checkbox-group--disabled]': 'isDisabled()',
    '[class.ignt-checkbox-group--horizontal]': 'isHorizontal()',
    '[class.ignt-checkbox-group--invalid]': 'hasErrorState()',
    '[class.ignt-checkbox-group--medium]': 'isMedium()',
    class: 'ignt-checkbox-group',
    role: 'group',
  },
  hostDirectives: [IgntFormFieldTranslationsDirective, IgntUUIDDirective],
  imports: [IgntFormFieldFooterComponent, IgntFormFieldLabelComponent],
  providers: [
    {
      provide: IGNT_CHECKBOX_GROUP,
      useFactory: (): IgntCheckboxGroupContext => inject(IgntCheckboxGroupComponent).context,
    },
  ],
  selector: 'ignt-checkbox-group',
  standalone: true,
  styleUrl: './checkbox-group.component.scss',
  templateUrl: './checkbox-group.component.html',
})
export class IgntCheckboxGroupComponent<T> implements ControlValueAccessor, DoCheck {
  static readonly horizontal: IgntCheckboxGroupOrientation = 'horizontal';
  static readonly medium: IgntCheckboxSize = 'medium';
  static readonly trueAttribute = 'true';

  readonly #errorStateMatcher = inject(IGNT_ERROR_STATE_MATCHER);
  readonly #ngControl = inject(NgControl, { optional: true, self: true });
  readonly #translations = inject(IgntFormFieldTranslationsDirective).translations;
  readonly #uuid: string = inject(IgntUUIDDirective).uuid;
  readonly #isDirty = signal(false);
  readonly #isFormDisabled = signal(false);
  #onChange: (value: readonly T[]) => void = () => undefined;
  #onTouched: () => void = () => undefined;

  /**
   * Names the group: the question its options answer. Read as the accessible name of the group; shown above the
   * options unless `showLabel` is off.
   */
  readonly label = input.required<string>();

  /**
   * Gives a horizontal row of options the height of a form field box of the same size, so the label and the message
   * line up with those of a field next to the group in the same row. Leave it off for a group on its own line: it only
   * adds space there. No effect on a vertical group.
   */
  readonly alignWithFields = input(false, { transform: booleanAttribute });

  /**
   * Prevents changing any option. With reactive forms or `ngModel`, disable the form control instead. With Signal
   * Forms, use `disabled()` in the schema: Angular does not allow a `[disabled]` binding next to `[formField]`.
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Text of the error, shown under the options while the group is in error. Without it the group shows the text of
   * the form's first error.
   */
  readonly errorMessage = input<string>('');

  /**
   * Shows the group in error whatever the form says, for errors a form does not hold.
   */
  readonly hasError = input(false, { transform: booleanAttribute });

  /**
   * Help text under the options. Hidden while the error shows.
   */
  readonly hint = input<string>('');

  /**
   * Text of an info button after the label. No button when empty.
   */
  readonly infoTooltip = input<string>('');

  /**
   * How the options are laid out.
   * - `vertical`: stacked, one per line. The default.
   * - `horizontal`: side by side, wrapping onto the next line when they do not fit, for two or three short options.
   */
  readonly orientation = input<IgntCheckboxGroupOrientation>('vertical');

  /**
   * Shows the value without letting it change: the options stay focusable and are announced as read-only. With Signal
   * Forms, use `readonly()` in the schema.
   */
  readonly readonly = input(false, { transform: booleanAttribute });

  /**
   * Shows the label above the options. Off, the label is hidden visually and still names the group, for a group that
   * already sits under a heading that says the same.
   */
  readonly showLabel = input(true, { transform: booleanAttribute });

  /**
   * Type size of every option's label and description.
   * - `large`: the default, for forms.
   * - `medium`: for dense areas such as filters.
   */
  readonly size = input<IgntCheckboxSize>('large');

  /**
   * The checked options' values, in the order the options are shown. Values with no option are kept after them.
   * Two-way bindable (`[(value)]`) together with `valueChange`. With a form, bind the form instead.
   */
  readonly value = input<readonly T[]>([]);

  /**
   * Emits the new value when the user checks or unchecks an option, never when a parent or a form writes it.
   */
  readonly valueChange = output<readonly T[]>();

  protected readonly options = contentChildren<IgntCheckboxComponent<T>>(IgntCheckboxComponent, { descendants: true });

  readonly #value = linkedSignal<readonly T[]>(() => this.value());

  readonly #formState = new IgntFormControlState({
    dirty: this.#isDirty.asReadonly(),
    disabled: computed(() => this.disabled() || this.#isFormDisabled()),
    readonly: this.readonly,
    required: signal(false).asReadonly(),
    value: this.#value,
  });

  protected readonly labelId = `ignt-checkbox-group-label-${this.#uuid}`;
  protected readonly ids: IgntFormFieldIds = igntFormFieldIds(`ignt-checkbox-group-${this.#uuid}`);
  protected readonly isDisabled: Signal<boolean> = this.#formState.disabled;
  protected readonly isReadonly: Signal<boolean> = this.#formState.readonly;
  protected readonly isRequired: Signal<boolean> = this.#formState.required;
  protected readonly infoButtonLabel: Signal<string> = computed(() => this.#translations().infoButtonLabel);
  protected readonly isRequiredShown: Signal<boolean> = computed(() => this.showLabel() && this.isRequired());
  protected readonly labelInfoTooltip: Signal<string> = computed(() => (this.showLabel() ? this.infoTooltip() : ''));
  protected readonly isHorizontal: Signal<boolean> = computed(() => this.orientation() === IgntCheckboxGroupComponent.horizontal);

  protected readonly isMedium: Signal<boolean> = computed(() => this.size() === IgntCheckboxGroupComponent.medium);

  protected readonly isAlignedWithFields: Signal<boolean> = computed(() => this.isHorizontal() && this.alignWithFields());

  readonly #isReportingControlErrors: Signal<boolean> = computed(
    () =>
      this.hasError() ||
      this.#errorStateMatcher.isErrorState({
        isDirty: this.#formState.dirty(),
        isInvalid: this.#formState.invalid(),
        isPending: this.#formState.pending(),
        isSubmitted: this.#formState.submitted(),
        isTouched: this.#formState.touched(),
      }),
  );

  protected readonly hasErrorState: Signal<boolean> = computed(
    () => !this.isReadonly() && !this.isDisabled() && this.#isReportingControlErrors(),
  );

  protected readonly errorText: Signal<string> = computed(() =>
    this.hasErrorState() ? igntFormFieldErrorText(this.errorMessage(), this.#formState.errors(), this.#translations()) : '',
  );

  protected readonly hintText: Signal<string> = computed(() => (this.hasErrorState() ? '' : this.hint()));

  protected readonly describedBy: Signal<string | null> = computed(() => {
    if (this.errorText() !== '') {
      return this.ids.error;
    }
    return this.hintText() === '' ? null : this.ids.hint;
  });

  protected readonly ariaDisabled: Signal<string | null> = computed(() =>
    this.isDisabled() ? IgntCheckboxGroupComponent.trueAttribute : null,
  );
  protected readonly ariaInvalid: Signal<string | null> = computed(() =>
    this.hasErrorState() ? IgntCheckboxGroupComponent.trueAttribute : null,
  );

  /**
   * @internal What the projected `ignt-checkbox` options read.
   */
  readonly context: IgntCheckboxGroupContext = {
    isDisabled: this.isDisabled,
    isInvalid: this.hasErrorState,
    isReadonly: this.isReadonly,
    size: this.size,
    value: this.#value.asReadonly(),
    toggle: (value: unknown, isChecked: boolean): void => {
      this.#toggle(value as T, isChecked);
    },
  };

  constructor() {
    if (this.#ngControl !== null) {
      this.#ngControl.valueAccessor = this;
    }
  }

  ngDoCheck(): void {
    this.#formState.check();
  }

  registerOnChange(onChange: (value: readonly T[]) => void): void {
    this.#onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.#onTouched = onTouched;
  }

  setDisabledState(isDisabled: boolean): void {
    this.#isFormDisabled.set(isDisabled);
  }

  writeValue(value: readonly T[] | null | undefined): void {
    this.#value.set(value ?? []);
  }

  protected onFocusout(event: FocusEvent): void {
    const host: EventTarget | null = event.currentTarget;
    const next: EventTarget | null = event.relatedTarget;
    if (host instanceof Node && next instanceof Node && host.contains(next)) {
      return;
    }
    this.#onTouched();
  }

  #toggle(optionValue: T, isChecked: boolean): void {
    if (this.isDisabled() || this.isReadonly()) {
      return;
    }
    const optionValues: readonly T[] = this.options()
      .map((option: IgntCheckboxComponent<T>) => option.value())
      .filter((value: T | undefined): value is T => value !== undefined);
    const next: readonly T[] = igntCheckboxGroupToggle(this.#value(), optionValues, optionValue, isChecked);
    this.#value.set(next);
    this.#isDirty.set(true);
    this.#onChange(next);
    this.valueChange.emit(next);
  }
}
