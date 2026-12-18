import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  isDevMode,
  linkedSignal,
  model,
  output,
  signal,
  type Signal,
} from '@angular/core';
import { NG_VALUE_ACCESSOR, type ControlValueAccessor } from '@angular/forms';

import { IgntButtonComponent } from '../../actions/button/button.component';
import type { IgntButtonIcon } from '../../actions/button/models/button.model';
import { IgntIconButtonComponent } from '../../actions/icon-button/icon-button.component';
import type { I18nDirection } from '../../core/models/i18n-direction.model';
import { I18N_DIRECTION } from '../../core/tokens/i18n-direction.token';
import { I18N_LOCALE } from '../../core/tokens/i18n-locale.token';
import { IgntCalendarTranslationsDirective } from './calendar-translations.directive';
import { IgntCalendarMonthGridComponent } from './components/calendar-month-grid/calendar-month-grid.component';
import { IgntCalendarOptionsComponent } from './components/calendar-options/calendar-options.component';
import type { IgntCalendarTranslations } from './models/calendar-translations';
import type {
  IgntCalendarDayCell,
  IgntCalendarLocaleInfo,
  IgntCalendarMonthDay,
  IgntCalendarOption,
  IgntCalendarPresetItem,
  IgntCalendarShownMonth,
  IgntCalendarView,
  IgntCalendarWeekday,
  IgntDateInputNames,
  IgntDateLimits,
  IgntDatePreset,
  IgntMonthGridDay,
  IgntPlainDate,
} from './models/calendar.model';
import { igntCalendarLocaleInfo, igntDateFormat, igntFormatPlainDate, igntNumberFormat } from './utils/calendar-locale.util';
import { igntDateInputWarnings } from './utils/date-input-warnings.util';
import { igntMonthGrid, igntWeekColumn } from './utils/month-grid.util';
import {
  igntAddDays,
  igntAddMonths,
  igntClampDate,
  igntDateLimits,
  igntFormatDate,
  igntIsSameDate,
  igntIsWithinLimits,
  igntParseDate,
  igntToday,
} from './utils/plain-date.util';

