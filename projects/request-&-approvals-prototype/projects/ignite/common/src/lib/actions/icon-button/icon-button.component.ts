import { DOWN_ARROW, ENTER, SPACE, UP_ARROW } from '@angular/cdk/keycodes';
import { CdkMenuTrigger } from '@angular/cdk/menu';
import {
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
  type Signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';

import { IgntIconComponent, type IgntIconGradient, type IgntIconSize } from '@ignite/icon';
import { map, merge } from 'rxjs';

import { IgntBadgeComponent } from '../../communication/badge/badge.component';
import type { IgntTooltipPlacement, IgntTooltipType } from '../../communication/tooltip/models/tooltip.model';
import { IgntTooltipDirective } from '../../communication/tooltip/tooltip.directive';
import type { IgntButtonHtmlType, IgntButtonIcon, IgntButtonVariant } from '../button/models/button.model';
import { IgntRippleDirective } from '../ripple/ripple.directive';
import {
  ICON_BUTTON_TOOLTIP_OPEN_DELAY,
  ICON_SIZE_BY_ICON_BUTTON_SIZE,
  MENU_TRIGGER_HOST_ATTRIBUTES,
  type IgntIconButtonSentiment,
  type IgntIconButtonSize,
} from './models/icon-button.model';

/**
 * Triggers a common, recognizable action with an icon in place of a text label, where space is limited.
 *
 * ### When to use
 * - A compact, well-known action whose icon speaks for itself: close, remove, edit, more options, previous and next
 * - Toolbars, table rows, headers and other dense layouts with no room for a label
 * - A toggle that switches a view or a mode on and off (`selected`, secondary or tertiary)
 * - A floating action over content (`fab`, primary or secondary)
 *
 * ### When NOT to use
 * - The action is not obvious from its icon alone → use [Button](?path=/docs/components-button--docs) with a label
 * - Navigating to another page with no other side effect → use [Link](?path=/docs/components-link--docs)
 * - Choosing one option among several → use [Segmented Control](?path=/docs/components-segmented-control--docs)
 *
 * It is the icon-only sibling of Button: same variants, states and tokens, but no `positive` sentiment and no
 * `contrast` mode.
 *
 * ### Related
 * **Alternatives**
 * - [Button](?path=/docs/components-button--docs): the same action with a visible label, optionally with an icon
 * - [Copy To Clipboard](?path=/docs/components-copy-to-clipboard--docs): a ready-made copy action
 *
 * ### Badge
 * Project an `ignt-badge` into the button to show a count or a dot on it, such as unread notifications:
 * `<ignt-icon-button ariaLabel="Notifications" …><ignt-badge ariaLabel="3 unread" [count]="3" /></ignt-icon-button>`.
 * The button places it on the corner of its icon at every size, flipped in right-to-left, and a click on it reaches the
 * button. Its `ariaLabel` joins the button's name ("Notifications, 3 unread"); the tooltip keeps the button's
 * `ariaLabel` alone. A dot with no `ariaLabel` says nothing, so put what it means in the button's `ariaLabel`.
 *
 * ### Menu trigger
 * With `igntMenuTriggerFor` (or `cdkMenuTriggerFor`) on it, the native `<button>` exposes `aria-haspopup="menu"` and
 * whether the menu is open as `aria-expanded`, plus the open menu's id as `aria-controls`, and the host exposes none
 * of them. Click, Enter, Space and the arrow keys open
 * the menu, and focus returns to the button when it closes.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(focus)': 'focusButton()',
    tabindex: '-1',
  },
  imports: [IgntIconComponent, IgntRippleDirective, IgntTooltipDirective],
  selector: 'ignt-icon-button',
  standalone: true,
  styleUrl: './icon-button.component.scss',
  templateUrl: './icon-button.component.html',
})
export class IgntIconButtonComponent {
  /**
   * Name of the action, such as "Delete event". Required: it is the button's accessible name and the tooltip shown on
   * mouse hover and keyboard focus, so every icon button says what it does.
   */
  readonly ariaLabel = input.required<string>();

  /**
   * Icon shown inside the button.
   */
  readonly icon = input.required<IgntButtonIcon>();

  /**
   * Whether the content this button shows or hides is expanded, exposed as `aria-expanded`.
   * Set it only when the button toggles a disclosure (a row, a panel); leave it unset for plain actions. A menu
   * trigger sets it from the menu and ignores this input.
   */
  readonly ariaExpanded = input<boolean | undefined>();

  /**
   * Extra information shown in the tooltip instead of `ariaLabel`, such as why the button is disabled. `ariaLabel` stays
   * the accessible name and this text is exposed as its description.
   */
  readonly description = input<string>('');

  /**
   * Whether the button is disabled. Uses `aria-disabled` (not the native `disabled` attribute) so the button stays
   * reachable via Tab; set `description` to say why. It keeps its rest colours at the disabled opacity.
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Adds an elevation shadow for a button floating over content. Only for `variant="primary"` and `"secondary"`.
   */
  readonly fab = input(false, { transform: booleanAttribute });

  /**
   * Native `type` attribute forwarded to the rendered `<button>` element.
   */
  readonly htmlType = input<IgntButtonHtmlType>('button');

  /**
   * Shows a spinner in place of the icon, sets `aria-busy` and blocks activation. It looks disabled meanwhile.
   */
  readonly loading = input(false, { transform: booleanAttribute });

  /**
   * Whether the toggle is on, exposed as `aria-pressed`. Set it only when the button is a toggle, to `true` or
   * `false`; leave it unset for plain actions. Only `variant="secondary"` and `"tertiary"` draw the selected look.
   */
  readonly selected = input<boolean | undefined>();

  /**
   * Colour intent of the button.
   * - `brand` — default action colour.
   * - `neutral` — low-contrast, sharp/dark alternative to `brand`.
   * - `danger` — destructive action (delete, remove).
   * - `ai` — an action AI performs or an entry to an AI surface. `primary` fills with the AI gradient; `secondary` and
   *   `tertiary` paint the icon with the AI Pulse, and `secondary` takes it as its edge too.
   */
  readonly sentiment = input<IgntIconButtonSentiment>('brand');

  /**
   * Physical size of the button. The visible box is the size; the smaller ones keep a 44px touch target around it.
   * - `large` — 48px, 16px icon.
   * - `medium` — 40px, 16px icon.
   * - `small` — 32px, 14px icon.
   * - `xsmall` — 24px, 14px icon. For the densest layouts only (table cells, chips).
   */
  readonly size = input<IgntIconButtonSize>('large');

  /**
   * Preferred side of the tooltip. When it does not fit there, it opens on the first side that fits.
   */
  readonly tooltipPlacement = input<IgntTooltipPlacement>('top');

  /**
   * Emphasis tier of the button.
   * - `primary` — filled, highest emphasis.
   * - `secondary` — outlined on the primary surface, medium emphasis.
   * - `tertiary` — icon only, lowest emphasis.
   */
  readonly variant = input<IgntButtonVariant>('primary');

  protected readonly button = viewChild<ElementRef<HTMLButtonElement>>('button');

  protected readonly badge = contentChild(IgntBadgeComponent);

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly #menuTrigger = inject(CdkMenuTrigger, { optional: true, self: true });

  readonly #menuOpen: Signal<boolean> = this.#menuTrigger
    ? toSignal(merge(this.#menuTrigger.opened.pipe(map(() => true)), this.#menuTrigger.closed.pipe(map(() => false))), {
        initialValue: false,
      })
    : signal(false).asReadonly();

  protected readonly ariaHaspopup: Signal<'menu' | null> = computed(() => (this.#menuTrigger ? 'menu' : null));

  protected readonly ariaControls: Signal<string | null> = computed(() =>
    this.#menuOpen() ? (this.#menuTrigger?.getMenu()?.id ?? null) : null,
  );

  protected readonly expanded: Signal<boolean | undefined> = computed(() => (this.#menuTrigger ? this.#menuOpen() : this.ariaExpanded()));

  protected readonly blocked: Signal<boolean> = computed(() => this.disabled() || this.loading());

  protected readonly tooltipOpenDelay = ICON_BUTTON_TOOLTIP_OPEN_DELAY;

  protected readonly accessibleName: Signal<string> = computed(() => {
    const badgeLabel = this.badge()?.ariaLabel()?.trim();
    return badgeLabel === undefined || badgeLabel === '' ? this.ariaLabel() : `${this.ariaLabel()}, ${badgeLabel}`;
  });

  protected readonly tooltipText: Signal<string> = computed(() => this.description() || this.ariaLabel());

  protected readonly tooltipType: Signal<IgntTooltipType> = computed(() => (this.description() ? 'description' : 'label'));

  protected readonly iconSize: Signal<IgntIconSize> = computed(() => ICON_SIZE_BY_ICON_BUTTON_SIZE[this.size()]);

  protected readonly iconGradient: Signal<IgntIconGradient | undefined> = computed(() =>
    this.sentiment() === 'ai' && this.variant() !== 'primary' ? 'ai-pulse' : undefined,
  );

  protected readonly classes: Signal<string> = computed(() =>
    [
      'ignt-icon-button',
      `ignt-icon-button--${this.size()}`,
      `ignt-icon-button--${this.variant()}`,
      `ignt-icon-button--${this.sentiment()}`,
      this.blocked() ? 'ignt-icon-button--disabled' : '',
      this.fab() ? 'ignt-icon-button--fab' : '',
      this.selected() ? 'ignt-icon-button--selected' : '',
    ]
      .filter(Boolean)
      .join(' '),
  );

  constructor() {
    if (this.#menuTrigger) {
      afterRenderEffect(() => {
        this.#menuOpen();
        this.#clearHostMenuAttributes();
      });
    }
  }

  /**
   * The host takes focus only to hand it to the native button, so `cdkFocusInitial` or a `focus()` call on the
   * element lands on the control. `tabindex="-1"` keeps the host itself out of the tab order.
   * Before the view exists there is no button to focus yet, so the call does nothing.
   */
  protected focusButton(): void {
    this.button()?.nativeElement.focus();
  }

  /**
   * Blocks activation while disabled or loading, since `aria-disabled` does not stop the native `<button>` from
   * dispatching click events.
   */
  protected onClick(event: MouseEvent): void {
    if (this.blocked()) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (!this.#menuTrigger) return;

    const { keyCode } = event;
    const isActivationKey = keyCode === ENTER || keyCode === SPACE;
    const isArrowKey = keyCode === DOWN_ARROW || keyCode === UP_ARROW;
    if (isActivationKey || (this.blocked() && isArrowKey)) {
      event.stopPropagation();
    }
  }

  #clearHostMenuAttributes(): void {
    for (const attribute of MENU_TRIGGER_HOST_ATTRIBUTES) {
      this.#host.nativeElement.removeAttribute(attribute);
    }
  }
}
