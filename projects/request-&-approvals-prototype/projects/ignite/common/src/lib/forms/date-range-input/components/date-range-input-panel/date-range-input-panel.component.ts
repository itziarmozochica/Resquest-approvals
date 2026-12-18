import { ChangeDetectionStrategy, Component, computed, inject, input, output, viewChild, type Signal } from '@angular/core';

import type {
  IgntDateRange,
  IgntDateRangePreset,
  IgntDateRangePresetKey,
  IgntRangeCalendarMonths,
} from '../../../range-calendar/models/range-calendar.model';
import { IgntRangeCalendarTranslationsDirective } from '../../../range-calendar/range-calendar-translations.directive';
import { IgntRangeCalendarComponent } from '../../../range-calendar/range-calendar.component';

/**
 * Floating surface `ignt-date-range-input` opens under its box, holding the range calendar. Internal to
 * `ignt-date-range-input`.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.aria-label]': 'label()',
    '[id]': 'panelId()',
    class: 'ignt-date-range-input-panel',
    role: 'dialog',
  },
  hostDirectives: [IgntRangeCalendarTranslationsDirective],
  imports: [IgntRangeCalendarComponent],
  selector: 'ignt-date-range-input-panel',
  standalone: true,
  styleUrl: './date-range-input-panel.component.scss',
  templateUrl: './date-range-input-panel.component.html',
})
export class IgntDateRangeInputPanelComponent {
  readonly #translations = inject(IgntRangeCalendarTranslationsDirective).translations;

  /**
   * Id of the panel, referenced by `aria-controls` on both inputs.
   */
  readonly panelId = input.required<string>();

  /**
   * End the inputs hold, `'YYYY-MM-DD'`, or `null`.
   */
  readonly end = input<string | null>(null);

  /**
   * Last day that can be picked, included, `'YYYY-MM-DD'`.
   */
  readonly max = input<string | null>(null);

  /**
   * Longest range that can be picked, in days counted with both ends.
   */
  readonly maxLength = input<number | null>(null);

  /**
   * First day that can be picked, included, `'YYYY-MM-DD'`.
   */
  readonly min = input<string | null>(null);

  /**
   * How many months show side by side.
   */
  readonly months = input<IgntRangeCalendarMonths>(2);

  /**
   * Presets above the months.
   */
  readonly presets = input<readonly (IgntDateRangePreset | IgntDateRangePresetKey)[]>(IgntRangeCalendarComponent.defaultPresets);

  /**
   * Start the inputs hold, `'YYYY-MM-DD'`, or `null`.
   */
  readonly start = input<string | null>(null);

  /**
   * Day the calendar treats as today, `'YYYY-MM-DD'`, or `null` for the browser's local date.
   */
  readonly today = input<string | null>(null);

  /**
   * Emits the range on Apply.
   */
  readonly rangePicked = output<IgntDateRange>();

  protected readonly calendar = viewChild.required(IgntRangeCalendarComponent);

  protected readonly label: Signal<string> = computed(() => this.#translations().chooseDateRange);

  /**
   * Moves focus to the focused day of the range calendar.
   */
  focus(): void {
    this.calendar().focus();
  }

  protected onRangePicked(range: IgntDateRange): void {
    this.rangePicked.emit(range);
  }
}
