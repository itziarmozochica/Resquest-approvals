import { booleanAttribute, ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import type { IgntCalendarOption } from '../../models/calendar.model';

/**
 * The months of a year or a page of years, three per row, as buttons with one Tab stop: the focused option. The
 * calendar that holds it owns the focused option and the arrow keys, which reach it as a `keydown` bubbling from the
 * buttons. Internal part of the calendar, not exported.
 *
 * ### When to use
 * - Only inside `ignt-calendar`, for its month and year views
 *
 * ### When NOT to use
 * - On its own: use [Calendar](?path=/docs/components-calendar--docs) instead
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.aria-label]': 'label()',
    class: 'ignt-calendar-options',
    role: 'group',
  },
  selector: 'ignt-calendar-options',
  standalone: true,
  styleUrl: './calendar-options.component.scss',
  templateUrl: './calendar-options.component.html',
})
export class IgntCalendarOptionsComponent {
  /**
   * Accessible name of the group: the year, or the range of years.
   */
  readonly label = input.required<string>();

  /**
   * The twelve months or years to show.
   */
  readonly options = input.required<readonly IgntCalendarOption[]>();

  /**
   * Disables every option.
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Emitted when an option is chosen with a click, Enter or Space. The payload is its value: the month, 1 to 12, or
   * the year.
   */
  readonly chosen = output<number>();

  protected choose(option: IgntCalendarOption): void {
    this.chosen.emit(option.value);
  }
}
