import { FocusTrapFactory, type FocusTrap } from '@angular/cdk/a11y';
import { Overlay, type ConnectedPosition, type OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  isDevMode,
  signal,
  untracked,
  ViewContainerRef,
  type ComponentRef,
  type DoCheck,
  type Signal,
} from '@angular/core';

import { Subscription } from 'rxjs';

import { IgntUUIDDirective } from '../../core/directives/uuid.directive';
import { I18N_DIRECTION } from '../../core/tokens/i18n-direction.token';
import { I18N_LOCALE } from '../../core/tokens/i18n-locale.token';
import { IgntCalendarTranslationsDirective } from '../calendar/calendar-translations.directive';
import type { IgntDateInputNames, IgntDateLimits, IgntPlainDate } from '../calendar/models/calendar.model';
import { igntDateFormat, igntFormatPlainDate, igntNumberFormat } from '../calendar/utils/calendar-locale.util';
import { igntDateInputWarnings } from '../calendar/utils/date-input-warnings.util';
import { igntDateLimits, igntParseDate } from '../calendar/utils/plain-date.util';
import { IgntFormFieldComponent } from '../form-field/form-field.component';
import {
  IGNT_FORM_FIELD_CONTROL,
  type IgntFormFieldControl,
  type IgntFormFieldControlError,
} from '../form-field/models/form-field-control.model';
import type { IgntRangeCalendarTranslations } from '../range-calendar/models/range-calendar-translations';
import type {
  IgntDateRange,
  IgntDateRangePreset,
  IgntDateRangePresetKey,
  IgntRangeCalendarMonths,
} from '../range-calendar/models/range-calendar.model';
import { IgntRangeCalendarTranslationsDirective } from '../range-calendar/range-calendar-translations.directive';
import { IgntRangeCalendarComponent } from '../range-calendar/range-calendar.component';
import { igntReadDateRangePreset } from '../range-calendar/utils/date-range-presets.util';
import { igntValidMaxLength } from '../range-calendar/utils/date-range.util';
import { IgntDateRangeInputPanelComponent } from './components/date-range-input-panel/date-range-input-panel.component';
import { IgntDateRangeEndDirective } from './directives/date-range-end.directive';
import { IgntDateRangeStartDirective } from './directives/date-range-start.directive';
import {
  IGNT_DATE_RANGE_INPUT,
  type IgntDateRangeEndKind,
  type IgntDateRangeErrorTexts,
  type IgntDateRangeInputHost,
} from './models/date-range-input.model';
import { igntSortDateRangeErrors } from './utils/date-range-validation.util';

const panelGap = 4;
const panelViewportMargin = 8;

