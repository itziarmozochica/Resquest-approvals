import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  isDevMode,
  linkedSignal,
  model,
  signal,
  untracked,
  viewChild,
  type DoCheck,
  type Signal,
} from '@angular/core';
import { NG_VALIDATORS, NgControl, type ControlValueAccessor, type ValidationErrors } from '@angular/forms';
import { transformedValue, type TransformedValueSignal } from '@angular/forms/signals';

import { IgntUUIDDirective } from '../../core/directives/uuid.directive';
import { I18N_DIRECTION } from '../../core/tokens/i18n-direction.token';
import { I18N_LOCALE } from '../../core/tokens/i18n-locale.token';
import { IgntCalendarTranslationsDirective } from '../calendar/calendar-translations.directive';
import type { IgntPlainDate } from '../calendar/models/calendar.model';
import { igntDateFormat, igntFormatPlainDate } from '../calendar/utils/calendar-locale.util';
import { igntParseDate } from '../calendar/utils/plain-date.util';
import { IgntFormControlState } from '../form-control-state/form-control-state';
import { IgntFormFieldComponent } from '../form-field/form-field.component';
import {
  IGNT_FORM_FIELD_CONTROL,
  type IgntFormFieldControl,
  type IgntFormFieldControlError,
} from '../form-field/models/form-field-control.model';
import { IgntInputDateDirective } from '../input-date/input-date.directive';
import { IgntInputTimeDirective } from '../input-time/input-time.directive';
import { igntDrawnHourCycle } from '../input-time/input-time.util';
import { IgntInputDirective } from '../input/input.directive';
import { igntValueLength } from '../input/input.util';
import type { IgntTimePickerHourCycle, IgntTimePickerStep } from '../time-picker/models/time-picker.model';
import { IgntTimePickerTranslationsDirective } from '../time-picker/time-picker-translations.directive';
import { igntFormatTimeForDisplay, igntLocaleHourCycle } from '../time-picker/utils/time.util';
import { IgntInputDateTimeTranslationsDirective } from './input-date-time-translations.directive';
import { IgntInputDateTimeValidator } from './input-date-time.validator';
import type {
  IgntDateTimeLimits,
  IgntDateTimeParts,
  IgntInputDateTimeError,
  IgntInputDateTimeParts,
  IgntInputDateTimePartsSource,
} from './models/input-date-time.model';
import {
  igntDateTimeLimitParts,
  igntDateTimeLimits,
  igntInputDateTimeWarnings,
  igntJoinDateTime,
  igntSplitDateTime,
} from './utils/date-time.util';
import { igntInputDateTimeParts, igntIsSameInputDateTimeError, igntWriteInputValues } from './utils/input-date-time.util';

