import { ConnectedPosition, FlexibleConnectedPositionStrategy, Overlay, OverlayRef } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import { DOCUMENT } from '@angular/common';
import { AfterViewInit, Directive, ElementRef, inject, input, OnDestroy, signal, ViewContainerRef } from '@angular/core';

import { Subscription } from 'rxjs';

import type { IgntTooltipPlacement } from '../communication/tooltip/models/tooltip.model';
import type { I18nDirection } from '../core/models/i18n-direction.model';
import { I18N_DIRECTION } from '../core/tokens/i18n-direction.token';
import type { IgntPopoverComponent } from './popover.component';

const triggerGap = 4;

const positions: Record<IgntTooltipPlacement, ConnectedPosition> = {
  bottom: { originX: 'center', originY: 'bottom', overlayX: 'center', overlayY: 'top', offsetY: triggerGap },
  left: { originX: 'start', originY: 'center', overlayX: 'end', overlayY: 'center', offsetX: -triggerGap },
  right: { originX: 'end', originY: 'center', overlayX: 'start', overlayY: 'center', offsetX: triggerGap },
  top: { originX: 'center', originY: 'top', overlayX: 'center', overlayY: 'bottom', offsetY: -triggerGap },
};

const placements: readonly IgntTooltipPlacement[] = ['bottom', 'left', 'right', 'top'];

const minFlexibleSize = 1;

const viewportMargin = 8;

const focusableSelector = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

const triggerSelector = 'a[href], button, input, [role="button"], [tabindex]';

/**
 * Opens an `ignt-popover` when the element it is set on is clicked, and positions it next to that element.
 * Set it on a native `button`, or on an `ignt-button`: the directive then drives the `button` rendered inside it.
 *
 * It sets `aria-haspopup="dialog"`, `aria-expanded` and, while the panel is open, `aria-controls` on the trigger.
 * Focus moves into the panel when it holds an interactive element and returns to the trigger on close, except when
 * the user has already moved it to another element. Escape, a click outside and a second click on the trigger close it.
 * When the trigger is removed while the panel is open, the panel closes and `closed` still emits.
 * Use `exportAs` to read `isOpen()` or to call `open()`, `close()` and `toggle()` from the template.
 *
 * ### When to use
 * - Opening an `ignt-popover` from a button, an icon button or a help icon
 * - Opening or closing a popover from code, through a template reference
 *
 * ### When NOT to use
 * - A short hint on hover or focus → [Tooltip](?path=/docs/components-tooltip--docs) instead
 * - A list of actions → [Menu](?path=/docs/components-menu--docs) instead
 *
 * ### Related
 * **Alternatives**
 * - [Tooltip](?path=/docs/components-tooltip--docs): a hint shown on hover, with no interactive content
 * - [Menu](?path=/docs/components-menu--docs): a list of actions that closes when one is picked
 */
@Directive({
  exportAs: 'igntPopoverTriggerFor',
  host: {
    '(click)': 'toggle()',
  },
  selector: '[igntPopoverTriggerFor]',
  standalone: true,
})
export class IgntPopoverTriggerForDirective implements AfterViewInit, OnDestroy {
  /**
   * The popover this element opens. Pass the template reference of an `ignt-popover`, as in
   * `[igntPopoverTriggerFor]="filters"` with `<ignt-popover #filters>` elsewhere in the template.
   */
  readonly igntPopoverTriggerFor = input.required<IgntPopoverComponent>();

  readonly #document = inject(DOCUMENT);
  readonly #hostElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #i18nDirection = inject(I18N_DIRECTION);
  readonly #isOpen = signal(false);
  readonly #overlay = inject(Overlay);
  readonly #viewContainerRef = inject(ViewContainerRef);

  #overlayRef: OverlayRef | null = null;
  #subscriptions = new Subscription();

  /** Whether the popover is open. */
  readonly isOpen = this.#isOpen.asReadonly();

  /** Closes the popover. Does nothing when it is already closed. */
  close(): void {
    const overlayRef = this.#overlayRef;
    if (overlayRef === null) return;

    const shouldRestoreFocus = this.#isFocusLostOrInside(overlayRef.overlayElement);
    this.#subscriptions.unsubscribe();
    this.#subscriptions = new Subscription();
    overlayRef.dispose();
    this.#overlayRef = null;
    this.#isOpen.set(false);
    this.#syncAria();

    if (shouldRestoreFocus) {
      this.#getTrigger().focus();
    }

    this.igntPopoverTriggerFor().closed.emit();
  }

