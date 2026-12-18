import { DOCUMENT, NgClass } from '@angular/common';
import {
  AfterContentInit,
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ContentChildren,
  DestroyRef,
  ElementRef,
  EventEmitter,
  inject,
  Injector,
  Input,
  NgZone,
  OnChanges,
  Output,
  QueryList,
  SimpleChanges,
  viewChild,
  viewChildren,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { IconProp } from '@fortawesome/fontawesome-svg-core';
import { IconsModule } from '@fz-original/app/shared/icons/icons.module';
import { IgntTabsVariant, IgntTabsVariantET } from '@ignite/legacy/enums/ignt-tabs.enum';

import { IgntTourAnchorDirective } from '../ignt-ui-tour/ignt-tour-anchor.directive';
import { IgntTabsContentComponent } from './ignt-tabs-content/ignt-tabs-content.component';
import { IgntTabsItemComponent } from './ignt-tabs-item/ignt-tabs-item.component';

/**
 * Groups related content into views the user moves between in any order, without leaving the page.
 *
 * When the tabs are wider than the header, the header scrolls horizontally (touch swipe, trackpad and
 * mouse wheel) and the selected tab is scrolled into view.
 *
 * ### When to use
 * - Several views of the same subject that the user alternates between freely
 * - Breaking a dense page into sections, so the user finishes the task in one place
 *
 * ### When NOT to use
 * - The user needs to compare information across the groups → tabs make them click back and
 *   forth; show the content side by side instead
 * - Ordered stages the user completes one after another → use [Progress Stepper](?path=/docs/components-progress-stepper--docs)
 * - Showing where a page sits in a hierarchy → use [Breadcrumb](?path=/docs/components-breadcrumb--docs)
 *
 * ### Related
 * - [Progress Stepper](?path=/docs/components-progress-stepper--docs) — linear flows taken one step at a time
 * - [Breadcrumb](?path=/docs/components-breadcrumb--docs) — hierarchical navigation
 *
 * @deprecated Use `IgntTabsComponent` from `@ignite/common` instead.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IgntTabsContentComponent, IconsModule, IgntTourAnchorDirective, NgClass],
  selector: 'ignt-tabs',
  standalone: true,
  styleUrl: './ignt-tabs.component.scss',
  templateUrl: './ignt-tabs.component.html',
})
export class IgntTabsComponent implements AfterContentInit, OnChanges {
  /** Pixels scrolled per wheel line, for mice that report `WheelEvent.DOM_DELTA_LINE` (Firefox). */
  static readonly wheelLineHeight = 16;
  readonly #cdr = inject(ChangeDetectorRef);
  readonly #destroyRef = inject(DestroyRef);
  readonly #document = inject(DOCUMENT);
  readonly #injector = inject(Injector);
  readonly #ngZone = inject(NgZone);
  @Input() hasExtraLine = true;
  protected readonly header = viewChild.required<ElementRef<HTMLElement>>('header');
  @Input() icon?: IconProp = undefined;
  #isRevealScheduled = false;
  @Input() keepAlive = false;
  @Input() selectedIndex = 0;
  @Output()
  readonly selectedIndexChange: EventEmitter<number> = new EventEmitter<number>();
  protected readonly tabLabels = viewChildren<ElementRef<HTMLElement>>('tabLabel');
  @ContentChildren(IgntTabsItemComponent)
  tabs!: QueryList<IgntTabsItemComponent>;
  @Input() tourAnchorId?: string;
  @Input() variant = IgntTabsVariant[IgntTabsVariant.default] as IgntTabsVariantET;

  constructor() {
    this.#scheduleRevealSelectedTab('instant');
    afterNextRender(() => this.#listenToHeaderWheel());
    // A label widens after the first render when its web font loads, the active one twice (regular, then bold)
    afterRenderEffect(onCleanup => {
      const view = this.#document.defaultView;
      const labels = this.tabLabels();
      if (typeof view?.ResizeObserver !== 'function' || labels.length === 0) {
        return;
      }
      const observer = new view.ResizeObserver(() => this.#revealSelectedTab('auto'));
      labels.forEach((label: ElementRef<HTMLElement>) => observer.observe(label.nativeElement));
      onCleanup(() => observer.disconnect());
    });
  }

  changeSelectedIndex(i: number): void {
    if (this.selectedIndex !== i) {
      this.selectedIndex = i;
      this.selectedIndexChange.emit(this.selectedIndex);
      this.#updateActiveTab();
      this.#scheduleRevealSelectedTab('auto');
    }
  }

  ngAfterContentInit(): void {
    // The header re-renders its labels only once #updateActiveTab marks the view, so a reveal scheduled here
    // would measure the previous labels; the observer created for the new labels reveals the selected tab instead
    this.tabs.changes.pipe(takeUntilDestroyed(this.#destroyRef)).subscribe(() => this.#updateActiveTab());
    this.#updateActiveTab();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['selectedIndex'] && !changes['selectedIndex'].firstChange) {
      this.#scheduleRevealSelectedTab('auto');
    }
  }

  onTabClick(tab: IgntTabsItemComponent, i: number): void {
    tab.tabClick.emit();
    if (tab.isSelectable) {
      this.changeSelectedIndex(i);
    }
  }

  /** How far the selected label sits outside the header: negative past the start, positive past the end. */
  #hiddenOffset(): number {
    const label = this.tabLabels()[this.selectedIndex]?.nativeElement;
    if (!label) {
      return 0;
    }
    const headerRect = this.header().nativeElement.getBoundingClientRect();
    const labelRect = label.getBoundingClientRect();
    const hiddenAtStart = headerRect.left - labelRect.left;
    const hiddenAtEnd = labelRect.right - headerRect.right;
    return hiddenAtStart > 0 ? -hiddenAtStart : Math.max(hiddenAtEnd, 0);
  }

  /**
   * The wheel handler only touches the DOM, so it listens outside Angular: a template listener would run
   * change detection on every wheel step over any header, including the ones whose tabs fit. It stays
   * non-passive so that it can keep the page from scrolling while the header still can.
   */
  #listenToHeaderWheel(): void {
    const header = this.header().nativeElement;
    const onWheel = (event: WheelEvent): void => this.#onHeaderWheel(event);
    this.#ngZone.runOutsideAngular(() => header.addEventListener('wheel', onWheel, { passive: false }));
    this.#destroyRef.onDestroy(() => header.removeEventListener('wheel', onWheel));
  }

  /**
   * A mouse wheel only reports vertical deltas, which the browser never applies to a horizontal
   * scroller: turn them into horizontal scroll while the header can still move that way, and leave
   * the page scroll alone once it reaches either end.
   */
  #onHeaderWheel(event: WheelEvent): void {
    // A modified wheel is the browser's zoom, and a trackpad pinch arrives as one with `ctrlKey`
    if (event.ctrlKey || event.metaKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) {
      return;
    }
    const header = this.header().nativeElement;
    const maxScrollLeft = header.scrollWidth - header.clientWidth;
    // A right-to-left header starts at scrollLeft 0 and scrolls into negative values, towards its last tab on the left
    const isRightToLeft = header.closest('[dir]:not([dir="auto"])')?.getAttribute('dir') === 'rtl';
    const scrolled = Math.abs(header.scrollLeft);
    // scrollLeft can stop a fraction short of maxScrollLeft on zoomed screens
    const canScroll = event.deltaY < 0 ? scrolled > 0 : Math.ceil(scrolled) < maxScrollLeft;
    if (maxScrollLeft > 0 && canScroll) {
      event.preventDefault();
      const left = this.#toWheelPixels(event, header);
      header.scrollBy({ behavior: 'instant', left: isRightToLeft ? -left : left });
    }
  }

  #revealSelectedTab(behavior: ScrollBehavior): void {
    this.#scrollHeaderBy(this.#hiddenOffset(), behavior);
  }

  /**
   * A click schedules a reveal here and once more through the host's write-back in ngOnChanges, so a
   * second request before the next render folds into the first. The layout reads go in the earlyRead
   * phase and the scroll in the write phase: with several headers on a page, one header's reads never
   * follow another's write.
   */
  #scheduleRevealSelectedTab(behavior: ScrollBehavior): void {
    if (this.#isRevealScheduled) {
      return;
    }
    this.#isRevealScheduled = true;
    afterNextRender(
      {
        earlyRead: () => {
          this.#isRevealScheduled = false;
          return this.#hiddenOffset();
        },
        write: (offset: number) => this.#scrollHeaderBy(offset, behavior),
      },
      { injector: this.#injector },
    );
  }

  #scrollHeaderBy(left: number, behavior: ScrollBehavior): void {
    if (left !== 0) {
      this.header().nativeElement.scrollBy({ behavior, left });
    }
  }

  #toWheelPixels(event: WheelEvent, header: HTMLElement): number {
    switch (event.deltaMode) {
      case WheelEvent.DOM_DELTA_LINE:
        return event.deltaY * IgntTabsComponent.wheelLineHeight;
      case WheelEvent.DOM_DELTA_PAGE:
        return event.deltaY * header.clientWidth;
      default:
        return event.deltaY;
    }
  }

  #updateActiveTab(): void {
    setTimeout(() => {
      this.tabs.forEach((tab: IgntTabsItemComponent, i: number) => (tab.isActive = tab.isSelectable && i === this.selectedIndex));
      this.#cdr.markForCheck();
    });
  }
}
