import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Reflects the bound icon name into the DOM so specs can assert the chevron glyph without
 * reaching into the child's instance. `MockComponents` renders nothing, so it cannot serve
 * the chevron-swap spec.
 *
 * Lives in its own file out of necessity, not preference: declaring a component with
 * signal inputs (`input()`) inside a spec file makes jest-preset-angular's NG transformer
 * emit the spec without hoisting `jest.mock` calls above the imports, so the spec's
 * `jest.mock('uuid')` would silently stop applying and the item ids would be random again.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'ignt-icon',
  standalone: true,
  template: '<span data-testid="chevron-name">{{ name() }}</span>',
})
export class ReflectingIconComponent {
  readonly name = input<string | undefined>(undefined);
  readonly size = input<string | undefined>(undefined);
  readonly variant = input<string | undefined>(undefined);
}
