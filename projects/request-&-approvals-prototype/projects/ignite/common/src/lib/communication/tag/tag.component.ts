import { booleanAttribute, ChangeDetectionStrategy, Component, computed, inject, input, type Signal } from '@angular/core';

import { IgntIconComponent, type IgntIconSize } from '@ignite/icon';

import { IgntTooltipDirective } from '../tooltip/tooltip.directive';
import {
  IGNT_TAG_ICON_SIZE,
  IGNT_TAG_VARIANT_FALLBACK,
  type IgntTagColor,
  type IgntTagIcon,
  type IgntTagSize,
  type IgntTagVariant,
} from './models/tag.model';

/**
 * Static, non-interactive label that tells the status, category or type of the content next to it.
 *
 * ### When to use
 * - Showing the status of an item, such as published, pending or failed, with `showDot` in status lists
 * - Labelling the category or type of an item, such as a venue type or a ticket kind
 * - Highlighting a short attribute inside a card, a table cell or a list row
 *
 * ### When NOT to use
 * - A removable or selectable chip → use [Pill Button](?path=/docs/components-pill-button--docs) instead
 * - A longer persistent message → use [Alert](?path=/docs/components-alert--docs) instead
 * - Anything the user can click or focus → use [Button](?path=/docs/components-button--docs) instead
 *
 * ### Accessibility
 * The tag is plain text with no role. Its icons and its dot are hidden from assistive technology, so the label alone
 * has to say what the colour shows. A label cut off by the ellipsis shows in full in a tooltip on mouse hover or a long
 * touch press; assistive technology reads the full label either way. A tag that carries its own `igntTooltip` shows
 * only that one.
 *
 * ### Related
 * **Alternatives**
 * - [Alert](?path=/docs/components-alert--docs): carries a full message with a semantic sentiment instead of a short label in a data colour
 * - [Pill Button](?path=/docs/components-pill-button--docs): chip for a value, a choice or a filter, which can be pressed or removed, unlike the tag
 *
 * **Composes**
 * - [Icon](?path=/docs/components-icon--docs): renders the optional `icon` and `trailingIcon`
 * - [Tooltip](?path=/docs/components-tooltip--docs): the full label when it is cut off
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IgntIconComponent, IgntTooltipDirective],
  selector: 'ignt-tag',
  standalone: true,
  styleUrl: './tag.component.scss',
  templateUrl: './tag.component.html',
})
export class IgntTagComponent {
  /**
   * Text displayed inside the tag. Long labels never wrap: they truncate with an ellipsis
   * when the parent constrains the width, and show in full in a tooltip.
   */
  readonly label = input.required<string>();

  /**
   * Colour of the tag. Every value but `black` is a hue of the data palette, picked to tell one tag apart from
   * another: it carries no meaning of its own, so map each status or category of your domain to one colour.
   * - `gray` — default.
   * - `brand` — follows the active brand, so its hue changes from one brand to another.
   * - `blue`, `indigo`, `cyan`, `teal`, `purple`, `pink`, `red`, `orange`, `yellow`, `green` — the same in every brand.
   * - `black` — neutral high-emphasis colour. It has no `weak` variant: `weak` renders as `strong`.
   */
  readonly color = input<IgntTagColor>('gray');

  /**
   * Dims the tag to show that what it labels is inactive. The tag stays static: it has no interaction to block.
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Icon rendered before the label.
   */
  readonly icon = input<IgntTagIcon | undefined>();

  /**
   * Shows a dot before the label, for status lists. It sits after the icon when both are set.
   */
  readonly showDot = input(false, { transform: booleanAttribute });

  /**
   * Physical size of the tag, driving typography, spacing and icon size.
   * - `medium` — default.
   * - `small` — dense contexts such as table cells and card corners.
   */
  readonly size = input<IgntTagSize>('medium');

  /**
   * Icon rendered after the label.
   */
  readonly trailingIcon = input<IgntTagIcon | undefined>();

  /**
   * Visual treatment of the tag.
   * - `weak` — default; tinted background with text in the strong shade of the colour.
   * - `strong` — solid background in the colour with white text.
   * - `outline` — border in the colour on a transparent background.
   */
  readonly variant = input<IgntTagVariant>('weak');

  protected readonly classes: Signal<string> = computed(() => {
    const color = this.color();
    const variant = IGNT_TAG_VARIANT_FALLBACK[color]?.[this.variant()] ?? this.variant();
    const disabledClass = this.disabled() ? ' ignt-tag--disabled' : '';
    return `ignt-tag ignt-tag--${color} ignt-tag--${variant} ignt-tag--${this.size()}${disabledClass}`;
  });

  protected readonly hasHostTooltip = inject(IgntTooltipDirective, { optional: true, self: true }) !== null;

  protected readonly iconSize: Signal<IgntIconSize> = computed(() => IGNT_TAG_ICON_SIZE[this.size()]);
}
