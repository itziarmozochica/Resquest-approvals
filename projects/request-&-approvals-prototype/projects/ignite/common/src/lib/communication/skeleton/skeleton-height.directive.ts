import { Directive, input } from '@angular/core';

/**
 * Binds the consumer-provided height of an `ignt-skeleton` shape. Internal to `IgntSkeletonComponent`.
 */
@Directive({
  host: { '[style.height]': 'igntSkeletonHeight()' },
  selector: '[igntSkeletonHeight]',
  standalone: true,
})
export class IgntSkeletonHeightDirective {
  /**
   * Height as any CSS length. Leaves the stylesheet height in place when unset.
   */
  readonly igntSkeletonHeight = input<string | undefined>();
}
