import { NgClass, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

export type WrapperCardVariant = 'default' | 'primary' | 'borderless' | 'unwrapped';

/**
 * @deprecated Use `IgntCardComponent` from `@ignite/common` instead.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIf, NgClass],
  selector: 'ignt-wrapper-card',
  standalone: true,
  styleUrl: './ignt-wrapper-card.component.scss',
  templateUrl: './ignt-wrapper-card.component.html',
})
export class IgntWrapperCardComponent {
  @Input() backgroundColor?: string;
  /**
   * Legacy: any value other than `undefined` or `0` raises the card with `elevation.raised`; the number
   * no longer picks a level.
   */
  @Input() elevation?: number;
  @Input() fullHeight = false;
  @Input() mobileBorderless?: boolean;
  @Input() radii?: number;
  @Input() title?: string;
  @Input() type?: WrapperCardVariant = 'default';
}
