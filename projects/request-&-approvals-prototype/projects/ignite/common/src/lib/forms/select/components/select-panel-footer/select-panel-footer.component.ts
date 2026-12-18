import { ChangeDetectionStrategy, Component, ElementRef, input, output, viewChild } from '@angular/core';

import { IgntIconComponent } from '@ignite/icon';

import { IgntButtonComponent } from '../../../../actions/button/button.component';
import type { IgntSelectStatusRow } from '../../models/select-row.model';

/**
 * End of the select panel, under the list: the status row that says the options are loading, could not load or do not
 * match the search and, in multiple mode, the footer with the count and Clear. Its host takes no box, so its rows sit in
 * the panel's column. Internal to `ignt-select`.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'ignt-select-panel-footer' },
  imports: [IgntButtonComponent, IgntIconComponent],
  selector: 'ignt-select-panel-footer',
  standalone: true,
  styleUrl: './select-panel-footer.component.scss',
  templateUrl: './select-panel-footer.component.html',
})
export class IgntSelectPanelFooterComponent {
  static readonly nativeButtonSelector = 'button';

  /**
   * Accessible name and text of Clear.
   */
  readonly clearLabel = input('');

  /**
   * Text of the footer, such as "3 selected".
   */
  readonly footerText = input('');

  /**
   * Whether Clear is disabled, because there is no value to clear.
   */
  readonly isClearDisabled = input(false);

  /**
   * Whether the footer with the count and Clear shows, for a multiple select.
   */
  readonly isMultiple = input(false);

  /**
   * The status row under the list, with a spinner while the options load and in the danger colour for a load error, or
   * `null` for none.
   */
  readonly status = input<IgntSelectStatusRow | null>(null);

  /**
   * Emits when Clear is activated and it is enabled.
   */
  readonly cleared = output();

  protected readonly clearButton = viewChild<IgntButtonComponent, ElementRef<HTMLElement>>(IgntButtonComponent, { read: ElementRef });

  /**
   * Moves the focus to Clear. Returns whether there is one.
   */
  focusClear(): boolean {
    const button: HTMLButtonElement | null =
      this.clearButton()?.nativeElement.querySelector<HTMLButtonElement>(IgntSelectPanelFooterComponent.nativeButtonSelector) ?? null;
    if (button === null) {
      return false;
    }
    button.focus();
    return true;
  }

  protected onClear(): void {
    if (!this.isClearDisabled()) {
      this.cleared.emit();
    }
  }
}
