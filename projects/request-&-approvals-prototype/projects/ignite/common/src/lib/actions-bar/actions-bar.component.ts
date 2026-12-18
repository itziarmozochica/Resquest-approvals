import { booleanAttribute, ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * A row that lays out the buttons of a form or a step: a start group and an end group, stacked on small screens.
 *
 * It only places what is projected, it renders no buttons and holds no logic. Project the buttons that sit at the start
 * with the `igntActionsBarStart` attribute; everything else goes to the end, which is also where a bar without a start
 * group puts its buttons. On small screens the groups stack with the end group first, and each group reverses so the
 * last button, the primary action, comes first.
 *
 * ### When to use
 * - The cancel and save buttons at the end of a form
 * - The back, save draft and continue buttons of a wizard step, with save draft at the start
 * - A bar that stays at the bottom of the screen while a long form scrolls, with `isSticky`
 * - The single submit button of a section
 *
 * ### When NOT to use
 * - The buttons of a dialog → `ignt-dialog-footer` instead, which the [Modal](?path=/docs/components-dialog-modal--docs) and its siblings render for you
 * - Actions that belong to one card → `ignt-card-footer` instead, in a [Card](?path=/docs/components-card--docs)
 * - The actions of a page header → project them into `igntPageHeaderActions` of the [Page header](?path=/docs/components-page-header--docs)
 * - A set of related controls that the user moves through with the arrow keys: this bar is not a toolbar
 *
 * ### Accessibility
 * The bar has no role: it names nothing and each button carries its own name. It is not a toolbar, so there is no
 * arrow-key navigation between the buttons; Tab moves through them in DOM order.
 *
 * ### Related
 * **Alternatives**
 * - [Page header](?path=/docs/components-page-header--docs): holds the actions of the whole page at its top, not the buttons that submit a form
 * - [Card](?path=/docs/components-card--docs): its footer holds the actions of one card
 * **Composes**
 * - [Button](?path=/docs/components-button--docs): the content of both groups. Buttons stretch to the full width of the bar on small screens
 *
 * ### Sticky
 * With `isSticky` the bar sticks to the bottom edge of its scroll container, takes the surface colour so the content
 * does not show through, and draws the bottom edge elevation. The elevation is always drawn in sticky mode, also when
 * the content is not scrolled under the bar.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.ignt-actions-bar--sticky]': 'isSticky()',
    class: 'ignt-actions-bar',
  },
  imports: [],
  selector: 'ignt-actions-bar',
  standalone: true,
  styleUrl: './actions-bar.component.scss',
  templateUrl: './actions-bar.component.html',
})
export class IgntActionsBarComponent {
  /**
   * Keeps the bar at the bottom edge of its scroll container while the content scrolls under it. It gets the surface
   * colour and the bottom edge elevation, and the space below the buttons grows by the safe area of the device.
   */
  readonly isSticky = input(false, { transform: booleanAttribute });
}
