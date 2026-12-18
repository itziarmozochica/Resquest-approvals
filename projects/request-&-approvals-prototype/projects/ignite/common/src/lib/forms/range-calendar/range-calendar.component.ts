import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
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

import { IgntButtonComponent } from '../../actions/button/button.component';
import type { IgntButtonIcon } from '../../actions/button/models/button.model';
import { IgntIconButtonComponent } from '../../actions/icon-button/icon-button.component';
import type { I18nDirection } from '../../core/models/i18n-direction.model';
import { I18N_DIRECTION } from '../../core/tokens/i18n-direction.token';
import { I18N_LOCALE } from '../../core/tokens/i18n-locale.token';
import { IgntCalendarTranslationsDirective } from '../calendar/calendar-translations.directive';
import { IgntCalendarMonthGridComponent } from '../calendar/components/calendar-month-grid/calendar-month-grid.component';
import { IgntCalendarOptionsComponent } from '../calendar/components/calendar-options/calendar-options.component';
import type { IgntCalendarTranslations } from '../calendar/models/calendar-translations';
import type {
  IgntCalendarDayCell,
  IgntCalendarLocaleInfo,
  IgntCalendarOption,
  IgntCalendarView,
  IgntCalendarWeekday,
  IgntDateInputNames,
  IgntDateLimits,
  IgntPlainDate,
} from '../calendar/models/calendar.model';
import { igntGridKeyTarget, igntOptionKeyIndex } from '../calendar/utils/calendar-keyboard.util';
import { igntCalendarLocaleInfo, igntDateFormat, igntNumberFormat } from '../calendar/utils/calendar-locale.util';
import { igntDateInputWarnings } from '../calendar/utils/date-input-warnings.util';
import { igntAddMonths, igntClampDate, igntDateLimits, igntParseDate, igntToday } from '../calendar/utils/plain-date.util';
import { IgntRangeCalendarPresetsComponent } from './components/range-calendar-presets/range-calendar-presets.component';
import { IgntRangeCalendarPresetsDirective } from './directives/range-calendar-presets.directive';
import type { IgntRangeCalendarTranslations } from './models/range-calendar-translations';
import type {
  IgntDateRange,
  IgntDateRangePreset,
  IgntDateRangePresetKey,
  IgntPlainDateRange,
  IgntRangeCalendarDraft,
  IgntRangeCalendarDrawn,
  IgntRangeCalendarMonth,
  IgntRangeCalendarMonthContext,
  IgntRangeCalendarMonths,
  IgntRangeCalendarPresetContext,
  IgntRangeCalendarPresetOption,
} from './models/range-calendar.model';
import { IgntRangeCalendarTranslationsDirective } from './range-calendar-translations.directive';
import { igntReadDateRangePreset } from './utils/date-range-presets.util';
import { igntFormatOptionalDate, igntMonthIndex, igntOrderRange, igntParseRange, igntValidMaxLength } from './utils/date-range.util';
import { igntRangeCalendarMonth, igntRangeCalendarPresetOption } from './utils/range-calendar-view.util';

