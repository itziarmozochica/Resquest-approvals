import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  linkedSignal,
  model,
  output,
  signal,
  untracked,
  viewChild,
  type DoCheck,
  type Signal,
  type TemplateRef,
} from '@angular/core';
import { NgControl, type ControlValueAccessor } from '@angular/forms';

import { IgntIconComponent, type IgntIconName } from '@ignite/icon';
import type { CountryCode } from 'libphonenumber-js';

import { IgntUUIDDirective } from '../../core/directives/uuid.directive';
import { I18N_DIRECTION } from '../../core/tokens/i18n-direction.token';
import { I18N_LOCALE } from '../../core/tokens/i18n-locale.token';
import { IgntFormControlState } from '../form-control-state/form-control-state';
import { IgntFormFieldComponent } from '../form-field/form-field.component';
import {
  IGNT_FORM_FIELD_CONTROL,
  type IgntFormFieldControl,
  type IgntFormFieldControlError,
} from '../form-field/models/form-field-control.model';
import { IgntSelectPanelComponent } from '../select/components/select-panel/select-panel.component';
import type { IgntSelectStatusRow } from '../select/models/select-row.model';
import type { IgntSelectTranslations } from '../select/models/select-translations';
import type { IgntSelectOption, IgntSelectOptions } from '../select/models/select.model';
import { IgntSelectKeyboard } from '../select/select-keyboard';
import { IgntSelectOverlay } from '../select/select-overlay';
import { IgntSelectSearch } from '../select/select-search';
import { IgntSelectTranslationsDirective } from '../select/select-translations.directive';
import { IgntInputPhoneValidatorDirective } from './directives/input-phone-validator.directive';
import { IgntInputPhoneTranslationsDirective } from './input-phone-translations.directive';
import {
  IGNT_PHONE_NUMBER_ERROR_KIND,
  type IgntInputPhoneState,
  type IgntPhoneCountry,
  type IgntPhoneNumberProblem,
} from './models/input-phone.model';
import {
  igntChangePhoneCountry,
  igntPhoneCaretAfterDigits,
  igntPhoneCountries,
  igntPhoneCountryCode,
  igntPhoneCountryGroups,
  igntPhoneDigitsBefore,
  igntPhoneExample,
  igntPhoneNumberProblem,
  igntPhoneStateFromValue,
  igntReadPhoneInput,
} from './utils/input-phone.util';

