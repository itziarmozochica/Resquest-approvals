import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * The footer of a [Card](?path=/docs/components-card--docs): a row at the bottom of the
 * surface, aligned to the end, for the actions of the card.
 *
 * It stays at the bottom when the card is taller than its content, and its controls stay usable in an
 * interactive card.
 *
 * ### When to use
 * - The actions that apply to the whole card, inside `ignt-card`
 * - A closing line of the card, such as a link to the full detail
 *
 * ### When NOT to use
 * - Outside `ignt-card`: the footer has no surface of its own
 * - The actions of a whole page or form: they belong to the page, not to one card
 *
 * ### Related
 * **Composes**
 * - [Button](?path=/docs/components-button--docs): projected by the consumer for the actions
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'ignt-card-footer',
  },
  imports: [],
  selector: 'ignt-card-footer',
  standalone: true,
  styleUrl: './card-footer.component.scss',
  template: '<ng-content />',
})
export class IgntCardFooterComponent {}