/**
 * Lets users pick one day on a month grid, such as the day of an event.
 *
 * ### When to use
 * - The panel of a date field, which opens it in an overlay
 * - A day picked inline, inside a form or a larger panel such as a date and time picker
 *
 * ### When NOT to use
 * - A range of days
 * - A date typed in a form field, without a calendar always on screen → use [Input Date](?path=/docs/components-input-date--docs)
 *
 * The grid has a month view and a year view to jump far, and presets under it that pick a day in one press (Today by
 * default). The value is a calendar day as a native date input writes it, `'2026-11-14'`, with no time and no timezone.
 * Month and weekday names, the first day of the week and the digits follow the browser's language.
 *
 * It implements `ControlValueAccessor`, so it binds to a form control, `ngModel` or a Signal Forms field; `picked`
 * tells a pick by the user apart from a value the form writes.
 *
 * ### Accessibility
 * The calendar is a `group` with a translated name. The buttons that change the month and the years have translated
 * names, and the month and year headings are polite live regions. The presets are a `group` of buttons.
 *
 * The keyboard follows the WAI-ARIA date picker dialog: the arrows move by day and by week (mirrored right to left),
 * Home and End go to the start and end of the week, Page Up and Page Down change the month (with Shift, the year), and
 * Enter or Space pick the focused day. Days outside `min` and `max` can take focus, so the keyboard crosses them, but
 * cannot be picked. Translate the names with `IGNT_CALENDAR_TRANSLATIONS`.
 *
 * ### Related
 * **Alternatives**
 * - [Input Date](?path=/docs/components-input-date--docs): a date typed in a form field, which opens this calendar
 * - [Range Calendar](?path=/docs/components-range-calendar--docs): picks a range of days
 * **Composes**
 * - [Button](?path=/docs/components-button--docs): the presets under the grid
 * - [Icon Button](?path=/docs/components-icon-button--docs): the arrows that change the month or the years
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(focusout)': 'onFocusout($event)',
    '[attr.aria-label]': 'label()',
    '[attr.dir]': 'direction()',
    '[class.ignt-calendar--disabled]': 'isDisabled()',
    class: 'ignt-calendar',
    role: 'group',
  },
  hostDirectives: [IgntCalendarTranslationsDirective],
  imports: [IgntButtonComponent, IgntCalendarMonthGridComponent, IgntCalendarOptionsComponent, IgntIconButtonComponent],
  providers: [{ multi: true, provide: NG_VALUE_ACCESSOR, useExisting: IgntCalendarComponent }],
  selector: 'ignt-calendar',
  standalone: true,
  styleUrl: './calendar.component.scss',
  templateUrl: './calendar.component.html',
})
export class IgntCalendarComponent implements ControlValueAccessor {
  static readonly dayView: IgntCalendarView = 'day';
  static readonly monthView: IgntCalendarView = 'month';
  static readonly yearView: IgntCalendarView = 'year';
  static readonly rightToLeft: I18nDirection = 'rtl';
  static readonly chevrons: Record<I18nDirection, { readonly next: IgntButtonIcon; readonly previous: IgntButtonIcon }> = {
    ltr: { next: { name: 'chevron-right', variant: 'regular' }, previous: { name: 'chevron-left', variant: 'regular' } },
    rtl: { next: { name: 'chevron-left', variant: 'regular' }, previous: { name: 'chevron-right', variant: 'regular' } },
  };
  static readonly firstDay: IgntPlainDate = { day: 1, month: 1, year: 1 };
  static readonly lastDay: IgntPlainDate = { day: 31, month: 12, year: 9999 };
  static readonly daysPerWeek = 7;
  static readonly monthsPerYear = 12;
  static readonly optionsPerRow = 3;
  static readonly yearsPerPage = 12;
  static readonly focusTarget = '[data-ignt-calendar-focus]';
  static readonly inputNames: IgntDateInputNames = { max: 'max', min: 'min', today: 'today' };
  static readonly arrowDown = 'ArrowDown';
  static readonly arrowLeft = 'ArrowLeft';
  static readonly arrowRight = 'ArrowRight';
  static readonly arrowUp = 'ArrowUp';
  static readonly end = 'End';
  static readonly enter = 'Enter';
  static readonly home = 'Home';
  static readonly pageDown = 'PageDown';
  static readonly pageUp = 'PageUp';
  static readonly space = ' ';

  readonly #direction: Signal<I18nDirection> = inject(I18N_DIRECTION);
  readonly #host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #injector = inject(Injector);
  readonly #locale: string = inject(I18N_LOCALE);
  readonly #translations: Signal<IgntCalendarTranslations> = inject(IgntCalendarTranslationsDirective).translations;
  readonly #localeInfo: IgntCalendarLocaleInfo = igntCalendarLocaleInfo(this.#locale);
  readonly #accessibleDateFormat: Intl.DateTimeFormat = igntDateFormat(this.#locale, {
    day: 'numeric',
    month: 'long',
    weekday: 'long',
    year: 'numeric',
  });
  readonly #monthYearFormat: Intl.DateTimeFormat = igntDateFormat(this.#locale, { month: 'long', year: 'numeric' });
  readonly #numberFormat: Intl.NumberFormat = igntNumberFormat(this.#locale);
  readonly #isFormDisabled = signal(false);
  #onChange: (value: string | null) => void = () => undefined;
  #onTouched: () => void = () => undefined;

  /**
   * The picked day, as a native date input writes it: `'2026-11-14'`. `null` while no day is picked.
   */
  readonly value = model<string | null>(null);

  /**
   * Prevents picking: every control is disabled and no day takes focus.
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Last day that can be picked, included: `'2026-12-31'`. Not `YYYY-MM-DD`, or before `min`, it is ignored.
   */
  readonly max = input<string | null>(null);

  /**
   * First day that can be picked, included: `'2026-11-10'`. Not `YYYY-MM-DD`, or after `max`, it is ignored.
   */
  readonly min = input<string | null>(null);

  /**
   * Shortcuts under the grid that pick a day in one press, in order. A value is a day, `'2026-11-26'`, or a function of
   * today that returns one, for a relative day such as Tomorrow. Without it, Today. An empty list shows none. A preset
   * outside `min` and `max`, or not `YYYY-MM-DD`, is disabled.
   */
  readonly presets = input<readonly IgntDatePreset[] | null>(null);

  /**
   * Draws the days of the previous and next month that fill the first and last week. Off, their cells stay empty and
   * the grid keeps six weeks, so the calendar does not change height between months. The keyboard still crosses into
   * those months.
   */
  readonly showOutsideDays = input(true, { transform: booleanAttribute });

  /**
   * The day the calendar treats as today, `'2026-11-24'`, for a screen that works in the organization's timezone.
   * Without it, or when it is not `YYYY-MM-DD`, the browser's local date.
   */
  readonly today = input<string | null>(null);

  /**
   * Emitted when the user picks a day with a click, Enter, Space or a preset; not when a form writes the
   * value. The payload is the picked day, `'2026-11-14'`. A date field closes its calendar on it.
   */
  readonly picked = output<string>();

  protected readonly direction: Signal<I18nDirection> = this.#direction;

  protected readonly translations: Signal<IgntCalendarTranslations> = this.#translations;

  protected readonly weekdays: readonly IgntCalendarWeekday[] = this.#localeInfo.weekdayNames.map((name: string, index: number) => ({
    name,
    shortName: this.#localeInfo.weekdayShortNames[index],
  }));

  protected readonly isDisabled: Signal<boolean> = computed(() => this.disabled() || this.#isFormDisabled());

  protected readonly label: Signal<string> = computed(() => this.#translations().chooseDate);

  protected readonly chevrons: Signal<{ readonly next: IgntButtonIcon; readonly previous: IgntButtonIcon }> = computed(
    () => IgntCalendarComponent.chevrons[this.#direction()],
  );

  readonly #limits: Signal<IgntDateLimits> = computed(() => igntDateLimits(this.min(), this.max()));

  readonly #today: Signal<IgntPlainDate> = computed(() => igntParseDate(this.today()) ?? igntToday());

  readonly #selected: Signal<IgntPlainDate | null> = computed(() => igntParseDate(this.value()));

  readonly #focused = linkedSignal<IgntPlainDate>(() => this.#selected() ?? igntClampDate(this.#today(), this.#limits()));

  readonly #view = signal<IgntCalendarView>(IgntCalendarComponent.dayView);

  protected readonly view: Signal<IgntCalendarView> = this.#view.asReadonly();

  readonly #shownMonth: Signal<IgntCalendarShownMonth> = computed(() => ({ month: this.#focused().month, year: this.#focused().year }), {
    equal: (previous: IgntCalendarShownMonth, next: IgntCalendarShownMonth) => previous.month === next.month && previous.year === next.year,
  });

  protected readonly heading: Signal<string> = computed(() =>
    igntFormatPlainDate(this.#monthYearFormat, { day: 1, month: this.#shownMonth().month, year: this.#shownMonth().year }),
  );

  protected readonly headingLabel: Signal<string> = computed(() => `${this.heading()}, ${this.#translations().chooseMonth}`);

  protected readonly yearHeading: Signal<string> = computed(() => this.#numberFormat.format(this.#shownMonth().year));

  protected readonly yearHeadingLabel: Signal<string> = computed(() => `${this.yearHeading()}, ${this.#translations().chooseYear}`);

  protected readonly presetItems: Signal<readonly IgntCalendarPresetItem[]> = computed(() => {
    const limits: IgntDateLimits = this.#limits();
    const today: string = igntFormatDate(this.#today());
    const presets: readonly IgntDatePreset[] = this.presets() ?? [{ label: this.#translations().today, value: today }];
    return presets.map((preset: IgntDatePreset) => {
      const value: string = typeof preset.value === 'function' ? preset.value(today) : preset.value;
      const date: IgntPlainDate | null = igntParseDate(value);
      return { isAvailable: date !== null && igntIsWithinLimits(date, limits), label: preset.label, value };
    });
  });

  readonly #monthDays: Signal<readonly (readonly IgntCalendarMonthDay[])[]> = computed(() => {
    const { month, year }: IgntCalendarShownMonth = this.#shownMonth();
    const limits: IgntDateLimits = this.#limits();
    const unavailable: string = this.#translations().unavailable;
    return igntMonthGrid(year, month, this.#localeInfo.firstDayOfWeek).map((week: readonly IgntMonthGridDay[]) =>
      week.map((day: IgntMonthGridDay) => {
        const isAvailable: boolean = igntIsWithinLimits(day.date, limits) && this.#isWithinCalendar(day.date);
        const name: string = igntFormatPlainDate(this.#accessibleDateFormat, day.date);
        return {
          accessibleName: isAvailable ? name : `${name}, ${unavailable}`,
          date: day.date,
          isAvailable,
          isInMonth: day.isInMonth,
          label: this.#numberFormat.format(day.date.day),
          value: day.value,
        };
      }),
    );
  });

  protected readonly weeks: Signal<readonly (readonly IgntCalendarDayCell[])[]> = computed(() => {
    const focused: IgntPlainDate = this.#focused();
    const selected: IgntPlainDate | null = this.#selected();
    const today: IgntPlainDate = this.#today();
    return this.#monthDays().map((week: readonly IgntCalendarMonthDay[]) =>
      week.map((day: IgntCalendarMonthDay) => ({
        ...day,
        isFocused: igntIsSameDate(day.date, focused),
        isSelected: igntIsSameDate(day.date, selected),
        isToday: igntIsSameDate(day.date, today),
      })),
    );
  });

  protected readonly months: Signal<readonly IgntCalendarOption[]> = computed(() => {
    const shownMonth: number = this.#shownMonth().month;
    return this.#localeInfo.monthShortNames.map((label: string, index: number) => ({
      accessibleName: this.#localeInfo.monthNames[index],
      isAvailable: true,
      isFocused: index + 1 === shownMonth,
      label,
      value: index + 1,
    }));
  });

  readonly #yearPageStart: Signal<number> = computed(
    () => Math.floor(this.#shownMonth().year / IgntCalendarComponent.yearsPerPage) * IgntCalendarComponent.yearsPerPage,
  );

  protected readonly years: Signal<readonly IgntCalendarOption[]> = computed(() => {
    const shownYear: number = this.#shownMonth().year;
    const start: number = this.#yearPageStart();
    return Array.from({ length: IgntCalendarComponent.yearsPerPage }, (_year: unknown, index: number) => {
      const year: number = start + index;
      const label: string = this.#numberFormat.format(year);
      return {
        accessibleName: label,
        isAvailable: year >= IgntCalendarComponent.firstDay.year && year <= IgntCalendarComponent.lastDay.year,
        isFocused: year === shownYear,
        label,
        value: year,
      };
    });
  });

  protected readonly yearRange: Signal<string> = computed(() => {
    const start: number = this.#yearPageStart();
    return `${this.#numberFormat.format(start)} – ${this.#numberFormat.format(start + IgntCalendarComponent.yearsPerPage - 1)}`;
  });

  constructor() {
    if (isDevMode()) {
      effect(() => {
        igntDateInputWarnings('ignt-calendar', IgntCalendarComponent.inputNames, {
          max: this.max(),
          min: this.min(),
          today: this.today(),
        }).forEach((warning: string) => {
          console.warn(warning);
        });
      });
    }
  }

  /**
   * Moves focus to the focused day of the grid, or to the focused option of the month or year view.
   */
  focus(): void {
    this.#host.querySelector<HTMLElement>(IgntCalendarComponent.focusTarget)?.focus();
  }

  registerOnChange(fn: (value: string | null) => void): void {
    this.#onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.#onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.#isFormDisabled.set(isDisabled);
  }

  writeValue(value: string | null | undefined): void {
    this.value.set(igntParseDate(value) === null ? null : (value ?? null));
  }

  protected chooseMonth(month: number): void {
    this.#followFocus();
    this.#focused.update((date: IgntPlainDate) => igntAddMonths(date, month - date.month));
    this.#view.set(IgntCalendarComponent.dayView);
  }

  protected chooseYear(year: number): void {
    this.#followFocus();
    this.#focused.update((date: IgntPlainDate) =>
      this.#withinCalendar(igntAddMonths(date, (year - date.year) * IgntCalendarComponent.monthsPerYear)),
    );
    this.#view.set(IgntCalendarComponent.monthView);
  }

  protected nextMonth(): void {
    this.#followFocus();
    this.#focused.update((date: IgntPlainDate) => this.#withinCalendar(igntAddMonths(date, 1)));
  }

  protected nextYears(): void {
    this.#moveYears(IgntCalendarComponent.yearsPerPage);
  }

  protected onFocusout(event: FocusEvent): void {
    if (!(event.relatedTarget instanceof Node && this.#host.contains(event.relatedTarget))) {
      this.#onTouched();
    }
  }

  protected onGridKeydown(event: KeyboardEvent): void {
    if (this.isDisabled()) {
      return;
    }
    if (event.key === IgntCalendarComponent.enter || event.key === IgntCalendarComponent.space) {
      event.preventDefault();
      const day: IgntCalendarDayCell | undefined = this.weeks()
        .flat()
        .find((cell: IgntCalendarDayCell) => cell.isFocused);
      if (day !== undefined) {
        this.pick(day);
      }
      return;
    }
    const target: IgntPlainDate | null = this.#gridTarget(event);
    if (target === null) {
      return;
    }
    event.preventDefault();
    this.#followFocus();
    this.#focused.set(this.#withinCalendar(target));
  }

  protected onMonthKeydown(event: KeyboardEvent): void {
    const index: number | null = this.#optionIndex(event.key, this.#shownMonth().month - 1, IgntCalendarComponent.monthsPerYear);
    if (index === null) {
      return;
    }
    event.preventDefault();
    if (index < 0 || index >= IgntCalendarComponent.monthsPerYear) {
      return;
    }
    this.#followFocus();
    this.#focused.update((date: IgntPlainDate) => igntAddMonths(date, index + 1 - date.month));
  }

  protected onYearKeydown(event: KeyboardEvent): void {
    const start: number = this.#yearPageStart();
    const index: number | null = this.#optionIndex(event.key, this.#shownMonth().year - start, IgntCalendarComponent.yearsPerPage);
    if (index === null) {
      return;
    }
    event.preventDefault();
    this.#followFocus();
    this.#focused.update((date: IgntPlainDate) =>
      this.#withinCalendar(igntAddMonths(date, (start + index - date.year) * IgntCalendarComponent.monthsPerYear)),
    );
  }

  protected pick(day: IgntCalendarDayCell): void {
    if (this.isDisabled()) {
      return;
    }
    if (!day.isAvailable) {
      if (day.isInMonth) {
        this.#focused.set(day.date);
      }
      return;
    }
    this.#focused.set(day.date);
    this.#emitPick(day.value);
  }

  protected pickPreset(preset: IgntCalendarPresetItem): void {
    const date: IgntPlainDate | null = igntParseDate(preset.value);
    if (date === null || !preset.isAvailable || this.isDisabled()) {
      return;
    }
    this.#view.set(IgntCalendarComponent.dayView);
    this.#focused.set(date);
    this.#emitPick(preset.value);
  }

  protected previousMonth(): void {
    this.#followFocus();
    this.#focused.update((date: IgntPlainDate) => this.#withinCalendar(igntAddMonths(date, -1)));
  }

  protected previousYears(): void {
    this.#moveYears(-IgntCalendarComponent.yearsPerPage);
  }

  protected showMonths(): void {
    this.#followFocus();
    this.#view.set(IgntCalendarComponent.monthView);
  }

  protected showYears(): void {
    this.#followFocus();
    this.#view.set(IgntCalendarComponent.yearView);
  }

  #emitPick(value: string): void {
    if (value !== this.value()) {
      this.value.set(value);
      this.#onChange(value);
    }
    this.#onTouched();
    this.picked.emit(value);
  }

  /**
   * Focus follows a change only when it is inside the calendar now: the keyboard, or a click on one of its controls.
   * Checked before the change, because the re-render can remove the focused element.
   */
  #followFocus(): void {
    if (!this.#host.contains(this.#host.ownerDocument.activeElement)) {
      return;
    }
    afterNextRender(
      {
        write: () => {
          this.focus();
        },
      },
      { injector: this.#injector },
    );
  }

  #gridTarget(event: KeyboardEvent): IgntPlainDate | null {
    const date: IgntPlainDate = this.#focused();
    const forward: number = this.#direction() === IgntCalendarComponent.rightToLeft ? -1 : 1;
    const column: number = igntWeekColumn(date, this.#localeInfo.firstDayOfWeek);
    const monthsPerPage: number = event.shiftKey ? IgntCalendarComponent.monthsPerYear : 1;
    switch (event.key) {
      case IgntCalendarComponent.arrowRight:
        return igntAddDays(date, forward);
      case IgntCalendarComponent.arrowLeft:
        return igntAddDays(date, -forward);
      case IgntCalendarComponent.arrowDown:
        return igntAddDays(date, IgntCalendarComponent.daysPerWeek);
      case IgntCalendarComponent.arrowUp:
        return igntAddDays(date, -IgntCalendarComponent.daysPerWeek);
      case IgntCalendarComponent.home:
        return igntAddDays(date, -column);
      case IgntCalendarComponent.end:
        return igntAddDays(date, IgntCalendarComponent.daysPerWeek - 1 - column);
      case IgntCalendarComponent.pageDown:
        return igntAddMonths(date, monthsPerPage);
      case IgntCalendarComponent.pageUp:
        return igntAddMonths(date, -monthsPerPage);
      default:
        return null;
    }
  }

  #isWithinCalendar(date: IgntPlainDate): boolean {
    return igntIsWithinLimits(date, { max: IgntCalendarComponent.lastDay, min: IgntCalendarComponent.firstDay });
  }

  #moveYears(years: number): void {
    this.#followFocus();
    this.#focused.update((date: IgntPlainDate) => this.#withinCalendar(igntAddMonths(date, years * IgntCalendarComponent.monthsPerYear)));
  }

  #optionIndex(key: string, index: number, count: number): number | null {
    const forward: number = this.#direction() === IgntCalendarComponent.rightToLeft ? -1 : 1;
    switch (key) {
      case IgntCalendarComponent.arrowRight:
        return index + forward;
      case IgntCalendarComponent.arrowLeft:
        return index - forward;
      case IgntCalendarComponent.arrowDown:
        return index + IgntCalendarComponent.optionsPerRow;
      case IgntCalendarComponent.arrowUp:
        return index - IgntCalendarComponent.optionsPerRow;
      case IgntCalendarComponent.home:
        return 0;
      case IgntCalendarComponent.end:
        return count - 1;
      default:
        return null;
    }
  }

  #withinCalendar(date: IgntPlainDate): IgntPlainDate {
    return igntClampDate(date, { max: IgntCalendarComponent.lastDay, min: IgntCalendarComponent.firstDay });
  }
}
