import { _IdGenerator } from '@angular/cdk/a11y';
import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  DestroyRef,
  ElementRef,
  inject,
  input,
  linkedSignal,
  model,
  Renderer2,
  signal,
  untracked,
  viewChild,
  type DoCheck,
  type Signal,
} from '@angular/core';

import type { I18nDirection } from '../core/models/i18n-direction.model';
import { I18N_DIRECTION } from '../core/tokens/i18n-direction.token';
import { IgntMediaQueriesService } from '../media-queries/media-queries.service';
import { IgntTabComponent } from './components/tab/tab.component';
import { IgntTabsMoreComponent } from './components/tabs-more/tabs-more.component';
import { IgntTabPanelDirective } from './directives/tab-panel.directive';
import { IGNT_TABS_CONTEXT, type IgntTabsContext } from './models/tabs-context';
import type { IgntTabPanelView, IgntTabsMeasurement, IgntTabsMoreItem } from './models/tabs.model';
import { IgntTabsTranslationsDirective } from './tabs-translations.directive';
import { igntIsSameTabsMeasurement, igntTabsHiddenIndexes } from './utils/tabs-overflow.util';

interface IgntTabsIndicatorGeometry {
  readonly left: number;
  readonly width: number;
}

function igntIsSameIndicatorGeometry(first: IgntTabsIndicatorGeometry | null, second: IgntTabsIndicatorGeometry | null): boolean {
  return first?.left === second?.left && first?.width === second?.width;
}

