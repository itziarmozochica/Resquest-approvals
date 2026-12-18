import {
  afterEveryRender,
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  isDevMode,
  linkedSignal,
  model,
  output,
  signal,
  viewChild,
  type DoCheck,
  type ElementRef,
  type Signal,
} from '@angular/core';
import { NgControl, type ControlValueAccessor } from '@angular/forms';

import { IgntUUIDDirective } from '../../core/directives/uuid.directive';
import { IgntCheckboxIndicatorComponent } from '../../selection/checkbox-indicator/checkbox-indicator.component';
import { IGNT_CHECKBOX_GROUP, type IgntCheckboxGroupContext } from '../checkbox-group/models/checkbox-group.model';
import { IgntFormControlState } from '../form-control-state/form-control-state';
import { IgntFormFieldFooterComponent } from '../form-field/components/footer/form-field-footer.component';
import { IgntFormFieldTranslationsDirective } from '../form-field/form-field-translations.directive';
import { IGNT_ERROR_STATE_MATCHER } from '../form-field/models/error-state-matcher.model';
import type { IgntFormFieldControlError } from '../form-field/models/form-field-control.model';
import type { IgntFormFieldIds } from '../form-field/models/form-field.model';
import { igntFormFieldErrorText } from '../form-field/utils/form-field-error.util';
import { igntFormFieldIds } from '../form-field/utils/form-field-ids.util';
import type { IgntCheckboxSize } from './models/checkbox.model';

