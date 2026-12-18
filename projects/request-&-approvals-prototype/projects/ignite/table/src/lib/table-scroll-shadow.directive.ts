import { afterNextRender, DestroyRef, Directive, ElementRef, inject, input, NgZone } from '@angular/core';

const SHADOW_START_CLASS = 'ignt-table__scroll--shadow-start';
const SHADOW_END_CLASS = 'ignt-table__scroll--shadow-end';

@Directive({
  host: {
    '[class.ignt-table__scroll--bounded]': 'maxBodyHeight()',
    '[style.max-height]': 'maxBodyHeight()',
  },
  selector: '.ignt-table__scroll',
  standalone: true,
})
export class IgntTableScrollShadowDirective {
  readonly maxBodyHeight = input<string>();

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    const zone = inject(NgZone);
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const update = (): void => {
        this.#update();
      };
      zone.runOutsideAngular(() => {
        this.#host.addEventListener('scroll', update, { passive: true });
        destroyRef.onDestroy(() => {
          this.#host.removeEventListener('scroll', update);
        });
        if (typeof ResizeObserver === 'function') {
          const observer = new ResizeObserver(update);
          observer.observe(this.#host);
          if (this.#host.firstElementChild) {
            observer.observe(this.#host.firstElementChild);
          }
          destroyRef.onDestroy(() => {
            observer.disconnect();
          });
        }
      });
      update();
    });
  }

  #update(): void {
    const { clientWidth, scrollLeft, scrollWidth } = this.#host;
    const offset = Math.abs(scrollLeft);
    this.#host.classList.toggle(SHADOW_START_CLASS, offset > 0);
    this.#host.classList.toggle(SHADOW_END_CLASS, scrollWidth - clientWidth - offset > 1);
  }
}
