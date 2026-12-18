import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

import { SkeletonAlignmentET } from '../../../enums/ignt-skeleton.enum';

/**
 * @deprecated Use `IgntSkeletonComponent` from `@ignite/common` instead.
 */
@Component({
  selector: 'ignt-skeleton-base',
  templateUrl: './ignt-skeleton-base.component.html',
  styleUrls: ['./ignt-skeleton-base.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IgntSkeletonBaseComponent {
  #height = 100;
  get height(): number {
    return this.#height;
  }
  @Input() set height(value: number | null) {
    if (value !== null) {
      this.#height = value;
    }
  }

  @Input() alignment: SkeletonAlignmentET = 'start';
  @Input() animation = false;
  /**
   * @deprecated The skeleton fill is translucent and reads on any surface. Kept only for `fzt-date-selector`,
   * whose template the ticketing team still has to simplify before it can drop the binding.
   */
  @Input() white = false;
  @Input() width = '100%';
}
