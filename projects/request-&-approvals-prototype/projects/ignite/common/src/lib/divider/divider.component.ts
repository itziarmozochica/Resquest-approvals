import { booleanAttribute, ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import type { IgntDividerOrientation, IgntDividerSpacing, IgntDividerVariant } from './models/divider.model';

/**
 * Lets users tell apart blocks of content that share a surface, such as the sections of a dialog or the groups of actions in a toolbar.
 *
 * ### When to use
 * - Splitting two blocks of content that sit in the same surface, such as paragraphs or sections
 * - Separating rows of a list or items of an inline toolbar
 * - Starting a section with a short label, such as the group title of a list
 *
 * ### When NOT to use
 * - Rows of collapsible sections that already draw their own hairlines → [Accordion](?path=/docs/components-accordion--docs) with the `list` variant instead
 * - Borders around a card or a table → use the border of that container
 * - Empty space between blocks without a visible line → use the `gap` of your own flex or grid layout
 *
 * ### Placement
 * The line colour and thickness come from the semantic border tokens, so it follows the active brand and theme.
 * A horizontal divider fills the width of its container. A vertical divider stretches to the height of a
 * flex or grid parent; in a plain inline context it falls back to a minimum height. A `label` is only
 * rendered on a horizontal divider; on a vertical one it is ignored, though it still names the separator
 * for assistive technology.
 *
 * ### Accessibility
 * The divider is a `separator` with `aria-orientation`. A `label` becomes its accessible name, also on a vertical
 * divider, where the text is not drawn. With `decorative` it has no role and is hidden from assistive technology.
 *
 * ### Related
 * - [Accordion](?path=/docs/components-accordion--docs) — its `list` variant draws its own lines between sections
 * - [List Item](?path=/docs/components-list-item--docs) — draws this divider under the row when `divider` is set
 * - [Card](?path=/docs/components-card--docs) — groups content in a surface of its own instead of a line
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.aria-hidden]': "decorative() ? 'true' : null",
    '[attr.aria-label]': '!decorative() && label() ? label() : null',
    '[attr.aria-orientation]': 'decorative() ? null : orientation()',
    '[attr.role]': "decorative() ? null : 'separator'",
    '[class.ignt-divider--dashed]': "variant() === 'dashed'",
    '[class.ignt-divider--horizontal]': "orientation() === 'horizontal'",
    '[class.ignt-divider--solid]': "variant() === 'solid'",
    '[class.ignt-divider--spacing-large]': "spacing() === 'large'",
    '[class.ignt-divider--spacing-medium]': "spacing() === 'medium'",
    '[class.ignt-divider--spacing-small]': "spacing() === 'small'",
    '[class.ignt-divider--vertical]': "orientation() === 'vertical'",
    class: 'ignt-divider',
  },
  imports: [],
  selector: 'ignt-divider',
  standalone: true,
  styleUrl: './divider.component.scss',
  templateUrl: './divider.component.html',
})
export class IgntDividerComponent {
  /**
   * Marks the divider as purely visual. Removes `role="separator"` and `aria-orientation` and hides it
   * from assistive technology; use it when surrounding headings or landmarks already convey the split.
   */
  readonly decorative = input(false, { transform: booleanAttribute });

  /**
   * Text centred on the line of a horizontal divider, for example "or". Ignored visually on a vertical
   * divider; when set it also becomes the accessible name of the separator.
   */
  readonly label = input('');

  /**
   * Direction of the line.
   * - `horizontal` — fills the width of its container; the only orientation that renders a `label`.
   * - `vertical` — stretches to the height of a flex or grid parent.
   */
  readonly orientation = input<IgntDividerOrientation>('horizontal');

  /**
   * Space reserved around the line on the block axis when horizontal and on the inline axis when vertical.
   * - `none` — no space; the line touches its neighbours.
   * - `small` — tight space, for dense lists and toolbars.
   * - `medium` — default rhythm between paragraphs and sections.
   * - `large` — generous space between major blocks.
   */
  readonly spacing = input<IgntDividerSpacing>('none');

  /**
   * Line style.
   * - `solid` — continuous line, the default separator.
   * - `dashed` — broken line, for a softer or provisional split.
   */
  readonly variant = input<IgntDividerVariant>('solid');

  protected readonly isLabelVisible = computed(() => this.orientation() === 'horizontal' && this.label().length > 0);
}
