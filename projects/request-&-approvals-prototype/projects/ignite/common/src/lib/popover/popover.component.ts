import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  output,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';

import type { IgntTooltipPlacement } from '../communication/tooltip/models/tooltip.model';
import { IgntUUIDDirective } from '../core/directives/uuid.directive';
import { I18N_DIRECTION } from '../core/tokens/i18n-direction.token';

/**
 * A floating panel that opens next to its trigger and holds free content: text and links, a form, or a set of controls.
 * It is opened by an element carrying `igntPopoverTriggerFor`, which takes a reference to this component.
 *
 * The panel is a non-modal dialog: it never traps focus and never blocks the page. It closes on Escape, on a click
 * outside it and on a second click on its trigger. Focus moves into the panel when it holds an interactive element,
 * and returns to the trigger when the panel closes. Name it with `ariaLabel`.
 *
 * ### When to use
 * - Help text with a link, attached to an icon or a label
 * - A small filter or settings form that sits next to the button that opens it
 * - Zoom, view or date navigation controls that open from a toolbar button
 * - A rich picker or an explanation of a value that needs more than one line of plain text
 *
 * ### When NOT to use
 * - A short hint that appears on hover or focus → [Tooltip](?path=/docs/components-tooltip--docs) instead
 * - A list of actions to pick from → [Menu](?path=/docs/components-menu--docs) instead
 * - A task that must be completed before the user goes on → [Modal](?path=/docs/components-dialog-modal--docs) instead
 *
 * ### Related
 * **Alternatives**
 * - [Tooltip](?path=/docs/components-tooltip--docs): a plain-text hint shown on hover, not clickable
 * - [Menu](?path=/docs/components-menu--docs): a list of actions that closes as soon as one is picked
 * - [Modal](?path=/docs/components-dialog-modal--docs): content that blocks the page until it is dismissed
 *
 * ### Placement
 * `placement` is the preferred side. When the panel does not fit there it opens on another side, and the arrow follows.
 * The panel stays anchored to its trigger: when no side has room for all of it, it shrinks to the space left on the
 * side with the most room and its content scrolls.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [IgntUUIDDirective],
  imports: [],
  selector: 'ignt-popover',
  standalone: true,
  styleUrl: './popover.component.scss',
  templateUrl: './popover.component.html',
})
export class IgntPopoverComponent {
  readonly #destroyRef = inject(DestroyRef);
  readonly #i18nDirection = inject(I18N_DIRECTION);
  readonly #resolvedPlacement = signal<IgntTooltipPlacement>('bottom');
  readonly #uuidDirective = inject(IgntUUIDDirective);

  /**
   * Accessible name of the panel, announced when focus moves into it. Always set it: the panel is a dialog and a
   * dialog without a name is announced as an unlabelled dialog.
   */
  readonly ariaLabel = input<string | undefined>();

  /**
   * Whether a click outside the panel and its trigger closes it. Turn it off for a panel that holds a field opening
   * its own overlay or that must stay open while the user works elsewhere; Escape and the trigger still close it.
   */
  readonly closeOnOutsideClick = input(true, { transform: booleanAttribute });

  /**
   * Shows an arrow pointing from the panel to its trigger. Leave it off for a panel that sits flush under a toolbar button.
   */
  readonly hasArrow = input(false, { transform: booleanAttribute });

  /**
   * Preferred side of the trigger the panel opens on.
   * - `bottom`: below the trigger, the default.
   * - `top`: above the trigger.
   * - `left`: before the trigger: to its left, or to its right when the text direction is right to left.
   * - `right`: after the trigger: to its right, or to its left when the text direction is right to left.
   */
  readonly placement = input<IgntTooltipPlacement>('bottom');

  /** Emits once the panel has closed, whatever closed it. */
  readonly closed = output();

  /** Emits once the panel is open and focus has moved into it. */
  readonly opened = output();

  /** @internal Whether the text direction is right to left, so the side arrows are mirrored. */
  readonly isRtl = computed(() => this.#i18nDirection() === 'rtl');

  /** @internal Id of the panel element, referenced by `aria-controls` on the trigger. */
  readonly panelId = this.#uuidDirective.uuid;

  /** @internal Side the panel actually opened on, after the overlay applied its fallback. */
  readonly resolvedPlacement = this.#resolvedPlacement.asReadonly();

  /** @internal The panel markup, attached to an overlay by the trigger. */
  readonly template = viewChild.required<TemplateRef<unknown>>('panel');

  /** @internal Called by a trigger that is destroyed while the panel is open. Skipped once this popover is destroyed too. */
  emitClosedIfAlive(): void {
    if (this.#destroyRef.destroyed) return;

    this.closed.emit();
  }

  /** @internal Called by the trigger with the side the overlay chose, so the arrow points at the trigger. */
  setResolvedPlacement(placement: IgntTooltipPlacement): void {
    this.#resolvedPlacement.set(placement);
  }
}
