import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import type { IgntIconName } from '@ignite/icon';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'ignt-icon',
  template: '<i [attr.data-icon]="name()"></i>',
})
export class MockIgntIconComponent {
  readonly name = input<IgntIconName | undefined>(undefined);
  readonly size = input<string>('');
  readonly variant = input<string>('');
}
