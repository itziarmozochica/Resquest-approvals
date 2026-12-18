import { CdkMenuTrigger } from '@angular/cdk/menu';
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
  model,
  Renderer2,
  signal,
  untracked,
  viewChild,
  type Signal,
} from '@angular/core';

import { IgntIconComponent } from '@ignite/icon';

import { IgntBadgeComponent } from '../../communication/badge/badge.component';
import { I18N_DIRECTION } from '../../core/tokens/i18n-direction.token';
import { IgntMediaQueriesService } from '../../media-queries/media-queries.service';
import { IgntMenuItemRadioComponent } from '../../menu/components/menu-item-radio/menu-item-radio.component';
import { IgntMenuRadioGroupComponent } from '../../menu/components/menu-radio-group/menu-radio-group.component';
import { IgntMenuTriggerForDirective } from '../../menu/directives/menu-trigger-for.directive';
import { IgntMenuComponent } from '../../menu/menu.component';
import { IgntSegmentComponent } from './components/segment/segment.component';
import { IgntSegmentedControlTranslationsDirective } from './directives/segmented-control-translations.directive';
import {
  IGNT_SEGMENTED_CONTROL_CONTEXT,
  layoutTransparentDisplays,
  type IgntSegmentedControlContext,
  type IgntSegmentedControlSize,
  type IgntSegmentValue,
  type SegmentMenuOption,
  type SegmentOverflowLayout,
} from './models/segmented-control.model';
import { isSameSegmentValues, overflowedSegmentIndexes, parsePixels } from './utils/segment-overflow.util';

interface IndicatorGeometry {
  end: number;
  start: number;
}

type MeasuredSegmentLayout = Omit<SegmentOverflowLayout, 'selectedIndex'>;

function isSameLayout(first: MeasuredSegmentLayout | null, second: MeasuredSegmentLayout | null): boolean {
  if (first === null || second === null) {
    return first === second;
  }

  return (
    first.availableWidth === second.availableWidth &&
    first.gap === second.gap &&
    first.moreWidth === second.moreWidth &&
    isSameSegmentValues(first.widths, second.widths)
  );
}

function isSameGeometry(first: IndicatorGeometry | null, second: IndicatorGeometry | null): boolean {
  return first?.start === second?.start && first?.end === second?.end;
}

