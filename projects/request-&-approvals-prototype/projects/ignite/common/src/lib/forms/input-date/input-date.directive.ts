import { FocusTrapFactory, type FocusTrap } from '@angular/cdk/a11y';
import { Overlay, type ConnectedPosition, type OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  computed,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  isDevMode,
  output,
  signal,
  untracked,
  ViewContainerRef,
  type ComponentRef,
  type DoCheck,
  type Signal,
} from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { NG_VALIDATORS, NgControl, type AbstractControl, type ValidationErrors, type Validator } from '@angular/forms';
import { FORM_FIELD } from '@angular/forms/signals';

import { EMPTY, Subscription, type Observable } from 'rxjs';

import { I18N_DIRECTION } from '../../core/tokens/i18n-direction.token';
import { I18N_LOCALE } from '../../core/tokens/i18n-locale.token';
import { IgntCalendarTranslationsDirective } from '../calendar/calendar-translations.directive';
import type { IgntCalendarTranslations } from '../calendar/models/calendar-translations';
import type { IgntDateInputNames, IgntDateLimits, IgntPlainDate } from '../calendar/models/calendar.model';
import { igntDateFormat, igntFormatPlainDate } from '../calendar/utils/calendar-locale.util';
import { igntDateInputWarnings } from '../calendar/utils/date-input-warnings.util';
import { igntDateLimits, igntFormatDate, igntIsWithinLimits, igntParseDate } from '../calendar/utils/plain-date.util';
import { IgntFormFieldComponent } from '../form-field/form-field.component';
import { igntIsCoarsePointer } from '../input-time/input-time.util';
import { IgntInputDirective } from '../input/input.directive';
import { IgntInputDatePanelComponent } from './components/input-date-panel/input-date-panel.component';

const panelGap = 4;