/**
 * Lets users pick a range of days, such as the period of a report or a filter.
 *
 * ### When to use
 * - A range of days picked inline, such as the period of a table filter side panel
 * - The panel of a date range field, which opens it in an overlay
 *
 * ### When NOT to use
 * - One day → [Calendar](?path=/docs/components-calendar--docs) instead
 * - A range typed in a form field, without a calendar always on screen
 *
 * Two months show side by side: the first pick sets the start, the second ends the range, and Apply writes it. Each end
 * is a calendar day as a native date input writes it, `'2026-11-14'`, with no time and no timezone. Up to the tablet
 * breakpoint the months stack and the footer with Clear and Apply sticks to the bottom edge.
 *
 * The keyboard follows the WAI-ARIA date picker dialog, as the Calendar does, across both months: a move past the last
 * day of the first month goes on in the second, and a move past either side shows the next or previous month. Enter or
 * Space pick the focused day. Days outside `min` and `max`, or beyond `maxLength` from the first pick, can take focus
 * but cannot be picked.
 *
 * ### Related
 * **Alternatives**
 * - [Calendar](?path=/docs/components-calendar--docs): picks one day, with no Apply
 *
 * **Composes**
 * - [Button](?path=/docs/components-button--docs): Clear and Apply
 * - [Icon Button](?path=/docs/components-icon-button--docs): the arrows that change the month or the years
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.aria-label]': 'label()',
    '[attr.dir]': 'direction()',
    '[class.ignt-range-calendar--disabled]': 'disabled()',
    '[class.ignt-range-calendar--two-months]': 'isTwoMonths()',
    class: 'ignt-range-calendar',
    role: 'group',
  },
  hostDirectives: [IgntCalendarTranslationsDirective, IgntRangeCalendarTranslationsDirective],
  imports: [
    IgntButtonComponent,
    IgntCalendarMonthGridComponent,
    IgntCalendarOptionsComponent,
    IgntIconButtonComponent,
    IgntRangeCalendarPresetsComponent,
  ],
  selector: 'ignt-range-calendar',
  standalone: true,
  styleUrl: './range-calendar.component.scss',
  templateUrl: './range-calendar.component.html',
})
export class IgntRangeCalendarComponent {
  static readonly dayView: IgntCalendarView = 'day';
  static readonly monthView: IgntCalendarView = 'month';
  static readonly yearView: IgntCalendarView = 'year';
  static readonly chevrons: Record<I18nDirection, { readonly next: IgntButtonIcon; readonly previous: IgntButtonIcon }> = {
    ltr: { next: { name: 'chevron-right', variant: 'regular' }, previous: { name: 'chevron-left', variant: 'regular' } },
    rtl: { next: { name: 'chevron-left', variant: 'regular' }, previous: { name: 'chevron-right', variant: 'regular' } },
  };
  static readonly firstDay: IgntPlainDate = { day: 1, month: 1, year: 1 };
  static readonly lastDay: IgntPlainDate = { day: 31, month: 12, year: 9999 };
  static readonly emptyDraft: IgntRangeCalendarDraft = { anchor: null, end: null, start: null };
  static readonly monthsPerYear = 12;
  static readonly yearsPerPage = 12;
  static readonly oneMonth: IgntRangeCalendarMonths = 1;
  static readonly focusTarget = '[data-ignt-calendar-focus]';
  static readonly inputNames: IgntDateInputNames = { max: 'max', min: 'min', today: 'today' };
  static readonly defaultPresets: readonly IgntDateRangePresetKey[] = ['today', 'thisWeek', 'thisWeekend'];
  static readonly enter = 'Enter';
  static readonly space = ' ';

  readonly #direction: Signal<I18nDirection> = inject(I18N_DIRECTION);
  readonly #host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #injector = inject(Injector);
  readonly #locale: string = inject(I18N_LOCALE);
  readonly #calendarTranslations: Signal<IgntCalendarTranslations> = inject(IgntCalendarTranslationsDirective).translations;
  readonly #translations: Signal<IgntRangeCalendarTranslations> = inject(IgntRangeCalendarTranslationsDirective).translations;
  readonly #localeInfo: IgntCalendarLocaleInfo = igntCalendarLocaleInfo(this.#locale);
  readonly #accessibleDateFormat: Intl.DateTimeFormat = igntDateFormat(this.#locale, {
    day: 'numeric',
    month: 'long',
    weekday: 'long',
    year: 'numeric',
  });
  readonly #monthYearFormat: Intl.DateTimeFormat = igntDateFormat(this.#locale, { month: 'long', year: 'numeric' });
  readonly #numberFormat: Intl.NumberFormat = igntNumberFormat(this.#locale);
  readonly #hovered = signal<IgntPlainDate | null>(null);

  /**
   * Last day of the range, included: `'2026-11-20'`. `null` while the range has no end. Apply writes it.
   */
  readonly end = model<string | null>(null);

  /**
   * First day of the range, as a native date input writes it: `'2026-11-10'`. `null` while the range has no start.
   * Apply writes it.
   */
  readonly start = model<string | null>(null);

  /**
   * Prevents picking: every control is disabled and no day takes focus.
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Last day that can be picked, included: `'2026-12-31'`. Not `YYYY-MM-DD`, or before `min`, it is ignored.
   */
  readonly max = input<string | null>(null);

  /**
   * Longest range that can be picked, in days, counting both ends: `90`. After the first pick, the days that would
   * make the range longer are unavailable, and the footer says the maximum. Not a whole number from 1, it is ignored.
   */
  readonly maxLength = input<number | null>(null);

  /**
   * First day that can be picked, included: `'2026-11-10'`. Not `YYYY-MM-DD`, or after `max`, it is ignored.
   */
  readonly min = input<string | null>(null);

  /**
   * How many months show at once: `2`, the default, for the start month and the next one; `1` for a narrow panel.
   */
  readonly months = input<IgntRangeCalendarMonths>(2);

  /**
   * Periods offered as pill buttons above the months: preset keys, computed from `today` and labelled from the
   * translations, or presets of the screen's own. Picking one draws its range, and Apply writes it. A preset not fully
   * inside the limits, or longer than `maxLength`, is disabled; the one equal to the range drawn is pressed. `[]` hides
   * the row. Pills projected with `igntRangeCalendarPresets` replace these.
   */
  readonly presets = input<readonly (IgntDateRangePreset | IgntDateRangePresetKey)[]>(IgntRangeCalendarComponent.defaultPresets);

  /**
   * The day the calendar treats as today, `'2026-11-24'`, for a screen that works in the organization's timezone.
   * Without it, or when it is not `YYYY-MM-DD`, the browser's local date.
   */
  readonly today = input<string | null>(null);

  /**
   * Emitted when the user presses Apply, after `start` and `end` take the range drawn: `{ start: '2026-12-03', end:
   * '2026-12-09' }`, or both `null` when Apply empties the range after Clear. Not emitted when a binding writes the
   * range. A date range field closes its calendar on it.
   */
  readonly rangePicked = output<IgntDateRange>();

  protected readonly projectedPresets = contentChildren(IgntRangeCalendarPresetsDirective);

  protected readonly direction: Signal<I18nDirection> = this.#direction;

  protected readonly calendarTranslations: Signal<IgntCalendarTranslations> = this.#calendarTranslations;

  protected readonly translations: Signal<IgntRangeCalendarTranslations> = this.#translations;

  protected readonly weekdays: readonly IgntCalendarWeekday[] = this.#localeInfo.weekdayNames.map((name: string, index: number) => ({
    name,
    shortName: this.#localeInfo.weekdayShortNames[index],
  }));

  protected readonly label: Signal<string> = computed(() => this.#translations().chooseDateRange);

  protected readonly chevrons: Signal<{ readonly next: IgntButtonIcon; readonly previous: IgntButtonIcon }> = computed(
    () => IgntRangeCalendarComponent.chevrons[this.#direction()],
  );

  protected readonly isTwoMonths: Signal<boolean> = computed(() => this.months() !== IgntRangeCalendarComponent.oneMonth);

  readonly #monthCount: Signal<number> = computed(() => (this.isTwoMonths() ? 2 : 1));

  readonly #limits: Signal<IgntDateLimits> = computed(() => igntDateLimits(this.min(), this.max()));

  readonly #maxLength: Signal<number | null> = computed(() => igntValidMaxLength(this.maxLength()));

  readonly #today: Signal<IgntPlainDate> = computed(() => igntParseDate(this.today()) ?? igntToday());

  readonly #value: Signal<IgntPlainDateRange> = computed(() => igntParseRange(this.start(), this.end()));

  readonly #draft = linkedSignal<IgntRangeCalendarDraft>(() => ({ anchor: null, ...this.#value() }));

  readonly #initialFocus: Signal<IgntPlainDate> = computed(
    () => this.#value().start ?? this.#value().end ?? igntClampDate(this.#today(), this.#limits()),
  );

  readonly #focused = linkedSignal<IgntPlainDate>(() => this.#initialFocus());

  /**
   * The first month shown. A new value keeps the months shown when they already show its start, so Apply never moves
   * them; otherwise they move to the month of the start.
   */
  readonly #firstMonth = linkedSignal<IgntPlainDate, IgntPlainDate>({
    source: this.#initialFocus,
    computation: (focus: IgntPlainDate, previous: { readonly source: IgntPlainDate; readonly value: IgntPlainDate } | undefined) =>
      previous !== undefined && this.#isShown(focus, previous.value) ? previous.value : this.#clampFirstMonth(focus),
  });

  readonly #view = signal<IgntCalendarView>(IgntRangeCalendarComponent.dayView);

  protected readonly view: Signal<IgntCalendarView> = this.#view.asReadonly();

  protected readonly announcement: Signal<string> = computed(() =>
    this.#draft().anchor === null ? '' : this.#translations().startSelected,
  );

  protected readonly isApplyDisabled: Signal<boolean> = computed(() => {
    const { anchor, end, start }: IgntRangeCalendarDraft = this.#draft();
    const value: IgntPlainDateRange = this.#value();
    const isNothingToWrite: boolean = start === null && end === null && value.start === null && value.end === null;
    const isOneSided: boolean = (start === null) !== (end === null);
    return this.disabled() || anchor !== null || isOneSided || isNothingToWrite;
  });

  protected readonly isClearDisabled: Signal<boolean> = computed(() => {
    const { anchor, end, start }: IgntRangeCalendarDraft = this.#draft();
    return this.disabled() || (anchor === null && start === null && end === null);
  });

  protected readonly presetOptions: Signal<readonly IgntRangeCalendarPresetOption[]> = computed(() => {
    if (this.projectedPresets().length > 0) {
      return [];
    }
    const { end, start }: IgntRangeCalendarDraft = this.#draft();
    const context: IgntRangeCalendarPresetContext = {
      disabled: this.disabled(),
      drawn: { end, start },
      firstDayOfWeek: this.#localeInfo.firstDayOfWeek,
      limits: this.#limits(),
      maxLength: this.#maxLength(),
      today: this.#today(),
      translations: this.#translations(),
    };
    return this.presets().flatMap((preset: IgntDateRangePreset | IgntDateRangePresetKey) => {
      const option: IgntRangeCalendarPresetOption | null = igntRangeCalendarPresetOption(preset, context);
      return option === null ? [] : [option];
    });
  });

  protected readonly showPresets: Signal<boolean> = computed(() => this.projectedPresets().length > 0 || this.presetOptions().length > 0);

  protected readonly maxLengthText: Signal<string> = computed(() => {
    const maxLength: number | null = this.#maxLength();
    return maxLength === null ? '' : this.#translations().maxLength(this.#numberFormat.format(maxLength));
  });

  /**
   * The range drawn on the grid: the finished range of the draft, or the anchor alone with the preview towards the
   * hovered or focused day. A range with one end is drawn as a range of one day.
   */
  readonly #drawn: Signal<IgntRangeCalendarDrawn> = computed(() => {
    const { anchor, end, start }: IgntRangeCalendarDraft = this.#draft();
    if (anchor !== null) {
      return { end: anchor, preview: igntOrderRange(anchor, this.#hovered() ?? this.#focused()), start: anchor };
    }
    return { end: end ?? start, preview: null, start: start ?? end };
  });

  protected readonly shownMonths: Signal<readonly IgntRangeCalendarMonth[]> = computed(() => {
    const first: IgntPlainDate = this.#firstMonth();
    const context: IgntRangeCalendarMonthContext = {
      accessibleDateFormat: this.#accessibleDateFormat,
      anchor: this.#draft().anchor,
      drawn: this.#drawn(),
      firstDayOfWeek: this.#localeInfo.firstDayOfWeek,
      focused: this.#focused(),
      inRange: this.#translations().inRange,
      limits: this.#limits(),
      maxLength: this.#maxLength(),
      monthYearFormat: this.#monthYearFormat,
      numberFormat: this.#numberFormat,
      today: this.#today(),
      unavailable: this.#calendarTranslations().unavailable,
    };
    return Array.from({ length: this.#monthCount() }, (_month: unknown, index: number) =>
      igntRangeCalendarMonth(igntAddMonths(first, index), context),
    );
  });

  protected readonly heading: Signal<string> = computed(() => this.shownMonths()[0].heading);

  protected readonly headingLabel: Signal<string> = computed(() => `${this.heading()}, ${this.#calendarTranslations().chooseMonth}`);

  protected readonly yearHeading: Signal<string> = computed(() => this.#numberFormat.format(this.#firstMonth().year));

  protected readonly yearHeadingLabel: Signal<string> = computed(() => `${this.yearHeading()}, ${this.#calendarTranslations().chooseYear}`);

  protected readonly monthOptions: Signal<readonly IgntCalendarOption[]> = computed(() => {
    const shownMonth: number = this.#firstMonth().month;
    return this.#localeInfo.monthShortNames.map((label: string, index: number) => ({
      accessibleName: this.#localeInfo.monthNames[index],
      isAvailable: true,
      isFocused: index + 1 === shownMonth,
      label,
      value: index + 1,
    }));
  });

  readonly #yearPageStart: Signal<number> = computed(
    () => Math.floor(this.#firstMonth().year / IgntRangeCalendarComponent.yearsPerPage) * IgntRangeCalendarComponent.yearsPerPage,
  );

  protected readonly yearOptions: Signal<readonly IgntCalendarOption[]> = computed(() => {
    const shownYear: number = this.#firstMonth().year;
    const start: number = this.#yearPageStart();
    return Array.from({ length: IgntRangeCalendarComponent.yearsPerPage }, (_year: unknown, index: number) => {
      const year: number = start + index;
      const label: string = this.#numberFormat.format(year);
      return {
        accessibleName: label,
        isAvailable: year >= IgntRangeCalendarComponent.firstDay.year && year <= IgntRangeCalendarComponent.lastDay.year,
        isFocused: year === shownYear,
        label,
        value: year,
      };
    });
  });

  protected readonly yearRange: Signal<string> = computed(() => {
    const start: number = this.#yearPageStart();
    return `${this.#numberFormat.format(start)} – ${this.#numberFormat.format(start + IgntRangeCalendarComponent.yearsPerPage - 1)}`;
  });

  constructor() {
    if (isDevMode()) {
      effect(() => {
        const maxLength: number | null = this.maxLength();
        const warnings: string[] = igntDateInputWarnings('ignt-range-calendar', IgntRangeCalendarComponent.inputNames, {
          max: this.max(),
          min: this.min(),
          today: this.today(),
        });
        if (maxLength !== null && igntValidMaxLength(maxLength) === null) {
          warnings.push(`ignt-range-calendar: maxLength "${maxLength}" is not a whole number of days from 1, so it is ignored.`);
        }
        this.presets().forEach((preset: IgntDateRangePreset | IgntDateRangePresetKey) => {
          if (typeof preset !== 'string' && igntReadDateRangePreset(preset) === null) {
            warnings.push(
              `ignt-range-calendar: preset "${preset.label}" needs a YYYY-MM-DD start on or before its end, so it is not shown.`,
            );
          }
        });
        warnings.forEach((warning: string) => {
          console.warn(warning);
        });
      });
    }
  }

  /**
   * Moves focus to the focused day of the grids, or to the focused option of the month or year view.
   */
  focus(): void {
    this.#host.querySelector<HTMLElement>(IgntRangeCalendarComponent.focusTarget)?.focus();
  }

  protected apply(): void {
    if (this.isApplyDisabled()) {
      return;
    }
    const { end, start }: IgntRangeCalendarDraft = this.#draft();
    const range: IgntDateRange = { end: igntFormatOptionalDate(end), start: igntFormatOptionalDate(start) };
    this.start.set(range.start);
    this.end.set(range.end);
    this.rangePicked.emit(range);
  }

  protected chooseMonth(month: number): void {
    this.#followFocus();
    this.#showMonth({ ...this.#firstMonth(), month });
    this.#view.set(IgntRangeCalendarComponent.dayView);
  }

  protected chooseYear(year: number): void {
    this.#followFocus();
    this.#showMonth({ ...this.#firstMonth(), year });
    this.#view.set(IgntRangeCalendarComponent.monthView);
  }

  protected clear(): void {
    if (this.disabled()) {
      return;
    }
    this.#hovered.set(null);
    this.#draft.set(IgntRangeCalendarComponent.emptyDraft);
  }

  protected nextMonth(): void {
    this.#followFocus();
    this.#shiftMonths(1);
  }

  protected nextYears(): void {
    this.#followFocus();
    this.#showMonth(igntAddMonths(this.#firstMonth(), IgntRangeCalendarComponent.yearsPerPage * IgntRangeCalendarComponent.monthsPerYear));
  }

  protected onGridKeydown(event: KeyboardEvent): void {
    if (event.key === IgntRangeCalendarComponent.enter || event.key === IgntRangeCalendarComponent.space) {
      event.preventDefault();
      const day: IgntCalendarDayCell | undefined = this.shownMonths()
        .flatMap((month: IgntRangeCalendarMonth) => month.weeks.flat())
        .find((cell: IgntCalendarDayCell) => cell.isFocused);
      if (day !== undefined) {
        this.pick(day);
      }
      return;
    }
    const target: IgntPlainDate | null = igntGridKeyTarget(event, this.#focused(), this.#direction(), this.#localeInfo.firstDayOfWeek);
    if (target === null) {
      return;
    }
    event.preventDefault();
    this.#followFocus();
    this.#moveFocus(this.#withinCalendar(target));
  }

  protected onHovered(day: IgntCalendarDayCell | null): void {
    if (this.#draft().anchor === null && this.#hovered() === null) {
      return;
    }
    this.#hovered.set(day?.isAvailable === true ? day.date : null);
  }

  protected onMonthKeydown(event: KeyboardEvent): void {
    const index: number | null = igntOptionKeyIndex(
      event.key,
      this.#firstMonth().month - 1,
      IgntRangeCalendarComponent.monthsPerYear,
      this.#direction(),
    );
    if (index === null) {
      return;
    }
    event.preventDefault();
    if (index < 0 || index >= IgntRangeCalendarComponent.monthsPerYear) {
      return;
    }
    this.#followFocus();
    this.#showMonth({ ...this.#firstMonth(), month: index + 1 });
  }

  protected onYearKeydown(event: KeyboardEvent): void {
    const start: number = this.#yearPageStart();
    const index: number | null = igntOptionKeyIndex(
      event.key,
      this.#firstMonth().year - start,
      IgntRangeCalendarComponent.yearsPerPage,
      this.#direction(),
    );
    if (index === null) {
      return;
    }
    event.preventDefault();
    this.#followFocus();
    this.#showMonth({ ...this.#firstMonth(), year: start + index });
  }

  protected pick(day: IgntCalendarDayCell): void {
    if (this.disabled()) {
      return;
    }
    if (!day.isAvailable) {
      this.#moveFocus(day.date);
      return;
    }
    this.#moveFocus(day.date);
    const anchor: IgntPlainDate | null = this.#draft().anchor;
    if (anchor === null) {
      this.#draft.set({ anchor: day.date, end: null, start: null });
      return;
    }
    this.#hovered.set(null);
    this.#draft.set({ anchor: null, ...igntOrderRange(anchor, day.date) });
  }

  protected pickPreset(option: IgntRangeCalendarPresetOption): void {
    if (option.isDisabled) {
      return;
    }
    this.#hovered.set(null);
    this.#draft.set({ anchor: null, ...option.range });
    this.#moveFocus(option.range.start);
  }

  protected previousMonth(): void {
    this.#followFocus();
    this.#shiftMonths(-1);
  }

  protected previousYears(): void {
    this.#followFocus();
    this.#showMonth(igntAddMonths(this.#firstMonth(), -IgntRangeCalendarComponent.yearsPerPage * IgntRangeCalendarComponent.monthsPerYear));
  }

  protected showMonths(): void {
    this.#followFocus();
    this.#view.set(IgntRangeCalendarComponent.monthView);
  }

  protected showYears(): void {
    this.#followFocus();
    this.#view.set(IgntRangeCalendarComponent.yearView);
  }

  /**
   * The first month shown when `date` must show: its own month, moved back so the last month shown stays inside the
   * calendar.
   */
  #clampFirstMonth(date: IgntPlainDate): IgntPlainDate {
    const lastFirstMonth: IgntPlainDate = igntAddMonths({ ...IgntRangeCalendarComponent.lastDay, day: 1 }, 1 - this.#monthCount());
    return igntClampDate({ ...date, day: 1 }, { max: lastFirstMonth, min: IgntRangeCalendarComponent.firstDay });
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

  #isShown(date: IgntPlainDate, firstMonth: IgntPlainDate): boolean {
    const offset: number = igntMonthIndex(date) - igntMonthIndex(firstMonth);
    return offset >= 0 && offset < this.#monthCount();
  }

  /**
   * Moves the focused day, and the months shown when it leaves them: past the last month shown it becomes the last,
   * before the first it becomes the first.
   */
  #moveFocus(date: IgntPlainDate): void {
    const offset: number = igntMonthIndex(date) - igntMonthIndex(this.#firstMonth());
    this.#focused.set(date);
    if (offset < 0) {
      this.#firstMonth.set(this.#clampFirstMonth(date));
    } else if (offset >= this.#monthCount()) {
      this.#firstMonth.set(this.#clampFirstMonth(igntAddMonths(date, 1 - this.#monthCount())));
    }
  }

  #shiftMonths(months: number): void {
    this.#focused.update((date: IgntPlainDate) => this.#withinCalendar(igntAddMonths(date, months)));
    this.#firstMonth.update((first: IgntPlainDate) => this.#clampFirstMonth(igntAddMonths(first, months)));
  }

  /**
   * Shows `month` first and moves the focused day into it, keeping its day number when the month has it.
   */
  #showMonth(month: IgntPlainDate): void {
    const shown: IgntPlainDate = this.#clampFirstMonth(this.#withinCalendar(month));
    this.#focused.update((date: IgntPlainDate) => igntAddMonths(date, igntMonthIndex(shown) - igntMonthIndex(date)));
    this.#firstMonth.set(shown);
  }

  #withinCalendar(date: IgntPlainDate): IgntPlainDate {
    return igntClampDate(date, { max: IgntRangeCalendarComponent.lastDay, min: IgntRangeCalendarComponent.firstDay });
  }
}
