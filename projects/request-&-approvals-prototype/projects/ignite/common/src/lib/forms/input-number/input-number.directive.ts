import {
  afterRenderEffect,
  computed,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  HostAttributeToken,
  inject,
  Injector,
  input,
  LOCALE_ID,
  numberAttribute,
  Renderer2,
  signal,
  untracked,
  type Signal,
} from '@angular/core';
import {
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  type AbstractControl,
  type ControlValueAccessor,
  type ValidationErrors,
  type Validator,
} from '@angular/forms';
import { FORM_FIELD, type FormField } from '@angular/forms/signals';

import type { IgntInputNumberAlign, IgntNumberNotation, IgntTypedNumberRules } from './models/input-number.model';
import {
  igntFormatEditableNumber,
  igntFormatNumber,
  igntMapCaret,
  igntNumberNotation,
  igntNumberRangeErrors,
  igntParseEditableNumber,
  igntParsePastedNumber,
  igntRoundNumber,
  igntSanitizeTypedNumber,
} from './utils/input-number.util';

/**
 * Lets users enter a number, such as an amount, a price or a quantity.
 *
 * ### When to use
 * - An amount, a price, a percentage or a count, with its unit (`€`, `%`, `tickets`) as the field's prefix or suffix
 *
 * ### When NOT to use
 * - Digits that are not a quantity, such as a phone, a postcode or a card number: they are not rounded, grouped or
 *   limited → [Input Text](?path=/docs/components-input-text--docs) instead
 * - Free text, or a number mixed with letters (a booking code, a seat) → [Input Text](?path=/docs/components-input-text--docs) instead
 *
 * It turns the input of an `ignt-form-field` into a number field: it shows the number in the page's locale and gives
 * the form a `number`, or `null` when empty.
 *
 * ### Accessibility
 * The input sets `inputmode="decimal"` when `inputNumberDecimals` is above 0 and `inputmode="numeric"` otherwise, so a
 * touch device shows the matching keyboard. Its label, its messages and its error state come from the [Form
 * field](?path=/docs/components-form-field--docs) it sits in.
 *
 * ### Related
 * **Alternatives**
 * - [Input Text](?path=/docs/components-input-text--docs): text instead of a number
 *
 * **Composes**
 * - [Form field](?path=/docs/components-form-field--docs): the shell that renders its label, box, unit and messages
 */
@Directive({
  host: {
    '(blur)': 'onBlur()',
    '(focus)': 'onFocus()',
    '(input)': 'onInput()',
    '(paste)': 'onPaste($event)',
    '[attr.inputmode]': 'inputMode()',
    '[attr.placeholder]': 'placeholder()',
    '[style.text-align]': 'inputNumberAlign()',
    class: 'ignt-input-number',
  },
  providers: [
    { multi: true, provide: NG_VALUE_ACCESSOR, useExisting: IgntInputNumberDirective },
    { multi: true, provide: NG_VALIDATORS, useExisting: IgntInputNumberDirective },
  ],
  selector: 'input[igntInputNumber]',
  standalone: true,
})
export class IgntInputNumberDirective implements ControlValueAccessor, Validator {
  static readonly decimalInputMode = 'decimal';
  static readonly numericInputMode = 'numeric';
  static readonly defaultDecimals = 2;
  /** The most decimals `toFixed` takes. */
  static readonly maxDecimals = 100;

  readonly #element: HTMLInputElement = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  readonly #injector = inject(Injector);
  readonly #locale = inject(LOCALE_ID);
  readonly #nativePlaceholder = inject(new HostAttributeToken('placeholder'), { optional: true });
  readonly #renderer = inject(Renderer2);
  readonly #draft = signal('');
  readonly #isEditing = signal(false);
  readonly #value = signal<number | null>(null);
  #focusTimer: ReturnType<typeof setTimeout> | undefined = undefined;
  #signalFormField: FormField<unknown> | null | undefined = undefined;
  #onChange: (value: number | null) => void = () => undefined;
  #onTouched: () => void = () => undefined;
  #onValidatorChange: () => void = () => undefined;

  /**
   * Where the value sits in the box, following the writing direction.
   * - `end` — the default, as amounts line up in a column.
   * - `start` — where text starts, next to text fields.
   */
  readonly inputNumberAlign = input<IgntInputNumberAlign>('end');