/**
 * Lets users move between sections of related content, such as the parts of a page or the statuses of a table, one at a time.
 *
 * ### When to use
 * - Sections of the same subject that each have their own content, and the user moves between them freely
 * - A status filter above a table that shows one status at a time, each tab with its own count
 * - Pages of one area that each have a route and share a header
 *
 * ### When NOT to use
 * - Showing the same data in another way, such as a chart or a table, or a list or a grid → [Segmented Control](?path=/docs/components-segmented-control--docs) instead
 * - Filters the user can combine or clear, such as categories → [Pill Button](?path=/docs/components-pill-button--docs) instead
 * - Ordered stages the user completes one after another → [Progress Stepper](?path=/docs/components-progress-stepper--docs) instead
 * - Showing where a page sits in a hierarchy → [Breadcrumb](?path=/docs/components-breadcrumb--docs) instead
 * - The user needs to compare the sections → show them side by side, tabs hide all but one
 *
 * ### Behaviour
 * - Tabs are picked by `value`, never by position. Tabs that are `button`s switch the panels declared with `igntTabPanel`;
 *   tabs that are `a` elements with `routerLink` become a navigation landmark whose active link follows the route. Do not
 *   mix both in one `ignt-tabs`.
 * - When the tabs do not fit, the component handles it on its own, for button and link tabs alike; no input turns it on
 *   or off. From 600px of window width the row scrolls horizontally. Under 600px the row keeps as many tabs as fit,
 *   always with the selected one, and puts the rest behind a last "More" tab that opens a menu. When the tabs fit,
 *   nothing changes. The width is the window's, not the container's. Translate "More" with `IGNT_TABS_TRANSLATIONS`.
 *
 * ### Accessibility
 * - The row follows the WAI-ARIA tabs pattern. The arrow keys move the focus and select the tab at once, Home and End jump to
 *   the first and last enabled tab, and the arrows follow the reading direction.
 * - Only the selected tab is in the tab order, so Tab leaves the list for the panel.
 *
 * ### Related
 * **Alternatives**
 * - [Segmented Control](?path=/docs/components-segmented-control--docs): changes the view of the same content in place
 * - [Pill Button](?path=/docs/components-pill-button--docs): filters the user combines or clears
 * - [Progress Stepper](?path=/docs/components-progress-stepper--docs): linear flows taken one step at a time
 * - [Breadcrumb](?path=/docs/components-breadcrumb--docs): hierarchical navigation
 *
 * **Composes**
 * - [Badge](?path=/docs/components-badge--docs): the counter of a tab
 * - [Icon](?path=/docs/components-icon--docs): the leading icon of a tab
 * - [Menu](?path=/docs/components-menu--docs): the "More" menu of the tabs that do not fit on mobile
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.ignt-tabs--animated]': 'isAnimated()',
    '[class.ignt-tabs--no-extra-line]': '!hasExtraLine()',
    class: 'ignt-tabs',
  },
  hostDirectives: [IgntTabsTranslationsDirective],
  imports: [IgntTabsMoreComponent, NgTemplateOutlet],
  providers: [{ provide: IGNT_TABS_CONTEXT, useExisting: IgntTabsComponent }],
  selector: 'ignt-tabs',
  standalone: true,
  styleUrl: './tabs.component.scss',
  templateUrl: './tabs.component.html',
})
export class IgntTabsComponent implements DoCheck, IgntTabsContext {
  static readonly arrowKeys: Readonly<Record<I18nDirection, { next: string; previous: string }>> = {
    ltr: { next: 'ArrowRight', previous: 'ArrowLeft' },
    rtl: { next: 'ArrowLeft', previous: 'ArrowRight' },
  };

  readonly #destroyRef = inject(DestroyRef);
  readonly #direction = inject(I18N_DIRECTION);
  readonly #document = inject(DOCUMENT);
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #idPrefix = inject(_IdGenerator).getId('ignt-tabs-');
  readonly #mediaQueries = inject(IgntMediaQueriesService);
  readonly #renderer = inject(Renderer2);

  /**
   * Accessible name of the tab list, or of the navigation when the tabs are links, such as "Inventory sections".
   */
  readonly ariaLabel = input.required<string>();

  /**
   * Value of the selected tab, two-way bound with `[(value)]`. While it is unset, or matches no tab, the first enabled tab is
   * shown, and after the first render the component writes that value to the model, so the bound state always names the tab
   * on screen: a parent that left it unset learns the default, and one that bound a value no tab has, or whose selected tab
   * was removed, is told which tab took over. Tabs that are not rendered yet (an empty list) write nothing. It does nothing
   * when the tabs are links, because the route decides.
   */
  readonly value = model<string | undefined>();

  /**
   * Runs the grey line under the tabs to the end of the bar. Off, the line ends at the last tab, for a row that has other
   * content after the tabs. On by default.
   */
  readonly hasExtraLine = input(true, { transform: booleanAttribute });

  /**
   * Shows the tabs as loading: every tab keeps its size, draws a skeleton in place of its icon, label and counter, and
   * cannot be clicked, focused or followed until it is off. The tab list is marked `aria-busy` meanwhile (the host is left to the consumer), and a screen reader
   * finds the tab list empty: every tab, the selected one included, leaves the accessibility tree. A tab that had the focus
   * gets it back once loading ends. The panels are not touched: the selected one stays on screen. Off by default.
   */
  readonly isLoading = input(false, { transform: booleanAttribute });

  /**
   * Keeps a panel in the DOM, hidden, once it has been shown, so its state (a scroll position, a half-filled form) survives a
   * switch to another tab. A panel that was never selected is still never created. Off by default: a panel is destroyed when
   * its tab is left.
   */
  readonly keepAlive = input(false, { transform: booleanAttribute });

  protected readonly ariaBusy: Signal<'true' | null> = computed(() => (this.isLoading() ? 'true' : null));

  protected readonly inert: Signal<'' | null> = computed(() => (this.isLoading() ? '' : null));

  protected readonly panels = contentChildren(IgntTabPanelDirective);

  protected readonly tabs = contentChildren(IgntTabComponent);

  protected readonly isNavigation: Signal<boolean> = computed(() => this.tabs().some(tab => tab.isLink));

  readonly #buttonTabs: Signal<readonly IgntTabComponent[]> = computed(() => this.tabs().filter(tab => !tab.isLink));

  readonly activeValue: Signal<string | undefined> = computed(() => {
    const value = this.value();
    const tabs = this.#buttonTabs();
    if (value !== undefined && tabs.some(tab => tab.value() === value)) {
      return value;
    }
    return tabs.find(tab => !tab.disabled())?.value();
  });

  readonly #activeTab: Signal<IgntTabComponent | undefined> = computed(() =>
    this.#buttonTabs().find(tab => tab.value() === this.activeValue()),
  );

  readonly #measurement = signal<IgntTabsMeasurement | undefined>(undefined, { equal: igntIsSameTabsMeasurement });

  readonly #hiddenTabs: Signal<readonly IgntTabComponent[]> = computed(() => {
    const measurement = this.#measurement();
    const tabs = this.tabs();
    if (!this.#mediaQueries.isMobile() || measurement?.tabs.length !== tabs.length) {
      return [];
    }
    const pinned = tabs.flatMap((tab, index) => (tab.isSelected() ? [index] : []));
    return igntTabsHiddenIndexes(measurement, pinned).map(index => tabs[index]);
  });

  readonly focusableValue: Signal<string | undefined> = computed(() => {
    const active = this.#activeTab();
    if (active && !active.disabled()) {
      return active.value();
    }
    const hiddenTabs = this.#hiddenTabs();
    return this.#buttonTabs()
      .find(tab => !tab.disabled() && !hiddenTabs.includes(tab))
      ?.value();
  });

  readonly #shownValues = linkedSignal<string | undefined, readonly string[]>({
    source: this.activeValue,
    computation: (active, previous) => {
      const shown = previous?.value ?? [];
      return active === undefined || shown.includes(active) ? shown : [...shown, active];
    },
  });

  protected readonly panelViews: Signal<readonly IgntTabPanelView[]> = computed(() => {
    const activeValue = this.activeValue();
    const shown = this.#shownValues();
    return this.panels().map(panel => {
      const value = panel.value();
      const isActive = activeValue === value;
      return {
        id: this.panelIdOf(value),
        isHidden: !isActive,
        isRendered: isActive || (this.keepAlive() && shown.includes(value)),
        labelledBy: this.tabIdOf(value),
        templateRef: panel.templateRef,
        value,
      };
    });
  });

  protected readonly translations = inject(IgntTabsTranslationsDirective).translations;

  protected readonly bar = viewChild.required<ElementRef<HTMLElement>>('bar');

  protected readonly more = viewChild(IgntTabsMoreComponent);

  protected readonly indicator = viewChild.required<ElementRef<HTMLElement>>('indicator');

  readonly #indicatorGeometry = signal<IgntTabsIndicatorGeometry | null>(null, { equal: igntIsSameIndicatorGeometry });

  readonly isIndicatorShown: Signal<boolean> = computed(() => !this.isLoading() && this.#indicatorGeometry() !== null);

  readonly #isAnimated = signal(false);

  protected readonly isAnimated = this.#isAnimated.asReadonly();

  #animationFrame = 0;

  protected readonly moreItems: Signal<readonly IgntTabsMoreItem[]> = computed(() =>
    this.#hiddenTabs().map((tab, index) => ({
      count: tab.count(),
      disabled: tab.disabled(),
      icon: tab.leadingIcon(),
      id: String(index),
      label: tab.label(),
    })),
  );

  protected readonly hasMore: Signal<boolean> = computed(() => this.moreItems().length > 0);

  readonly #focusRequest = signal<{ readonly tab: IgntTabComponent } | undefined>(undefined);

  #focusBeforeLoading: HTMLElement | null = null;

  #handledFocusRequest: object | undefined = undefined;

  #isLoadingChecked = false;

  #revealedValue: string | undefined = undefined;

  constructor() {
    const observer =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(() => {
            this.#measure();
          });
    afterRenderEffect(() => {
      const tabs = this.tabs();
      const bar = this.bar().nativeElement;
      const more = this.more()?.button().nativeElement;
      const isMobile = this.#mediaQueries.isMobile();
      if (observer === null) {
        return;
      }
      observer.disconnect();
      if (!isMobile) {
        return;
      }
      [bar, ...tabs.map(tab => tab.element), ...(more ? [more] : [])].forEach(element => {
        observer.observe(element);
      });
    });
    const indicatorObserver =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(() => {
            this.#placeIndicator(this.#measureIndicator(), false);
          });
    this.#destroyRef.onDestroy(() => {
      observer?.disconnect();
      indicatorObserver?.disconnect();
      cancelAnimationFrame(this.#animationFrame);
    });
    afterRenderEffect(() => {
      const elements = [this.bar().nativeElement, ...this.tabs().map(tab => tab.element)];
      if (indicatorObserver === null) {
        return;
      }
      indicatorObserver.disconnect();
      elements.forEach(element => {
        indicatorObserver.observe(element);
      });
    });
    afterRenderEffect({
      earlyRead: () => {
        this.tabs().forEach(tab => {
          tab.isSelected();
          tab.label();
          tab.count();
          tab.leadingIcon();
        });
        this.#hiddenTabs();
        return untracked(() => this.#measureIndicator());
      },
      write: geometry => {
        this.#placeIndicator(geometry(), true);
      },
    });
    afterRenderEffect(() => {
      const tab = this.#activeTab();
      const value = tab?.value();
      if (!tab || value === this.#revealedValue) {
        return;
      }
      this.#revealedValue = value;
      tab.reveal();
    });
    afterRenderEffect(() => {
      const request = this.#focusRequest();
      if (!request || request === this.#handledFocusRequest || !request.tab.isSelected() || this.isOverflowing(request.tab)) {
        return;
      }
      this.#handledFocusRequest = request;
      request.tab.focus();
    });
    afterRenderEffect(() => {
      if (!this.isLoading()) {
        this.#restoreFocusAfterLoading();
      }
    });
    afterRenderEffect(() => {
      const active = this.activeValue();
      if (active !== undefined && active !== this.value()) {
        this.value.set(active);
      }
    });
  }

  handleKeydown(event: KeyboardEvent, value: string | undefined): void {
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const hiddenTabs = this.#hiddenTabs();
    const enabledTabs = this.#buttonTabs().filter(tab => !tab.disabled() && !hiddenTabs.includes(tab));
    const current = enabledTabs.findIndex(tab => tab.value() === value);
    const target = this.#targetIndex(event.key, current, enabledTabs.length);
    const targetTab = target === undefined ? undefined : enabledTabs[target];
    if (!targetTab) {
      return;
    }
    event.preventDefault();
    targetTab.focus();
    const targetValue = targetTab.value();
    if (targetValue !== undefined) {
      this.select(targetValue);
    }
  }

  isOverflowing(tab: object): boolean {
    const hiddenTabs: readonly object[] = this.#hiddenTabs();
    return hiddenTabs.includes(tab);
  }

  /**
   * Remembers the focused tab when loading starts. It runs before the tabs are rendered `inert`, which is what drops the focus
   * to the body, so the focus is read while a tab still holds it.
   */
  ngDoCheck(): void {
    const isLoading = this.isLoading();
    if (isLoading && !this.#isLoadingChecked) {
      const focused = this.#document.activeElement;
      this.#focusBeforeLoading = focused instanceof HTMLElement && this.#host.contains(focused) ? focused : null;
    }
    this.#isLoadingChecked = isLoading;
  }

  panelIdOf(value: string | undefined): string | null {
    const index = this.panels().findIndex(panel => panel.value() === value);
    return value !== undefined && index >= 0 ? `${this.#idPrefix}-panel-${index}` : null;
  }

  select(value: string): void {
    if (value !== this.value()) {
      this.value.set(value);
    }
  }

  tabIdOf(value: string | undefined): string | null {
    const index = this.#buttonTabs().findIndex(tab => tab.value() === value);
    return value !== undefined && index >= 0 ? `${this.#idPrefix}-tab-${index}` : null;
  }

  /**
   * Selects a tab picked from More. The menu lives in an overlay that `inert` does not reach, so a pick made while the tabs
   * load is ignored here, before it leaves a focus request behind for a tab it never selected.
   */
  protected pick(id: string): void {
    const index = this.moreItems().findIndex(item => item.id === id);
    if (this.isLoading() || index < 0) {
      return;
    }
    const tab = this.#hiddenTabs()[index];
    tab.element.click();
    this.#focusRequest.set({ tab });
  }

  #measure(): void {
    this.#measurement.set({
      available: this.bar().nativeElement.getBoundingClientRect().width,
      more: this.more()?.button().nativeElement.getBoundingClientRect().width ?? 0,
      tabs: this.tabs().map(tab => tab.element.getBoundingClientRect().width),
    });
  }

  #measureIndicator(): IgntTabsIndicatorGeometry | null {
    const selected = this.tabs().find(tab => tab.isSelected() && !this.isOverflowing(tab));
    if (!selected) {
      return null;
    }
    return { left: selected.element.offsetLeft, width: selected.element.offsetWidth };
  }

  #placeIndicator(geometry: IgntTabsIndicatorGeometry | null, canGlide: boolean): void {
    const previous = untracked(this.#indicatorGeometry);
    this.#indicatorGeometry.set(geometry);
    if (geometry === null || igntIsSameIndicatorGeometry(previous, geometry)) {
      return;
    }
    const indicator = this.indicator().nativeElement;
    const shouldJump = !canGlide || previous === null;
    if (shouldJump) {
      this.#renderer.setStyle(indicator, 'transition', 'none');
    }
    this.#renderer.setStyle(indicator, 'left', `${geometry.left}px`);
    this.#renderer.setStyle(indicator, 'width', `${geometry.width}px`);
    if (shouldJump) {
      indicator.getBoundingClientRect();
      this.#renderer.removeStyle(indicator, 'transition');
    }
    if (!untracked(this.#isAnimated) && this.#animationFrame === 0) {
      this.#animationFrame = requestAnimationFrame(() => {
        this.#animationFrame = requestAnimationFrame(() => {
          this.#animationFrame = 0;
          this.#isAnimated.set(true);
        });
      });
    }
  }

  /**
   * `inert` drops the focus of a tab to the body while the tabs load. The tab that had it gets it back once loading ends,
   * unless the user has moved the focus somewhere else meanwhile.
   */
  #restoreFocusAfterLoading(): void {
    const focused = this.#document.activeElement;
    const target = this.#focusBeforeLoading;
    this.#focusBeforeLoading = null;
    if (target && this.#host.contains(target) && (focused === null || focused === this.#document.body)) {
      target.focus();
    }
  }

  #targetIndex(key: string, current: number, count: number): number | undefined {
    const keys = IgntTabsComponent.arrowKeys[this.#direction()];
    switch (key) {
      case keys.next:
        return (current + 1) % count;
      case keys.previous:
        return (current - 1 + count) % count;
      case 'Home':
        return 0;
      case 'End':
        return count - 1;
      default:
        return undefined;
    }
  }
}
