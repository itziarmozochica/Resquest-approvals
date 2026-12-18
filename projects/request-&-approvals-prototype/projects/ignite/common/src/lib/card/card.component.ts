import { booleanAttribute, ChangeDetectionStrategy, Component, computed, contentChild, input, output } from '@angular/core';

import { IgntCardHeaderComponent } from './components/card-header/card-header.component';
import type { IgntCardPadding, IgntCardVariant } from './models/card.model';

/**
 * A surface that groups related content, with an optional header, a body and an optional footer.
 *
 * The body is projected as is. `ignt-card-header` and `ignt-card-footer` are picked out of the projected
 * content and placed above and below it. With a header, a card that is not interactive is exposed to
 * assistive technology as a group named by the header title.
 *
 * ### When to use
 * - Grouping the fields or the read-only details of one section of a page under a title
 * - Showing one figure, one summary or one explanation as a block of its own
 * - Laying out several blocks of the same kind in a grid
 * - A whole block the user clicks to open or to pick, with `isInteractive`
 *
 * ### When NOT to use
 * - A radio or checkbox choice among several → [Option tile](?path=/docs/components-option-tile--docs) instead
 * - Sections the user opens and closes → [Accordion](?path=/docs/components-accordion--docs) instead
 * - A message that needs attention, such as a warning or a confirmation → [Alert](?path=/docs/components-alert--docs) instead
 * - Content shown over the page that blocks it until dismissed → [Modal](?path=/docs/components-dialog-modal--docs) instead
 *
 * ### Related
 * **Alternatives**
 * - [Accordion](?path=/docs/components-accordion--docs): a titled surface whose content collapses; pick it when the section does not need to be visible all the time
 * - [Option tile](?path=/docs/components-option-tile--docs): a bordered surface that is itself a radio or a checkbox; pick it when the surface is a form control
 *
 * ### Interactive cards
 * With `isInteractive` the card renders a native button that covers the surface and emits `triggered`.
 * The button is a sibling of the content, never its parent, so controls in the header trailing slot and
 * in the footer stay valid and sit above it. Controls in the body are covered by the button and cannot be
 * reached with a pointer: move them to the footer. The button is named by the header title, or by
 * `ariaLabel` when the card has no header.
 *
 * ### Placement
 * The card fills the width of its container. `fill` also stretches it to the height of its parent, which
 * equal-height cards in a row or a grid need.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.aria-current]': "selected() && !isInteractive() ? 'true' : null",
    '[attr.aria-labelledby]': 'isGroup() ? headerTitleId() : null',
    '[attr.role]': "isGroup() ? 'group' : null",
    '[class.ignt-card--error]': 'hasError()',
    '[class.ignt-card--fill]': 'fill()',
    '[class.ignt-card--interactive]': 'isInteractive()',
    '[class.ignt-card--selected]': 'selected()',
    '[class]': 'modifierClasses()',
    class: 'ignt-card',
  },
  imports: [],
  selector: 'ignt-card',
  standalone: true,
  styleUrl: './card.component.scss',
  templateUrl: './card.component.html',
})
export class IgntCardComponent {
  /**
   * Accessible name of the button of an interactive card. Set it when the card has no
   * `ignt-card-header`, or when the header title alone does not describe the action. It has no effect
   * on a card that is not interactive.
   */
  readonly ariaLabel = input<string | undefined>();

  /**
   * Stretches the card to the full height of its parent. Use it for cards that share a row or a grid
   * track and must end at the same line.
   */
  readonly fill = input(false, { transform: booleanAttribute });

  /**
   * Draws the border in the danger colour, to mark a section whose content has errors. Colour is the
   * only signal the card adds: pair it with a message or a status inside the card that names the error.
   */
  readonly hasError = input(false, { transform: booleanAttribute });

  /**
   * Makes the whole card one target: it renders a native button over the surface, with hover and focus
   * ring, that emits `triggered` on click, Enter or Space.
   */
  readonly isInteractive = input(false, { transform: booleanAttribute });

  /**
   * Space between the edge of the surface and its content.
   * - `none`: no padding, for content that runs from edge to edge, such as an image or a table
   * - `small`: dense cards, such as the items of a grid
   * - `medium`: the default
   * - `large`: page sections with room to breathe
   */
  readonly padding = input<IgntCardPadding>('medium');

  /**
   * Marks the card as the chosen one of a set, with the brand border. It is exposed as
   * `aria-current="true"`, on the button when the card is interactive and on the card otherwise.
   */
  readonly selected = input(false, { transform: booleanAttribute });

  /**
   * How the surface separates from the page.
   * - `outlined`: a border, the default; for most cards
   * - `elevated`: a border and the `raised` elevation shadow; for a card that must stand out from its neighbours
   * - `flat`: no border and no shadow; for a card nested in another surface, or one that only needs the padding and the background
   */
  readonly variant = input<IgntCardVariant>('outlined');

  /**
   * Emitted when an interactive card is activated by click, Enter or Space.
   */
  readonly triggered = output();

  protected readonly header = contentChild(IgntCardHeaderComponent);

  protected readonly headerTitleId = computed(() => this.header()?.titleId ?? null);
  protected readonly isGroup = computed(() => this.headerTitleId() !== null && !this.isInteractive());
  protected readonly modifierClasses = computed(() => `ignt-card--${this.variant()} ignt-card--padding-${this.padding()}`);
  protected readonly triggerLabelledBy = computed(() => (this.ariaLabel() === undefined ? this.headerTitleId() : null));
}