  /**
   * Number of decimals the value keeps and shows, a whole number from 0 to 100. `0` takes whole numbers and accepts no
   * decimal mark.
   */
  readonly inputNumberDecimals = input(IgntInputNumberDirective.defaultDecimals, {
    transform: (value: unknown): number =>
      Math.min(
        IgntInputNumberDirective.maxDecimals,
        Math.max(0, Math.trunc(numberAttribute(value, IgntInputNumberDirective.defaultDecimals))),
      ),
  });

  /**
   * Highest value the form accepts: a higher one gets the `max` error and is kept. For reactive forms and `ngModel`;
   * with Signal Forms, set `max()` in the schema.
   */
  readonly inputNumberMax = input<number | undefined>(undefined);

  /**
   * Lowest value the form accepts: a lower one gets the `min` error and is kept. Zero or more also drops the minus key.
   * For reactive forms and `ngModel`; with Signal Forms, set `min()` in the schema.
   */
  readonly inputNumberMin = input<number | undefined>(undefined);

  protected readonly inputMode: Signal<string> = computed(() =>
    this.inputNumberDecimals() > 0 ? IgntInputNumberDirective.decimalInputMode : IgntInputNumberDirective.numericInputMode,
  );

  readonly #notation: Signal<IgntNumberNotation> = computed(() => igntNumberNotation(this.#locale));

  protected readonly placeholder: Signal<string> = computed(
    () => this.#nativePlaceholder ?? igntFormatNumber(0, this.inputNumberDecimals(), this.#notation()),
  );

  readonly #minimum: Signal<number | undefined> = computed(() => this.inputNumberMin() ?? this.#readSignalFormField()?.state().min?.());

