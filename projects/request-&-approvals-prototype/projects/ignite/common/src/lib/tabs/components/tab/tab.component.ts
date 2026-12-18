import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  signal,
  type DoCheck,
  type Signal,
} from '@angular/core';
import { isActive, Router, RouterLink, type IsActiveMatchOptions, type UrlTree } from '@angular/router';

import { IgntIconComponent } from '@ignite/icon';

import { IgntBadgeComponent } from '../../../communication/badge/badge.component';
import { IgntSkeletonComponent } from '../../../communication/skeleton/skeleton.component';
import { IGNT_TABS_CONTEXT } from '../../models/tabs-context';
import type { IgntTabIcon } from '../../models/tabs.model';

/**
 * One tab of `ignt-tabs`: a label, with an optional icon and counter. Put it on a `button` to switch a panel, or on an
 * `a` with `routerLink` to move between routes. Write `type="button"` on the `button`, as the `button-has-type` lint rule asks.
 *
 * As a `button` it is a `role="tab"` of the tab list and selects its panel. As a link it is a plain link of a navigation
 * landmark, marked `aria-current="page"` while its route is active: a link is not a tab, so it gets no `role="tab"`.
 *
 * ### When to use
 * - A `button` with `value` for every view of the same subject the user switches between in place
 * - An `a` with `routerLink` for every view that has its own route
 *
 * ### When NOT to use
 * - Outside `ignt-tabs` → it needs the tab list around it
 * - A one-off action → use [Button](?path=/docs/components-button--docs) instead
 *
 * ### Related
 * **Composes**
 * - [Icon](?path=/docs/components-icon--docs): renders the optional `leadingIcon`
 * - [Badge](?path=/docs/components-badge--docs): renders the optional `count`
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(click)': 'onClick()',
    '(keydown)': 'onKeydown($event)',
    '[attr.aria-controls]': 'ariaControls()',
    '[attr.aria-current]': 'ariaCurrent()',
    '[attr.aria-disabled]': 'ariaDisabled()',
    '[attr.aria-selected]': 'ariaSelected()',
    '[attr.disabled]': 'nativeDisabled()',
    '[attr.id]': 'tabId()',
    '[attr.inert]': 'inert()',
    '[attr.role]': 'role()',
    '[attr.tabindex]': 'tabIndex()',
    '[attr.title]': 'null',
    '[class.ignt-tab--disabled]': 'disabled()',
    '[class.ignt-tab--indicated]': 'isIndicated()',
    '[class.ignt-tab--loading]': 'isLoading()',
    '[class.ignt-tab--overflow]': 'isOverflowing()',
    '[class.ignt-tab--selected]': 'isSelected()',
    class: 'ignt-tab',
  },
  imports: [IgntBadgeComponent, IgntIconComponent, IgntSkeletonComponent],
  selector: 'button[igntTab], a[igntTab]',
  standalone: true,
  styleUrl: './tab.component.scss',
  templateUrl: './tab.component.html',
})
export class IgntTabComponent implements DoCheck {
  static readonly exactMatch: IsActiveMatchOptions = {
    fragment: 'ignored',
    matrixParams: 'ignored',
    paths: 'exact',
    queryParams: 'ignored',
  };
  static readonly subsetMatch: IsActiveMatchOptions = {
    fragment: 'ignored',
    matrixParams: 'ignored',
    paths: 'subset',
    queryParams: 'ignored',
  };

  readonly #context = inject(IGNT_TABS_CONTEXT);
  readonly #destroyRef = inject(DestroyRef);
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #link = inject(RouterLink, { optional: true, self: true });
  readonly #router = inject(Router);

  /**
   * Text of the tab.
   */
  readonly label = input.required<string>();

  /**
   * Number shown in a badge after the label, such as the rows the tab filters. `0` is shown; leave it unset for no counter. The tab
   * name includes the number, so the counter is read once, with the label.
   */
  readonly count = input<number | undefined>();

  /**
   * Prevents the tab from being selected or followed, and dims it. The keyboard skips it. On a link it is inert too: it is
   * marked `aria-disabled`, leaves the tab order and does not navigate.
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Makes a link tab active only when the URL equals its route, like `exact` of `routerLinkActiveOptions`. By default the tab
   * stays active on child routes. Turn it on for the index tab of an area (`/event/1`), or it stays active next to its
   * sibling `/event/1/tickets`. A button tab ignores it.
   */
  readonly isExact = input(false, { transform: booleanAttribute });

  /**
   * Icon rendered before the label.
   */
  readonly leadingIcon = input<IgntTabIcon | undefined>();

  /**
   * Value that identifies the tab, matched against the `value` of `ignt-tabs` and the `igntTabPanel` of its panel. Required
   * on a `button`; a link ignores it, because its route decides whether it is active.
   */
  readonly value = input<string | undefined>();

  /**
   * Whether the tab is a link to a route (an `a` element) instead of a button that selects a panel.
   */
  readonly isLink: boolean = this.element.localName === 'a';

  readonly #linkUrl = signal<UrlTree | null>(null);

  #linkKey: string | null = null;

  readonly #isRouteActive: Signal<boolean> = computed(() => {
    const urlTree = this.#linkUrl();
    const options = this.isExact() ? IgntTabComponent.exactMatch : IgntTabComponent.subsetMatch;
    return urlTree ? isActive(urlTree, this.#router, options)() : false;
  });

  readonly isSelected: Signal<boolean> = computed(() =>
    this.isLink ? this.#isRouteActive() : this.value() !== undefined && this.#context.activeValue() === this.value(),
  );

  protected readonly isIndicated: Signal<boolean> = computed(() => this.isSelected() && this.#context.isIndicatorShown());

  protected readonly isOverflowing: Signal<boolean> = computed(() => this.#context.isOverflowing(this));

  /**
   * While the tabs load, the tab keeps its size, shows a skeleton over its hidden content, and `inert` keeps it from being
   * clicked, focused or followed.
   */
  protected readonly isLoading: Signal<boolean> = this.#context.isLoading;

  protected readonly inert: Signal<'' | null> = computed(() => (this.isLoading() ? '' : null));

  protected readonly ariaControls: Signal<string | null> = computed(() => (this.isLink ? null : this.#context.panelIdOf(this.value())));

  protected readonly ariaCurrent: Signal<string | null> = computed(() => (this.isLink && this.isSelected() ? 'page' : null));

  protected readonly ariaDisabled: Signal<string | null> = computed(() => (this.isLink && this.disabled() ? 'true' : null));

  protected readonly ariaSelected: Signal<string | null> = computed(() => (this.isLink ? null : String(this.isSelected())));

  protected readonly counterVariant: Signal<'strong' | 'weak'> = computed(() => (this.isSelected() ? 'strong' : 'weak'));

  protected readonly nativeDisabled: Signal<string | null> = computed(() => (!this.isLink && this.disabled() ? '' : null));

  protected readonly role: Signal<string | null> = computed(() => (this.isLink ? null : 'tab'));

  protected readonly tabId: Signal<string | null> = computed(() => (this.isLink ? null : this.#context.tabIdOf(this.value())));

  protected readonly tabIndex: Signal<number | null> = computed(() => {
    if (this.isLink) {
      return this.disabled() ? -1 : null;
    }
    return this.#context.focusableValue() === this.value() ? 0 : -1;
  });

  constructor() {
    if (this.isLink) {
      this.#blockDisabledClicks();
    }
  }

  /**
   * Moves the keyboard focus to the tab.
   */
  focus(): void {
    this.element.focus();
  }

  /**
   * `RouterLink` keeps its target in a plain field, so the tab reads it on every check of its template and republishes it
   * as a signal when it changes: the active state follows a `routerLink` that is bound to state.
   */
  ngDoCheck(): void {
    const urlTree = this.#link?.urlTree ?? null;
    const key = urlTree ? this.#router.serializeUrl(urlTree) : null;
    if (key !== this.#linkKey) {
      this.#linkKey = key;
      this.#linkUrl.set(urlTree);
    }
  }

  /**
   * Scrolls the tab list, and only the tab list, until the tab is fully inside it. The page does not move. It works on the
   * physical edges of the boxes, so it is the same in left-to-right and right-to-left.
   */
  reveal(): void {
    const list = this.element.parentElement;
    if (!list) {
      return;
    }
    const listRect = list.getBoundingClientRect();
    const rect = this.element.getBoundingClientRect();
    const offset = rect.left < listRect.left ? rect.left - listRect.left : Math.max(rect.right - listRect.right, 0);
    if (offset !== 0) {
      list.scrollBy({ left: offset });
    }
  }

  protected onClick(): void {
    const value = this.value();
    if (!this.isLink && !this.disabled() && !this.isLoading() && value !== undefined) {
      this.#context.select(value);
    }
  }

  protected onKeydown(event: Event): void {
    if (!this.isLink && !this.isLoading() && event instanceof KeyboardEvent) {
      this.#context.handleKeydown(event, this.value());
    }
  }

  /**
   * A disabled link, or one of tabs that are loading, must not navigate. `RouterLink` navigates from its own click listener,
   * so this one listens in the capture phase, which runs first on the element itself, and stops the event before it gets there.
   */
  #blockDisabledClicks(): void {
    const block = (event: Event): void => {
      if (this.disabled() || this.isLoading()) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    this.element.addEventListener('click', block, { capture: true });
    this.#destroyRef.onDestroy(() => {
      this.element.removeEventListener('click', block, { capture: true });
    });
  }
}