const panelPositions: readonly ConnectedPosition[] = [
  { offsetY: panelGap, originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' },
  { offsetY: -panelGap, originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom' },
  { offsetY: panelGap, originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top' },
  { offsetY: -panelGap, originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom' },
];

/**
 * Lets users enter a range of two dates in one field, such as the period of a report or a filter.
 *
 * ### When to use
 * - A period inside a [Form field](?path=/docs/components-form-field--docs), such as the dates a report or a table
 *   filter covers, with the field's `leadingIcon` set to the light calendar
 *
 * ### When NOT to use
 * - One date → [Input Date](?path=/docs/components-input-date--docs) instead
 * - A range picked inside a panel that is always open, such as a filter side panel →
 *   [Range Calendar](?path=/docs/components-range-calendar--docs) instead
 * - Times inside the range
 *
 * People type each end, or draw the range in a calendar of two months and confirm it with Apply. It holds two native
 * date inputs, marked `igntDateRangeStart` and `igntDateRangeEnd`, each bound to its own form control with a
 * `'YYYY-MM-DD'` value.
 *
 * ### Related
 * **Alternatives**
 * - [Input Date](?path=/docs/components-input-date--docs): one date
 * - [Range Calendar](?path=/docs/components-range-calendar--docs): the calendar on its own, with no inputs
 *
 * **Composes**
 * - [Range Calendar](?path=/docs/components-range-calendar--docs): the calendar it opens
 * - [Form field](?path=/docs/components-form-field--docs): the shell that renders its label, box and messages
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.ignt-date-range-input--empty]': 'empty()',
    class: 'ignt-date-range-input',
  },
  hostDirectives: [IgntCalendarTranslationsDirective, IgntRangeCalendarTranslationsDirective, IgntUUIDDirective],
  providers: [
    { provide: IGNT_FORM_FIELD_CONTROL, useExisting: IgntDateRangeInputComponent },
    { provide: IGNT_DATE_RANGE_INPUT, useExisting: IgntDateRangeInputComponent },
  ],
  selector: 'ignt-date-range-input',
  standalone: true,
  styleUrl: './date-range-input.component.scss',
  templateUrl: './date-range-input.component.html',
})
export class IgntDateRangeInputComponent implements DoCheck, IgntDateRangeInputHost, IgntFormFieldControl {
  static readonly arrowDown = 'ArrowDown';
  static readonly enter = 'Enter';
  static readonly escape = 'Escape';
  static readonly space = ' ';
  static readonly errorDateRangeEndMissing = 'igntDateRangeEndMissing';
  static readonly errorDateRangeMaxLength = 'igntDateRangeMaxLength';
  static readonly errorDateRangeOrder = 'igntDateRangeOrder';
  static readonly errorDateRangeStartMissing = 'igntDateRangeStartMissing';
  static readonly inputNames: IgntDateInputNames = { max: 'max', min: 'min', today: 'today' };

  readonly #calendarTranslations = inject(IgntCalendarTranslationsDirective).translations;
  readonly #document = inject(DOCUMENT);
  readonly #focusTrapFactory = inject(FocusTrapFactory);
  readonly #formField = inject(IgntFormFieldComponent, { optional: true });
  readonly #host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #i18nDirection = inject(I18N_DIRECTION);
  readonly #locale: string = inject(I18N_LOCALE);
  readonly #overlay = inject(Overlay);
  readonly #viewContainerRef = inject(ViewContainerRef);
  readonly #errorDateFormat: Intl.DateTimeFormat = igntDateFormat(this.#locale, {
    day: 'numeric',
    month: 'short',
    weekday: 'short',
    year: 'numeric',
  });
  readonly #numberFormat: Intl.NumberFormat = igntNumberFormat(this.#locale);
  readonly #isOpen = signal(false);
  #focusTrap: FocusTrap | null = null;
  #hasValidated = false;
  #origin: HTMLInputElement | null = null;
  #overlayRef: OverlayRef | null = null;
  #panelRef: ComponentRef<IgntDateRangeInputPanelComponent> | null = null;
  #subscriptions = new Subscription();

  protected readonly labelId = `ignt-date-range-input-label-${inject(IgntUUIDDirective).uuid}`;

  protected readonly endInput = contentChild.required(IgntDateRangeEndDirective);

  protected readonly startInput = contentChild.required(IgntDateRangeStartDirective);

  readonly required: Signal<boolean> = computed(() => this.startInput().input.required() || this.endInput().input.required());

  /**
   * Last day the field accepts, included: `'2026-12-31'`. Before `min`, both limits are ignored.
   */
  readonly max = input<string | null>(null);

  /**
   * Longest range the field accepts, in days counted with both ends: with `90`, the 1st to the 90th of a period. Days
   * beyond it cannot be picked after the first pick, longer presets are disabled and a longer typed range is an error.
   */
  readonly maxLength = input<number | null>(null);

  /**
   * First day the field accepts, included: `'2026-11-10'`.
   */
  readonly min = input<string | null>(null);

  /**
   * How many months the calendar shows side by side, 1 or 2. On a narrow screen two months stack.
   */
  readonly months = input<IgntRangeCalendarMonths>(2);

  /**
   * Presets above the months: keys of the common periods, computed from `today`, or ranges of the screen's own.
   * Defaults to today, this week and this weekend; `[]` hides the row.
   */
  readonly presets = input<readonly (IgntDateRangePreset | IgntDateRangePresetKey)[]>(IgntRangeCalendarComponent.defaultPresets);

  /**
   * Whether the range calendar is open.
   */
  readonly isOpen: Signal<boolean> = this.#isOpen.asReadonly();

  readonly id: Signal<string> = computed(() => this.startInput().input.id());

  readonly #panelId: Signal<string> = computed(() => `${this.id()}-panel`);

  /**
   * Id of the calendar panel while it is open, `null` while it is closed. Read-only, not an input: the start and the
   * end input expose it as `aria-controls`.
   */
  readonly ariaControls: Signal<string | null> = computed(() => (this.#isOpen() ? this.#panelId() : null));

  readonly autofilled: Signal<boolean> = computed(() => this.startInput().input.autofilled() || this.endInput().input.autofilled());

  readonly dirty: Signal<boolean> = computed(() => this.startInput().input.dirty() || this.endInput().input.dirty());

  readonly disabled: Signal<boolean> = computed(() => this.startInput().input.disabled() && this.endInput().input.disabled());

  readonly empty: Signal<boolean> = computed(() => this.startInput().input.empty() && this.endInput().input.empty());

  readonly errors: Signal<readonly IgntFormFieldControlError[]> = computed(() =>
    igntSortDateRangeErrors([...this.startInput().input.errors(), ...this.endInput().input.errors()], this.empty()),
  );

  readonly rangeTranslations: Signal<IgntRangeCalendarTranslations> = inject(IgntRangeCalendarTranslationsDirective).translations;

  readonly errorTexts: Signal<IgntDateRangeErrorTexts> = computed(() => ({
    calendar: this.#calendarTranslations(),
    range: this.rangeTranslations(),
    display: (date: IgntPlainDate): string => igntFormatPlainDate(this.#errorDateFormat, date),
    formatNumber: (value: number): string => this.#numberFormat.format(value),
  }));

  readonly focused: Signal<boolean> = computed(() => this.startInput().input.focused() || this.endInput().input.focused());

  readonly invalid: Signal<boolean> = computed(() => this.startInput().input.invalid() || this.endInput().input.invalid());

  readonly limits: Signal<IgntDateLimits> = computed(() => igntDateLimits(this.min() ?? undefined, this.max() ?? undefined));

  readonly multiline: Signal<boolean> = signal(false).asReadonly();

  readonly panelOpen: Signal<boolean> = this.isOpen;

  readonly pending: Signal<boolean> = computed(() => this.startInput().input.pending() || this.endInput().input.pending());

  readonly readonly: Signal<boolean> = computed(() => this.startInput().input.readonly() || this.endInput().input.readonly());

  /**
   * Day the calendar and the presets treat as today, `'YYYY-MM-DD'`: pass the organization's today on screens that
   * work in its timezone. Without it, the browser's local date.
   */
  readonly today = input<string | null>(null);

  readonly submitted: Signal<boolean> = computed(() => this.startInput().input.submitted() || this.endInput().input.submitted());

  readonly touched: Signal<boolean> = computed(() => this.startInput().input.touched() || this.endInput().input.touched());

  readonly valueLength: Signal<number> = computed(() => this.startInput().input.valueLength() + this.endInput().input.valueLength());

  protected readonly fieldLabel: Signal<string> = computed(() => this.#formField?.label() ?? '');

  readonly #endValue: Signal<string | null> = computed(() => toDateValue(this.endInput().input.value()));

  readonly #startValue: Signal<string | null> = computed(() => toDateValue(this.startInput().input.value()));

  constructor() {
    effect(() => {
      this.#startValue();
      this.#endValue();
      this.limits();
      this.maxLength();
      this.errorTexts();
      if (!this.#hasValidated) {
        this.#hasValidated = true;
        return;
      }
      untracked(() => {
        this.startInput().revalidate();
        this.endInput().revalidate();
      });
    });
    effect(() => {
      const panelInputs = {
        end: this.#endValue(),
        max: this.max(),
        maxLength: this.maxLength(),
        min: this.min(),
        months: this.months(),
        presets: this.presets(),
        start: this.#startValue(),
        today: this.today(),
      };
      if (!this.#isOpen()) {
        return;
      }
      untracked(() => {
        this.#setPanelInputs(panelInputs);
      });
    });
    if (isDevMode()) {
      effect(() => {
        this.#warnings().forEach((warning: string) => {
          console.warn(warning);
        });
      });
    }
    inject(DestroyRef).onDestroy(() => {
      this.#close();
    });
  }

  focus(): void {
    this.startInput().element.focus();
  }

  ngDoCheck(): void {
    if (this.#panelRef !== null && (this.disabled() || this.readonly())) {
      this.#close();
    }
  }

  /**
   * Opens the range calendar from a click in the box outside the inputs, such as on the leading icon.
   */
  onContainerClick(event: MouseEvent): void {
    if (event.target !== this.startInput().element && event.target !== this.endInput().element) {
      this.open(this.startInput().element);
    }
  }

  onInputBlur(event: FocusEvent): void {
    if (!this.#isInsidePanel(event.relatedTarget) && !this.#isInput(event.relatedTarget)) {
      this.#close();
    }
  }

  onInputKeydown(event: KeyboardEvent, element: HTMLInputElement): void {
    if (isOpeningKey(event)) {
      event.preventDefault();
      if (this.open(element)) {
        this.#panelRef?.changeDetectorRef.detectChanges();
        this.#panelRef?.instance.focus();
      }
      return;
    }
    if (event.key === IgntDateRangeInputComponent.escape && this.#isOpen()) {
      event.preventDefault();
      event.stopPropagation();
      this.#close();
    }
  }

  /**
   * Opens the range calendar under the box, unless the field is disabled or read-only. Focus returns to `origin` when
   * it closes. Whether the calendar is open.
   */
  open(origin: HTMLInputElement | null): boolean {
    if (this.disabled() || this.readonly()) {
      return false;
    }
    this.#origin = origin ?? this.#origin;
    if (this.#overlayRef !== null) {
      return true;
    }
    const anchor: HTMLElement = this.#host.closest<HTMLElement>(IgntFormFieldComponent.boxSelector) ?? this.#host;
    const overlayRef: OverlayRef = this.#overlay.create({
      direction: this.#i18nDirection(),
      positionStrategy: this.#overlay
        .position()
        .flexibleConnectedTo(anchor)
        .withPositions([...panelPositions])
        .withFlexibleDimensions(true)
        .withGrowAfterOpen(true)
        .withPush(false)
        .withViewportMargin(panelViewportMargin),
      scrollStrategy: this.#overlay.scrollStrategies.reposition(),
    });
    this.#overlayRef = overlayRef;
    const panelRef: ComponentRef<IgntDateRangeInputPanelComponent> = overlayRef.attach(
      new ComponentPortal(IgntDateRangeInputPanelComponent, this.#viewContainerRef),
    );
    this.#panelRef = panelRef;
    this.#focusTrap = this.#focusTrapFactory.create(overlayRef.overlayElement);
    panelRef.setInput('panelId', this.#panelId());
    this.#setPanelInputs({
      end: this.#endValue(),
      max: this.max(),
      maxLength: this.maxLength(),
      min: this.min(),
      months: this.months(),
      presets: this.presets(),
      start: this.#startValue(),
      today: this.today(),
    });
    this.#subscriptions.add(
      panelRef.instance.rangePicked.subscribe((range: IgntDateRange) => {
        this.#write(this.startInput().element, range.start);
        this.#write(this.endInput().element, range.end);
        this.#close();
        this.startInput().element.focus();
      }),
    );
    this.#subscriptions.add(
      overlayRef.keydownEvents().subscribe((event: KeyboardEvent) => {
        if (event.key !== IgntDateRangeInputComponent.escape) {
          return;
        }
        event.preventDefault();
        this.#close();
        this.#focusOrigin();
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
    return true;
  }

  setDescribedByIds(ids: readonly string[]): void {
    const describedBy: readonly string[] = this.fieldLabel() === '' ? ids : [this.labelId, ...ids];
    this.startInput().input.setDescribedByIds(describedBy);
    this.endInput().input.setDescribedByIds(describedBy);
  }

  setErrorState(hasErrorState: boolean): void {
    this.startInput().input.setErrorState(hasErrorState);
    this.endInput().input.setErrorState(hasErrorState);
  }

  setRequiredState(isRequired: boolean): void {
    this.startInput().input.setRequiredState(isRequired);
    this.endInput().input.setRequiredState(isRequired);
  }

  valueOf(kind: IgntDateRangeEndKind): string | null {
    return kind === 'start' ? this.#startValue() : this.#endValue();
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
    if (!this.#isInput(target) && !this.#isInsidePanel(target)) {
      this.#close();
    }
  }

  #focusOrigin(): void {
    (this.#origin ?? this.startInput().element).focus();
  }

  #isInput(target: EventTarget | null): boolean {
    return target === this.startInput().element || target === this.endInput().element;
  }

  #isInsidePanel(target: EventTarget | null): boolean {
    return target instanceof Node && this.#overlayRef !== null && this.#overlayRef.hostElement.contains(target);
  }

  #setPanelInputs(inputs: Partial<Record<string, unknown>>): void {
    const panelRef: ComponentRef<IgntDateRangeInputPanelComponent> | null = this.#panelRef;
    if (panelRef === null) {
      return;
    }
    Object.entries(inputs).forEach(([name, value]: [string, unknown]) => {
      panelRef.setInput(name, value);
    });
  }

  #warnings(): string[] {
    const warnings: string[] = igntDateInputWarnings('ignt-date-range-input', IgntDateRangeInputComponent.inputNames, {
      max: this.max() ?? undefined,
      min: this.min() ?? undefined,
      today: this.today() ?? undefined,
    });
    const maxLength: number | null = this.maxLength();
    if (maxLength !== null && igntValidMaxLength(maxLength) === null) {
      warnings.push(`ignt-date-range-input: maxLength "${maxLength}" is not a whole number of days from 1, so it is ignored.`);
    }
    this.presets().forEach((preset: IgntDateRangePreset | IgntDateRangePresetKey) => {
      if (typeof preset !== 'string' && igntReadDateRangePreset(preset) === null) {
        warnings.push(`ignt-date-range-input: preset "${preset.label}" needs a YYYY-MM-DD start on or before its end, so it is not shown.`);
      }
    });
    return warnings;
  }

  #write(element: HTMLInputElement, value: string | null): void {
    const next: string = value ?? '';
    if (element.value === next) {
      return;
    }
    element.value = next;
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
  }
}

/**
 * Alt + Arrow Down, or Space as Firefox opens its own picker with it: cancelling it keeps Firefox's picker closed.
 */
function isOpeningKey(event: KeyboardEvent): boolean {
  if (event.key === IgntDateRangeInputComponent.arrowDown) {
    return event.altKey;
  }
  return event.key === IgntDateRangeInputComponent.space && !event.altKey && !event.ctrlKey && !event.metaKey;
}

function toDateValue(value: unknown): string | null {
  return typeof value === 'string' && igntParseDate(value) !== null ? value : null;
}
