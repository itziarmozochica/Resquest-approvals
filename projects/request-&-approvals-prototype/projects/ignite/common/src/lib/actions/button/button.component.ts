import { booleanAttribute, ChangeDetectionStrategy, Component, computed, input, type Signal } from '@angular/core';

import { IgntIconComponent, type IgntIconGradient, type IgntIconSize } from '@ignite/icon';

import { IgntRippleDirective } from '../ripple/ripple.directive';
import type { IgntButtonHtmlType, IgntButtonIcon, IgntButtonSentiment, IgntButtonSize, IgntButtonVariant } from './models/button.model';

// Each size takes the icon of the Icon Button of the same size, so both sit side by side in one row.
const ICON_SIZE_BY_BUTTON_SIZE: Record<IgntButtonSize, IgntIconSize> = {
  large: 'base',
  medium: 'base',
  small: 'sm',
};

/**
 * Triggers a single user-initiated action: submit, confirm, navigate, or a short async operation.
 *
 * ### When to use
 * - The main call-to-action in a form, dialog, or page (submit, save, confirm, continue)
 * - A secondary or tertiary action supporting the primary one (cancel, back, skip)
 * - The click that deletes or cancels something for good (`sentiment="danger"`), such as the confirm button of a delete dialog: see [Danger](?path=/docs/components-button--docs#danger)
 * - A positive/success action (`sentiment="positive"`)
 * - An action that asks AI to do something or opens an AI surface (`sentiment="ai"`): AI colour goes only where AI speaks, acted or is acting
 * - A short async operation that needs visible feedback (`loading`)
 *
 * ### When NOT to use
 * - Navigating to another page/view with no other side effect → use [Link](?path=/docs/components-link--docs)
 * - Toggling a persistent on/off setting → use [Switch](?path=/docs/components-switch--docs)
 * - Choosing one option among several → use [Radio Group](?path=/docs/components-radio-group--docs) or [Pill Button](?path=/docs/components-pill-button--docs)
 * - Icon-only actions → use [Icon Button](?path=/docs/components-icon-button--docs)
 * - A non-interactive label or status → use [Tag](?path=/docs/components-tag--docs)
 *
 * ### Related
 * - [IconButton](?path=/docs/components-icon-button--docs) — icon-only actions, not covered by this component
 * - [Link](?path=/docs/components-link--docs) — text-only navigation with no button chrome
 * - [PillButton](?path=/docs/components-pill-button--docs) — selecting one option among several (e.g. filtering), not a single action
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.ignt-button--fill]': 'fill()' },
  imports: [IgntIconComponent, IgntRippleDirective],
  selector: 'ignt-button',
  standalone: true,
  styleUrl: './button.component.scss',
  templateUrl: './button.component.html',
})
export class IgntButtonComponent {
  /**
   * Text label displayed inside the button.
   */
  readonly label = input.required<string>();

  /**
   * Ids of the elements that describe the button, exposed as `aria-describedby` on the native button.
   */
  readonly ariaDescribedby = input<string | null | undefined>();

  /**
   * Whether the content this button shows or hides is expanded, exposed as `aria-expanded`.
   * Set it only when the button toggles a disclosure; leave it unset for plain actions.
   */
  readonly ariaExpanded = input<boolean | undefined>();

  /**
   * Accessible name override. Use when the visible label does not fully describe the action.
   */
  readonly ariaLabel = input<string | undefined>();

  /**
   * Whether the button is currently pressed, exposed as `aria-pressed`.
   * Set it only when the button is a toggle (e.g. one option of a segmented switch); leave it unset for plain actions.
   */
  readonly ariaPressed = input<boolean | undefined>();

  /**
   * Renders the button using the `-contrast` token set, for placement on dark or coloured backgrounds.
   */
  readonly contrast = input(false, { transform: booleanAttribute });

  /**
   * Whether the button is disabled. Uses `aria-disabled` (not the native `disabled`
   * attribute) so the button stays reachable via Tab; pair with a tooltip explaining why.
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Adds an elevation shadow for buttons floating over content (e.g. a sticky call-to-action).
   * Only meaningful combined with `variant="primary"`.
   */
  readonly fab = input(false, { transform: booleanAttribute });

  /**
   * Stretches the button to the full width of its parent, dropping the `inline-block` host box.
   * Use for stacked call-to-actions in narrow containers (mobile sheets, side panels, cards).
   */
  readonly fill = input(false, { transform: booleanAttribute });

  /**
   * Native `type` attribute forwarded to the rendered `<button>` element.
   */
  readonly htmlType = input<IgntButtonHtmlType>('button');

  /**
   * Icon rendered before the label.
   */
  readonly leadingIcon = input<IgntButtonIcon | undefined>();

  /**
   * Shows a loading spinner in place of the label/icons and blocks re-activation.
   */
  readonly loading = input(false, { transform: booleanAttribute });

  /**
   * Colour intent of the button.
   * - `brand` — default call-to-action colour.
   * - `danger` — destructive action.
   * - `positive` — positive confirmation or success action.
   * - `neutral` — low-contrast, sharp/dark alternative to `brand`.
   * - `ai` — an action AI performs or an entry to an AI surface. `primary` fills with the AI gradient; `secondary` and
   *   `tertiary` paint their icons with the AI Pulse, and `secondary` takes it as its edge too.
   */
  readonly sentiment = input<IgntButtonSentiment>('brand');

  /**
   * Physical size of the button, driving typography, spacing, and icon size.
   * - `large` — 48px.
   * - `medium` — 40px, the height of a `medium` Icon Button, for a row that mixes both.
   * - `small` — 32px.
   */
  readonly size = input<IgntButtonSize>('large');

  /**
   * Icon rendered after the label.
   */
  readonly trailingIcon = input<IgntButtonIcon | undefined>();

  /**
   * Emphasis tier of the button.
   * - `primary` — filled, highest emphasis.
   * - `secondary` — outlined on the primary surface, medium emphasis.
   * - `tertiary` — text-only, lowest emphasis.
   */
  readonly variant = input<IgntButtonVariant>('primary');

  /**
   * An `ai` button that is not `primary` (whose icons are white) paints its icons with the AI Pulse. The legacy
   * `contrast` set has no AI colours, so a `contrast` button keeps its icons in the text colour.
   */
  protected readonly iconGradient: Signal<IgntIconGradient | undefined> = computed(() =>
    this.sentiment() === 'ai' && this.variant() !== 'primary' && !this.contrast() ? 'ai-pulse' : undefined,
  );

  protected readonly blocked: Signal<boolean> = computed(() => this.disabled() || this.loading());

  protected readonly iconSize: Signal<IgntIconSize> = computed(() => ICON_SIZE_BY_BUTTON_SIZE[this.size()]);

  protected readonly showLeadingIcon: Signal<boolean> = computed(() => Boolean(this.leadingIcon()));

  protected readonly showTrailingIcon: Signal<boolean> = computed(() => Boolean(this.trailingIcon()));

  /**
   * Whether exactly one icon slot is filled, which requires the opposite side's
   * padding to grow by `gap + 2px` to keep the label optically centred (see `.scss`).
   */
  protected readonly onlyLeadingIcon: Signal<boolean> = computed(() => this.showLeadingIcon() && !this.showTrailingIcon());

  protected readonly onlyTrailingIcon: Signal<boolean> = computed(() => this.showTrailingIcon() && !this.showLeadingIcon());

  /**
   * Blocks activation while disabled or loading, since `aria-disabled` does not
   * prevent the native `<button>` from dispatching click events.
   */
  protected onClick(event: MouseEvent): void {
    if (this.blocked()) {
      event.preventDefault();
      event.stopPropagation();
    }
  }
}