/**
 * Lets users enter a phone number with its country, such as the phone of a customer, a guest or a signer.
 *
 * ### When to use
 * - A contact phone inside a [Form field](?path=/docs/components-form-field--docs), such as the phone of a customer, a
 *   guest or a signer
 *
 * ### When NOT to use
 * - A country on its own, such as the country of an address → [Select](?path=/docs/components-select--docs) instead
 * - A verification code sent by SMS → [Input Text](?path=/docs/components-input-text--docs) instead
 *
 * A button opens a searchable list of countries; the calling code of the chosen country sits before the national
 * number, formatted as it is typed. The form receives one string, the number in E.164 (`+34600123456`) once it is
 * complete, and `''` while nothing is typed. Typing or pasting a number that starts with `+` or `00` switches the
 * country to the number's. It binds with Signal Forms, reactive forms, `ngModel` or a two-way `value`, and validates
 * the number itself under reactive forms and `ngModel`; under Signal Forms, add `igntPhoneNumber(path)` to the schema.
 *
 * ### Accessibility
 * The country button is named after the chosen country and its calling code, and has `aria-haspopup="dialog"`,
 * `aria-expanded` and, while the list is open, `aria-controls`. The flag, the globe and the calling code in the box
 * are hidden from assistive technology. The number is a native `tel` input with `autocomplete="tel"`; it is described
 * by the messages of the [Form field](?path=/docs/components-form-field--docs) and carries `aria-invalid` and
 * `aria-required`. A polite live region announces the new country when a typed or pasted number changes it, and the
 * number of results while the user searches the list. Translate the literals with `IGNT_INPUT_PHONE_TRANSLATIONS`.
 *
 * ### Related
 * **Alternatives**
 * - [Input Text](?path=/docs/components-input-text--docs): free text with `type="tel"`, when the number keeps whatever
 *   format people type
 *
 * **Composes**
 * - [Form field](?path=/docs/components-form-field--docs): the shell that renders its label, box and messages
 * - [Select](?path=/docs/components-select--docs): the searchable panel of the country list
 * - [Icon](?path=/docs/components-icon--docs): the chevron and the globe of the country button
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(mousedown)': 'onMousedown($event)',
    '[attr.id]': 'null',
    '[class.ignt-input-phone--disabled]': 'isDisabled()',
    '[class.ignt-input-phone--readonly]': 'isReadonly()',
    class: 'ignt-input-phone',
  },
  hostDirectives: [
    IgntInputPhoneTranslationsDirective,
    IgntInputPhoneValidatorDirective,
    IgntSelectTranslationsDirective,
    IgntUUIDDirective,
  ],
  imports: [IgntIconComponent, IgntSelectPanelComponent],
  providers: [
    { provide: IGNT_FORM_FIELD_CONTROL, useFactory: (): IgntFormFieldControl => inject(IgntInputPhoneComponent).formFieldControl },
  ],
  selector: 'ignt-input-phone',
  standalone: true,
  styleUrl: './input-phone.component.scss',
  templateUrl: './input-phone.component.html',
})
export class IgntInputPhoneComponent implements ControlValueAccessor, DoCheck {
  static readonly chevronDown: IgntIconName = 'chevron-down';
  static readonly chevronUp: IgntIconName = 'chevron-up';
  static readonly dialog = 'dialog';
  static readonly globe: IgntIconName = 'globe';
  static readonly insertText = 'insertText';
  static readonly allowedText = /^[\d\s+()-]*$/u;
  static readonly labelRestingSelector = '.ignt-form-field--label-resting';
  static readonly rtl = 'rtl';

  readonly #direction = inject(I18N_DIRECTION);
  readonly #formField = inject(IgntFormFieldComponent, { optional: true });
  readonly #generatedId = `ignt-input-phone-${inject(IgntUUIDDirective).uuid}`;
  readonly #host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #locale = inject(I18N_LOCALE);
  readonly #ngControl = inject(NgControl, { optional: true, self: true });
  protected readonly panel = viewChild<IgntSelectPanelComponent<CountryCode>>(IgntSelectPanelComponent);
  readonly #overlay = new IgntSelectOverlay({
    keydown: (event: KeyboardEvent): void => {
      this.panel()?.handleOverlayKeydown(event);
    },
    outsidePointer: (): void => {
      this.#close();
    },
  });
  readonly #selectTranslations = inject(IgntSelectTranslationsDirective).translations;
  readonly #translations = inject(IgntInputPhoneTranslationsDirective).translations;
  readonly #announcement = signal('');
  readonly #describedByIds = signal<readonly string[]>([]);
  readonly #hasErrorState = signal(false);
  readonly #isDirty = signal(false);
  readonly #isFocused = signal(false);
  readonly #isFormDisabled = signal(false);
  readonly #isKeyboardNavigation = signal(false);
  readonly #isRequiredState = signal(false);
  #onChange: (value: string) => void = () => undefined;

  #onTouched: () => void = () => undefined;

  /**
   * The phone number in E.164 once it is complete, the calling code and the typed digits while it is not, and `''`
   * while nothing is typed. Choosing a country alone gives no value.
   */
  readonly value = model<string>('');

  /**
   * Country chosen while the input is empty, as an ISO 3166-1 alpha-2 code in any case, such as `ES` or `gb`. A value
   * with a number takes the number's country instead. No country, and a globe on the button, when it is `null`.
   */
  readonly defaultCountry = input<string | null>(null);

  /**
   * Disables the country button and the number. A form control's own disabled state wins.
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Id of the number input, which the form field's label points at. Generated when it is not set.
   */
  readonly id = input(this.#generatedId, {
    transform: (value: string | null | undefined): string =>
      value === null || value === undefined || value === '' ? this.#generatedId : value,
  });

  /**
   * Text of the empty number input. Empty shows the number format of the chosen country with zeros, such as
   * `000 00 00 00`.
   */
  readonly placeholder = input<string>('');

  /**
   * Countries listed first in the country list, as ISO 3166-1 alpha-2 codes in the order they are listed. Every country
   * is still listed after them.
   */
  readonly preferredCountries = input<readonly string[]>([]);

  /**
   * Shows the country and the number without letting people change them.
   */
  readonly readonly = input(false, { transform: booleanAttribute });

  /**
   * Emits the ISO 3166-1 alpha-2 code of the country every time people change it, by picking it or by typing a number of
   * another country, or `null` when the country is cleared.
   */
  readonly countryChange = output<string | null>();

  readonly #defaultCountryCode: Signal<CountryCode | null> = computed(() => igntPhoneCountryCode(this.defaultCountry()));

  readonly #state = linkedSignal<{ defaultCountry: CountryCode | null; value: string }, IgntInputPhoneState>({
    computation: (source, previous): IgntInputPhoneState => {
      const state: IgntInputPhoneState | undefined = previous?.value;
      if (state?.value === source.value) {
        return state.value === '' && state.country === null ? { ...state, country: source.defaultCountry } : state;
      }
      return igntPhoneStateFromValue(source.value, state?.country ?? source.defaultCountry);
    },
    source: () => ({ defaultCountry: this.#defaultCountryCode(), value: this.value() }),
  });

  readonly #formState = new IgntFormControlState({
    dirty: this.#isDirty.asReadonly(),
    disabled: computed(() => this.disabled() || this.#isFormDisabled()),
    readonly: this.readonly,
    required: signal(false).asReadonly(),
    value: this.value,
  });

  readonly #errors: Signal<readonly IgntFormFieldControlError[]> = computed(() => {
    const problem: IgntPhoneNumberProblem | null = igntPhoneNumberProblem(this.value());
    const message: string = problem === null ? '' : this.#problemText(problem);
    return this.#formState
      .errors()
      .map((error: IgntFormFieldControlError) =>
        error.kind === IGNT_PHONE_NUMBER_ERROR_KIND && (error.message ?? '') === '' && message !== '' ? { ...error, message } : error,
      );
  });

  readonly #isOpen = linkedSignal<boolean, boolean>({
    computation: () => false,
    source: () => this.#formState.disabled() || this.#formState.readonly(),
  });

  readonly #countries: Signal<readonly IgntPhoneCountry[]> = computed(() => igntPhoneCountries(this.#locale));

  readonly #countryOptions: Signal<IgntSelectOptions<CountryCode>> = computed(() =>
    igntPhoneCountryGroups(this.#countries(), this.preferredCountries(), {
      all: this.#translations().allCountries,
      preferred: this.#translations().preferredCountries,
    }),
  );

  readonly #searchTranslations: Signal<IgntSelectTranslations> = computed(() => ({
    ...this.#selectTranslations(),
    noResults: this.#translations().noResults,
    searchPlaceholder: this.#translations().searchPlaceholder,
  }));

  readonly #search = new IgntSelectSearch<CountryCode>({
    hasServerSideSearch: signal(false).asReadonly(),
    isOpen: this.#isOpen,
    noResultsMessage: signal('').asReadonly(),
    options: this.#countryOptions,
    searchPlaceholder: signal('').asReadonly(),
    translations: this.#searchTranslations,
  });

  readonly #keyboard = new IgntSelectKeyboard<CountryCode>({
    close: (): void => {
      this.#close();
    },
    isReadonly: this.#formState.readonly,
    isSearchable: signal(true).asReadonly(),
    open: (): void => {
      this.#open();
    },
    panel: this.panel,
  });

  protected readonly countryButton = viewChild.required<ElementRef<HTMLButtonElement>>('countryButton');

  protected readonly numberInput = viewChild.required<ElementRef<HTMLInputElement>>('numberInput');

  protected readonly separator = viewChild.required<ElementRef<HTMLElement>>('separator');

  protected readonly panelTemplate = viewChild.required<TemplateRef<unknown>>('panelTemplate');

  protected readonly country: Signal<IgntPhoneCountry | null> = computed(() => {
    const code: CountryCode | null = this.#state().country;
    return code === null ? null : (this.#countries().find((country: IgntPhoneCountry) => country.country === code) ?? null);
  });

  protected readonly nationalNumber: Signal<string> = computed(() => this.#state().nationalNumber);

  protected readonly callingCodeText: Signal<string> = computed(() => {
    const country: IgntPhoneCountry | null = this.country();
    return country === null ? '' : `+${country.callingCode}`;
  });

  protected readonly placeholderText: Signal<string> = computed(() =>
    this.placeholder() === '' ? igntPhoneExample(this.#state().country) : this.placeholder(),
  );

  protected readonly countryButtonLabel: Signal<string> = computed(() => {
    const country: IgntPhoneCountry | null = this.country();
    return country === null
      ? this.#translations().countryButtonEmpty
      : this.#translations().countryButton(country.name, country.callingCode);
  });

  protected readonly chevronName: Signal<IgntIconName> = computed(() =>
    this.#isOpen() ? IgntInputPhoneComponent.chevronUp : IgntInputPhoneComponent.chevronDown,
  );

  protected readonly announcement: Signal<string> = this.#announcement.asReadonly();

  protected readonly isDisabled: Signal<boolean> = this.#formState.disabled;

  protected readonly isKeyboardNavigation: Signal<boolean> = this.#isKeyboardNavigation.asReadonly();

  protected readonly isOpen: Signal<boolean> = this.#isOpen.asReadonly();

  protected readonly isReadonly: Signal<boolean> = this.#formState.readonly;

  protected readonly panelOptions: Signal<IgntSelectOptions<CountryCode>> = this.#search.listedOptions;

  protected readonly panelValues: Signal<readonly unknown[]> = computed(() => {
    const code: CountryCode | null = this.#state().country;
    return code === null ? [] : [code];
  });

  protected readonly searchPlaceholderText: Signal<string> = this.#search.placeholderText;

  protected readonly status: Signal<IgntSelectStatusRow | null> = computed(() =>
    this.#search.isNoResultsShown() ? { isError: false, isLoading: false, text: this.#search.noResultsText() } : null,
  );

  protected readonly countryButtonId: Signal<string> = computed(() => `${this.id()}-country`);

  protected readonly panelId: Signal<string> = computed(() => `${this.id()}-listbox`);

  protected readonly dialogId: Signal<string> = computed(() => `${this.id()}-dialog`);

  protected readonly dialogLabel: Signal<string> = computed(() => this.#formField?.label() ?? '');

  protected readonly ariaControls: Signal<string | null> = computed(() => (this.#isOpen() ? this.dialogId() : null));

  protected readonly ariaDisabled: Signal<'true' | null> = computed(() => (this.isReadonly() ? 'true' : null));

  protected readonly ariaExpanded: Signal<boolean | null> = computed(() => (this.isReadonly() ? null : this.#isOpen()));

  protected readonly ariaHaspopup: Signal<string | null> = computed(() => (this.isReadonly() ? null : IgntInputPhoneComponent.dialog));

  protected readonly ariaDescribedBy: Signal<string | null> = computed(() =>
    this.#describedByIds().length === 0 ? null : this.#describedByIds().join(' '),
  );

  protected readonly ariaInvalid: Signal<'true' | null> = computed(() => (this.#hasErrorState() ? 'true' : null));

  protected readonly ariaRequired: Signal<'true' | null> = computed(() => (this.#isRequiredState() ? 'true' : null));

  /**
   * What `ignt-form-field` reads to render the phone input, provided through `IGNT_FORM_FIELD_CONTROL`. Not meant for
   * consumers.
   */
  readonly formFieldControl: IgntFormFieldControl = {
    autofilled: signal(false).asReadonly(),
    dirty: this.#formState.dirty,
    disabled: this.#formState.disabled,
    empty: computed(() => this.#state().nationalNumber === ''),
    errors: this.#errors,
    focused: this.#isFocused.asReadonly(),
    focusesOnContainerClick: true,
    id: this.id,
    invalid: this.#formState.invalid,
    multiline: signal(false).asReadonly(),
    panelOpen: this.isOpen,
    pending: this.#formState.pending,
    readonly: this.#formState.readonly,
    required: this.#formState.required,
    submitted: this.#formState.submitted,
    touched: this.#formState.touched,
    valueLength: signal(0).asReadonly(),
    focus: (): void => {
      this.focus();
    },
    onContainerClick: (event: MouseEvent): void => {
      if (this.#isOnCountrySide(event)) {
        this.onCountryButtonClick();
        return;
      }
      this.focus();
    },
    setDescribedByIds: (ids: readonly string[]): void => {
      this.#describedByIds.set(ids);
    },
    setErrorState: (hasErrorState: boolean): void => {
      this.#hasErrorState.set(hasErrorState);
    },
    setRequiredState: (isRequired: boolean): void => {
      this.#isRequiredState.set(isRequired);
    },
  };

  constructor() {
    if (this.#ngControl !== null) {
      this.#ngControl.valueAccessor = this;
    }
    effect(() => {
      if (!this.#isOpen()) {
        untracked(() => {
          this.#overlay.detach();
        });
      }
    });
    inject(DestroyRef).onDestroy(() => {
      this.#overlay.detach();
    });
  }

  /**
   * Moves the focus to the number input.
   */
  focus(): void {
    this.numberInput().nativeElement.focus();
  }

  ngDoCheck(): void {
    this.#formState.check();
  }

  registerOnChange(onChange: (value: string) => void): void {
    this.#onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.#onTouched = onTouched;
  }

  setDisabledState(isDisabled: boolean): void {
    this.#isFormDisabled.set(isDisabled);
  }

  writeValue(value: string | null | undefined): void {
    this.value.set(value ?? '');
  }

  protected onBeforeInput(event: InputEvent): void {
    if (
      event.inputType === IgntInputPhoneComponent.insertText &&
      event.data !== null &&
      !IgntInputPhoneComponent.allowedText.test(event.data)
    ) {
      event.preventDefault();
    }
  }

  protected onBlur(event: FocusEvent): void {
    if (this.#isInside(event.relatedTarget)) {
      return;
    }
    this.#leave();
  }

  protected onCountryButtonClick(): void {
    this.#isKeyboardNavigation.set(false);
    if (this.#isOpen()) {
      this.countryButton().nativeElement.focus();
      this.#close();
      return;
    }
    this.#open();
    this.panel()?.activateInitial();
  }

  protected onCountryButtonKeydown(event: KeyboardEvent): void {
    this.#isKeyboardNavigation.set(true);
    if (this.#isOpen()) {
      this.#keyboard.handleOpen(event);
    } else {
      this.#keyboard.handleClosed(event);
    }
  }

  /**
   * A button fires a click when Space is released, which would toggle the panel a second time: Space is handled on
   * keydown only.
   */
  protected onCountryButtonKeyup(event: KeyboardEvent): void {
    if (event.key === IgntSelectKeyboard.space) {
      event.preventDefault();
    }
  }

  protected onFocus(): void {
    this.#isFocused.set(true);
  }

  protected onFocusReturned(isClosing: boolean): void {
    this.countryButton().nativeElement.focus();
    if (isClosing) {
      this.#close();
    }
  }

  protected onMousedown(event: MouseEvent): void {
    if (event.target !== this.numberInput().nativeElement) {
      event.preventDefault();
    }
  }

  protected onNumberFocus(): void {
    this.#isFocused.set(true);
    this.#close();
  }

  protected onNumberInput(): void {
    const element: HTMLInputElement = this.numberInput().nativeElement;
    const digitsBeforeCaret: number = igntPhoneDigitsBefore(element.value, element.selectionStart ?? element.value.length);
    const previousCountry: CountryCode | null = this.#state().country;
    const state: IgntInputPhoneState = igntReadPhoneInput(element.value, previousCountry);
    this.#update(state);
    if (element.value !== state.nationalNumber) {
      element.value = state.nationalNumber;
      const caret: number = igntPhoneCaretAfterDigits(state.nationalNumber, digitsBeforeCaret);
      element.setSelectionRange(caret, caret);
    }
    if (state.country !== previousCountry && state.country !== null) {
      this.#announceCountry(state.country);
    }
  }
  protected onPanelFocusin(): void {
    this.#isFocused.set(true);
  }

  protected onPanelFocusout(event: FocusEvent): void {
    if (this.#overlay.contains(event.relatedTarget) || this.#isInside(event.relatedTarget)) {
      return;
    }
    this.#leave();
  }

  protected onPicked(option: IgntSelectOption<CountryCode>): void {
    if (option.value !== this.#state().country) {
      this.#update(igntChangePhoneCountry(this.#state(), option.value));
    }
    // The focus moves first: removing a focused search box fires a focusout that would read as leaving the input.
    this.focus();
    this.#close();
  }

  protected onSearchTextChanged(text: string): void {
    this.#search.setText(text);
    this.#announcement.set(this.#search.resultsAnnouncement());
  }

  #announceCountry(code: CountryCode): void {
    const country: IgntPhoneCountry | undefined = this.#countries().find((item: IgntPhoneCountry) => item.country === code);
    if (country !== undefined) {
      this.#announcement.set(this.#translations().countryChanged(country.name, country.callingCode));
    }
  }

  #close(): void {
    this.#isOpen.set(false);
    this.#overlay.detach();
  }

  #isInside(target: EventTarget | null): boolean {
    return target === this.numberInput().nativeElement || target === this.countryButton().nativeElement || this.#overlay.contains(target);
  }

  // A tap beside the country button, on the separator or on the box edge before it, opens the country list instead of
  // focusing the number, so a touch screen does not raise its keyboard when people aim at the country.
  #isOnCountrySide(event: MouseEvent): boolean {
    if (this.isReadonly() || this.#host.closest(IgntInputPhoneComponent.labelRestingSelector) !== null) {
      return false;
    }
    const separator: DOMRect = this.separator().nativeElement.getBoundingClientRect();
    const middle: number = separator.left + separator.width / 2;
    return this.#direction() === IgntInputPhoneComponent.rtl ? event.clientX > middle : event.clientX < middle;
  }

  #leave(): void {
    this.#isFocused.set(false);
    this.#close();
    this.#onTouched();
  }

  #open(): void {
    if (this.#overlay.isAttached() || this.isDisabled() || this.isReadonly()) {
      return;
    }
    this.#overlay.attach(this.panelTemplate());
    this.#isOpen.set(true);
  }

  #problemText(problem: IgntPhoneNumberProblem): string {
    const texts: Record<IgntPhoneNumberProblem, string> = {
      countryCode: this.#translations().errorCountryCode,
      tooLong: this.#translations().errorTooLong,
      tooShort: this.#translations().errorTooShort,
    };
    return texts[problem];
  }

  #update(state: IgntInputPhoneState): void {
    const previousCountry: CountryCode | null = this.#state().country;
    this.#state.set(state);
    if (state.country !== previousCountry) {
      this.countryChange.emit(state.country);
    }
    if (state.value !== this.value()) {
      this.value.set(state.value);
      this.#isDirty.set(true);
      this.#onChange(state.value);
    }
  }
}
