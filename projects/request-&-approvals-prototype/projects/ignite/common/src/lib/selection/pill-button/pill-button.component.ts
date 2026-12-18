import { NgTemplateOutlet } from '@angular/common';
import { booleanAttribute, ChangeDetectionStrategy, Component, computed, inject, input, output, type Signal } from '@angular/core';

import { IgntIconComponent, type IgntIconSize } from '@ignite/icon';

import type { IgntButtonIcon } from '../../actions/button/models/button.model';
import { IgntIconButtonComponent } from '../../actions/icon-button/icon-button.component';
import type { IgntIconButtonSize } from '../../actions/icon-button/models/icon-button.model';
import { IgntRippleDirective } from '../../actions/ripple/ripple.directive';
import { IGNT_TAG_CONTEXT, type IgntTagContext } from '../../communication/tag/models/context';
import { IgntTooltipDirective } from '../../communication/tooltip/tooltip.directive';
import {
  IGNT_PILL_BUTTON_CLOSE_BUTTON_SIZE,
  IGNT_PILL_BUTTON_ICON_SIZE,
  type IgntPillButtonIcon,
  type IgntPillButtonSize,
} from './models/pill-button.model';
import { IgntPillButtonTranslationsDirective } from './pill-button-translations.directive';

/**
 * Chip that represents a value, a choice or a filter. It toggles by default, can be static, and may include an
 * action to remove it.
 *
 * ### When to use
 * - A group of filter options that lets users apply, combine, and remove filters from a
 *   data set or content list, toggling each one's `checked` state.
 * - An option that also needs its own removable state via `showCloseButton`.
 * - An applied filter or a selected value shown for removal only: `interactive` false with `showCloseButton`, so
 *   the close button is the only pressable part.
 * - Dense rows, such as the values inside a select: `size` medium.
 * - Chips inside a table cell, a dense toolbar or a list row, where a 32px pill is still too tall: `size` small. A
 *   projected tag takes `size="small"` there.
 *
 * ### When NOT to use
 * - A single action → use [Button](?path=/docs/components-button--docs) instead.
 * - A filter that opens a menu or a listbox to pick its value → use
 *   [Pill Dropdown](?path=/docs/components-pill-dropdown--docs) instead.
 * - A status, category or metadata label → use [Tag](?path=/docs/components-tag--docs) instead.
 * - One value that is always set, such as the granularity of a chart or a view mode → use
 *   [Segmented Control](?path=/docs/components-segmented-control--docs) instead.
 * - Moving between sections that each have their own content, or one status at a time with its own count → use
 *   [Tabs](?path=/docs/components-tabs--docs) instead.
 * - The main control of a touch screen, such as a kiosk, at `size` small → use `size` large instead.
 *
 * ### Accessibility
 * An interactive pill is a native `button` with `aria-pressed`. A pill that is not `interactive` is plain text with no
 * role. The close button has only an icon and is named after the pill, "Remove" and its label by default; translate it
 * with `IGNT_PILL_BUTTON_TRANSLATIONS`.
 *
 * ### Related
 * **Alternatives**
 * - [Pill Dropdown](?path=/docs/components-pill-dropdown--docs): same look, opens a menu or a listbox
 *   instead of toggling.
 * - [Tag](?path=/docs/components-tag--docs): static status or metadata, never interactive.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [IgntPillButtonTranslationsDirective],
  imports: [IgntIconButtonComponent, IgntIconComponent, IgntRippleDirective, IgntTooltipDirective, NgTemplateOutlet],
  providers: [
    {
      provide: IGNT_TAG_CONTEXT,
      useFactory: (): IgntTagContext => {
        const pill = inject(IgntPillButtonComponent);
        return {
          sentiment: computed(() => (pill.disabled() ? 'disable' : 'sharp')),
        };
      },
    },
  ],
  selector: 'ignt-pill-button',
  standalone: true,
  styleUrl: './pill-button.component.scss',
  templateUrl: './pill-button.component.html',
})
export class IgntPillButtonComponent {
  protected readonly closeIcon: IgntButtonIcon = { name: 'times', variant: 'light' };

  /**
   * Text label displayed inside the pill button.
   */
  readonly label = input.required<string>();

  /**
   * Whether the pill button uses the checked visual state.
   */
  // An input and an output, not a model: the parent owns the state. A model would flip the pill on click even when the
  // parent keeps it, as single-choice groups do.
  readonly checked = input(false, { transform: booleanAttribute });

  /**
   * Whether the pill button is disabled and cannot be interacted with.
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Icon rendered before the label when provided.
   */
  readonly icon = input<IgntPillButtonIcon | undefined>();

  /**
   * Whether pressing the pill toggles it. `true` renders a toggle button that emits `checkedChange`. `false` renders a
   * static chip: `checked` is ignored, and with `showCloseButton` the close button is the only pressable part.
   */
  readonly interactive = input(true, { transform: booleanAttribute });

  /**
   * Shows the trailing close (×) icon.
   */
  readonly showCloseButton = input(false, { transform: booleanAttribute });

  /**
   * Physical size of the pill button, driving its height, text, icon and close button sizes: `large` (default, 44px),
   * `medium` (32px) or `small` (24px). `medium` keeps a 44px touch target; `small` meets the 24px minimum on its own,
   * and its close button keeps the 44px target of the icon button.
   */
  readonly size = input<IgntPillButtonSize>('large');

  /**
   * Value associated with this pill button.
   */
  readonly value = input<string | number>();

  /**
   * Emitted with the next checked value when the user activates the pill button.
   */
  readonly checkedChange = output<boolean>();

  /**
   * Emitted when the user activates the close (×) icon.
   */
  readonly closed = output();

  readonly #translations = inject(IgntPillButtonTranslationsDirective).translations;

  protected readonly isChecked: Signal<boolean> = computed(() => this.interactive() && this.checked());

  protected readonly iconSize: Signal<IgntIconSize> = computed(() => IGNT_PILL_BUTTON_ICON_SIZE[this.size()]);

  protected readonly closeButtonSize: Signal<IgntIconButtonSize> = computed(() => IGNT_PILL_BUTTON_CLOSE_BUTTON_SIZE[this.size()]);

  protected readonly closeAriaLabel: Signal<string> = computed(() => this.#translations().closeAriaLabel(this.label()));

  protected onClose(): void {
    if (this.disabled()) {
      return;
    }
    this.closed.emit();
  }

  protected onToggle(): void {
    if (this.disabled()) {
      return;
    }
    this.checkedChange.emit(!this.checked());
  }
}
