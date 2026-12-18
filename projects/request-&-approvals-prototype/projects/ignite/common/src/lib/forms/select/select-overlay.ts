import { Overlay, type ConnectedPosition, type FlexibleConnectedPositionStrategy, type OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal, TemplatePortal } from '@angular/cdk/portal';
import { ElementRef, inject, ViewContainerRef, type Binding, type ComponentRef, type TemplateRef, type Type } from '@angular/core';

import { fromEvent, merge, Subscription } from 'rxjs';

import { I18N_DIRECTION } from '../../core/tokens/i18n-direction.token';
import { IgntFormFieldComponent } from '../form-field/form-field.component';
import type { IgntSelectOverlayHandlers } from './models/select-overlay.model';

const panelGap = 4;

/**
 * The overlay `ignt-select` and `igntInputSearch` open their panel in: anchored under the form field's box, as wide as
 * the box, above it when there is no room below, mirrored right to left and following the box on scroll and resize.
 * While an on-screen keyboard covers part of the page, it opens on the side of the box with more visible room and never
 * grows past it. It lives in the CDK overlay container, so a dialog or a scrolling parent never clips it.
 *
 * Create it in a field initializer of the select or the directive: it injects its element and view container.
 */
export class IgntSelectOverlay {
  static readonly gap = panelGap;
  static readonly maxHeightKnob = '--ignt-select-panel-max-height';
  static readonly positions: readonly ConnectedPosition[] = [
    { offsetY: panelGap, originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top' },
    { offsetY: -panelGap, originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom' },
  ];

  readonly #element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #handlers: IgntSelectOverlayHandlers;
  readonly #i18nDirection = inject(I18N_DIRECTION);
  readonly #overlay = inject(Overlay);
  readonly #viewContainerRef = inject(ViewContainerRef);
  #overlayRef: OverlayRef | null = null;
  #resizeObserver: ResizeObserver | null = null;
  #subscriptions = new Subscription();

  constructor(handlers: IgntSelectOverlayHandlers) {
    this.#handlers = handlers;
  }

  /**
   * Opens the overlay with `template` rendered in the select's view container. Does nothing while it is open.
   */
  attach(template: TemplateRef<unknown>): void {
    this.#open((overlayRef: OverlayRef) => overlayRef.attach(new TemplatePortal(template, this.#viewContainerRef)));
  }

  /**
   * Opens the overlay with a `component` created in the view container, its inputs and outputs wired by `bindings`.
   * Returns the component, or `null` when the overlay was already open.
   */
  attachComponent<C>(component: Type<C>, bindings: readonly Binding[]): ComponentRef<C> | null {
    return this.#open((overlayRef: OverlayRef) =>
      overlayRef.attach(new ComponentPortal(component, this.#viewContainerRef, null, null, [...bindings])),
    );
  }

  /**
   * Whether `target` is inside the open overlay.
   */
  contains(target: EventTarget | null): boolean {
    return target instanceof Node && this.#overlayRef !== null && this.#overlayRef.overlayElement.contains(target);
  }

  /**
   * Closes the overlay. Returns whether it was open.
   */
  detach(): boolean {
    if (this.#overlayRef === null) {
      return false;
    }
    const overlayRef: OverlayRef = this.#overlayRef;
    // Cleared before disposing, so a detach the removal itself triggers finds the overlay already closed.
    this.#overlayRef = null;
    this.#subscriptions.unsubscribe();
    this.#subscriptions = new Subscription();
    this.#resizeObserver?.disconnect();
    this.#resizeObserver = null;
    overlayRef.dispose();
    return true;
  }

  /**
   * Whether the overlay is open.
   */
  isAttached(): boolean {
    return this.#overlayRef !== null;
  }

  #followVisibleArea(anchor: HTMLElement, overlayRef: OverlayRef, positionStrategy: FlexibleConnectedPositionStrategy): void {
    const visualViewport: VisualViewport | null = typeof window === 'undefined' ? null : (window.visualViewport ?? null);
    if (visualViewport === null) {
      return;
    }
    const fit = (): void => {
      fitToVisibleArea(anchor, overlayRef, positionStrategy, visualViewport);
    };
    fit();
    this.#subscriptions.add(
      merge(
        fromEvent(visualViewport, 'resize'),
        fromEvent(visualViewport, 'scroll'),
        fromEvent(window, 'scroll', { passive: true }),
      ).subscribe(fit),
    );
  }

  #followWidth(anchor: HTMLElement, overlayRef: OverlayRef): void {
    if (typeof ResizeObserver === 'undefined') {
      return;
    }
    this.#resizeObserver = new ResizeObserver(() => {
      overlayRef.updateSize({ width: anchor.getBoundingClientRect().width });
      overlayRef.updatePosition();
    });
    this.#resizeObserver.observe(anchor);
  }

  #open<R>(attachContent: (overlayRef: OverlayRef) => R): R | null {
    if (this.#overlayRef !== null) {
      return null;
    }
    const anchor: HTMLElement = this.#element.closest<HTMLElement>(IgntFormFieldComponent.boxSelector) ?? this.#element;
    const positionStrategy: FlexibleConnectedPositionStrategy = this.#overlay
      .position()
      .flexibleConnectedTo(anchor)
      .withPositions([...IgntSelectOverlay.positions])
      .withPush(false);
    const overlayRef: OverlayRef = this.#overlay.create({
      direction: this.#i18nDirection(),
      positionStrategy,
      scrollStrategy: this.#overlay.scrollStrategies.reposition(),
      width: anchor.getBoundingClientRect().width,
    });
    this.#overlayRef = overlayRef;
    const content: R = attachContent(overlayRef);
    this.#followWidth(anchor, overlayRef);
    this.#followVisibleArea(anchor, overlayRef, positionStrategy);
    this.#subscriptions.add(overlayRef.keydownEvents().subscribe(this.#handlers.keydown));
    this.#subscriptions.add(
      overlayRef.outsidePointerEvents().subscribe((event: MouseEvent) => {
        if (!(event.target instanceof Node && anchor.contains(event.target))) {
          this.#handlers.outsidePointer();
        }
      }),
    );
    return content;
  }
}

function fitToVisibleArea(
  anchor: HTMLElement,
  overlayRef: OverlayRef,
  positionStrategy: FlexibleConnectedPositionStrategy,
  visualViewport: VisualViewport,
): void {
  const [below, above]: readonly ConnectedPosition[] = IgntSelectOverlay.positions;
  if (visualViewport.height >= window.innerHeight) {
    positionStrategy.withPositions([below, above]);
    overlayRef.overlayElement.style.removeProperty(IgntSelectOverlay.maxHeightKnob);
    overlayRef.updatePosition();
    return;
  }
  const anchorRect: DOMRect = anchor.getBoundingClientRect();
  const roomBelow: number = visualViewport.offsetTop + visualViewport.height - anchorRect.bottom - IgntSelectOverlay.gap;
  const roomAbove: number = anchorRect.top - visualViewport.offsetTop - IgntSelectOverlay.gap;
  const isBelow: boolean = roomBelow >= roomAbove;
  positionStrategy.withPositions([isBelow ? below : above]);
  overlayRef.overlayElement.style.setProperty(IgntSelectOverlay.maxHeightKnob, `${Math.max(isBelow ? roomBelow : roomAbove, 0)}px`);
  overlayRef.updatePosition();
}