const panelPositions: readonly ConnectedPosition[] = [
  { offsetY: panelGap, originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' },
  { offsetY: -panelGap, originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom' },
  { offsetY: panelGap, originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top' },
  { offsetY: -panelGap, originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom' },
];

/**
 * Lets users enter a date, such as the start of a plan or a date of birth.
 *
 * ### When to use
 * - A calendar date inside a [Form field](?path=/docs/components-form-field--docs), with the
 *   field's `leadingIcon` set to the light calendar
 *
 * ### When NOT to use
 * - A range of two dates, or a date and a time together
 * - A date picked inside another panel → [Calendar](?path=/docs/components-calendar--docs) instead
 *
 * People type the date, or pick the day from a calendar.
 *
 * ### Accessibility
 * The input has `aria-haspopup="dialog"` and `aria-expanded`, and `aria-controls` pointing at the panel while it is
 * open. Alt + Arrow Down or Space opens the calendar and moves the focus into it. Escape closes it, and the focus
 * goes back to the input. The panel is a `dialog`, modal only while it holds the focus.
 *
 * ### Related
 * **Alternatives**
 * - [Calendar](?path=/docs/components-calendar--docs): the calendar on its own, with no input
 *
 * **Composes**
 * - [Calendar](?path=/docs/components-calendar--docs): the month grid it opens
 */
@Directive({
  host: {
    '(blur)': 'onBlur($event)',
    '(click)': 'onClick($event)',
    '(input)': 'onInput()',
    '(keydown)': 'onKeydown($event)',
    '[attr.aria-controls]': 'ariaControls()',
    '[attr.aria-expanded]': 'isOpen()',
    '[attr.max]': 'nativeMax()',
    '[attr.min]': 'nativeMin()',
    '[class.ignt-input-date--empty]': 'isEmpty()',
    'aria-haspopup': 'dialog',
    class: 'ignt-input-date',
  },
  hostDirectives: [IgntCalendarTranslationsDirective],
  providers: [{ multi: true, provide: NG_VALIDATORS, useExisting: IgntInputDateDirective }],
  selector: 'input[igntInputDate]',
  standalone: true,
})
export class IgntInputDateDirective implements DoCheck, Validator {
  static readonly arrowDown = 'ArrowDown';
  static readonly enter = 'Enter';
  static readonly escape = 'Escape';
  static readonly space = ' ';
  static readonly errorDateInvalid = 'igntDateInvalid';
  static readonly errorDateMax = 'igntDateMax';
  static readonly errorDateMin = 'igntDateMin';
  static readonly errorDateRange = 'igntDateRange';
  static readonly inputNames: IgntDateInputNames = { max: 'inputDateMax', min: 'inputDateMin', today: 'inputDateToday' };

  readonly #document = inject(DOCUMENT);
  readonly #element: HTMLInputElement = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  readonly #focusTrapFactory = inject(FocusTrapFactory);
  readonly #formField = inject(FORM_FIELD, { optional: true, self: true });
  readonly #i18nDirection = inject(I18N_DIRECTION);
  readonly #injector = inject(Injector);
  readonly #locale: string = inject(I18N_LOCALE);
  readonly #overlay = inject(Overlay);
  readonly #translations = inject(IgntCalendarTranslationsDirective).translations;
  readonly #viewContainerRef = inject(ViewContainerRef);
  readonly #errorDateFormat: Intl.DateTimeFormat = igntDateFormat(this.#locale, {
    day: 'numeric',
    month: 'short',
    weekday: 'short',
    year: 'numeric',
  });
  readonly #isOpen = signal(false);
  readonly #signalFormsValue$: Observable<unknown> | null =
    this.#formField === null ? null : toObservable(computed(() => this.#formField?.state().controlValue()));
  #focusTrap: FocusTrap | null = null;
  #hasValidatedLimits = false;
  #inputDirective: IgntInputDirective | null = null;
  #isValidatedBadInput = false;
  #onValidatorChange: () => void = () => undefined;
  #overlayRef: OverlayRef | null = null;
  #panelRef: ComponentRef<IgntInputDatePanelComponent> | null = null;
  #subscriptions = new Subscription();

  readonly #panelId: Signal<string> = computed(() => `${this.#input().id()}-panel`);

  /**
   * Last day the field accepts, included: `'2026-12-31'`. Before `inputDateMin`, both limits are ignored.
   */
  readonly inputDateMax = input<string | undefined>(undefined);

  /**
   * First day the field accepts, included: `'2026-11-10'`.
   */
  readonly inputDateMin = input<string | undefined>(undefined);

  /**
   * Whether the calendar is open.
   */
  readonly isOpen: Signal<boolean> = this.#isOpen.asReadonly();

  readonly #limits: Signal<IgntDateLimits> = computed(() => igntDateLimits(this.inputDateMin(), this.inputDateMax()));

  /**
   * Day the calendar treats as today, `'YYYY-MM-DD'`: pass the organization's today on screens that work in its
   * timezone. Without it, the browser's local date.
   */
  readonly inputDateToday = input<string | undefined>(undefined);

  readonly #today: Signal<string | null> = computed(() => {
    const today: string | undefined = this.inputDateToday();
    return igntParseDate(today) === null ? null : (today ?? null);
  });

  protected readonly ariaControls: Signal<string | null> = computed(() => (this.#isOpen() ? this.#panelId() : null));

  protected readonly isEmpty: Signal<boolean> = computed(() => this.#input().empty());

  protected readonly nativeMax: Signal<string | null> = computed(() => formatLimit(this.#limits().max));

  protected readonly nativeMin: Signal<string | null> = computed(() => formatLimit(this.#limits().min));

  /**
   * Emits the day the user picks in the calendar, `'YYYY-MM-DD'`, once the calendar has closed and handed focus back to
   * the input. It fires on every pick, also of the day the input already holds; never when the user types or a form
   * writes the value.
   */
  readonly inputDatePicked = output<string>();

  constructor() {
    afterNextRender(() => {
      this.#input().registerOnContainerClick((event: MouseEvent) => {
        if (event.target !== this.#element) {
          this.#open();
        }
      });
      this.#input().registerPanelOpen(this.isOpen);
    });
    effect(() => {
      this.#limits();
      this.#translations();
      if (!this.#hasValidatedLimits) {
        this.#hasValidatedLimits = true;
        return;
      }
      untracked(() => {
        this.#onValidatorChange();
      });
    });
    effect(() => {
      const max: string | null = this.nativeMax();
      const min: string | null = this.nativeMin();
      const today: string | null = this.#today();
      if (!this.#isOpen()) {
        return;
      }
      untracked(() => {
        this.#panelRef?.setInput('max', max);
        this.#panelRef?.setInput('min', min);
        this.#panelRef?.setInput('today', today);
      });
    });
    if (isDevMode()) {
      effect(() => {
        igntDateInputWarnings('igntInputDate', IgntInputDateDirective.inputNames, {
          max: this.inputDateMax(),
          min: this.inputDateMin(),
          today: this.inputDateToday(),
        }).forEach((warning: string) => {
          console.warn(warning);
        });
      });
    }
    inject(DestroyRef).onDestroy(() => {
      this.#close();
    });
  }

  ngDoCheck(): void {
    if (this.#panelRef !== null && (this.#element.disabled || this.#element.readOnly)) {
      this.#close();
    }
  }

  registerOnValidatorChange(onValidatorChange: () => void): void {
    this.#onValidatorChange = onValidatorChange;
  }

  validate(control: AbstractControl): ValidationErrors | null {
    const value: unknown = control.value;
    const translations: IgntCalendarTranslations = this.#translations();
    if (typeof value !== 'string' || value === '') {
      this.#isValidatedBadInput = this.#element.validity.badInput;
      return this.#isValidatedBadInput ? { [IgntInputDateDirective.errorDateInvalid]: translations.errorDateInvalid } : null;
    }
    this.#isValidatedBadInput = false;
    const date: IgntPlainDate | null = igntParseDate(value);
    const { max, min }: IgntDateLimits = this.#limits();
    if (date === null) {
      return { [IgntInputDateDirective.errorDateInvalid]: translations.errorDateInvalid };
    }
    if (igntIsWithinLimits(date, { max, min })) {
      return null;
    }
    if (min !== null && max !== null) {
      return { [IgntInputDateDirective.errorDateRange]: translations.errorDateRange(this.#display(min), this.#display(max)) };
    }
    if (min !== null) {
      return { [IgntInputDateDirective.errorDateMin]: translations.errorDateMin(this.#display(min)) };
    }
    return max === null ? null : { [IgntInputDateDirective.errorDateMax]: translations.errorDateMax(this.#display(max)) };
  }

  protected onBlur(event: FocusEvent): void {
    if (this.#element.validity.badInput !== this.#isValidatedBadInput) {
      this.#onValidatorChange();
    }
    if (!this.#isInsidePanel(event.relatedTarget)) {
      this.#close();
    }
  }

  protected onClick(event: MouseEvent): void {
    if (!igntIsCoarsePointer(this.#document.defaultView)) {
      event.preventDefault();
    }
    this.#open();
  }

  protected onInput(): void {
    this.#panelRef?.setInput('value', this.#currentValue());
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (this.#isOpeningKey(event)) {
      event.preventDefault();
      this.#open();
      this.#panelRef?.changeDetectorRef.detectChanges();
      this.#panelRef?.instance.focus();
      return;
    }
    if (event.key === IgntInputDateDirective.escape && this.#isOpen()) {
      event.preventDefault();
      event.stopPropagation();
      this.#close();
      return;
    }
    if (event.key === IgntInputDateDirective.enter && this.#element.validity.badInput !== this.#isValidatedBadInput) {
      this.#onValidatorChange();
    }
  }

  #close(): void {
    this.#subscriptions.unsubscribe();
    this.#subscriptions = new Subscription();
    this.#focusTrap?.destroy();
    this.#focusTrap = null;
    this.#overlayRef?.dispose();
    this.#overlayRef = null;
    this.#panelRef = null;
    this.#isOpen.set(false);
  }

  #closeUnlessFocusStays(target: EventTarget | null): void {
    if (target !== this.#element && !this.#isInsidePanel(target)) {
      this.#close();
    }
  }

  #currentValue(): string | null {
    return this.#element.value === '' ? null : this.#element.value;
  }

  #display(date: IgntPlainDate): string {
    return igntFormatPlainDate(this.#errorDateFormat, date);
  }

  /**
   * Values the form writes, which reach the input without an `input` event. `NgControl` is read when the calendar opens,
   * since it injects this directive as a validator.
   */
  #formValueChanges(): Observable<unknown> {
    return this.#signalFormsValue$ ?? this.#injector.get(NgControl, null, { self: true })?.valueChanges ?? EMPTY;
  }

  #input(): IgntInputDirective {
    this.#inputDirective ??= this.#injector.get(IgntInputDirective, undefined, { self: true });
    return this.#inputDirective;
  }

  #isInsidePanel(target: EventTarget | null): boolean {
    return target instanceof Node && this.#overlayRef !== null && this.#overlayRef.hostElement.contains(target);
  }

  /**
   * Alt + Arrow Down, or Space as Firefox opens its own picker with it: cancelling it keeps Firefox's picker closed.
   */
  #isOpeningKey(event: KeyboardEvent): boolean {
    if (event.key === IgntInputDateDirective.arrowDown) {
      return event.altKey;
    }
    return event.key === IgntInputDateDirective.space && !event.altKey && !event.ctrlKey && !event.metaKey;
  }

  #open(): void {
    if (this.#overlayRef !== null || this.#input().disabled() || this.#input().readonly()) {
      return;
    }
    if (igntIsCoarsePointer(this.#document.defaultView)) {
      this.#openNativePicker();
      return;
    }
    const anchor: HTMLElement = this.#element.closest<HTMLElement>(IgntFormFieldComponent.boxSelector) ?? this.#element;
    const overlayRef: OverlayRef = this.#overlay.create({
      direction: this.#i18nDirection(),
      positionStrategy: this.#overlay
        .position()
        .flexibleConnectedTo(anchor)
        .withPositions([...panelPositions])
        .withPush(true),
      scrollStrategy: this.#overlay.scrollStrategies.reposition(),
    });
    this.#overlayRef = overlayRef;
    const panelRef: ComponentRef<IgntInputDatePanelComponent> = overlayRef.attach(
      new ComponentPortal(IgntInputDatePanelComponent, this.#viewContainerRef),
    );
    this.#panelRef = panelRef;
    this.#focusTrap = this.#focusTrapFactory.create(overlayRef.overlayElement);
    panelRef.setInput('max', this.nativeMax());
    panelRef.setInput('min', this.nativeMin());
    panelRef.setInput('panelId', this.#panelId());
    panelRef.setInput('today', this.#today());
    panelRef.setInput('value', this.#currentValue());
    this.#subscriptions.add(
      panelRef.instance.picked.subscribe((value: string) => {
        this.#write(value);
        this.#close();
        this.#element.focus();
        this.inputDatePicked.emit(value);
      }),
    );
    this.#subscriptions.add(
      this.#formValueChanges().subscribe((value: unknown) => {
        panelRef.setInput('value', typeof value === 'string' && value !== '' ? value : null);
      }),
    );
    this.#subscriptions.add(
      overlayRef.keydownEvents().subscribe((event: KeyboardEvent) => {
        if (event.key !== IgntInputDateDirective.escape) {
          return;
        }
        event.preventDefault();
        this.#close();
        this.#element.focus();
      }),
    );
    this.#subscriptions.add(
      overlayRef.outsidePointerEvents().subscribe((event: MouseEvent) => {
        if (event.target instanceof Node && anchor.contains(event.target)) {
          return;
        }
        this.#close();
      }),
    );
    // Safari and Firefox on macOS do not focus a button on press, and nothing focuses the calendar's padding or headings,
    // so the input's blur would carry no calendar target and close the calendar before the click lands.
    overlayRef.overlayElement.addEventListener('mousedown', (event: MouseEvent) => {
      event.preventDefault();
    });
    overlayRef.overlayElement.addEventListener('focusout', (event: FocusEvent) => {
      if (event.relatedTarget !== null) {
        this.#closeUnlessFocusStays(event.relatedTarget);
        return;
      }
      queueMicrotask(() => {
        this.#closeUnlessFocusStays(this.#document.activeElement);
      });
    });
    this.#isOpen.set(true);
  }

  #openNativePicker(): void {
    try {
      this.#element.showPicker();
    } catch {
      this.#element.focus();
    }
  }

  #write(value: string): void {
    if (this.#element.value === value) {
      return;
    }
    this.#element.value = value;
    this.#element.dispatchEvent(new Event('input', { bubbles: true }));
    this.#element.dispatchEvent(new Event('change', { bubbles: true }));
  }
}

function formatLimit(date: IgntPlainDate | null): string | null {
  return date === null ? null : igntFormatDate(date);
}
