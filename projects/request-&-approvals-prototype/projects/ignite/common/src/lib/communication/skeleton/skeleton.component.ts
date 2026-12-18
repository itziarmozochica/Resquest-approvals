import { booleanAttribute, ChangeDetectionStrategy, Component, computed, input, numberAttribute, type Signal } from '@angular/core';

import type { IgntSkeletonVariant } from './models/skeleton.model';
import { IgntSkeletonHeightDirective } from './skeleton-height.directive';

/**
 * Placeholder block shown while content loads into a layout you already know, in three shapes: text, rectangle, circle.
 *
 * ### When to use
 * - Content is loading and you know its layout: a list, a card, a form, a dashboard → draw that layout with skeletons
 * - The wait is long enough to notice, and showing nothing or a spinner would make the page jump when the content arrives
 *
 * ### When NOT to use
 * - A short wait, or content whose layout you cannot know in advance → [Spinner](?path=/docs/components-spinner--docs) instead
 * - An upload, an export, an import or another process whose progress you can measure → [Progress Bar](?path=/docs/components-progress-bar--docs) instead
 * - Waiting on an action the user triggered, such as saving → keep the control and show its own loading state, for example the `loading` input of [Button](?path=/docs/components-button--docs)
 * - Table rows while the data loads → [Table](?path=/docs/components-table--docs) draws its own loading rows
 *
 * ### Related
 * **Alternatives**
 * - [Spinner](?path=/docs/components-spinner--docs): you do not know the layout of what is loading, or the wait is short
 * - [Progress Bar](?path=/docs/components-progress-bar--docs): you can measure how much of a process is done, such as an upload or an export
 *
 * ### Accessibility
 * The placeholder is `aria-hidden="true"`, so assistive technology skips it. Put `aria-busy="true"` on the container being
 * loaded and remove it once the real content renders. The pulse is switched off automatically when the user prefers
 * reduced motion.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style.height]': 'hostHeight()', '[style.width]': 'width()' },
  imports: [IgntSkeletonHeightDirective],
  selector: 'ignt-skeleton',
  standalone: true,
  styleUrl: './skeleton.component.scss',
  templateUrl: './skeleton.component.html',
})
export class IgntSkeletonComponent {
  /**
   * Renders the placeholder on a dark or coloured surface, where the default fill would not read.
   */
  readonly contrast = input(false, { transform: booleanAttribute });

  /**
   * Height as any CSS length, such as `48px`, `3rem` or `100%`. Applied to the host, which the shape fills, so a percentage resolves against the parent.
   * When `lines` is above 1 it is applied to each line instead, so use an absolute length there.
   * Without it a `text` line, a `rectangle` and a `circle` fall back to a token-based height, and a `circle` stays square.
   */
  readonly height = input<string | undefined>();

  /**
   * Pulses the placeholder. The animation is off whatever this value is when the user prefers reduced motion.
   */
  readonly isAnimated = input(true, { transform: booleanAttribute });

  /**
   * Number of text lines to draw, the last one shorter, like a paragraph. Applies to the `text` shape only.
   */
  readonly lines = input(1, { transform: numberAttribute });

  /**
   * Shape of the placeholder.
   * - `text` — a line with text-like height and rounded ends.
   * - `rectangle` — a block with rounded corners, for media, cards and tiles.
   * - `circle` — a round block, for avatars and icons. Set `width` for its diameter.
   */
  readonly variant = input<IgntSkeletonVariant>('text');

  /**
   * Width as any CSS length, such as `120px`, `40%` or `8rem`.
   */
  readonly width = input('100%');

  protected readonly lineItems: Signal<readonly number[]> = computed(() => {
    const count = this.variant() === 'text' ? Math.floor(this.lines()) : 1;
    return Array.from({ length: Number.isFinite(count) && count > 1 ? count : 1 }, (_unused, index) => index);
  });

  protected readonly isMultiline: Signal<boolean> = computed(() => this.lineItems().length > 1);

  protected readonly isSized: Signal<boolean> = computed(() => !this.isMultiline() && this.height() !== undefined);

  protected readonly hostHeight: Signal<string | undefined> = computed(() => (this.isSized() ? this.height() : undefined));

  protected readonly shapeHeight: Signal<string | undefined> = computed(() => (this.isSized() ? '100%' : this.height()));
}
