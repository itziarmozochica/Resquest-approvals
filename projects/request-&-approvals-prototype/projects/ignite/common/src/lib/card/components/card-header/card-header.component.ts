import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import type { IgntCardHeaderHeadingLevel } from '../../models/card.model';

let nextCardHeaderId = 0;

function createTitleId(): string {
  nextCardHeaderId += 1;

  return `ignt-card-header-title-${nextCardHeaderId}`;
}

/**
 * The header of a [Card](?path=/docs/components-card--docs): a title, an optional
 * description under it, and an optional trailing slot at the end of the title row.
 *
 * Project into the trailing slot with the `igntCardHeaderTrailing` attribute. It takes a status or a
 * compact action, such as a tag or a small button.
 *
 * ### When to use
 * - Naming what a card holds, inside `ignt-card`
 * - Showing the status of the card, or one action on it, next to its title
 *
 * ### When NOT to use
 * - Outside `ignt-card`: the header has no surface of its own
 * - A card that a heading outside it already introduces: leave the header out
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.title]': 'null',
    class: 'ignt-card-header',
  },
  imports: [],
  selector: 'ignt-card-header',
  standalone: true,
  styleUrl: './card-header.component.scss',
  templateUrl: './card-header.component.html',
})
export class IgntCardHeaderComponent {
  /**
   * Title of the card. It is exposed as a heading and names the card for assistive technology.
   */
  readonly title = input.required<string>();

  /**
   * Secondary text under the title. Nothing is rendered when it is empty.
   */
  readonly description = input('');

  /**
   * Level of the title heading, from 2 to 6, exposed to assistive technology as `aria-level` on a
   * `role="heading"` element. Pick the level that fits the outline of the page; the look of the title
   * does not change with it.
   */
  readonly headingLevel = input<IgntCardHeaderHeadingLevel>(3);

  /**
   * Id of the heading element. The card reads it to name itself; consumers do not need it.
   */
  readonly titleId = createTitleId();

  protected readonly hasDescription = computed(() => this.description().length > 0);
}
