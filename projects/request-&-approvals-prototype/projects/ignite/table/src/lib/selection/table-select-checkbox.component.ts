import { booleanAttribute, ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { IgntCheckboxComponent } from '@ignite/common/checkbox';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IgntCheckboxComponent],
  selector: 'ignt-table-select-checkbox',
  standalone: true,
  styleUrl: './table-select-checkbox.component.scss',
  templateUrl: './table-select-checkbox.component.html',
})
export class IgntTableSelectCheckboxComponent {
  readonly ariaLabel = input.required<string>();
  readonly checked = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly indeterminate = input(false, { transform: booleanAttribute });
  readonly label = input('');

  readonly toggled = output<boolean>();
}