/**
 * Lets the user turn one option on or off, as part of a form that is saved or submitted later. It shows a label, an
 * optional description and its own error message under it, and a mixed state for a choice that covers several items.
 *
 * ### When to use
 * - A consent the user must tick before submitting, such as accepting the terms
 * - One option of a list where the user can choose several: place one per option inside a
 *   [Checkbox Group](?path=/docs/components-checkbox-group--docs) and set `value`
 * - A row selection or a select-all in a table, with no visible text: set `ariaLabel`
 * - A select-all that covers several items when only some of them are chosen: set `indeterminate`
 *
 * ### When NOT to use
 * - A setting that takes effect right away → use a [Switch](?path=/docs/components-switch--docs) instead
 * - Several values from a long list → use a [Select](?path=/docs/components-select--docs) instead
 *
 * ### Related
 * **Alternatives**
 * - [Switch](?path=/docs/components-switch--docs): an on/off setting that applies without a submit
 * - [Select](?path=/docs/components-select--docs): one or several values from a list in a panel
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.ignt-checkbox--checked]': 'isChecked()',
    '[class.ignt-checkbox--danger]': 'isDanger()',
    '[class.ignt-checkbox--disabled]': 'isDisabled()',
    '[class.ignt-checkbox--indeterminate]': 'indeterminate()',
    '[class.ignt-checkbox--medium]': 'isMedium()',
    '[class.ignt-checkbox--readonly]': 'isReadonly()',
    class: 'ignt-checkbox',
  },
  hostDirectives: [IgntFormFieldTranslationsDirective, IgntUUIDDirective],
  imports: [IgntCheckboxIndicatorComponent, IgntFormFieldFooterComponent],
  selector: 'ignt-checkbox',
  standalone: true,
  styleUrl: './checkbox.component.scss',
  templateUrl: './checkbox.component.html',
})
export class IgntCheckboxComponent<T = unknown> implements ControlValueAccessor, DoCheck {
  static readonly medium: IgntCheckboxSize = 'medium';

  readonly #errorStateMatcher = inject(IGNT_ERROR_STATE_MATCHER);
  readonly #group: IgntCheckboxGroupContext | null = inject(IGNT_CHECKBOX_GROUP, { optional: true });
  readonly #ngControl = inject(NgControl, { optional: true, self: true });
  readonly #translations = inject(IgntFormFieldTranslationsDirective).translations;
  readonly #uuid = inject(IgntUUIDDirective).uuid;
  readonly #isDirty = signal(false);
  readonly #isFormDisabled = signal(false);
  readonly #hasProjectedText = signal(false);
  #onChange: (value: boolean) => void = () => undefined;
  #onTouched: () => void = () => undefined;

  /**
   * Shows the mixed state, for a choice that covers several items when only some of them are chosen, such as a
   * select-all. The caller owns it; the first toggle by the user clears it and checks the box. Two-way bindable.
   */
  readonly indeterminate = model(false);

  /**
   * Accessible name of a checkbox with no visible text, such as a table row selection. Ignored when `label` is set or
   * text is projected, because the visible label names the control.
   */
  readonly ariaLabel = input<string | undefined>(undefined);

  /**
   * Whether the checkbox is ticked. Two-way bindable (`[(checked)]`) together with `checkedChange`.
   */
  readonly checked = input(false);

  /**
   * Secondary text under the label, such as what ticking the option implies. Clicking it toggles the checkbox too.
   */
  readonly description = input<string>('');

  /**
   * Prevents toggling and takes the checkbox out of the tab order. With reactive forms or `ngModel`, disable the form
   * control instead. With Signal Forms, use `disabled()` in the schema: the field writes its state here, and Angular
   * does not allow a `[disabled]` binding next to `[formField]`.
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Error text that wins over the text carried by the error and over the registered text for its key.
   */
  readonly errorMessage = input<string>('');

  /**
   * Shows the error state for a checkbox bound to no form, where nothing else can report it. Shows `errorMessage`, or
   * a generic text when it is empty.
   */
  readonly hasError = input(false, { transform: booleanAttribute });

  /**
   * Visible text naming the option. For text with a link or other markup, leave it empty and project the content
   * instead: it names the checkbox the same way.
   */
  readonly label = input<string>('');

  /**
   * Shows the value without letting it change: the checkbox keeps the focus and is announced as read-only. With Signal
   * Forms, use `readonly()` in the schema: the field writes its state here, and Angular does not allow a `[readonly]`
   * binding next to `[formField]`.
   */
  readonly readonly = input(false, { transform: booleanAttribute });

  /**
   * Type size of the label and the description.
   * - `large` — the default, for forms.
   * - `medium` — for dense areas such as filters and tables, next to medium form fields.
   *
   * Inside a checkbox group the group's `size` applies instead.
   */
  readonly size = input<IgntCheckboxSize>('large');

  /**
   * What a checkbox group's value holds while this option is checked. Compared with `Object.is`, so use ids, not
   * objects rebuilt on every load. Read only inside an `ignt-checkbox-group`, which then owns the checked state.
   */
  readonly value = input<T | undefined>(undefined);

  /**
   * Emits the new value when the user toggles the checkbox, never when a parent or a form writes it.
   */
  readonly checkedChange = output<boolean>();

  protected readonly control = viewChild.required<ElementRef<HTMLInputElement>>('control');

  protected readonly labelElement = viewChild.required<ElementRef<HTMLElement>>('labelElement');

  readonly #checked = linkedSignal<boolean>(() => this.checked());

  protected readonly isChecked: Signal<boolean> = computed(() =>
    this.#group === null ? this.#checked() : this.#group.value().some((item: unknown) => Object.is(item, this.value())),
  );

  readonly #formState = new IgntFormControlState({
    dirty: this.#isDirty.asReadonly(),
    disabled: computed(() => this.disabled() || this.#isFormDisabled()),
    readonly: this.readonly,
    required: signal(false).asReadonly(),
    value: this.#checked,
  });

  protected readonly controlId = `ignt-checkbox-control-${this.#uuid}`;

  protected readonly descriptionId = `ignt-checkbox-description-${this.#uuid}`;

  protected readonly ids: IgntFormFieldIds = igntFormFieldIds(this.controlId);

  protected readonly labelId = `ignt-checkbox-label-${this.#uuid}`;

  protected readonly isDisabled: Signal<boolean> = computed(() => this.#formState.disabled() || (this.#group?.isDisabled() ?? false));

  protected readonly isMedium: Signal<boolean> = computed(() => (this.#group?.size() ?? this.size()) === IgntCheckboxComponent.medium);

  protected readonly isReadonly: Signal<boolean> = computed(() => this.#formState.readonly() || (this.#group?.isReadonly() ?? false));

  protected readonly isRequired: Signal<boolean> = this.#formState.required;

  protected readonly hasDescription: Signal<boolean> = computed(() => this.description() !== '');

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
    () => this.#group === null && !this.isReadonly() && !this.isDisabled() && (this.hasError() || this.#isReportingControlErrors()),
  );

  protected readonly isDanger: Signal<boolean> = computed(() =>
    this.#group === null ? this.hasErrorState() : this.#group.isInvalid() && !this.isDisabled(),
  );

  protected readonly errorText: Signal<string> = computed(() => {
    if (!this.hasErrorState()) {
      return '';
    }
    const errors: readonly IgntFormFieldControlError[] = this.#isReportingControlErrors() ? this.#formState.errors() : [];
    return igntFormFieldErrorText(this.errorMessage(), errors, this.#translations());
  });

  protected readonly accessibleLabel: Signal<string | null> = computed(() =>
    this.label() === '' && !this.#hasProjectedText() ? (this.ariaLabel() ?? null) : null,
  );

  protected readonly labelledBy: Signal<string | null> = computed(() => (this.accessibleLabel() === null ? this.labelId : null));

  protected readonly describedBy: Signal<string | null> = computed(() => {
    const ids: readonly string[] = [this.hasDescription() ? this.descriptionId : '', this.errorText() === '' ? '' : this.ids.error].filter(
      (id: string) => id !== '',
    );
    return ids.length === 0 ? null : ids.join(' ');
  });

  constructor() {
    if (this.#ngControl !== null) {
      this.#ngControl.valueAccessor = this;
    }
    afterEveryRender({
      read: () => {
        this.#hasProjectedText.set(this.label() === '' && this.labelElement().nativeElement.textContent.trim() !== '');
      },
    });
    if (isDevMode()) {
      afterNextRender(() => {
        this.#warnWhenUnnamed();
      });
    }
  }

  /**
   * Moves the focus to the checkbox.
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
    this.#checked.set(value === true);
  }

  protected onBlur(): void {
    this.#onTouched();
  }

  protected onChange(): void {
    const isChecked: boolean = this.control().nativeElement.checked;
    if (this.#group !== null && this.value() === undefined) {
      // An option with no value cannot enter the group's value, so undo the native toggle the binding will not undo.
      this.control().nativeElement.checked = this.isChecked();
      return;
    }
    if (this.indeterminate()) {
      this.indeterminate.set(false);
    }
    if (this.#group !== null) {
      this.#group.toggle(this.value(), isChecked);
      this.checkedChange.emit(isChecked);
      return;
    }
    this.#checked.set(isChecked);
    this.#isDirty.set(true);
    this.#onChange(isChecked);
    this.checkedChange.emit(isChecked);
  }

  protected onClick(event: MouseEvent): void {
    if (this.isReadonly()) {
      event.preventDefault();
    }
  }

  #warnWhenUnnamed(): void {
    const hasText: boolean = this.labelElement().nativeElement.textContent.trim() !== '';
    if (!hasText && (this.ariaLabel() ?? '') === '') {
      console.warn('ignt-checkbox has no accessible name: set `label`, project text or set `ariaLabel`.');
    }
  }
}
