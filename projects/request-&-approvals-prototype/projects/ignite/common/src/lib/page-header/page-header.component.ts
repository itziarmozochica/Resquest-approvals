import { booleanAttribute, ChangeDetectionStrategy, Component, computed, inject, input, output, type Signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { IgntIconComponent } from '@ignite/icon';

import { IgntButtonComponent } from '../actions/button/button.component';
import type { IgntButtonIcon } from '../actions/button/models/button.model';
import { IgntLinkComponent } from '../actions/link/link.component';
import type { I18nDirection } from '../core/models/i18n-direction.model';
import { I18N_DIRECTION } from '../core/tokens/i18n-direction.token';
import type { IgntPageHeaderBackLink, IgntPageHeaderHeadingLevel } from './models/page-header.model';
import { IgntPageHeaderTranslationsDirective } from './page-header-translations.directive';

const BACK_ICON_BY_DIRECTION: Record<I18nDirection, IgntButtonIcon> = {
  ltr: { name: 'arrow-left', variant: 'regular' },
  rtl: { name: 'arrow-right', variant: 'regular' },
};

/**
 * Introduces a page: its title as a heading, with an optional section label above it, a description below it, a back
 * control, and slots for a breadcrumb, a status next to the title and the page actions.
 *
 * The title is a heading of level 1 unless `headingLevel` says otherwise. A page has one `h1`, so keep the default for the
 * header of the page itself and raise the level for a header that sits inside a section.
 *
 * Project each optional part with an attribute: `igntPageHeaderBreadcrumb` for the trail above the title,
 * `igntPageHeaderTitleTrailing` for the content that sits right after the title (usually a tag) and
 * `igntPageHeaderActions` for the buttons. On small screens the actions move below the title and wrap.
 *
 * ### When to use
 * - The top of a page or a full-width view: title, section label, description and the page-level actions
 * - A page that shows its position in a hierarchy, with a breadcrumb above the title
 * - A page that shows a status next to its title, such as published or pending
 * - A detail page that goes back to the list it came from
 *
 * ### When NOT to use
 * - The title of a modal or a side panel → [Dialog modal](?path=/docs/components-dialog-modal--docs) or [Dialog side panel](?path=/docs/components-dialog-sidepanel--docs) instead, which own their header
 *
 * ### Accessibility
 * The title is a `role="heading"` element whose `aria-level` is `headingLevel`, 1 by default. The back control is a
 * link when `backLink` is set and a button otherwise, both with the text "Back"; translate it with
 * `IGNT_PAGE_HEADER_TRANSLATIONS`. The icon of the back link is hidden from assistive technology.
 *
 * ### Related
 * **Composes**
 * - [Breadcrumb](?path=/docs/components-breadcrumb--docs): the usual content of the breadcrumb slot
 * - [Tag](?path=/docs/components-tag--docs): the usual content of the title trailing slot
 * - [Button](?path=/docs/components-button--docs): the usual content of the actions slot, and the back control when there is no `backLink`
 * - [Link](?path=/docs/components-link--docs): the back control when `backLink` is set
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.title]': 'null',
    class: 'ignt-page-header',
  },
  hostDirectives: [IgntPageHeaderTranslationsDirective],
  imports: [IgntButtonComponent, IgntIconComponent, IgntLinkComponent, RouterLink],
  selector: 'ignt-page-header',
  standalone: true,
  styleUrl: './page-header.component.scss',
  templateUrl: './page-header.component.html',
})
export class IgntPageHeaderComponent {
  readonly #direction = inject(I18N_DIRECTION);

  /**
   * Title of the page, rendered as the heading.
   */
  readonly title = input.required<string>();

  /**
   * Router link the back control navigates to. When set, the back control is a link; when unset, it is a button that
   * only emits `backClicked`. It has no effect unless `hasBack` is on.
   */
  readonly backLink = input<IgntPageHeaderBackLink | undefined>();

  /**
   * Secondary text below the title, such as what the page is for.
   */
  readonly description = input('');

  /**
   * Short section label shown above the title, such as the area of the app the page belongs to.
   */
  readonly eyebrow = input('');

  /**
   * Shows the back control above the title. Pair it with `backLink` to navigate to a route, or listen to `backClicked`
   * to run the navigation yourself, for example to go back in the browser history.
   */
  readonly hasBack = input(false, { transform: booleanAttribute });

  /**
   * Level of the title heading, from `1` to `6`, exposed to assistive technology as `aria-level` on a `role="heading"`
   * element. The look of the title does not change with the level.
   * - `1` — default, the heading of the page itself. Use it once per page.
   * - `2` to `6` — a header inside a section of a page that already has its `h1`.
   */
  readonly headingLevel = input<IgntPageHeaderHeadingLevel>(1);

  /**
   * Emitted when the back control is activated, whether it is the link or the button.
   */
  readonly backClicked = output<MouseEvent>();

  protected readonly backIcon: Signal<IgntButtonIcon> = computed(() => BACK_ICON_BY_DIRECTION[this.#direction()]);

  protected readonly translations = inject(IgntPageHeaderTranslationsDirective).translations;

  protected onBackClick(event: MouseEvent): void {
    this.backClicked.emit(event);
  }
}
