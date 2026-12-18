import { booleanAttribute, ChangeDetectionStrategy, Component, computed, input, type Signal } from '@angular/core';

import type { IgntBadgeColor, IgntBadgeVariant } from './models/badge.model';
import { formatBadgeCount } from './utils/badge.util';

/**
 * Small pill with a count, or a dot with no number, that tells how many items need attention.
 *
 * ### When to use
 * - The count next to the label of a tab or a filter
 * - Unread or pending items on an icon button, projected into it: the button places it on its corner
 * - A count that stops at a maximum, such as `99+`
 * - A dot that says "something new" when the number does not matter
 *
 * ### When NOT to use
 * - A text label for the status or category of an item → [Tag](?path=/docs/components-tag--docs) instead
 * - A chip the user can select or remove → [Pill Button](?path=/docs/components-pill-button--docs) instead
 * - A number that is a measurement, not a count of items → write it as plain text
 *
 * ### Related
 * **Alternatives**
 * - [Tag](?path=/docs/components-tag--docs): a text label with a status or category, where the badge shows a number
 * - [Pill Button](?path=/docs/components-pill-button--docs): an interactive chip the user can click, unlike the static badge
 *
 * ### Placement
 * Next to a label, put the badge after it in a flex row. On the corner of another element, project the badge into
 * that element, as `<ignt-icon-button …><ignt-badge … /></ignt-icon-button>`: each host component places the badge
 * for its own shape and sizes, and flips the corner in right-to-left. A host with no badge slot takes none yet; add one
 * to it with the shared `badge-slot` mixin rather than placing the badge from outside.
 *
 * ### Accessibility
 * The badge never takes focus and is not interactive. Its name follows one rule: set `ariaLabel` only when nothing
 * around the badge already names it.
 * - Inside something that is announced with its text, such as a tab or a button with a visible label, leave `ariaLabel`
 *   unset. The number is read once, as part of that text. An `ariaLabel` there would announce the count twice.
 * - On an icon-only button, or on its own, set `ariaLabel` to the count with its context, such as "3 unread messages".
 *   The badge then reads as one image with that name, and the visible number is not read again.
 * - A dot has no text. Without `ariaLabel` it is hidden from assistive technology, so the information must be in the
 *   name of the element it sits on. With `ariaLabel` it is announced with that name.
 *
 * Colour is never the only signal: the number, or the label of the element it sits on, carries the meaning.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [],
  selector: 'ignt-badge',
  standalone: true,
  styleUrl: './badge.component.scss',
  templateUrl: './badge.component.html',
})
export class IgntBadgeComponent {
  /**
   * Accessible name of the badge, with the context of the count, such as "3 unread messages". Set it only when nothing
   * around the badge already names it: inside a tab or a button with a visible label the number is already read as part
   * of that label, and an `ariaLabel` there would announce the count twice. A dot is hidden from assistive technology
   * unless it has one. An empty or blank value counts as unset.
   */
  readonly ariaLabel = input<string | undefined>();

  /**
   * Colour of the badge, the same colours as `IgntTagComponent`.
   * - `gray` — default; a count with no urgency, such as the rows a tab filters.
   * - `red` — items that need attention, such as unread notifications.
   * - `brand` — follows the active brand, so its hue changes from one brand to another; the count of the selected tab.
   * - `green` — items that went well or are ready, such as new sales or confirmed bookings.
   * - `orange` — items to review soon that are not urgent, such as pending requests.
   * - `blue`, `indigo`, `cyan`, `teal`, `purple`, `pink`, `yellow` — data hues with no meaning of their own, to match the
   *   colour of the group or category the count belongs to.
   * - `black` — neutral high-emphasis colour. It has no `weak` variant: `weak` renders as `strong`.
   */
  readonly color = input<IgntBadgeColor>('gray');

  /**
   * Number shown in the badge. `0` is shown. A fraction is cut off, a negative number is shown as `0`, and a missing or
   * non-finite value (`undefined`, `NaN`, `Infinity`) shows nothing. Ignored when `isDot` is set.
   */
  readonly count = input<number | undefined>();

  /**
   * Shows a small dot with no number, for "something new" when the count does not matter. The dot is always a solid fill
   * in `color`, whatever the `variant`, and `count` and `max` are ignored.
   */
  readonly isDot = input(false, { transform: booleanAttribute });

  /**
   * Highest number shown in full. A `count` above it shows the maximum followed by `+`, so `99` turns 120 into `99+`.
   * Leave it unset to show every count in full. A fraction is cut off, and a value below 1 or not finite is ignored.
   */
  readonly max = input<number | undefined>();

  /**
   * Visual treatment of the count. It does not change a dot, which is always solid.
   * - `weak` — default; tinted background with text in the strong shade of the colour, for a badge next to a label.
   * - `strong` — solid background in the colour with white text, for a badge on the corner of another element.
   */
  readonly variant = input<IgntBadgeVariant>('weak');

  protected readonly classes: Signal<string> = computed(() =>
    this.isDot()
      ? `ignt-badge ignt-badge--${this.color()} ignt-badge--dot`
      : `ignt-badge ignt-badge--${this.color()} ignt-badge--${this.variant()}`,
  );

  protected readonly label: Signal<string | null> = computed(() => {
    const label = this.ariaLabel()?.trim() ?? '';
    return label === '' ? null : label;
  });

  protected readonly role: Signal<string | null> = computed(() => (this.label() === null ? null : 'img'));

  protected readonly text: Signal<string | null> = computed(() => formatBadgeCount(this.count(), this.max()));
}
