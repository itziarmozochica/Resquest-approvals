import { ChangeDetectionStrategy, Component, computed, input, output, type Signal } from '@angular/core';

import { IgntIconComponent, type IgntIconSize } from '@ignite/icon';

import { IgntButtonComponent } from '../../actions/button/button.component';
import type { IgntButtonSize } from '../../actions/button/models/button.model';
import type { IgntEmptyStateHeadingLevel, IgntEmptyStateIcon, IgntEmptyStateSize } from './models/empty-state.model';

const ICON_SIZE_BY_SIZE: Record<IgntEmptyStateSize, IgntIconSize> = {
  large: 'h1',
  medium: 'h2',
  small: 'h3',
};

const BUTTON_SIZE_BY_SIZE: Record<IgntEmptyStateSize, IgntButtonSize> = {
  large: 'large',
  medium: 'large',
  small: 'small',
};

/**
 * Tells the user why an area shows nothing and, when there is one, what to do about it: an optional icon or
 * illustration, a title, a description, one primary action and any extra content.
 *
 * Everything but the title is optional, so the same component covers a single line of text, a prompt to
 * create the first item and a page that explains how to get started. It fills the width of its container
 * and centres its content.
 *
 * ### When to use
 * - A list, page or section that has no data yet, with an optional call to action
 * - A search or filter that matches nothing
 * - A section that needs a choice before it can show content
 * - A card or chart that has nothing to plot
 * - Instructions with a link or a list when there is nothing to show yet
 *
 * ### When NOT to use
 * - Content that is still loading → [Skeleton](?path=/docs/components-skeleton--docs) instead
 * - A warning, error or confirmation about content that is shown → [Alert](?path=/docs/components-alert--docs) instead
 * - The empty rows of a table → [Table](?path=/docs/components-table--docs) instead, which has its own empty message
 *
 * ### Accessibility
 * The title is a `role="heading"` element whose `aria-level` is `headingLevel`, 2 by default. The `icon` is hidden
 * from assistive technology. A projected illustration keeps its own alternative text: give it an empty `alt` when it
 * only decorates the title.
 *
 * ### Related
 * **Alternatives**
 * - [Alert](?path=/docs/components-alert--docs): a persistent message beside content that is there; pick it when the area is not empty
 * - [Skeleton](?path=/docs/components-skeleton--docs): a placeholder while data loads; pick it before the first response arrives
 *
 * **Composes**
 * - [Button](?path=/docs/components-button--docs): renders the primary action when `actionLabel` is set
 * - [Icon](?path=/docs/components-icon--docs): renders the `icon` above the title
 *
 * ### Media
 * Project an illustration with the `igntEmptyStateMedia` attribute, for example
 * `<img igntEmptyStateMedia src="..." alt="" />`. Give it an empty `alt` when it only decorates the title.
 * Use either `icon` or a projected illustration, not both.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.title]': 'null',
    '[class]': 'hostClass()',
  },
  imports: [IgntButtonComponent, IgntIconComponent],
  selector: 'ignt-empty-state',
  standalone: true,
  styleUrl: './empty-state.component.scss',
  templateUrl: './empty-state.component.html',
})
export class IgntEmptyStateComponent {
  /**
   * Heading text that says what is missing, such as "No reservations yet". It is the only required part.
   */
  readonly title = input.required<string>();

  /**
   * Icon shown with the action label, before it. Only used when `actionLabel` is set.
   */
  readonly actionIcon = input<IgntEmptyStateIcon | undefined>();

  /**
   * Label of the primary action. Leave it unset for an empty state with no action: no button is rendered.
   */
  readonly actionLabel = input<string | undefined>();

  /**
   * Supporting text below the title that says why the area is empty or how to fill it.
   */
  readonly description = input<string | undefined>();

  /**
   * Level of the heading that holds the title, exposed as `aria-level`. Pick the level that follows the heading above the
   * empty state, so the outline of the page stays in order.
   */
  readonly headingLevel = input<IgntEmptyStateHeadingLevel>(2);

  /**
   * Icon shown above the title. It is decorative and hidden from assistive technology. To show an
   * illustration instead, project it with the `igntEmptyStateMedia` attribute.
   */
  readonly icon = input<IgntEmptyStateIcon | undefined>();

  /**
   * Footprint of the empty state, driving padding, type scale and media size.
   * - `small` — inside a card or a compact panel.
   * - `medium` — a section of a page.
   * - `large` — the whole page.
   */
  readonly size = input<IgntEmptyStateSize>('medium');

  /**
   * Emitted when the primary action is activated.
   */
  readonly actionClicked = output();

  protected readonly buttonSize: Signal<IgntButtonSize> = computed(() => BUTTON_SIZE_BY_SIZE[this.size()]);

  protected readonly hostClass: Signal<string> = computed(() => `ignt-empty-state ignt-empty-state--${this.size()}`);

  protected readonly iconSize: Signal<IgntIconSize> = computed(() => ICON_SIZE_BY_SIZE[this.size()]);

  protected onActionClick(): void {
    this.actionClicked.emit();
  }
}
