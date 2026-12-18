import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  linkedSignal,
  model,
  signal,
  type DoCheck,
  type Signal,
} from '@angular/core';
import { NgControl, type ControlValueAccessor } from '@angular/forms';

import { IgntUUIDDirective } from '../../core/directives/uuid.directive';
import { I18N_DIRECTION } from '../../core/tokens/i18n-direction.token';
import { IgntFormControlState } from '../form-control-state/form-control-state';
import { IgntFormFieldFooterComponent } from '../form-field/components/footer/form-field-footer.component';
import { IgntFormFieldLabelComponent } from '../form-field/components/label/form-field-label.component';
import { IgntFormFieldTranslationsDirective } from '../form-field/form-field-translations.directive';
import { IGNT_ERROR_STATE_MATCHER } from '../form-field/models/error-state-matcher.model';
import type { IgntFormFieldIds } from '../form-field/models/form-field.model';
import { igntFormFieldErrorText } from '../form-field/utils/form-field-error.util';
import { igntFormFieldIds } from '../form-field/utils/form-field-ids.util';
import {
  IGNT_RADIO_GROUP,
  type IgntRadioGroupContext,
  type IgntRadioGroupOrientation,
  type IgntRadioSize,
} from './models/radio-group.model';
import { igntRadioGroupStep } from './utils/radio-group.util';

