import { afterNextRender, DestroyRef, Directive, ElementRef, inject, NgZone } from '@angular/core';

import { parseCssTimeToMs } from '../../core/utils/css-time.util';

@Directive({
  standalone: true,
})
export class IgntDialogResizeAnimationDirective {
  static readonly durationProperty = '--ignt-dialog-resize-duration';
  static readonly easing = 'ease-out';

  readonly #element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #ngZone = inject(NgZone);
  #animation: Animation | null = null;
  #height: number | null = null;
  #observer: ResizeObserver | null = null;

  constructor() {
    afterNextRender(() => {
      this.#observe();
    });
    inject(DestroyRef).onDestroy(() => {
      this.#observer?.disconnect();
      this.#observer = null;
      this.#animation?.cancel();
    });
  }

  #animate(from: number, to: number, duration: number): void {
    this.#observer?.unobserve(this.#element);
    const animation = this.#element.animate([{ height: `${from}px` }, { height: `${to}px` }], {
      duration,
      easing: IgntDialogResizeAnimationDirective.easing,
    });
    const settle = (): void => {
      this.#animation = null;
      this.#observer?.observe(this.#element);
    };
    animation.onfinish = settle;
    animation.oncancel = settle;
    this.#animation = animation;
  }

  #duration(): number {
    const value = getComputedStyle(this.#element).getPropertyValue(IgntDialogResizeAnimationDirective.durationProperty);
    return parseCssTimeToMs(value) ?? 0;
  }

  #observe(): void {
    if (typeof ResizeObserver === 'undefined' || typeof this.#element.animate !== 'function') {
      return;
    }
    this.#ngZone.runOutsideAngular(() => {
      this.#observer = new ResizeObserver(entries => {
        this.#onResize(entries);
      });
      this.#observer.observe(this.#element);
    });
  }

  #onResize(entries: readonly ResizeObserverEntry[]): void {
    const height = entries.at(-1)?.borderBoxSize.at(0)?.blockSize ?? this.#element.offsetHeight;
    const previous = this.#height;
    this.#height = height;
    if (previous === null || previous === height) {
      return;
    }
    const duration = this.#duration();
    if (duration > 0) {
      this.#animate(previous, height, duration);
    }
  }
}
