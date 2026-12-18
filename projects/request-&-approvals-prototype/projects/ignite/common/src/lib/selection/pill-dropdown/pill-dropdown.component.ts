import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
  type Signal,
  type TemplateRef,
} from '@angular/core';

import { IgntIconComponent, type IgntIconSize } from '@ignite/icon';

import { IgntRippleDirective } from '../../actions/ripple/ripple.directive';
import { IGNT_TAG_CONTEXT, type IgntTagContext } from '../../communication/tag/models/context';
import { IgntTooltipDirective } from '../../communication/tooltip/tooltip.directive';
import { IgntMenuTriggerForDirective } from '../../menu/directives/menu-trigger-for.directive';
import { IGNT_PILL_BUTTON_ICON_SIZE, type IgntPillButtonIcon, type IgntPillButtonSize } from '../pill-button/models/pill-button.model';
import type { IgntPillDropdownPopupType } from './models/pill-dropdown.model';

/**
 * Filter chip that opens a menu or a listbox to pick its value, with the look of the pill button and a trailing angle
 * that turns up while the panel is open.
 *
 * ### When to use
 * - A filter whose value is picked from a menu: pass the menu as `menu` and the pill opens it from its own button,
 *   follows its open state and gets the focus back when it closes.
 * - A filter whose panel the parent draws, such as a listbox: set `popupType` and `expanded`, and open the panel on
 *   `triggered`.
 * - A filter with a value applied: `checked` paints it selected while the panel is closed.
 * - A dense filter bar: `size` medium. A filter inside a table toolbar or a list row: `size` small.
 * - A label that does not fit is cut off with an ellipsis and shown in full in a tooltip while the panel is closed.
 *
 * ### When NOT to use
 * - A filter option that is switched on and off → use
 *   [Pill Button](?path=/docs/components-pill-button--docs) instead.
 * - A single action → use [Button](?path=/docs/components-button--docs) instead.
 * - The main control of a touch screen, such as a kiosk, at `size` small → use `size` large instead.
 *
 * ### Accessibility
 * The pill is a native `button`. Without a `menu` it sets `aria-haspopup` from `popupType` and `aria-expanded` from
 * `expanded`, so the parent that draws the panel has to keep `expanded` in step with it. With a `menu`, the menu
 * trigger sets both.
 *
 * ### Related
 * **Alternatives**
 * - [Pill Button](?path=/docs/components-pill-button--docs): same look, toggles or stays static instead of
 *   opening a panel.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IgntIconComponent, IgntMenuTriggerForDirective, IgntRippleDirective, IgntTooltipDirective, NgTemplateOutlet],
  providers: [
    {
      provide: IGNT_TAG_CONTEXT,
      useFactory: (): IgntTagContext => {
        const pill = inject(IgntPillDropdownComponent);
        return {
          sentiment: computed(() => (pill.disabled() ? 'disable' : 'sharp')),
        };
      },
    },
  ],
  selector: 'ignt-pill-dropdown',
  standalone: true,
  styleUrl: './pill-dropdown.component.scss',
  templateUrl: './pill-dropdown.component.html',
})
export class IgntPillDropdownComponent {
  /**
   * Text label displayed inside the pill dropdown.
   */
  readonly label = input.required<string>();

  /**
   * Whether the pill dropdown uses the checked visual state, for a filter with a value applied. Opening the panel does
   * not change it.
   */
  readonly checked = input(false, { transform: booleanAttribute });

  /**
   * Whether the pill dropdown is disabled and cannot be interacted with.
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Whether the panel the parent draws is shown, when there is no `menu`: sets `aria-expanded` and turns the angle up.
   * With a `menu`, the pill follows the menu itself.
   */
  readonly expanded = input(false, { transform: booleanAttribute });

  /**
   * Icon rendered before the label when provided.
   */
  readonly icon = input<IgntPillButtonIcon | undefined>();

  /**
   * Menu the pill dropdown opens from its own button: an `ng-template` holding an `ignt-menu`. The pill follows its
   * open state and gets the focus back when it closes.
   */
  readonly menu = input<TemplateRef<unknown> | undefined>();

  /**
   * Kind of panel the pill dropdown opens when there is no `menu`, exposed as `aria-haspopup`: `menu` (default) or
   * `listbox`.
   */
  readonly popupType = input<IgntPillDropdownPopupType>('menu');

  /**
   * Physical size of the pill dropdown, driving its height, text and icon sizes: `large` (default, 44px), `medium`
   * (32px) or `small` (24px). `medium` keeps a 44px touch target; `small` meets the 24px minimum on its own.
   */
  readonly size = input<IgntPillButtonSize>('large');

  /**
   * Emitted when the user activates a pill dropdown with no `menu`, for the parent to open or close its panel.
   */
  readonly triggered = output();

  readonly #menuOpen = signal(false);

  protected readonly isExpanded: Signal<boolean> = computed(() => (this.menu() === undefined ? this.expanded() : this.#menuOpen()));

  protected readonly labelTooltip = viewChild(IgntTooltipDirective);

  protected readonly iconSize: Signal<IgntIconSize> = computed(() => IGNT_PILL_BUTTON_ICON_SIZE[this.size()]);

  protected onMenuClosed(): void {
    this.#menuOpen.set(false);
  }

  protected onMenuOpened(): void {
    this.labelTooltip()?.close();
    this.#menuOpen.set(true);
  }

  protected onTrigger(): void {
    if (this.disabled()) {
      return;
    }
    this.labelTooltip()?.close();
    this.triggered.emit();
  }
}
