import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Stands in for `ignt-badge` and prints the inputs a tab passes it, so a spec can read them. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.aria-label]': 'ariaLabel() ?? null' },
  selector: 'ignt-badge',
  standalone: true,
  template: `<span data-testid="mock-badge-count">{{ count() }}</span
    ><span data-testid="mock-badge-color">{{ color() }}</span
    ><span data-testid="mock-badge-variant">{{ variant() }}</span>`,
})
export class MockBadgeComponent {
  readonly ariaLabel = input<string | undefined>();
  readonly color = input<string | undefined>();
  readonly count = input<number | undefined>();
  readonly variant = input<string | undefined>();
}