  ngAfterViewInit(): void {
    this.#syncAria();
  }

  ngOnDestroy(): void {
    this.#subscriptions.unsubscribe();
    if (this.#overlayRef === null) return;

    this.#overlayRef.dispose();
    this.#overlayRef = null;
    this.#isOpen.set(false);
    this.igntPopoverTriggerFor().emitClosedIfAlive();
  }

  /** Opens the popover. Does nothing when it is already open. */
  open(): void {
    if (this.#overlayRef !== null) return;

    const popover = this.igntPopoverTriggerFor();
    const direction = this.#i18nDirection();
    const positionStrategy = this.#buildPositionStrategy(popover.placement(), direction);
    const overlayRef = this.#overlay.create({
      direction,
      minHeight: minFlexibleSize,
      minWidth: minFlexibleSize,
      positionStrategy,
      scrollStrategy: this.#overlay.scrollStrategies.reposition(),
    });
    this.#overlayRef = overlayRef;

    popover.setResolvedPlacement(popover.placement());
    this.#subscriptions.add(
      positionStrategy.positionChanges.subscribe(({ connectionPair }) => {
        popover.setResolvedPlacement(this.#resolvePlacement(connectionPair, popover.placement()));
      }),
    );
    this.#subscriptions.add(
      overlayRef.keydownEvents().subscribe(event => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        this.close();
      }),
    );
    if (popover.closeOnOutsideClick()) {
      this.#subscriptions.add(
        overlayRef.outsidePointerEvents().subscribe(event => {
          if (event.target instanceof Node && this.#hostElement.contains(event.target)) return;
          this.close();
        }),
      );
    }

    overlayRef.attach(new TemplatePortal(popover.template(), this.#viewContainerRef));
    this.#isOpen.set(true);
    this.#syncAria();
    overlayRef.overlayElement.querySelector<HTMLElement>(focusableSelector)?.focus();

    popover.opened.emit();
  }

  /** Opens the popover when it is closed and closes it when it is open. */
  toggle(): void {
    if (this.#overlayRef === null) {
      this.open();
    } else {
      this.close();
    }
  }

  #buildPositionStrategy(placement: IgntTooltipPlacement, direction: I18nDirection): FlexibleConnectedPositionStrategy {
    const fallbacks = placements.filter(key => key !== placement);

    return this.#overlay
      .position()
      .flexibleConnectedTo(this.#hostElement)
      .withPositions([placement, ...fallbacks].map(key => this.#getPosition(key, direction)))
      .withFlexibleDimensions(true)
      .withGrowAfterOpen(true)
      .withPush(false)
      .withViewportMargin(viewportMargin);
  }

  #getPosition(placement: IgntTooltipPlacement, direction: I18nDirection): ConnectedPosition {
    const position = positions[placement];
    if (direction !== 'rtl' || position.offsetX === undefined) return position;

    return { ...position, offsetX: -position.offsetX };
  }

  #getTrigger(): HTMLElement {
    if (this.#hostElement.matches(triggerSelector)) return this.#hostElement;

    return this.#hostElement.querySelector<HTMLElement>(triggerSelector) ?? this.#hostElement;
  }

  #isFocusLostOrInside(overlayElement: HTMLElement): boolean {
    const active = this.#document.activeElement;

    return active === null || active === this.#document.body || overlayElement.contains(active);
  }

  #resolvePlacement(pair: ConnectedPosition, fallback: IgntTooltipPlacement): IgntTooltipPlacement {
    return (
      placements.find(key => {
        const candidate = positions[key];

        return (
          candidate.originX === pair.originX &&
          candidate.originY === pair.originY &&
          candidate.overlayX === pair.overlayX &&
          candidate.overlayY === pair.overlayY
        );
      }) ?? fallback
    );
  }

  #syncAria(): void {
    const trigger = this.#getTrigger();
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-expanded', String(this.#isOpen()));
    if (this.#isOpen()) {
      trigger.setAttribute('aria-controls', this.igntPopoverTriggerFor().panelId);
    } else {
      trigger.removeAttribute('aria-controls');
    }
  }
}
