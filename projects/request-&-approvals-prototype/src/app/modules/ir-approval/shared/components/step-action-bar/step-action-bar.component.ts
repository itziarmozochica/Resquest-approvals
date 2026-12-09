import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, input, output, signal } from '@angular/core';

import { IgntButtonComponent } from '@ignite/common';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.step-action-bar--stuck]': 'isStuck()' },
  imports: [TranslateModule, IgntButtonComponent],
  selector: 'app-step-action-bar',
  standalone: true,
  styleUrl: './step-action-bar.component.scss',
  templateUrl: './step-action-bar.component.html',
})
export class StepActionBarComponent {
  readonly #destroyRef = inject(DestroyRef);
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly #isStuck = signal(false);

  readonly primaryLabel = input.required<string>();
  readonly primaryDisabled = input(false);
  readonly showBack = input(false);
  /** Disables Cancel and Back and shows the primary button loading, e.g. while submitting. */
  readonly busy = input(false);

  readonly back = output<void>();
  readonly cancelled = output<void>();
  readonly confirmed = output<void>();

  /** Whether the page content scrolls under the bar, which then lifts it with a shadow. */
  protected readonly isStuck = this.#isStuck.asReadonly();

  constructor() {
    afterNextRender(() => this.#observeStuck());
  }

  /** The host sticks 1px past the scroll edge, so only a stuck bar is ever partly clipped. */
  #observeStuck(): void {
    if (typeof IntersectionObserver === 'undefined') {
      return;
    }
    const observer = new IntersectionObserver(([entry]) => this.#isStuck.set(entry.intersectionRatio < 1), { threshold: [1] });
    observer.observe(this.#host.nativeElement);
    this.#destroyRef.onDestroy(() => observer.disconnect());
  }
}