/**
 * Lets users change how the same content is shown, such as the metric of a chart or a list versus a grid view, by picking one
 * of a few options side by side.
 *
 * ### When to use
 * - Changing the view of the same data in place, such as the metric or the granularity of a chart
 * - A mode of a single piece of content, such as a list or a grid view
 * - Two to five short options, where the user should see all of them at once
 *
 * ### When NOT to use
 * - Sections that each have their own content, or pages of their own → use [Tabs](?path=/docs/components-tabs--docs) instead
 * - Filters the user can combine or clear, such as the categories of a list → use [Pill Button](?path=/docs/components-pill-button--docs) instead
 * - A setting that is on or off → use [Switch](?path=/docs/components-switch--docs) instead
 * - More than five options, or long labels → use [Select](?path=/docs/components-select--docs) instead
 *
 * ### Behaviour
 * - Exactly one segment is selected at a time, and the choice takes effect right away.
 * - When the selection changes, the selected look glides to the new segment; it jumps straight there when the user asks for
 *   reduced motion.
 *
 * ### Accessibility
 * - The control is a radio group: Tab enters the group, the arrow keys move the selection, and disabled segments are skipped.
 *
 * ### Related
 * **Alternatives**
 * - [Tabs](?path=/docs/components-tabs--docs): sections that each have their own content
 * - [Pill Button](?path=/docs/components-pill-button--docs): filters that narrow a list, any number of them can be checked or none
 * - [Switch](?path=/docs/components-switch--docs): a single on or off setting
 *
 * ### Content slots
 * - `ignt-segment`: one option of the control. Give it a unique `value` and a `label`
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(keydown)': 'onKeydown($event)',
    '[attr.aria-label]': 'ariaLabel()',
    '[class.ignt-segmented-control--animated]': 'isAnimated()',
    '[class.ignt-segmented-control--small]': "size() === 'small'",
    class: 'ignt-segmented-control',
    role: 'radiogroup',
  },
  hostDirectives: [IgntSegmentedControlTranslationsDirective],
  imports: [
    IgntBadgeComponent,
    IgntIconComponent,
    IgntMenuComponent,
    IgntMenuItemRadioComponent,
    IgntMenuRadioGroupComponent,
    IgntMenuTriggerForDirective,
  ],
  providers: [
    {
      provide: IGNT_SEGMENTED_CONTROL_CONTEXT,
      useFactory: (): IgntSegmentedControlContext => inject(IgntSegmentedControlComponent),
    },
  ],
  selector: 'ignt-segmented-control',
  styleUrl: './segmented-control.component.scss',
  templateUrl: './segmented-control.component.html',
})
export class IgntSegmentedControlComponent implements IgntSegmentedControlContext {
  /**
   * Accessible name of the group, read by assistive technology. Name what the options change, such as "Metric".
   */
  readonly ariaLabel = input.required<string>();

  /**
   * Value of the selected segment. Two-way bindable (`[(value)]`). Without a match, no segment is selected.
   */
  readonly value = model<IgntSegmentValue | undefined>(undefined);

  /**
   * At every breakpoint, shows only the icon of each segment that has one, for a control whose icons are clear
   * enough on their own. The label stays the accessible name of the segment and its tooltip. Segments without an
   * icon keep their label.
   */
  readonly hideLabels = input(false, { transform: booleanAttribute });

  /**
   * Under the mobile breakpoint, shows only the icon of each segment that has one. The label stays the accessible
   * name of the segment and its text in the More menu. Segments without an icon keep their label.
   */
  readonly hideLabelsOnMobile = input(false, { transform: booleanAttribute });

  /**
   * Physical size of the control. `small` is as tall as a small Button, for toolbars and dense layouts; its segments
   * keep a touch target of the recommended height.
   */
  readonly size = input<IgntSegmentedControlSize>('large');

  readonly #destroyRef = inject(DestroyRef);
  readonly #direction = inject(I18N_DIRECTION);
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly #renderer = inject(Renderer2);
  protected readonly translations = inject(IgntSegmentedControlTranslationsDirective).translations;
  protected readonly queriedSegments = contentChildren(IgntSegmentComponent, { descendants: true });

  /** Segments whose inputs are set: while a segment is created, its required inputs cannot be read yet. */
  protected readonly segments = computed(() => this.queriedSegments().filter(segment => segment.isReady()));

  /** @internal Value of the selected segment, read by the segments. */
  readonly selectedValue: Signal<IgntSegmentValue | undefined> = this.value;

  readonly isCollapsible: Signal<boolean> = inject(IgntMediaQueriesService).isMobile;

  /** @internal Whether segments with an icon show only the icon, read by the segments. */
  readonly areLabelsHidden: Signal<boolean> = computed(() => this.hideLabels() || (this.isCollapsible() && this.hideLabelsOnMobile()));

  readonly #layout = signal<MeasuredSegmentLayout | null>(null, { equal: isSameLayout });
  readonly #pendingFocusValue = signal<IgntSegmentValue | undefined>(undefined);
  readonly #overflowedValues: Signal<readonly IgntSegmentValue[]> = computed<readonly IgntSegmentValue[]>(
    () => {
      const segments = this.segments();
      const layout = this.#layout();

      if (!this.isCollapsible() || layout?.widths.length !== segments.length) {
        return [];
      }
      const overflowedIndexes = overflowedSegmentIndexes({
        ...layout,
        selectedIndex: segments.findIndex(segment => segment.value() === this.value()),
      });

      return overflowedIndexes.map(index => segments[index].value());
    },
    { equal: isSameSegmentValues },
  );
  readonly overflowedValues: Signal<readonly IgntSegmentValue[]> = this.#overflowedValues;

  protected readonly isOverflowing: Signal<boolean> = computed(() => this.#overflowedValues().length > 0);
  protected readonly menuOptions: Signal<SegmentMenuOption[]> = computed(() =>
    this.segments()
      .filter(segment => this.#overflowedValues().includes(segment.value()))
      .map(segment => ({
        icon: segment.icon(),
        isDisabled: segment.disabled(),
        key: String(segment.value()),
        label: segment.label(),
        value: segment.value(),
      })),
  );
  protected readonly moreButton = viewChild<string, ElementRef<HTMLButtonElement>>('more', { read: ElementRef });
  protected readonly moreMenuTrigger = viewChild(CdkMenuTrigger);

  /** @internal Value of the segment in the Tab sequence: the selected one, else the first enabled one. */
  readonly tabbableValue: Signal<IgntSegmentValue | undefined> = computed(() => {
    const enabled = this.segments().filter(segment => !segment.disabled() && !this.#overflowedValues().includes(segment.value()));
    const selected = enabled.find(segment => segment.value() === this.value());

    return (selected ?? enabled.at(0))?.value();
  });

  readonly #geometry = signal<IndicatorGeometry | null>(null, { equal: isSameGeometry });
  readonly #isAnimated = signal(false);
  #animationFrame = 0;
  #isRelayingOut = false;

  protected readonly isAnimated = this.#isAnimated.asReadonly();
  protected readonly indicator = viewChild.required<string, ElementRef<HTMLElement>>('indicator', { read: ElementRef });

  /** @internal Whether the indicator paints the selected look, read by the segments. */
  readonly isIndicatorShown: Signal<boolean> = computed(() => this.#geometry() !== null);

  constructor() {
    const observer =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(() => {
            this.#onResize();
          });

    afterRenderEffect({
      earlyRead: () => {
        this.areLabelsHidden();
        this.segments().forEach(segment => {
          segment.label();
          segment.icon();
        });

        return this.isCollapsible() && this.moreButton() !== undefined ? untracked(() => this.#measureLayout()) : null;
      },
      write: layout => {
        this.#layout.set(layout());
      },
    });

    afterRenderEffect({
      write: () => {
        if (this.#overflowedValues().length === 0) {
          this.moreMenuTrigger()?.close();
        }
      },
    });

    afterRenderEffect({
      earlyRead: () => this.#measureIndicator(),
      write: geometry => {
        const measured = geometry();

        if (measured === undefined) {
          return;
        }
        this.#placeIndicator(measured, !this.#isRelayingOut);
        this.#isRelayingOut = false;
      },
    });

    afterRenderEffect({
      earlyRead: () => {
        const value = this.#pendingFocusValue();

        return value === undefined || this.#overflowedValues().includes(value) ? undefined : value;
      },
      write: focusValue => {
        const value = focusValue();

        if (value === undefined) {
          return;
        }
        this.#pendingFocusValue.set(undefined);
        this.segments()
          .find(segment => segment.value() === value)
          ?.focus();
      },
    });

    afterRenderEffect(() => {
      const segments = this.segments();
      const host = this.#host.nativeElement;
      const more = this.moreButton()?.nativeElement;

      if (observer === null) {
        return;
      }
      observer.disconnect();
      observer.observe(host);
      if (host.parentElement !== null) {
        observer.observe(host.parentElement);
      }
      if (more !== undefined) {
        observer.observe(more);
      }
      segments.forEach(segment => {
        observer.observe(segment.button());
      });
    });

    this.#destroyRef.onDestroy(() => {
      observer?.disconnect();
      cancelAnimationFrame(this.#animationFrame);
    });
  }

  /** @internal Selects the segment with this value, ignoring a disabled one. */
  select(value: IgntSegmentValue): void {
    const segment = this.segments().find(candidate => candidate.value() === value);

    if (segment === undefined || segment.disabled()) {
      return;
    }
    this.value.set(value);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const step = this.#stepOf(event);
    const segments = this.segments();
    const current = segments.findIndex(segment => segment.contains(event.target));

    if (step === 0 || current < 0) {
      return;
    }
    event.preventDefault();

    for (let offset = 1; offset < segments.length; offset += 1) {
      const next = segments[(((current + step * offset) % segments.length) + segments.length) % segments.length];

      if (!next.disabled() && !this.#overflowedValues().includes(next.value())) {
        this.select(next.value());
        next.focus();

        return;
      }
    }
  }

  protected onMenuSelect(value: IgntSegmentValue): void {
    this.select(value);
    this.#pendingFocusValue.set(value);
  }

  #containerWidth(): number {
    const host = this.#host.nativeElement;
    let container = host.parentElement;

    while (container !== null && layoutTransparentDisplays.includes(getComputedStyle(container).display)) {
      container = container.parentElement;
    }
    if (container === null) {
      return host.clientWidth;
    }
    const containerStyle = getComputedStyle(container);

    return container.clientWidth - parsePixels(containerStyle.paddingInlineStart) - parsePixels(containerStyle.paddingInlineEnd);
  }

  #measureIndicator(): IndicatorGeometry | null | undefined {
    const host = this.#host.nativeElement;
    const value = this.value();

    if (value !== undefined && this.#overflowedValues().includes(value)) {
      return undefined;
    }
    const button = this.segments()
      .find(segment => segment.value() === this.value())
      ?.button();
    let start = 0;
    let node: Element | null = button ?? null;

    while (node instanceof HTMLElement && node !== host) {
      start += node.offsetLeft;
      node = node.offsetParent;
    }
    if (button === undefined || node !== host) {
      return null;
    }
    const end = host.clientWidth - start - button.offsetWidth;

    return getComputedStyle(host).direction === 'rtl' ? { end: start, start: end } : { end, start };
  }

  #measureLayout(): MeasuredSegmentLayout | null {
    const more = this.moreButton()?.nativeElement;

    if (more === undefined) {
      return null;
    }
    const host = this.#host.nativeElement;
    const hostStyle = getComputedStyle(host);
    const hostChrome =
      host.offsetWidth - host.clientWidth + parsePixels(hostStyle.paddingInlineStart) + parsePixels(hostStyle.paddingInlineEnd);

    return {
      availableWidth: this.#containerWidth() - hostChrome,
      gap: parsePixels(hostStyle.columnGap),
      moreWidth: more.offsetWidth,
      widths: this.segments().map(segment => segment.naturalWidth()),
    };
  }

  #onResize(): void {
    const overflowedValues = untracked(this.#overflowedValues);

    this.#layout.set(untracked(() => (this.isCollapsible() ? this.#measureLayout() : null)));
    if (!isSameSegmentValues(overflowedValues, untracked(this.#overflowedValues))) {
      this.#isRelayingOut = true;

      return;
    }
    const geometry = this.#measureIndicator();

    if (geometry !== undefined && !isSameGeometry(geometry, untracked(this.#geometry))) {
      this.#placeIndicator(geometry, false);
    }
  }

  #placeIndicator(geometry: IndicatorGeometry | null, canGlide: boolean): void {
    this.#geometry.set(geometry);

    if (geometry === null) {
      cancelAnimationFrame(this.#animationFrame);
      this.#animationFrame = 0;
      this.#isAnimated.set(false);

      return;
    }
    const indicator = this.indicator().nativeElement;

    if (!canGlide) {
      this.#renderer.setStyle(indicator, 'transition', 'none');
    }
    this.#renderer.setStyle(indicator, 'inset-inline-start', `${geometry.start}px`);
    this.#renderer.setStyle(indicator, 'inset-inline-end', `${geometry.end}px`);
    if (!canGlide) {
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

  #stepOf(event: KeyboardEvent): -1 | 0 | 1 {
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return 0;
    }
    const isRtl = this.#direction() === 'rtl';

    switch (event.key) {
      case 'ArrowDown':
        return 1;
      case 'ArrowLeft':
        return isRtl ? 1 : -1;
      case 'ArrowRight':
        return isRtl ? -1 : 1;
      case 'ArrowUp':
        return -1;
      default:
        return 0;
    }
  }
}
