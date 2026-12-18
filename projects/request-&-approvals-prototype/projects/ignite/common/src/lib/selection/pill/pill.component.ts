import { booleanAttribute, ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { IgntIconComponent } from '@ignite/icon';

import type { IgntPillIcon, IgntPillType } from './models/pill.model';

const DEFAULT_ICON: IgntPillIcon = {
  name: 'times-circle',
  variant: 'regular',
};

/**
 * Selectable pill component for showing contextual options with primary and secondary variants.
 *
 * @deprecated Use `IgntPillButtonComponent` from `@ignite/common` instead, with `[interactive]="false"` and
 * `showCloseButton` for a removable chip.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IgntIconComponent],
  selector: 'ignt-pill',
  standalone: true,
  styleUrl: './pill.component.scss',
  templateUrl: './pill.component.html',
})
export class IgntPillComponent {
  /**
   * Text label displayed inside the pill.
   */
  readonly label = input.required<string>();

  /**
   * Whether the pill is disabled and cannot be interacted with.
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Built-in trailing icon shown on the right side of the pill.
   */
  protected readonly defaultIcon: IgntPillIcon = DEFAULT_ICON;

  /**
   * Visual variant for the pill.
   */
  readonly type = input<IgntPillType>('primary');

  /**
   * Emitted when the user clicks the pill.
   */
  readonly clicked = output<MouseEvent>();

  protected onClick(event: MouseEvent): void {
    if (this.disabled()) {
      return;
    }
    this.clicked.emit(event);
  }
}
