import { computed, Directive, ElementRef, inject, Injector, type Signal } from '@angular/core';
import type { AbstractControl, ValidationErrors, Validator } from '@angular/forms';

import type { IgntPlainDate } from '../../calendar/models/calendar.model';
import { igntFormatDate, igntParseDate } from '../../calendar/utils/plain-date.util';
import { IgntInputDirective } from '../../input/input.directive';
import { IGNT_DATE_RANGE_INPUT, type IgntDateRangeEndKind, type IgntDateRangeInputHost } from '../models/date-range-input.model';
import { igntDateRangeEndErrors } from '../utils/date-range-validation.util';

/**
 * What the start and the end input of `ignt-date-range-input` share: the native bounds, the accessible name, opening
 * the range calendar and the validator of the end. Internal to `ignt-date-range-input`.
 */
@Directive({
  host: {
    '(blur)': 'onBlur($event)',
    '(click)': 'onClick($event)',
    '(keydown)': 'onKeydown($event)',
    '(touchend)': 'onTouchend($event)',
    '[attr.aria-controls]': 'ariaControls()',
    '[attr.aria-expanded]': 'isOpen()',
    '[attr.aria-label]': 'ariaLabel()',
    '[attr.max]': 'nativeMax()',
    '[attr.min]': 'nativeMin()',
    '[class.ignt-input-date--empty]': 'isEmpty()',
    'aria-haspopup': 'dialog',
  },
  standalone: true,
})
export abstract class IgntDateRangeBoundDirective implements Validator {
  /**
   * Which end of the range the input holds.
   */
  abstract readonly kind: IgntDateRangeEndKind;

  readonly #element: HTMLInputElement = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  readonly #injector = inject(Injector);
  readonly #rangeInput: IgntDateRangeInputHost = inject(IGNT_DATE_RANGE_INPUT);
  #inputDirective: IgntInputDirective | null = null;
  #isValidatedBadInput = false;
  #lastErrors = '';
  #onValidatorChange: () => void = () => undefined;

  protected readonly ariaControls: Signal<string | null> = this.#rangeInput.ariaControls;

  protected readonly ariaLabel: Signal<string> = computed(() =>
    this.kind === 'start' ? this.#rangeInput.rangeTranslations().startDate : this.#rangeInput.rangeTranslations().endDate,
  );

  protected readonly isEmpty: Signal<boolean> = computed(() => this.input.empty());

  protected readonly isOpen: Signal<boolean> = this.#rangeInput.isOpen;

  protected readonly nativeMax: Signal<string | null> = computed(() =>
    this.#nativeBound(this.#rangeInput.limits().max, this.kind === 'start' ? this.#rangeInput.valueOf('end') : null),
  );

  protected readonly nativeMin: Signal<string | null> = computed(() =>
    this.#nativeBound(this.#rangeInput.limits().min, this.kind === 'end' ? this.#rangeInput.valueOf('start') : null),
  );

  /**
   * The input element.
   */
  get element(): HTMLInputElement {
    return this.#element;
  }

  /**
   * The input's form state, which `ignt-date-range-input` hands to the field for both ends. Read on first use, since
   * the form control injects this directive as a validator while `igntInput` injects the form control.
   */
  get input(): IgntInputDirective {
    this.#inputDirective ??= this.#injector.get(IgntInputDirective, undefined, { self: true });
    return this.#inputDirective;
  }

  registerOnValidatorChange(onValidatorChange: () => void): void {
    this.#onValidatorChange = onValidatorChange;
  }

  /**
   * Runs the validator again when its result would change, after the other end, the limits or the texts changed.
   */
  revalidate(): void {
    if (serialise(this.#errors(this.input.value())) !== this.#lastErrors) {
      this.#onValidatorChange();
    }
  }

  validate(control: AbstractControl): ValidationErrors | null {
    this.#isValidatedBadInput = this.#element.validity.badInput;
    const errors: ValidationErrors | null = this.#errors(control.value);
    this.#lastErrors = serialise(errors);
    return errors;
  }

  protected onBlur(event: FocusEvent): void {
    if (this.#element.validity.badInput !== this.#isValidatedBadInput) {
      this.#onValidatorChange();
    }
    this.#rangeInput.onInputBlur(event);
  }

  protected onClick(event: MouseEvent): void {
    event.preventDefault();
    this.#rangeInput.open(this.#element);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && this.#element.validity.badInput !== this.#isValidatedBadInput) {
      this.#onValidatorChange();
    }
    this.#rangeInput.onInputKeydown(event, this.#element);
  }

  /**
   * A tap is always cancelled, so the device never opens its own date picker, and opens the range calendar instead
   * unless the field is disabled or read-only. The end of a scroll that started on the input cannot be cancelled and
   * opens nothing.
   */
  protected onTouchend(event: TouchEvent): void {
    if (!event.cancelable) {
      return;
    }
    event.preventDefault();
    this.#rangeInput.open(this.#element);
  }

  #errors(value: unknown): ValidationErrors | null {
    return igntDateRangeEndErrors(
      {
        isBadInput: this.#element.validity.badInput,
        kind: this.kind,
        limits: this.#rangeInput.limits(),
        maxLength: this.#rangeInput.maxLength(),
        other: this.#rangeInput.valueOf(this.kind === 'start' ? 'end' : 'start'),
        value,
      },
      this.#rangeInput.errorTexts(),
    );
  }

  #nativeBound(limit: IgntPlainDate | null, other: string | null): string | null {
    const date: IgntPlainDate | null = igntParseDate(other) ?? limit;
    return date === null ? null : igntFormatDate(date);
  }
}

function serialise(errors: ValidationErrors | null): string {
  return JSON.stringify(errors);
}
