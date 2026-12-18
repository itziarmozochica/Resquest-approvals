import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  linkedSignal,
  LOCALE_ID,
  model,
  type Signal,
} from '@angular/core';

import type { IgntTimePickerTranslations } from './models/time-picker-translations';
import type {
  IgntTime,
  IgntTimePickerColumn,
  IgntTimePickerColumnId,
  IgntTimePickerHourCycle,
  IgntTimePickerMeridiem,
  IgntTimePickerMeridiemLabels,
  IgntTimePickerOption,
  IgntTimePickerStep,
} from './models/time-picker.model';
import { IgntTimePickerTranslationsDirective } from './time-picker-translations.directive';
import { igntFormatTime, igntIsMinuteInRange, igntMeridiemLabels, igntMinutesOnStep, igntPadTime, igntParseTime } from './utils/time.util';

/**
 * Lets users pick a time of day from a column of hours and a column of minutes.
 *
 * ### When to use
 * - The dropdown of a time field: [Input Time](?path=/docs/components-input-time--docs) opens it on its own
 * - A time picked inside a larger panel, such as a date and time picker
 *
 * ### When NOT to use
 * - A time typed in a form → [Input Time](?path=/docs/components-input-time--docs) instead, which opens this panel
 *
 * The minutes follow the step, and a 12-hour clock adds a column for AM and PM. A pick applies at once. Times outside
 * `min` and `max` cannot be picked; a `min` after `max` is a range across midnight, as on a native time input.
 *
 * ### Accessibility
 * The panel is a `group` and each column is a `group` named by its heading. Each option is a toggle button with
 * `aria-pressed`. Arrow Up and Arrow Down move and pick, skipping what the limits rule out; Home and End go to the
 * first and last; Arrow Left and Arrow Right change column. Each column is one Tab stop: the picked option, or else
 * the first available one. Translate the names with `IGNT_TIME_PICKER_TRANSLATIONS`.
 *
 * ### Related
 * **Alternatives**
 * - [Input Time](?path=/docs/components-input-time--docs): the form field that types a time and opens this panel
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.aria-disabled]': 'ariaDisabled()',
    '[attr.aria-label]': 'panelLabel()',
    class: 'ignt-time-picker',
    role: 'group',
  },
  hostDirectives: [IgntTimePickerTranslationsDirective],
  selector: 'ignt-time-picker',
  standalone: true,
  styleUrl: './time-picker.component.scss',
  templateUrl: './time-picker.component.html',
})
export class IgntTimePickerComponent {
  static readonly am: IgntTimePickerMeridiem = 'am';
  static readonly hourColumn: IgntTimePickerColumnId = 'hour';
  static readonly hourCycle12: IgntTimePickerHourCycle = 'h12';
  static readonly meridiemColumn: IgntTimePickerColumnId = 'meridiem';
  static readonly minuteColumn: IgntTimePickerColumnId = 'minute';
  static readonly pm: IgntTimePickerMeridiem = 'pm';
  static readonly hoursPerHalfDay = 12;
  static readonly hoursPerDay = 24;
  static readonly minutesPerHour = 60;
  static readonly arrowDown = 'ArrowDown';
  static readonly arrowLeft = 'ArrowLeft';
  static readonly arrowRight = 'ArrowRight';
  static readonly arrowUp = 'ArrowUp';
  static readonly end = 'End';
  static readonly home = 'Home';

  readonly #host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #locale: string = inject(DOCUMENT).defaultView?.navigator.language ?? inject(LOCALE_ID);
  readonly #translations = inject(IgntTimePickerTranslationsDirective).translations;
  readonly #meridiemLabels: IgntTimePickerMeridiemLabels = igntMeridiemLabels(this.#locale);

  /**
   * The picked time, 24-hour, as a native time input writes it: `'20:30'`. `null` while nothing is picked.
   */
  readonly value = model<string | null>(null);

  /**
   * Prevents picking: every option is disabled.
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Clock of the hour column.
   * - `h23` — hours 00 to 23, the default.
   * - `h12` — hours 12 to 11 and a column for AM and PM.
   */
  readonly hourCycle = input<IgntTimePickerHourCycle>('h23');

  /**
   * Last time that can be picked, included: `'23:00'`. A `max` before `min` makes a range across midnight.
   */
  readonly max = input<string | null>(null);

  /**
   * First time that can be picked, included: `'08:00'`.
   */
  readonly min = input<string | null>(null);

  /**
   * Minutes between two offered times. Each step divides an hour: 1, 2, 3, 4, 5, 6, 10, 12, 15, 20, 30 or 60.
   */
  readonly step = input<IgntTimePickerStep>(15);

  protected readonly ariaDisabled: Signal<'true' | null> = computed(() => (this.disabled() ? 'true' : null));

  protected readonly panelLabel: Signal<string> = computed(() => this.#translations().chooseTime);

  readonly #time: Signal<IgntTime | null> = computed(() => igntParseTime(this.value()));

  readonly #meridiem = linkedSignal<IgntTimePickerMeridiem>(() => {
    const time: IgntTime | null = this.#time();
    if (time !== null) {
      return time.hour >= IgntTimePickerComponent.hoursPerHalfDay ? IgntTimePickerComponent.pm : IgntTimePickerComponent.am;
    }
    return this.#isHalfDayAvailable(0) || !this.#isHalfDayAvailable(IgntTimePickerComponent.hoursPerHalfDay)
      ? IgntTimePickerComponent.am
      : IgntTimePickerComponent.pm;
  });

  readonly #hasMeridiem = linkedSignal<boolean>(() => this.#time() !== null);

  readonly #isTwelveHour: Signal<boolean> = computed(() => this.hourCycle() === IgntTimePickerComponent.hourCycle12);

  readonly #minutes: Signal<readonly number[]> = computed(() => igntMinutesOnStep(this.step()));

  readonly #isInRange: Signal<(minuteOfDay: number) => boolean> = computed(() => {
    const min: string | null = this.min();
    const max: string | null = this.max();
    return (minuteOfDay: number): boolean => igntIsMinuteInRange(minuteOfDay, min, max);
  });

  readonly #hourOptions: Signal<readonly IgntTimePickerOption[]> = computed(() => {
    const selectedHour: number | undefined = this.#time()?.hour;
    if (!this.#isTwelveHour()) {
      return Array.from({ length: IgntTimePickerComponent.hoursPerDay }, (_value: unknown, hour: number) =>
        this.#hourOption(hour, igntPadTime(hour), selectedHour),
      );
    }
    const offset: number = this.#meridiem() === IgntTimePickerComponent.pm ? IgntTimePickerComponent.hoursPerHalfDay : 0;
    return Array.from({ length: IgntTimePickerComponent.hoursPerHalfDay }, (_value: unknown, index: number) =>
      this.#hourOption(index + offset, igntPadTime(index === 0 ? IgntTimePickerComponent.hoursPerHalfDay : index), selectedHour),
    );
  });

  readonly #minuteOptions: Signal<readonly IgntTimePickerOption[]> = computed(() => {
    const time: IgntTime | null = this.#time();
    const isInRange: (minuteOfDay: number) => boolean = this.#isInRange();
    return this.#minutes().map((minute: number) => ({
      isAvailable:
        time === null
          ? Array.from({ length: IgntTimePickerComponent.hoursPerDay }, (_value: unknown, hour: number) => hour).some((hour: number) =>
              isInRange(hour * IgntTimePickerComponent.minutesPerHour + minute),
            )
          : isInRange(time.hour * IgntTimePickerComponent.minutesPerHour + minute),
      isSelected: minute === time?.minute,
      label: igntPadTime(minute),
      value: minute,
    }));
  });

  readonly #meridiemOptions: Signal<readonly IgntTimePickerOption[]> = computed(() => {
    const isPicked: boolean = this.#hasMeridiem();
    const meridiem: IgntTimePickerMeridiem = this.#meridiem();
    return [IgntTimePickerComponent.am, IgntTimePickerComponent.pm].map((option: IgntTimePickerMeridiem, index: number) => ({
      isAvailable: this.#isHalfDayAvailable(index * IgntTimePickerComponent.hoursPerHalfDay),
      isSelected: isPicked && meridiem === option,
      label: this.#meridiemLabels[option],
      value: index,
    }));
  });

  protected readonly columns: Signal<readonly IgntTimePickerColumn[]> = computed(() => {
    const translations: IgntTimePickerTranslations = this.#translations();
    const hourAndMinuteColumns: readonly IgntTimePickerColumn[] = [
      this.#column(IgntTimePickerComponent.hourColumn, translations.hours, this.#hourOptions()),
      this.#column(IgntTimePickerComponent.minuteColumn, translations.minutes, this.#minuteOptions()),
    ];
    return this.#isTwelveHour()
      ? [...hourAndMinuteColumns, this.#column(IgntTimePickerComponent.meridiemColumn, translations.meridiem, this.#meridiemOptions())]
      : hourAndMinuteColumns;
  });

  constructor() {
    afterNextRender(() => {
      this.#revealSelected();
    });
  }

  /**
   * Moves focus to the picked hour, or else the first available one.
   */
  focus(): void {
    const column: IgntTimePickerColumn | undefined = this.columns().at(0);
    if (column !== undefined) {
      this.#focusTabStop(column);
    }
  }

  protected choose(columnId: IgntTimePickerColumnId, option: IgntTimePickerOption): void {
    if (this.disabled() || !option.isAvailable) {
      return;
    }
    if (columnId === IgntTimePickerComponent.meridiemColumn) {
      this.#chooseMeridiem(option.value === 0 ? IgntTimePickerComponent.am : IgntTimePickerComponent.pm);
    } else if (columnId === IgntTimePickerComponent.hourColumn) {
      this.#chooseHour(option.value);
    } else {
      this.#chooseMinute(option.value);
    }
  }

  protected onKeydown(event: KeyboardEvent, columnId: IgntTimePickerColumnId): void {
    const columns: readonly IgntTimePickerColumn[] = this.columns();
    const columnIndex: number = columns.findIndex((column: IgntTimePickerColumn) => column.id === columnId);
    if (columnIndex < 0) {
      return;
    }
    const column: IgntTimePickerColumn = columns[columnIndex];
    if (event.key === IgntTimePickerComponent.arrowLeft || event.key === IgntTimePickerComponent.arrowRight) {
      event.preventDefault();
      const nextColumnIndex: number = columnIndex + (event.key === IgntTimePickerComponent.arrowRight ? 1 : -1);
      if (nextColumnIndex >= 0 && nextColumnIndex < columns.length) {
        this.#focusTabStop(columns[nextColumnIndex]);
      }
      return;
    }
    const buttons: HTMLButtonElement[] = this.#buttons(columnId);
    const target: EventTarget | null = event.target;
    const index: number = target instanceof HTMLButtonElement ? buttons.indexOf(target) : -1;
    const nextIndex: number = this.#nextIndex(event.key, column.options, index);
    if (nextIndex === Number.NEGATIVE_INFINITY) {
      return;
    }
    event.preventDefault();
    if (nextIndex >= 0) {
      this.choose(columnId, column.options[nextIndex]);
      buttons.at(nextIndex)?.focus();
    }
  }

  protected onOptionClick(event: MouseEvent, columnId: IgntTimePickerColumnId, option: IgntTimePickerOption): void {
    this.choose(columnId, option);
    if (event.currentTarget instanceof HTMLElement) {
      event.currentTarget.scrollIntoView({ block: 'nearest' });
    }
  }

  #availableFrom(options: readonly IgntTimePickerOption[], from: number, direction: 1 | -1): number {
    for (let next: number = from + direction; next >= 0 && next < options.length; next += direction) {
      if (options[next]?.isAvailable === true) {
        return next;
      }
    }
    return from >= 0 && from < options.length ? from : -1;
  }

  #buttons(columnId: IgntTimePickerColumnId): HTMLButtonElement[] {
    return Array.from(this.#host.querySelectorAll<HTMLButtonElement>(`[data-column="${columnId}"] button`));
  }

  #chooseHour(hour: number): boolean {
    const time: IgntTime | null = this.#time();
    const isInRange: (minuteOfDay: number) => boolean = this.#isInRange();
    const minute: number | undefined =
      time !== null && isInRange(hour * IgntTimePickerComponent.minutesPerHour + time.minute)
        ? time.minute
        : this.#minutes().find((candidate: number) => isInRange(hour * IgntTimePickerComponent.minutesPerHour + candidate));
    if (minute === undefined) {
      return false;
    }
    this.value.set(igntFormatTime({ hour, minute }));
    return true;
  }

  #chooseMeridiem(meridiem: IgntTimePickerMeridiem): void {
    const time: IgntTime | null = this.#time();
    if (time === null) {
      this.#meridiem.set(meridiem);
      this.#hasMeridiem.set(true);
      return;
    }
    const offset: number = meridiem === IgntTimePickerComponent.pm ? IgntTimePickerComponent.hoursPerHalfDay : 0;
    const sameHour: number = (time.hour % IgntTimePickerComponent.hoursPerHalfDay) + offset;
    if (this.#chooseHour(sameHour)) {
      return;
    }
    const firstHour: number | undefined = Array.from(
      { length: IgntTimePickerComponent.hoursPerHalfDay },
      (_value: unknown, index: number) => index + offset,
    ).find((hour: number) => this.#isHourAvailable(hour));
    if (firstHour !== undefined) {
      this.#chooseHour(firstHour);
    }
  }

  #chooseMinute(minute: number): void {
    const isInRange: (minuteOfDay: number) => boolean = this.#isInRange();
    const hour: number | undefined =
      this.#time()?.hour ??
      this.#hourOptions().find(
        (option: IgntTimePickerOption) => option.isAvailable && isInRange(option.value * IgntTimePickerComponent.minutesPerHour + minute),
      )?.value;
    if (hour !== undefined) {
      this.value.set(igntFormatTime({ hour, minute }));
    }
  }

  #column(id: IgntTimePickerColumnId, label: string, options: readonly IgntTimePickerOption[]): IgntTimePickerColumn {
    const tabStop: number | null =
      (
        options.find((option: IgntTimePickerOption) => option.isSelected && option.isAvailable) ??
        options.find((option: IgntTimePickerOption) => option.isAvailable)
      )?.value ?? null;
    return { id, label, options, tabStop };
  }

  #focusTabStop(column: IgntTimePickerColumn): void {
    const index: number = column.options.findIndex((option: IgntTimePickerOption) => option.value === column.tabStop);
    this.#buttons(column.id)[index]?.focus();
  }

  #hourOption(hour: number, label: string, selectedHour: number | undefined): IgntTimePickerOption {
    return { isAvailable: this.#isHourAvailable(hour), isSelected: hour === selectedHour, label, value: hour };
  }

  #isHalfDayAvailable(firstHour: number): boolean {
    return Array.from({ length: IgntTimePickerComponent.hoursPerHalfDay }, (_value: unknown, index: number) => index + firstHour).some(
      (hour: number) => this.#isHourAvailable(hour),
    );
  }

  #isHourAvailable(hour: number): boolean {
    const isInRange: (minuteOfDay: number) => boolean = this.#isInRange();
    return this.#minutes().some((minute: number) => isInRange(hour * IgntTimePickerComponent.minutesPerHour + minute));
  }

  #nextIndex(key: string, options: readonly IgntTimePickerOption[], index: number): number {
    if (key === IgntTimePickerComponent.arrowDown) {
      return this.#availableFrom(options, index, 1);
    }
    if (key === IgntTimePickerComponent.arrowUp) {
      return this.#availableFrom(options, index, -1);
    }
    if (key === IgntTimePickerComponent.home) {
      return this.#availableFrom(options, -1, 1);
    }
    if (key === IgntTimePickerComponent.end) {
      return this.#availableFrom(options, options.length, -1);
    }
    return Number.NEGATIVE_INFINITY;
  }

  #revealSelected(): void {
    this.#host.querySelectorAll<HTMLElement>('.ignt-time-picker__list').forEach((list: HTMLElement) => {
      const selected: HTMLElement | null = list.querySelector<HTMLElement>('[aria-pressed="true"]');
      list.scrollTop = selected === null ? 0 : selected.offsetTop - (list.clientHeight - selected.offsetHeight) / 2;
    });
  }
}
