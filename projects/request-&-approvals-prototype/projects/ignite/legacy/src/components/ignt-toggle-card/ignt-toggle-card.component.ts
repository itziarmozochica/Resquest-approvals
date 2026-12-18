import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

import { IgntToggleComponent } from '../ignt-toggle/ignt-toggle.component';
import { IgntWrapperCardComponent, WrapperCardVariant } from '../ignt-wrapper-card/ignt-wrapper-card.component';

/**
 * @deprecated Use `IgntSwitchComponent` from `@ignite/common` instead.
 */
@Component({
  selector: 'ignt-toggle-card',
  templateUrl: './ignt-toggle-card.component.html',
  styleUrls: ['./ignt-toggle-card.component.scss'],
  standalone: true,
  imports: [IgntWrapperCardComponent, IgntToggleComponent, CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IgntToggleCardComponent {
  @Input() id = '';
  @Input() title = '';
  @Input() description = '';
  @Input() checked = false;
  @Input() disabled = false;
  @Input() wrapperType?: WrapperCardVariant = 'default';
}