/**
 * Lets users enter a date and a time in one field, such as when an event starts or a sale opens.
 *
 * ### When to use
 * - A date with a time inside a [Form field](?path=/docs/components-form-field--docs), with the field's
 *   `leadingIcon` set to the light calendar: when an event starts, when a sale opens
 * - A period with times: two fields, with `igntDateTimeOrder` on their form group
 *
 * ### When NOT to use
 * - A date with no time → [Input Date](?path=/docs/components-input-date--docs) instead
 * - A time of day with no date → [Input Time](?path=/docs/components-input-time--docs) instead
 *
 * People type each part on its own, or click it to open its panel: the calendar for the date, the hours and minutes
 * for the time. The form gets one value, `'YYYY-MM-DDTHH:mm'`, or `''` while either part is empty or half typed.
 *
 * ### Related
 * **Alternatives**
 * - [Input Date](?path=/docs/components-input-date--docs): a calendar date on its own
 * - [Input Time](?path=/docs/components-input-time--docs): a time of day on its own
 *
 * **Composes**
 * - [Input Date](?path=/docs/components-input-date--docs): the date part, which opens the calendar
 * - [Input Time](?path=/docs/components-input-time--docs): the time part, which opens the time picker
 * - [Form field](?path=/docs/components-form-field--docs): the shell that renders its label, box and messages
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(focusout)': 'onFocusOut($event)',
    '[attr.aria-label]': 'groupLabel()',
    class: 'ignt-input-date-time',
    role: 'group',
  },
  hostDirectives: [
    IgntCalendarTranslationsDirective,
    IgntInputDateTimeTranslationsDirective,
    IgntTimePickerTranslationsDirective,
    IgntUUIDDirective,
  ],
  imports: [IgntInputDateDirective, IgntInputDirective, IgntInputTimeDirective],
  providers: [
    IgntInputDateTimeValidator,
    { multi: true, provide: NG_VALIDATORS, useExisting: IgntInputDateTimeValidator },
    { provide: IGNT_FORM_FIELD_CONTROL, useExisting: IgntInputDateTimeComponent },
  ],
  selector: 'ignt-input-date-time',
  standalone: true,
  styleUrl: './input-date-time.component.scss',
  templateUrl: './input-date-time.component.html',
})
export class IgntInputDateTimeComponent implements ControlValueAccessor, DoCheck, IgntFormFieldControl {
  static readonly errorDateMissing = 'igntDateTimeDateMissing';
  static readonly errorDateInvalid = IgntInputDateDirective.errorDateInvalid;
  static readonly errorInvalid = 'igntDateTimeInvalid';
  static readonly errorMax = 'igntDateTimeMax';
  static readonly errorMin = 'igntDateTimeMin';
  static readonly errorRange = 'igntDateTimeRange';
  static readonly errorTimeIncomplete = IgntInputTimeDirective.errorTimeIncomplete;
  static readonly errorTimeMissing = 'igntDateTimeTimeMissing';
  static readonly owner = 'ignt-input-date-time';
  static readonly panelSelector = 'ignt-input-date-panel, ignt-input-time-panel';
  static readonly displaySeparator = ', ';

  readonly #calendarTranslations = inject(IgntCalendarTranslationsDirective).translations;
  readonly #direction = inject(I18N_DIRECTION);
  readonly #document = inject(DOCUMENT);
  readonly #formField = inject(IgntFormFieldComponent, { optional: true });
  readonly #host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #locale: string = inject(I18N_LOCALE);
  readonly #ngControl = inject(NgControl, { optional: true, self: true });
  readonly #timePickerTranslations = inject(IgntTimePickerTranslationsDirective).translations;
  readonly #translations = inject(IgntInputDateTimeTranslationsDirective).translations;
  readonly #validator = inject(IgntInputDateTimeValidator);
  readonly #errorDateFormat: Intl.DateTimeFormat = igntDateFormat(this.#locale, {
    day: 'numeric',
    month: 'short',
    weekday: 'short',
    year: 'numeric',
  });
  readonly #hourCycle = signal<IgntTimePickerHourCycle>(igntLocaleHourCycle(this.#locale));
  readonly #isDirty = signal(false);
  readonly #isFormDisabled = signal(false);
  readonly #isWrittenValueInvalid = signal(false);
  #isWritingParts = false;
  #onChange: (value: string) => void = () => undefined;
  #validatedError: IgntInputDateTimeError | null = null;
  #onTouched: () => void = () => undefined;

  protected readonly dateId = `ignt-input-date-time-${inject(IgntUUIDDirective).uuid}`;

  /**
   * The date and time, `'YYYY-MM-DDTHH:mm'`, or `''` while either part is empty or half typed. Two-way bindable
   * (`[(value)]`) for a field bound to no form; a form binds it with `formControl`, `ngModel` or `formField` instead.
   */
  readonly value = model('');

  /**
   * Latest date and time the field accepts, included: `'2026-11-30T22:00'`. The days after its day are unavailable in
   * the calendar, and on its day the later times are unavailable in the time picker. Before `inputDateTimeMin`, both limits
   * are ignored.
   */
  readonly inputDateTimeMax = input<string | undefined>(undefined);

  /**
   * Earliest date and time the field accepts, included: `'2026-11-24T08:00'`. The days before its day are unavailable
   * in the calendar, and on its day the earlier times are unavailable in the time picker.
   */
  readonly inputDateTimeMin = input<string | undefined>(undefined);

  /**
   * Shows the value and opens no panel, for a field bound to no form or to a reactive form. Signal Forms sets it from
   * the schema's `readonly()`.
   */
  readonly inputDateTimeReadonly = input(false, { transform: booleanAttribute });

  /**
   * Minutes between two times the time picker offers: 1, 2, 3, 4, 5, 6, 10, 12, 15, 20, 30 or 60. A typed time off the
   * step stays valid.
   */
  readonly inputDateTimeStep = input<IgntTimePickerStep>(15);

  /**
   * Day the calendar treats as today, `'YYYY-MM-DD'`: pass the organization's today on screens that work in its
   * timezone. Without it, the browser's local date.
   */
  readonly inputDateTimeToday = input<string | undefined>(undefined);

  protected readonly dateElement = viewChild<string, ElementRef<HTMLInputElement>>('dateInput', { read: ElementRef });

  protected readonly dateInput = viewChild<string, IgntInputDirective>('dateInput', { read: IgntInputDirective });

  protected readonly datePicker = viewChild(IgntInputDateDirective);

  protected readonly timeElement = viewChild<string, ElementRef<HTMLInputElement>>('timeInput', { read: ElementRef });

  protected readonly timeInput = viewChild<string, IgntInputDirective>('timeInput', { read: IgntInputDirective });

  protected readonly timePicker = viewChild(IgntInputTimeDirective);

  protected readonly timePart = viewChild<string, ElementRef<HTMLElement>>('timePart', { read: ElementRef });

  readonly #formState = new IgntFormControlState({
    dirty: this.#isDirty.asReadonly(),
    disabled: this.#isFormDisabled.asReadonly(),
    readonly: this.inputDateTimeReadonly,
    required: signal(false).asReadonly(),
    value: this.value,
  });

  /**
   * What the two inputs hold. Kept while the value follows from them, and split again from a value set from outside or
   * when the form resets the field, which empties a part left half typed.
   */
  readonly #parts = linkedSignal<IgntInputDateTimePartsSource, IgntInputDateTimeParts>({
    computation: (
      source: IgntInputDateTimePartsSource,
      previous?: { source: IgntInputDateTimePartsSource; value: IgntInputDateTimeParts },
    ): IgntInputDateTimeParts => {
      const isReset: boolean = previous !== undefined && previous.source.isUsed && !source.isUsed;
      return previous !== undefined && !isReset && igntJoinDateTime(previous.value.date, previous.value.time) === source.value
        ? previous.value
        : igntInputDateTimeParts(igntSplitDateTime(source.value));
    },
    source: (): IgntInputDateTimePartsSource => ({
      isUsed: this.#formState.dirty() || this.#formState.touched(),
      value: this.value(),
    }),
  });

  readonly #date: Signal<string> = computed(() => this.#parts().date);

  readonly #isDateBadInput: Signal<boolean> = computed(() => this.#parts().isDateBadInput);

  readonly #isTimeBadInput: Signal<boolean> = computed(() => this.#parts().isTimeBadInput);

  readonly #time: Signal<string> = computed(() => this.#parts().time);

  /**
   * Hands a date or time that is missing or half typed to Signal Forms as a parse error, so the form is invalid while
   * the value is `''`. It never changes the value. Outside Signal Forms it reports nothing.
   */
  readonly #partsErrorReport: TransformedValueSignal<IgntInputDateTimeError | null> = transformedValue(this.value, {
    format: (): IgntInputDateTimeError | null => null,
    parse: (error: IgntInputDateTimeError | null) => (error === null ? {} : { error }),
  });

  readonly #limits: Signal<IgntDateTimeLimits> = computed(() => igntDateTimeLimits(this.inputDateTimeMin(), this.inputDateTimeMax()));

  readonly #minParts: Signal<IgntDateTimeParts | null> = computed(() => igntDateTimeLimitParts(this.#limits().min));

  readonly #maxParts: Signal<IgntDateTimeParts | null> = computed(() => igntDateTimeLimitParts(this.#limits().max));

  readonly #partsError: Signal<IgntInputDateTimeError | null> = computed(() => this.#readPartsError(), {
    equal: igntIsSameInputDateTimeError,
  });

  readonly #ownError: Signal<IgntInputDateTimeError | null> = computed(() => this.#partsError() ?? this.#readLimitError(), {
    equal: igntIsSameInputDateTimeError,
  });

  readonly autofilled: Signal<boolean> = signal(false).asReadonly();

  readonly dirty: Signal<boolean> = this.#formState.dirty;

  readonly disabled: Signal<boolean> = this.#formState.disabled;

  readonly empty: Signal<boolean> = computed(
    () => this.#date() === '' && this.#time() === '' && !this.#isDateBadInput() && !this.#isTimeBadInput(),
  );

  readonly errors: Signal<readonly IgntFormFieldControlError[]> = computed(() => {
    const ownError: IgntInputDateTimeError | null = this.#ownError();
    const formErrors: readonly IgntFormFieldControlError[] = this.#formState.errors();
    if (ownError === null) {
      return formErrors;
    }
    return [
      { kind: ownError.kind, limit: undefined, message: ownError.message },
      ...formErrors.filter((error: IgntFormFieldControlError) => error.kind !== ownError.kind),
    ];
  });

  readonly focused: Signal<boolean> = computed(() => (this.dateInput()?.focused() ?? false) || (this.timeInput()?.focused() ?? false));

  readonly focusesOnContainerClick = true;

  readonly id: Signal<string> = signal(this.dateId).asReadonly();

  readonly invalid: Signal<boolean> = computed(() => this.#ownError() !== null || this.#formState.invalid());

  readonly multiline: Signal<boolean> = signal(false).asReadonly();

  readonly panelOpen: Signal<boolean> = computed(() => this.datePicker()?.isOpen() === true || this.timePicker()?.isOpen() === true);

  readonly pending: Signal<boolean> = this.#formState.pending;

  readonly readonly: Signal<boolean> = this.#formState.readonly;

  readonly required: Signal<boolean> = this.#formState.required;

  readonly submitted: Signal<boolean> = this.#formState.submitted;

  readonly touched: Signal<boolean> = this.#formState.touched;

  readonly valueLength: Signal<number> = computed(() => igntValueLength(this.value()));

  protected readonly dateLabel: Signal<string> = computed(() => this.#translations().date);

  protected readonly dateMax: Signal<string | undefined> = computed(() => this.#maxParts()?.date);

  protected readonly dateMin: Signal<string | undefined> = computed(() => this.#minParts()?.date);

  protected readonly groupLabel: Signal<string | null> = computed(() => this.#formField?.label() ?? null);

  protected readonly timeLabel: Signal<string> = computed(() => this.#translations().time);

  protected readonly timeMax: Signal<string | undefined> = computed(() => {
    const max: IgntDateTimeParts | null = this.#maxParts();
    return max !== null && max.date === this.#date() ? max.time : undefined;
  });

  protected readonly timeMin: Signal<string | undefined> = computed(() => {
    const min: IgntDateTimeParts | null = this.#minParts();
    return min !== null && min.date === this.#date() ? min.time : undefined;
  });

  protected readonly today: Signal<string | undefined> = computed(() => {
    const today: string | undefined = this.inputDateTimeToday();
    return igntParseDate(today) === null ? undefined : today;
  });

  constructor() {
    if (this.#ngControl !== null) {
      this.#ngControl.valueAccessor = this;
    }
    this.#validator.connect(() => this.#validationErrors());
    afterRenderEffect(() => {
      const parts: IgntInputDateTimeParts = this.#parts();
      untracked(() => {
        this.#writeParts(parts);
      });
    });
    afterNextRender(() => {
      const timeElement: HTMLInputElement | undefined = this.timeElement()?.nativeElement;
      if (timeElement !== undefined) {
        this.#hourCycle.set(igntDrawnHourCycle(timeElement, this.#locale));
      }
    });
    effect(() => {
      const error: IgntInputDateTimeError | null = this.#ownError();
      if (igntIsSameInputDateTimeError(error, this.#validatedError)) {
        return;
      }
      this.#validatedError = error;
      untracked(() => {
        this.#validator.notifyChange();
      });
    });
    if (isDevMode()) {
      effect(() => {
        igntInputDateTimeWarnings(IgntInputDateTimeComponent.owner, {
          max: this.inputDateTimeMax(),
          min: this.inputDateTimeMin(),
          today: this.inputDateTimeToday(),
        }).forEach((warning: string) => {
          console.warn(warning);
        });
      });
    }
  }

  focus(): void {
    this.dateElement()?.nativeElement.focus();
  }

  ngDoCheck(): void {
    this.#formState.check();
  }

  /**
   * A click in the box outside the inputs opens the panel of the part on its side: from halfway between the date and
   * the divider to the end of the box, padding included, the time picker; before that, the leading icon included, the
   * calendar.
   */
  onContainerClick(event: MouseEvent): void {
    const isTimePart: boolean = this.#isOnTimeSide(event);
    const element: HTMLInputElement | undefined = (isTimePart ? this.timeElement() : this.dateElement())?.nativeElement;
    if (element !== undefined && this.#document.activeElement !== element) {
      element.focus();
    }
    (isTimePart ? this.timeInput() : this.dateInput())?.onContainerClick(event);
  }

  registerOnChange(onChange: (value: string) => void): void {
    this.#onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.#onTouched = onTouched;
  }

  setDescribedByIds(ids: readonly string[]): void {
    this.dateInput()?.setDescribedByIds(ids);
    this.timeInput()?.setDescribedByIds(ids);
  }

  setDisabledState(isDisabled: boolean): void {
    this.#isFormDisabled.set(isDisabled);
  }

  setErrorState(hasErrorState: boolean): void {
    this.dateInput()?.setErrorState(hasErrorState);
    this.timeInput()?.setErrorState(hasErrorState);
  }

  setRequiredState(isRequired: boolean): void {
    this.dateInput()?.setRequiredState(isRequired);
    this.timeInput()?.setRequiredState(isRequired);
  }

  /**
   * A value that is not `'YYYY-MM-DDTHH:mm'` empties both parts and keeps the field invalid until the user enters a
   * date and time, with a warning in dev mode.
   */
  writeValue(value: unknown): void {
    const parts: IgntDateTimeParts | null = igntSplitDateTime(value);
    if (parts === null && isDevMode()) {
      console.warn(`${IgntInputDateTimeComponent.owner}: the value "${String(value)}" is not a YYYY-MM-DDTHH:mm date and time.`);
    }
    this.#isWrittenValueInvalid.set(parts === null);
    const nextParts: IgntInputDateTimeParts = igntInputDateTimeParts(parts);
    this.value.set(igntJoinDateTime(nextParts.date, nextParts.time));
    this.#parts.set(nextParts);
    this.#reportPartsError();
  }

  protected onBlur(): void {
    this.#readParts();
    this.#reportPartsError();
  }

  /**
   * After a day is picked in the calendar, the same day included, focus moves on to the time while it is empty.
   */
  protected onDatePicked(): void {
    if (this.#time() !== '' || this.#isTimeBadInput()) {
      return;
    }
    this.timeElement()?.nativeElement.focus();
  }

  protected onFocusOut(event: FocusEvent): void {
    const target: EventTarget | null = event.relatedTarget;
    const isStaying: boolean =
      target instanceof Element
        ? this.#host.contains(target) || target.closest(IgntInputDateTimeComponent.panelSelector) !== null
        : this.datePicker()?.isOpen() === true || this.timePicker()?.isOpen() === true;
    if (!isStaying) {
      this.#onTouched();
    }
  }

  protected onInput(): void {
    this.#readParts();
    const value: string = igntJoinDateTime(this.#date(), this.#time());
    const wasInvalid: boolean = !this.#isWritingParts && this.#isWrittenValueInvalid();
    if (!this.#isWritingParts) {
      this.#isWrittenValueInvalid.set(false);
    }
    if (value !== this.value() || wasInvalid) {
      this.value.set(value);
      this.#isDirty.set(true);
      this.#onChange(value);
    }
    this.#reportPartsError();
  }

  #display(parts: IgntDateTimeParts): string {
    const date: IgntPlainDate | null = igntParseDate(parts.date);
    const dateText: string = date === null ? parts.date : igntFormatPlainDate(this.#errorDateFormat, date);
    const timeText: string = igntFormatTimeForDisplay(parts.time, this.#hourCycle(), this.#locale);
    return `${dateText}${IgntInputDateTimeComponent.displaySeparator}${timeText}`;
  }

  #isOnTimeSide(event: MouseEvent): boolean {
    const target: EventTarget | null = event.target;
    const dateElement: HTMLInputElement | undefined = this.dateElement()?.nativeElement;
    const timePart: HTMLElement | undefined = this.timePart()?.nativeElement;
    if (dateElement === undefined || timePart === undefined) {
      return false;
    }
    if (target instanceof Node && (dateElement.contains(target) || timePart.contains(target))) {
      return timePart.contains(target);
    }
    const date: DOMRect = dateElement.getBoundingClientRect();
    const time: DOMRect = timePart.getBoundingClientRect();
    return this.#direction() === 'rtl' ? event.clientX < (date.left + time.right) / 2 : event.clientX > (date.right + time.left) / 2;
  }

  #readLimitError(): IgntInputDateTimeError | null {
    const value: string = this.value();
    const { max, min }: IgntDateTimeLimits = this.#limits();
    const minParts: IgntDateTimeParts | null = this.#minParts();
    const maxParts: IgntDateTimeParts | null = this.#maxParts();
    const isBeforeMin: boolean = min !== null && value < min;
    const isAfterMax: boolean = max !== null && value > max;
    if (value === '' || (!isBeforeMin && !isAfterMax)) {
      return null;
    }
    if (minParts !== null && maxParts !== null) {
      return {
        kind: IgntInputDateTimeComponent.errorRange,
        message: this.#translations().errorDateTimeRange(this.#display(minParts), this.#display(maxParts)),
      };
    }
    if (minParts !== null) {
      return { kind: IgntInputDateTimeComponent.errorMin, message: this.#translations().errorDateTimeMin(this.#display(minParts)) };
    }
    return maxParts === null
      ? null
      : { kind: IgntInputDateTimeComponent.errorMax, message: this.#translations().errorDateTimeMax(this.#display(maxParts)) };
  }

  #readParts(): void {
    const dateElement: HTMLInputElement | undefined = this.dateElement()?.nativeElement;
    const timeElement: HTMLInputElement | undefined = this.timeElement()?.nativeElement;
    if (dateElement === undefined || timeElement === undefined) {
      return;
    }
    this.#parts.set({
      date: dateElement.value,
      isDateBadInput: dateElement.validity.badInput,
      isTimeBadInput: timeElement.validity.badInput,
      time: timeElement.value,
    });
  }

  #readPartsError(): IgntInputDateTimeError | null {
    const date: string = this.#date();
    const time: string = this.#time();
    if (this.#isWrittenValueInvalid() || igntSplitDateTime(this.value()) === null) {
      return { kind: IgntInputDateTimeComponent.errorInvalid, message: this.#translations().errorDateTimeInvalid };
    }
    if (this.#isDateBadInput()) {
      return { kind: IgntInputDateTimeComponent.errorDateInvalid, message: this.#calendarTranslations().errorDateInvalid };
    }
    if (this.#isTimeBadInput()) {
      return { kind: IgntInputDateTimeComponent.errorTimeIncomplete, message: this.#timePickerTranslations().errorTimeIncomplete };
    }
    if (date === '' && time !== '') {
      return { kind: IgntInputDateTimeComponent.errorDateMissing, message: this.#translations().errorDateMissing };
    }
    if (date !== '' && time === '') {
      return { kind: IgntInputDateTimeComponent.errorTimeMissing, message: this.#translations().errorTimeMissing };
    }
    return null;
  }

  /**
   * Called after every change of the parts, once the value follows them: a new value clears the error reported before.
   */
  #reportPartsError(): void {
    this.#partsErrorReport.set(this.#partsError());
  }

  #validationErrors(): ValidationErrors | null {
    const error: IgntInputDateTimeError | null = this.#ownError();
    return error === null ? null : { [error.kind]: error.message };
  }

  /**
   * Puts the parts in the inputs, which hear it as an `input` event: `igntInput` reads the new value and an open panel
   * shows it. That event is not the user's, so it keeps a form value that is not a date and time invalid.
   */
  #writeParts({ date, isDateBadInput, isTimeBadInput, time }: IgntInputDateTimeParts): void {
    this.#isWritingParts = true;
    igntWriteInputValues([
      [this.dateElement()?.nativeElement, date, isDateBadInput],
      [this.timeElement()?.nativeElement, time, isTimeBadInput],
    ]);
    this.#isWritingParts = false;
  }
}
