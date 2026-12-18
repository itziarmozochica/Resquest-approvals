import { booleanAttribute, ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import type { IgntCalendarDayCell, IgntCalendarWeekday } from '../../models/calendar.model';

/**
 * The grid of one month: the weekday headers and six weeks of day cells, with the selected, today, focused,
 * unavailable and range marks. It only draws and reports clicks; the calendar that holds it owns the focused day and the
 * keyboard, which reaches it as a `keydown` bubbling from the cells. Internal part of the calendar, not exported.
 *
 * ### When to use
 * - Only inside `ignt-calendar`, `ignt-range-calendar` and the calendars built on them
 *
 * ### When NOT to use
 * - On its own: use [Calendar](?path=/docs/components-calendar--docs) instead
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(mouseleave)': 'onMouseleave()',
    class: 'ignt-calendar-month-grid',
  },
  selector: 'ignt-calendar-month-grid',
  standalone: true,
  styleUrl: './calendar-month-grid.component.scss',
  templateUrl: './calendar-month-grid.component.html',
})
export class IgntCalendarMonthGridComponent {
  /**
   * Accessible name of the grid: the month and year it shows.
   */
  readonly label = input.required<string>();

  /**
   * Weekday column headers, from the first day of the week.
   */
  readonly weekdays = input.required<readonly IgntCalendarWeekday[]>();

  /**
   * The six weeks to draw.
   */
  readonly weeks = input.required<readonly (readonly IgntCalendarDayCell[])[]>();

  /**
   * Leaves every day out of the tab order and marks the grid as disabled.
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Draws the days of the months around this one that fill the first and last week. Off, those cells stay empty, as
   * a range calendar needs when it shows two months side by side.
   */
  readonly showOutsideDays = input(true, { transform: booleanAttribute });

  /**
   * Emitted when the pointer enters a day cell, with that cell, and with `null` when it leaves the grid. A range
   * calendar draws its preview from it.
   */
  readonly hovered = output<IgntCalendarDayCell | null>();

  /**
   * Emitted when a day cell is clicked, available or not. The payload is the cell.
   */
  readonly picked = output<IgntCalendarDayCell>();

  protected hover(day: IgntCalendarDayCell): void {
    this.hovered.emit(day);
  }

  protected onMouseleave(): void {
    this.hovered.emit(null);
  }

  protected pick(day: IgntCalendarDayCell): void {
    this.picked.emit(day);
  }
}