/**
 * Lets users pick exactly one option from a short list that stays visible, such as a delivery method.
 *
 * ### When to use
 * - Choosing one of two to six options where seeing them all side by side helps, such as a delivery method
 * - A required choice with no sensible default, where the group starts with nothing checked
 *
 * ### When NOT to use
 * - Users can pick several options → use a [Checkbox Group](?path=/docs/components-checkbox-group--docs) instead
 * - Many options, or options loaded from the server → use [Select](?path=/docs/components-select--docs) instead
 * - A setting that is on or off and applies at once → use [Switch](?path=/docs/components-switch--docs) instead
 * - Options that need a card with media, prices or availability → use [Option Tile](?path=/docs/components-option-tile--docs) instead
 * - Switching between views of the same content → use [Segmented Control](?path=/docs/components-segmented-control--docs) instead
 * - Horizontal options that do not fit in one row, or labels longer than a few words → use the vertical orientation
 *   instead
 *
 * It renders its own label, hint and error, and binds to Signal Forms, reactive forms, `ngModel` or `[(value)]`. The
 * options are `ignt-radio` elements projected into it.
 *
 * ### Accessibility
 * The group has `role="radiogroup"` and is named by its label, also while `showLabel` hides it. It is described by the
 * error, or by the hint when there is no error, and carries `aria-orientation`, `aria-required`, `aria-readonly`,
 * `aria-invalid` and `aria-disabled` to match its state. Each option is a native radio input named by its label and
 * described by its description. The arrow keys move the focus to the next or the previous enabled option, wrapping at
 * the ends, and check it unless the group is read-only. Arrow Left and Arrow Right swap in a right-to-left page.
 *
 * ### Related
 * **Alternatives**
 * - [Select](?path=/docs/components-select--docs): the same single choice behind a panel, for long lists
 * - [Segmented Control](?path=/docs/components-segmented-control--docs): a compact choice of view or mode
 * - [Option Tile](?path=/docs/components-option-tile--docs): a choice drawn as cards
 * **Composes**
 * - [Tooltip](?path=/docs/components-tooltip--docs): the text of the label's info button
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(focusout)': 'onFocusout($event)',
    '(keydown)': 'onKeydown($event)',
    '[attr.aria-describedby]': 'describedBy()',
    '[attr.aria-disabled]': 'ariaDisabled()',
    '[attr.aria-invalid]': 'ariaInvalid()',
    '[attr.aria-labelledby]': 'labelId',
    '[attr.aria-orientation]': 'orientation()',
    '[attr.aria-readonly]': 'ariaReadonly()',
    '[attr.aria-required]': 'ariaRequired()',
    '[class.ignt-radio-group--align-with-fields]': 'isAlignedWithFields()',
    '[class.ignt-radio-group--disabled]': 'isDisabled()',
    '[class.ignt-radio-group--horizontal]': 'isHorizontal()',
    '[class.ignt-radio-group--invalid]': 'hasErrorState()',
    '[class.ignt-radio-group--medium]': 'isMedium()',
    class: 'ignt-radio-group',
    role: 'radiogroup',
  },
  hostDirectives: [IgntFormFieldTranslationsDirective, IgntUUIDDirective],
  imports: [IgntFormFieldFooterComponent, IgntFormFieldLabelComponent],
  providers: [
    {
      provide: IGNT_RADIO_GROUP,
      useFactory: (): IgntRadioGroupContext => inject(IgntRadioGroupComponent).context,
    },
  ],
  selector: 'ignt-radio-group',
  standalone: true,
  styleUrl: './radio-group.component.scss',
  templateUrl: './radio-group.component.html',
})
export class IgntRadioGroupComponent<T> implements ControlValueAccessor, DoCheck {
  static readonly horizontal: IgntRadioGroupOrientation = 'horizontal';
  static readonly medium: IgntRadioSize = 'medium';
  static readonly trueAttribute = 'true';

  readonly #direction = inject(I18N_DIRECTION);
  readonly #errorStateMatcher = inject(IGNT_ERROR_STATE_MATCHER);
  readonly #host: ElementRef<HTMLElement> = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly #ngControl = inject(NgControl, { optional: true, self: true });
  readonly #translations = inject(IgntFormFieldTranslationsDirective).translations;
  readonly #uuid: string = inject(IgntUUIDDirective).uuid;
  readonly #isDirty = signal(false);
  readonly #isFormDisabled = signal(false);
  #onChange: (value: T | null) => void = () => undefined;
  #onTouched: () => void = () => undefined;

  /**
   * Names the group. Read as the accessible name of the radiogroup; shown above the options unless `showLabel` is off.
   */
  readonly label = input.required<string>();

  /**
   * Value of the checked option, `null` when none is. Two-way bindable (`[(value)]`). With a form, bind the form
   * instead.
   */
  readonly value = model<T | null>(null);

  /**
   * Gives a horizontal row of options the height of a form field box of the same size, so the label and the message
   * line up with those of a field next to the group in the same row. Leave it off for a group on its own line: it only
   * adds space there. No effect on a vertical group.
   */
  readonly alignWithFields = input(false, { transform: booleanAttribute });

  /**
   * Prevents choosing any option. With reactive forms or `ngModel`, disable the form control instead. With Signal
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
   * - `horizontal`: side by side, wrapping onto the next line when they do not fit.
   */
  readonly orientation = input<IgntRadioGroupOrientation>('vertical');

  /**
   * Shows the value without letting it change: the options stay focusable and announced, but neither clicks nor keys
   * check another one. With Signal Forms, use `readonly()` in the schema.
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
  readonly size = input<IgntRadioSize>('large');

  readonly #value = linkedSignal<T | null>(() => this.value());

  readonly #formState = new IgntFormControlState({
    dirty: this.#isDirty.asReadonly(),
    disabled: computed(() => this.disabled() || this.#isFormDisabled()),
    readonly: this.readonly,
    required: signal(false).asReadonly(),
    value: this.#value,
  });

  protected readonly labelId = `ignt-radio-group-label-${this.#uuid}`;
  protected readonly ids: IgntFormFieldIds = igntFormFieldIds(`ignt-radio-group-${this.#uuid}`);
  protected readonly isDisabled: Signal<boolean> = this.#formState.disabled;
  protected readonly isReadonly: Signal<boolean> = this.#formState.readonly;
  protected readonly isRequired: Signal<boolean> = this.#formState.required;
  protected readonly infoButtonLabel: Signal<string> = computed(() => this.#translations().infoButtonLabel);
  protected readonly isRequiredShown: Signal<boolean> = computed(() => this.showLabel() && this.isRequired());
  protected readonly labelInfoTooltip: Signal<string> = computed(() => (this.showLabel() ? this.infoTooltip() : ''));
  protected readonly isHorizontal: Signal<boolean> = computed(() => this.orientation() === IgntRadioGroupComponent.horizontal);
  protected readonly isMedium: Signal<boolean> = computed(() => this.size() === IgntRadioGroupComponent.medium);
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
    this.isDisabled() ? IgntRadioGroupComponent.trueAttribute : null,
  );
  protected readonly ariaInvalid: Signal<string | null> = computed(() =>
    this.hasErrorState() ? IgntRadioGroupComponent.trueAttribute : null,
  );
  protected readonly ariaReadonly: Signal<string | null> = computed(() =>
    this.isReadonly() ? IgntRadioGroupComponent.trueAttribute : null,
  );
  protected readonly ariaRequired: Signal<string | null> = computed(() =>
    this.isRequired() ? IgntRadioGroupComponent.trueAttribute : null,
  );

  /**
   * @internal What the projected `ignt-radio` options read.
   */
  readonly context: IgntRadioGroupContext = {
    isDisabled: this.isDisabled,
    isInvalid: this.hasErrorState,
    isReadonly: this.isReadonly,
    name: `ignt-radio-group-${this.#uuid}`,
    size: this.size,
    value: computed(() => this.#formState.value()),
    select: (value: unknown): void => {
      this.#select(value as T);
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

  registerOnChange(onChange: (value: T | null) => void): void {
    this.#onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.#onTouched = onTouched;
  }

  setDisabledState(isDisabled: boolean): void {
    this.#isFormDisabled.set(isDisabled);
  }

  writeValue(value: T | null | undefined): void {
    this.#value.set(value ?? null);
  }

  protected onFocusout(event: FocusEvent): void {
    const host: EventTarget | null = event.currentTarget;
    const next: EventTarget | null = event.relatedTarget;
    if (host instanceof Node && next instanceof Node && host.contains(next)) {
      return;
    }
    this.#onTouched();
  }

  protected onKeydown(event: KeyboardEvent): void {
    const step: -1 | 0 | 1 = igntRadioGroupStep(event, this.#direction());
    const current: EventTarget | null = event.target;
    if (step === 0 || !(current instanceof HTMLInputElement) || current.name !== this.context.name) {
      return;
    }
    const radios: readonly HTMLInputElement[] = Array.from(
      this.#host.nativeElement.querySelectorAll<HTMLInputElement>(`input[name="${this.context.name}"]:not(:disabled)`),
    );
    const index: number = radios.indexOf(current);
    if (index === -1) {
      return;
    }
    event.preventDefault();
    const next: HTMLInputElement = radios[(index + step + radios.length) % radios.length];
    next.focus();
    if (!this.isReadonly()) {
      next.click();
    }
  }

  #select(value: T): void {
    if (value === null || this.isDisabled() || this.isReadonly() || Object.is(this.#value(), value)) {
      return;
    }
    this.#value.set(value);
    this.value.set(value);
    this.#isDirty.set(true);
    this.#onChange(value);
  }
}
