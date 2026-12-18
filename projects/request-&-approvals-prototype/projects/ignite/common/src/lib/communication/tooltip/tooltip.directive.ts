import { FocusMonitor, type FocusOrigin } from '@angular/cdk/a11y';
import { ConnectedPosition, FlexibleConnectedPositionStrategy, Overlay, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { DOCUMENT } from '@angular/common';
import {
  booleanAttribute,
  ComponentRef,
  Directive,
  ElementRef,
  inject,
  input,
  NgZone,
  numberAttribute,
  OnDestroy,
  Renderer2,
  TemplateRef,
  ViewContainerRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import type { Subscription } from 'rxjs';

import type { IgntTooltipPlacement, IgntTooltipTrigger, IgntTooltipType } from './models/tooltip.model';
import { IgntTooltipOverlayComponent } from './tooltip-overlay.component';

const POSITIONS: Record<IgntTooltipPlacement, ConnectedPosition> = {
  bottom: { originX: 'center', originY: 'bottom', overlayX: 'center', overlayY: 'top', offsetY: 4 },
  left: { originX: 'start', originY: 'center', overlayX: 'end', overlayY: 'center', offsetX: -4 },
  right: { originX: 'end', originY: 'center', overlayX: 'start', overlayY: 'center', offsetX: 4 },
  top: { originX: 'center', originY: 'top', overlayX: 'center', overlayY: 'bottom', offsetY: -4 },
};

const DEFAULT_FALLBACK_ORDER: readonly IgntTooltipPlacement[] = ['top', 'bottom', 'left', 'right'];
const TRUNCATED_FALLBACK_ORDER: readonly IgntTooltipPlacement[] = ['top', 'right', 'left', 'bottom'];
const TOOLTIP_GAP = 4;
const VIEWPORT_MARGIN = 8;

/**
 * Shows contextual information on hover, focus, or tap. Always uses a single neutral style — there is no sentiment or color variant.
 *
 * ### When to use
 * - Column headers or labels that need extra explanation
 * - Text cut off with an ellipsis: `tooltipWhenTruncated` shows it in full, and only while it is cut off
 * - Disabled buttons (explain why they are disabled)
 * - Info icons next to form fields
 *
 * ### When NOT to use
 * - Content critical to complete the action → use inline text instead
 * - Complex interactions or rich content → use [Modal](?path=/docs/components-dialog-modal--docs) or [SidePanel](?path=/docs/components-dialog-sidepanel--docs)
 * - Non-interactive elements → use `aria-label` directly
 *
 * ### Placement
 * Prefer `top`. When there is no room, CDK takes the first fallback the tooltip fits in whole: bottom, left, then right.
 * A `tooltipWhenTruncated` tooltip tries right, then left, and opens below only as a last resort, so the full text of a
 * cut-off label does not cover the field under it.
 *
 * ### Accessibility
 * The tooltip has `role="tooltip"`. While it is open, the host points at it with `aria-describedby`. Unless
 * `tooltipTrigger` is `manual`, it opens on hover and on keyboard focus, and closes on mouse leave, on blur and with
 * Escape. A `label` tooltip, which a tap never opens, opens on a long touch press instead and closes a moment after the
 * finger lifts, unless the trigger is a button, link, label or form control, or sits inside one.
 *
 * ### Related
 * - [Dialog](?path=/docs/components-dialog-modal--docs) — richer content requiring user action to close
 * - [SidePanel](?path=/docs/components-dialog-sidepanel--docs) — persistent panel for complex secondary content
 */
@Directive({
  exportAs: 'igntTooltip',
  host: {
    '(click)': '_onClickToggle($event)',
    '(keydown.escape)': '_onEscape()',
  },
  selector: '[igntTooltip]',
  standalone: true,
})
export class IgntTooltipDirective implements OnDestroy {
  /** Milliseconds a touch press is held before it opens a `label` tooltip, as long as a native long press. */
  static readonly longPressDelay = 500;
  /** Milliseconds a `label` tooltip opened by a long press stays open after the finger lifts, so it can be read. */
  static readonly longPressHideDelay = 1500;
  /**
   * Triggers a tap activates. Their release after a long press can still fire a click, which would focus, open or toggle
   * the control while its tooltip opens, so a long press inside one opens nothing.
   */
  static readonly tapActivatedSelector = 'a[href], button, input, label, select, summary, textarea, [role="button"]';

  /** Whether the tooltip is suppressed entirely. */
  readonly tooltipDisabled = input(false, { transform: booleanAttribute });
  /** Text content shown inside the tooltip. Ignored when `template` is set. */
  readonly tooltipLabel = input<string | null>(null);
  /** Maximum width of the tooltip body in pixels. */
  readonly tooltipMaxWidth = input<number>(256);
  /**
   * Milliseconds to wait before actually opening the tooltip. Default `0` opens immediately.
   * Useful to avoid flicker on fast-moving pointers. A pending delayed open is cancelled if
   * `close()` is called (e.g. the user leaves the trigger) or the directive is destroyed.
   */
  readonly tooltipOpenDelay = input(0, { transform: numberAttribute });
  /** Preferred placement relative to the trigger. CDK automatically uses a fallback if there is no room. */
  readonly tooltipPlacement = input<IgntTooltipPlacement>('top');
  /** Angular `TemplateRef` rendered inside the tooltip instead of plain text. Use when the content needs markup (lists, bold text, links). When set, `label` is ignored. */
  readonly tooltipTemplate = input<TemplateRef<unknown> | null>(null);
  /**
   * How the tooltip is triggered. Default `'hover'` keeps the auto open/close behavior on hover/focus.
   * Set to `'manual'` to fully control visibility via `open()` / `close()` / `toggle()`.
   */
  readonly tooltipTrigger = input<IgntTooltipTrigger>('hover');
  /**
   * What the text is to the trigger. Default `'description'` exposes it as the trigger's `aria-describedby`. Set
   * `'label'` when it repeats the trigger's accessible name (an icon-only button): it is not exposed twice, it opens for a
   * mouse hover, keyboard focus or a long touch press only, and a click on it reaches whatever it covers. A tap stays a
   * tap; on a trigger a tap does not activate, a press held for `longPressDelay` opens it, and it closes
   * `longPressHideDelay` after the finger lifts. Inside a button, link, label or form control a long press opens nothing.
   */
  readonly tooltipType = input<IgntTooltipType>('description');
  /**
   * Opens the tooltip only when the trigger's own text is cut off: its content is wider than its box (`scrollWidth`
   * greater than `clientWidth`) when the tooltip would open. Use it on a trigger that ends in an ellipsis, with the full
   * text as `tooltipLabel`. Measured on each open, so a trigger that grows wide enough stops showing it.
   */
  readonly tooltipWhenTruncated = input(false, { transform: booleanAttribute });

  readonly #document = inject(DOCUMENT);
  readonly #elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly #focusMonitor = inject(FocusMonitor);
  readonly #ngZone = inject(NgZone);
  readonly #overlay = inject(Overlay);
  readonly #renderer = inject(Renderer2);
  readonly #viewContainerRef = inject(ViewContainerRef);

  #openDelayTimer: ReturnType<typeof setTimeout> | null = null;
  #longPressTimer: ReturnType<typeof setTimeout> | null = null;
  #longPressHideTimer: ReturnType<typeof setTimeout> | null = null;
  #isLongPressed = false;
  // A press can open the tooltip before its `click` (a tap's `mouseenter`, a mouse's `focusin`), so a click goes by the state its press found.
  #isOpenAtPointerDown: boolean | null = null;
  #lastPointerType: string | null = null;
  #outsideClickSub: Subscription | null = null;
  #overlayRef: OverlayRef | null = null;
  #positionStrategy: FlexibleConnectedPositionStrategy | null = null;
  #positionSub: Subscription | null = null;
  #tooltipRef: ComponentRef<IgntTooltipOverlayComponent> | null = null;

  readonly #onFocusIn = (): void => {
    if (this.tooltipType() === 'description') this.#onHoverOpen();
  };

  /** A `label` tooltip skips a focus that a press or code caused, such as a dialog focusing its close button as it opens. */
  readonly #onFocusOrigin = (origin: FocusOrigin): void => {
    if (this.tooltipType() === 'label' && origin === 'keyboard') this.#onHoverOpen();
  };

  readonly #onHoverClose = (): void => {
    if (this.tooltipTrigger() !== 'manual') this.close();
  };

  readonly #onHoverOpen = (): void => {
    if (this.tooltipTrigger() === 'manual') return;
    this.#cancelLongPressHide();
    this.open();
  };

  /** Opens like a hover. A `label` tooltip skips the compatibility `mouseenter` a touch tap fires, so only a real mouse hover opens it. */
  readonly #onMouseEnter = (): void => {
    if (this.tooltipType() === 'label' && this.#lastPointerType === 'touch') return;
    this.#onHoverOpen();
  };

  readonly #onContextMenu = (event: Event): void => {
    const isTooltipShown = (this.#overlayRef?.hasAttached() ?? false) || this.#openDelayTimer !== null;
    if (this.#isLongPressed && isTooltipShown) event.preventDefault();
  };

  /** Remembers whether the press found the tooltip open, for the click that follows, and which pointer pressed, for a `label` tooltip. */
  readonly #onPointerDown = (event: PointerEvent): void => {
    this.#isOpenAtPointerDown = this.#overlayRef?.hasAttached() ?? false;
    this.#lastPointerType = event.pointerType;
    const isLongPressTrigger = this.tooltipTrigger() !== 'manual' && this.tooltipType() === 'label' && !this.#isTapActivated();
    if (event.pointerType === 'touch' && isLongPressTrigger) this.#startLongPress();
  };

  readonly #onPointerRelease = (event: PointerEvent): void => {
    if (event.pointerType === 'touch') this.#endLongPress();
  };

  readonly #listenersAbort = new AbortController();

  constructor() {
    const element = this.#elementRef.nativeElement;
    const options = { signal: this.#listenersAbort.signal };
    this.#ngZone.runOutsideAngular(() => {
      element.addEventListener('contextmenu', this.#onContextMenu, options);
      element.addEventListener('focusin', this.#onFocusIn, options);
      element.addEventListener('focusout', this.#onHoverClose, options);
      element.addEventListener('mouseenter', this.#onMouseEnter, options);
      element.addEventListener('mouseleave', this.#onHoverClose, options);
      element.addEventListener('pointercancel', this.#onPointerRelease, options);
      element.addEventListener('pointerdown', this.#onPointerDown, options);
      element.addEventListener('pointerleave', this.#onPointerRelease, options);
      element.addEventListener('pointerup', this.#onPointerRelease, options);
    });
    // Ends with the directive instead of relying on stopMonitoring() to complete a subject other consumers of the element share.
    this.#focusMonitor.monitor(element, true).pipe(takeUntilDestroyed()).subscribe(this.#onFocusOrigin);
  }

  /** Closes the tooltip if it is currently open, and cancels any pending delayed open. */
  close(): void {
    this.#cancelOpenDelay();
    this.#cancelLongPressHide();
    if (!this.#overlayRef?.hasAttached()) return;
    this.#positionSub?.unsubscribe();
    this.#positionSub = null;
    this.#outsideClickSub?.unsubscribe();
    this.#outsideClickSub = null;
    this.#overlayRef.detach();
    this.#tooltipRef = null;
    if (this.tooltipType() === 'description') this.#elementRef.nativeElement.removeAttribute('aria-describedby');
  }

  ngOnDestroy(): void {
    this.#listenersAbort.abort();
    this.#focusMonitor.stopMonitoring(this.#elementRef);
    this.#cancelOpenDelay();
    this.#cancelLongPress();
    this.close();
    this.#overlayRef?.dispose();
    this.#overlayRef = null;
  }

  /**
   * Opens the tooltip. No-op when `tooltipDisabled` is true, when neither `tooltipLabel` nor
   * `tooltipTemplate` resolve to content, when `tooltipWhenTruncated` is true and the trigger's text fits, or when the
   * tooltip is already open. When
   * `tooltipOpenDelay` is greater than zero the actual overlay attach is deferred and can be
   * cancelled by `close()` or directive destruction. A long press has already waited, so it opens without that delay.
   */
  open(): void {
    const hasLabel = this.tooltipLabel() !== null && this.tooltipLabel() !== '';
    const hasTemplate = this.tooltipTemplate() !== null;

    if (this.tooltipDisabled() || (!hasLabel && !hasTemplate)) return;
    if (this.#overlayRef?.hasAttached() || this.#openDelayTimer !== null) return;
    if (this.tooltipWhenTruncated() && !this.#isTruncated()) return;

    const delay = this.#isLongPressed ? 0 : this.tooltipOpenDelay();
    if (delay > 0) {
      this.#openDelayTimer = setTimeout(() => {
        this.#openDelayTimer = null;
        this.#attachOverlay();
      }, delay);
      return;
    }

    this.#attachOverlay();
  }

  /** Toggles the tooltip open/closed. */
  toggle(): void {
    if (this.#overlayRef?.hasAttached()) {
      this.close();
    } else {
      this.open();
    }
  }

  /**
   * Host listener bridge — only acts when the trigger mode opts into click. A tap's compatibility `mouseenter`, or a
   * mouse press's `focusin`, can open the tooltip before its `click`, so a pointer click opens it when its press found
   * it closed and closes it when its press found it open. A keyboard or programmatic click (`detail` 0) has no press of
   * its own and toggles from the current state, so a press that never ended in a click leaves nothing behind.
   */
  protected _onClickToggle(event: MouseEvent): void {
    const wasOpen = (event.detail > 0 ? this.#isOpenAtPointerDown : null) ?? this.#overlayRef?.hasAttached() ?? false;
    this.#isOpenAtPointerDown = null;
    if (this.tooltipTrigger() !== 'hover-focus-click') return;

    if (wasOpen) {
      this.close();
    } else {
      this.open();
    }
  }

  protected _onEscape(): void {
    this.#onHoverClose();
  }

  #attachOverlay(): void {
    this.#overlayRef ??= this.#createOverlayRef();

    const portal = new ComponentPortal(IgntTooltipOverlayComponent, this.#viewContainerRef);
    this.#tooltipRef = this.#overlayRef.attach(portal);
    if (this.tooltipType() === 'label') {
      this.#renderer.setStyle(this.#overlayRef.overlayElement, 'pointer-events', 'none');
    } else {
      this.#renderer.removeStyle(this.#overlayRef.overlayElement, 'pointer-events');
    }
    this.#tooltipRef.setInput('label', this.tooltipLabel());
    this.#tooltipRef.setInput('tooltipTemplate', this.tooltipTemplate());
    this.#tooltipRef.setInput('placement', this.tooltipPlacement());
    this.#tooltipRef.setInput('maxWidth', this.tooltipMaxWidth());
    if (this.tooltipType() === 'description') {
      this.#elementRef.nativeElement.setAttribute('aria-describedby', this.#tooltipRef.instance.tooltipId);
    }

    // Subscribe then re-apply so the arrow reflects the position CDK actually chose,
    // including any fallback (e.g. requested 'top' but no room → CDK uses 'bottom').
    if (this.#positionStrategy !== null) {
      this.#positionSub = this.#positionStrategy.positionChanges.subscribe(({ connectionPair }) => {
        this.#tooltipRef?.setInput('placement', this.#resolvePlacement(connectionPair));
      });
      this.#tooltipRef.changeDetectorRef.detectChanges();
      this.#place();
      const fonts = this.#document.fonts as FontFaceSet | undefined;
      if (fonts?.status === 'loading') {
        fonts.addEventListener(
          'loadingdone',
          () => {
            if (this.#overlayRef?.hasAttached()) this.#place();
          },
          { once: true, signal: this.#listenersAbort.signal },
        );
      }
    }

    if (this.tooltipTrigger() !== 'manual') {
      this.#outsideClickSub = this.#overlayRef.outsidePointerEvents().subscribe(event => {
        if (!this.#elementRef.nativeElement.contains(event.target as Node)) {
          this.close();
        }
      });
    }
  }

  #buildPositionStrategy(): FlexibleConnectedPositionStrategy {
    return this.#overlay
      .position()
      .flexibleConnectedTo(this.#elementRef)
      .withFlexibleDimensions(false)
      .withPositions(this.#placementOrder().map(key => POSITIONS[key]))
      .withPush(true)
      .withViewportMargin(VIEWPORT_MARGIN);
  }

  #cancelLongPress(): void {
    if (this.#longPressTimer === null) return;
    clearTimeout(this.#longPressTimer);
    this.#longPressTimer = null;
  }

  #cancelLongPressHide(): void {
    if (this.#longPressHideTimer === null) return;
    clearTimeout(this.#longPressHideTimer);
    this.#longPressHideTimer = null;
  }

  #cancelOpenDelay(): void {
    if (this.#openDelayTimer === null) return;
    clearTimeout(this.#openDelayTimer);
    this.#openDelayTimer = null;
  }

  #createOverlayRef(): OverlayRef {
    this.#positionStrategy = this.#buildPositionStrategy();
    return this.#overlay.create({
      positionStrategy: this.#positionStrategy,
      scrollStrategy: this.#overlay.scrollStrategies.reposition(),
    });
  }

  #endLongPress(): void {
    this.#cancelLongPress();
    if (!this.#isLongPressed) return;
    this.#isLongPressed = false;
    const isTooltipShown = (this.#overlayRef?.hasAttached() ?? false) || this.#openDelayTimer !== null;
    if (!isTooltipShown) return;
    this.#longPressHideTimer = setTimeout(() => {
      this.#longPressHideTimer = null;
      this.#onHoverClose();
    }, IgntTooltipDirective.longPressHideDelay);
  }

  #hasRoomBeside(placement: IgntTooltipPlacement): boolean {
    if (placement !== 'left' && placement !== 'right') return true;
    const tooltipWidth = this.#overlayRef?.overlayElement.getBoundingClientRect().width ?? 0;
    const trigger = this.#elementRef.nativeElement.getBoundingClientRect();
    if (placement === 'right') {
      return trigger.right + TOOLTIP_GAP + tooltipWidth <= this.#document.documentElement.clientWidth - VIEWPORT_MARGIN;
    }
    return trigger.left - TOOLTIP_GAP - tooltipWidth >= VIEWPORT_MARGIN;
  }

  #isTapActivated(): boolean {
    return this.#elementRef.nativeElement.closest(IgntTooltipDirective.tapActivatedSelector) !== null;
  }

  #isTruncated(): boolean {
    const element = this.#elementRef.nativeElement;
    return element.scrollWidth > element.clientWidth;
  }

  #place(): void {
    const placements = this.#placementOrder().filter(placement => this.#hasRoomBeside(placement));
    this.#positionStrategy?.withPositions(placements.map(key => POSITIONS[key])).apply();
  }

  #placementOrder(): IgntTooltipPlacement[] {
    const preferred = this.tooltipPlacement();
    const order = this.tooltipWhenTruncated() ? TRUNCATED_FALLBACK_ORDER : DEFAULT_FALLBACK_ORDER;
    return [preferred, ...order.filter(key => key !== preferred)];
  }

  #resolvePlacement(pair: ConnectedPosition): IgntTooltipPlacement {
    const match = (Object.entries(POSITIONS) as [IgntTooltipPlacement, ConnectedPosition][]).find(
      ([, candidate]) =>
        candidate.originX === pair.originX &&
        candidate.originY === pair.originY &&
        candidate.overlayX === pair.overlayX &&
        candidate.overlayY === pair.overlayY,
    );
    return match?.[0] ?? 'top';
  }

  #startLongPress(): void {
    this.#cancelLongPress();
    this.#longPressTimer = setTimeout(() => {
      this.#longPressTimer = null;
      this.#isLongPressed = true;
      this.#onHoverOpen();
    }, IgntTooltipDirective.longPressDelay);
  }
}
