import { booleanAttribute, DestroyRef, Directive, ElementRef, inject, input, NgZone, output } from '@angular/core';

@Directive({
  selector: '[igntTableRowActivation]',
  standalone: true,
})
export class IgntTableRowActivationDirective {
  readonly igntTableRowActivation = input(false, { transform: booleanAttribute });
  readonly igntTableRowActivate = output<MouseEvent | KeyboardEvent>();

  readonly #elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly #ngZone = inject(NgZone);

  constructor() {
    const abortController = new AbortController();
    this.#ngZone.runOutsideAngular(() => {
      const host = this.#elementRef.nativeElement;
      host.addEventListener(
        'click',
        event => {
          this.#activate(event);
        },
        { signal: abortController.signal },
      );
      host.addEventListener(
        'keydown',
        event => {
          this.#activate(event);
        },
        { signal: abortController.signal },
      );
    });
    inject(DestroyRef).onDestroy(() => {
      abortController.abort();
    });
  }

  #activate(event: MouseEvent | KeyboardEvent): void {
    if (!this.igntTableRowActivation()) return;
    if (event instanceof KeyboardEvent && event.key !== 'Enter' && event.key !== ' ') return;
    this.#ngZone.run(() => {
      this.igntTableRowActivate.emit(event);
    });
  }
}