  readonly #text: Signal<string> = computed(() => {
    if (this.#isEditing()) {
      return this.#draft();
    }
    const value: number | null = this.#value();
    return value === null ? '' : igntFormatNumber(value, this.inputNumberDecimals(), this.#notation());
  });

  constructor() {
    afterRenderEffect(() => {
      const text: string = this.#text();
      if (this.#element.value !== text) {
        this.#renderer.setProperty(this.#element, 'value', text);
      }
    });
    let isFirstRun = true;
    effect(() => {
      this.inputNumberMin();
      this.inputNumberMax();
      if (isFirstRun) {
        isFirstRun = false;
        return;
      }
      untracked(() => {
        this.#onValidatorChange();
      });
    });
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.#focusTimer);
    });
  }

  registerOnChange(onChange: (value: number | null) => void): void {
    this.#onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.#onTouched = onTouched;
  }

  registerOnValidatorChange(onValidatorChange: () => void): void {
    this.#onValidatorChange = onValidatorChange;
  }

  setDisabledState(isDisabled: boolean): void {
    this.#renderer.setProperty(this.#element, 'disabled', isDisabled);
  }

  validate(control: AbstractControl): ValidationErrors | null {
    return igntNumberRangeErrors(control.value, this.inputNumberMin(), this.inputNumberMax());
  }

  /**
   * While the input is being edited, a value equal to what the text already holds leaves the text alone, so the form
   * echoing the value just reported never moves the caret, and `12,` or `1,50` stay as typed.
   */
  writeValue(value: unknown): void {
    const number: number | null = typeof value === 'number' && Number.isFinite(value) ? value : null;
    this.#value.set(number);
    if (this.#isEditing() && igntParseEditableNumber(this.#draft(), this.#notation()) !== number) {
      this.#draft.set(this.#editableText(number));
    }
  }

  protected onBlur(): void {
    clearTimeout(this.#focusTimer);
    const value: number | null = this.#value();
    if (value !== null && !this.#element.readOnly) {
      this.#commit(igntRoundNumber(value, this.inputNumberDecimals())); // bugbot-ignore: the spec pins that a value set by code is rounded on blur (Rounding row, ADR-2)
    }
    this.#isEditing.set(false);
    this.#onTouched();
  }

  /**
   * A click places the caret after the focus event, and swapping the text before that sends the caret to the end. So
   * the plain number replaces the formatted one a task later, with the caret moved to the digit it landed on.
   */
  protected onFocus(): void {
    if (this.#element.readOnly) {
      return;
    }
    clearTimeout(this.#focusTimer);
    this.#focusTimer = setTimeout(() => {
      this.#startEditing();
    });
  }

  protected onInput(): void {
    clearTimeout(this.#focusTimer);
    this.#isEditing.set(true);
    const typed: string = this.#element.value;
    const caret: number = this.#element.selectionStart ?? typed.length;
    const rules: IgntTypedNumberRules = this.#typedRules();
    const sanitized: string | null = igntSanitizeTypedNumber(typed, rules);
    if (sanitized === null) {
      const previous: string = this.#draft();
      this.#showText(previous, Math.max(0, caret - (typed.length - previous.length)));
      return;
    }
    if (sanitized !== typed) {
      this.#showText(sanitized, (igntSanitizeTypedNumber(typed.slice(0, caret), rules) ?? sanitized).length);
    }
    this.#acceptDraft(sanitized);
  }

  protected onPaste(event: ClipboardEvent): void {
    if (this.#element.readOnly) {
      return;
    }
    event.preventDefault();
    const pasted: number | null = igntParsePastedNumber(event.clipboardData?.getData('text') ?? '', this.#notation());
    if (pasted === null) {
      return;
    }
    const rules: IgntTypedNumberRules = this.#typedRules();
    const piece: string = igntFormatEditableNumber(rules.isNegativeAllowed ? pasted : Math.abs(pasted), rules.decimals, rules.notation);
    const current: string = this.#isEditing() ? this.#element.value : '';
    const start: number = this.#isEditing() ? (this.#element.selectionStart ?? current.length) : 0;
    const end: number = this.#isEditing() ? (this.#element.selectionEnd ?? current.length) : 0;
    const sanitized: string | null = igntSanitizeTypedNumber(`${current.slice(0, start)}${piece}${current.slice(end)}`, rules); // bugbot-ignore: the spec pins that a minus anywhere but first is dropped as it is pasted (Characters row)
    if (sanitized === null) {
      return;
    }
    clearTimeout(this.#focusTimer);
    this.#isEditing.set(true);
    this.#showText(sanitized, Math.min(sanitized.length, start + piece.length));
    this.#acceptDraft(sanitized);
  }

  /**
   * Text with no digit, such as a lone `-` or `,`, holds no number, so the form gets `null` rather than keeping a value
   * the screen no longer shows.
   */
  #acceptDraft(text: string): void {
    this.#draft.set(text);
    this.#commit(igntParseEditableNumber(text, this.#notation()));
  }

  #commit(value: number | null): void {
    if (value === this.#value()) {
      return;
    }
    this.#value.set(value);
    this.#onChange(value);
  }

  #editableText(value: number | null): string {
    return value === null ? '' : igntFormatEditableNumber(value, this.inputNumberDecimals(), this.#notation());
  }

  /**
   * The Signal Forms field bound to this input, read on first use: `FormField` injects this directive as its value
   * accessor, so injecting `FORM_FIELD` in the constructor would be a circular dependency.
   */
  #readSignalFormField(): FormField<unknown> | null {
    this.#signalFormField ??= this.#injector.get(FORM_FIELD, null, { self: true });
    return this.#signalFormField;
  }

  #showText(text: string, caret: number): void {
    this.#renderer.setProperty(this.#element, 'value', text);
    this.#element.setSelectionRange(caret, caret);
  }

  #startEditing(): void {
    const root: Node = this.#element.getRootNode();
    const activeElement: Element | null = root instanceof Document || root instanceof ShadowRoot ? root.activeElement : null;
    if (this.#isEditing() || activeElement !== this.#element) {
      return;
    }
    const shown: string = this.#element.value;
    const { selectionEnd, selectionStart } = this.#element;
    const editable: string = this.#editableText(this.#value());
    this.#draft.set(editable);
    this.#isEditing.set(true);
    this.#renderer.setProperty(this.#element, 'value', editable);
    if (selectionStart !== null && selectionEnd !== null) {
      const notation: IgntNumberNotation = this.#notation();
      this.#element.setSelectionRange(
        igntMapCaret(shown, selectionStart, editable, notation),
        igntMapCaret(shown, selectionEnd, editable, notation),
      );
    }
  }

  #typedRules(): IgntTypedNumberRules {
    const minimum: number | undefined = this.#minimum();
    return {
      decimals: this.inputNumberDecimals(),
      isNegativeAllowed: minimum === undefined || minimum < 0,
      notation: this.#notation(),
    };
  }
}
