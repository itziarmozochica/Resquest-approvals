import { ChangeDetectionStrategy, Component, computed, HostAttributeToken, inject, input, type Signal } from '@angular/core';

import { IgntIconComponent, type IgntIconSize } from '@ignite/icon';

import { IgntLinkTranslationsDirective } from './link-translations.directive';
import type { IgntLinkIcon, IgntLinkSentiment, IgntLinkSize } from './models/link.model';

const iconSizeByLinkSize: Record<IgntLinkSize, IgntIconSize> = {
  inline: 'sm',
  medium: 'base',
  small: 'sm',
};

const newTabIcon: IgntLinkIcon = { name: 'arrow-up-right-from-square', variant: 'regular' };

/**
 * Navigates to another page, view or site. Applied to a native `<a>`, so `href`, `target`, `rel` and `routerLink` keep working.
 *
 * ### When to use
 * - Going to another page, view or external site (`<a igntLink href="...">`)
 * - A link inside a sentence (`size="inline"`), where it inherits the surrounding text size
 * - A link that opens in a new tab (`target="_blank"` on the anchor): it gets the new-tab icon and announcement
 *
 * ### When NOT to use
 * - An action with no navigation (open a dialog, save, toggle a panel) → [Button](?path=/docs/components-button--docs) with `variant="tertiary"` instead. An anchor cannot be disabled, so there is no `disabled` input.
 *
 * ### Accessibility
 * It stays a native `a`, so it keeps the role and the keyboard of a link. With `target="_blank"`, a text hidden from
 * sight follows the link text and says "(opens in a new tab)"; translate it with `IGNT_LINK_TRANSLATIONS`. The icon is
 * hidden from assistive technology.
 *
 * ### Related
 * **Alternatives**
 * - [Button](?path=/docs/components-button--docs): runs an action instead of navigating; `variant="tertiary"` is its text-only style
 *
 * **Composes**
 * - [Icon](?path=/docs/components-icon--docs): the optional trailing icon
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'ignt-link',
    '[class.ignt-link--brand]': 'sentiment() === "brand"',
    '[class.ignt-link--danger]': 'sentiment() === "danger"',
    '[class.ignt-link--inline]': 'size() === "inline"',
    '[class.ignt-link--medium]': 'size() === "medium"',
    '[class.ignt-link--neutral]': 'sentiment() === "neutral"',
    '[class.ignt-link--small]': 'size() === "small"',
  },
  hostDirectives: [IgntLinkTranslationsDirective],
  imports: [IgntIconComponent],
  selector: 'a[igntLink]',
  standalone: true,
  styleUrl: './link.component.scss',
  templateUrl: './link.component.html',
})
export class IgntLinkComponent {
  // A static attribute on the anchor: the component only needs to know the link opens a new tab, never to write it.
  readonly #target = inject(new HostAttributeToken('target'), { optional: true });

  /**
   * Colour intent of the link.
   * - `brand` — default link colour.
   * - `danger` — kept for the screens that still use it; avoid it in new code. A link only navigates and never deletes:
   *   the red goes on the danger Button that confirms on the page it opens.
   * - `neutral` — same colour as the surrounding text, for links in low-emphasis areas.
   */
  readonly sentiment = input<IgntLinkSentiment>('brand');

  /**
   * Size of the link text.
   * - `medium` — default, the body text style.
   * - `small` — the small body text style.
   * - `inline` — inherits the font size and line height of the surrounding text, for links inside a sentence.
   */
  readonly size = input<IgntLinkSize>('medium');

  /**
   * Icon rendered after the link text. Ignored when the anchor has `target="_blank"`, which shows the new-tab icon.
   */
  readonly trailingIcon = input<IgntLinkIcon | undefined>();

  protected readonly opensInNewTab = this.#target === '_blank';

  protected readonly icon: Signal<IgntLinkIcon | undefined> = computed(() => (this.opensInNewTab ? newTabIcon : this.trailingIcon()));

  protected readonly iconSize: Signal<IgntIconSize> = computed(() => iconSizeByLinkSize[this.size()]);

  protected readonly translations = inject(IgntLinkTranslationsDirective).translations;
}
