import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
  type Signal,
} from '@angular/core';

import { IgntCalendarTranslationsDirective } from '../../../calendar/calendar-translations.directive';
import { IgntCalendarComponent } from '../../../calendar/calendar.component';

/**
 * Floating surface `igntInputDate` opens under its field, holding the calendar. Internal to `igntInputDate`.
 *
 * It is a modal dialog only while it holds focus, as the keyboard opens it. A click opens it with focus left in the
 * input for typing, and a modal dialog would hide that input from assistive technology.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(focusin)': 'onFocusin()',
    '(focusout)': 'onFocusout($event)',
    '[attr.aria-label]': 'label()',
    '[attr.aria-modal]': 'ariaModal()',
    '[id]': 'panelId()',
    class: 'ignt-input-date-panel',
    role: 'dialog',
  },
  hostDirectives: [IgntCalendarTranslationsDirective],
  imports: [IgntCalendarComponent],
  selector: 'ignt-input-date-panel',
  standalone: true,
  styleUrl: './input-date-panel.component.scss',
  templateUrl: './input-date-panel.component.html',
})
export class IgntInputDatePanelComponent {
  readonly #host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #translations = inject(IgntCalendarTranslationsDirective).translations;
  readonly #hasFocus = signal(false);

  /**
   * Id of the panel, referenced by `aria-controls` on the input.
   */
  readonly panelId = input.required<string>();

  /**
   * Last day that can be picked, included, `'YYYY-MM-DD'`.
   */
  readonly max = input<string | null>(null);

  /**
   * First day that can be picked, included, `'YYYY-MM-DD'`.
   */
  readonly min = input<string | null>(null);

  /**
   * Day the calendar treats as today, `'YYYY-MM-DD'`, or `null` for the browser's local date.
   */
  readonly today = input<string | null>(null);

  /**
   * Day the input holds, `'YYYY-MM-DD'`, or `null` when it holds none.
   */
  readonly value = input<string | null>(null);

  /**
   * Emits the day the user picks, `'YYYY-MM-DD'`.
   */
  readonly picked = output<string>();

  protected readonly calendar = viewChild.required(IgntCalendarComponent);

  protected readonly label: Signal<string> = computed(() => this.#translations().chooseDate);

  protected readonly ariaModal: Signal<'true' | null> = computed(() => (this.#hasFocus() ? 'true' : null));

  /**
   * Moves focus to the focused day of the calendar.
   */
  focus(): void {
    this.calendar().focus();
  }

  protected onFocusin(): void {
    this.#hasFocus.set(true);
  }

  protected onFocusout(event: FocusEvent): void {
    if (!(event.relatedTarget instanceof Node && this.#host.contains(event.relatedTarget))) {
      this.#hasFocus.set(false);
    }
  }

  protected onPicked(value: string): void {
    this.picked.emit(value);
  }
}
