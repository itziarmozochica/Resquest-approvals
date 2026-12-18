import { _IdGenerator } from '@angular/cdk/a11y';
import { CdkMenuGroup } from '@angular/cdk/menu';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.aria-label]': 'accessibleLabel()',
    '[attr.aria-labelledby]': 'labelledBy()',
    class: 'ignt-menu-radio-group',
  },
  hostDirectives: [CdkMenuGroup],
  selector: 'ignt-menu-radio-group',
  styleUrl: './menu-radio-group.component.scss',
  templateUrl: './menu-radio-group.component.html',
})
export class IgntMenuRadioGroupComponent {
  /* Accessible name of the group, read by assistive technology. Not needed when `label` is set. */
  readonly ariaLabel = input<string>();
  /* Title shown above the items, as a group of the Select panel. It also names the group. */
  readonly label = input<string>();

  protected readonly labelId = inject(_IdGenerator).getId('ignt-menu-radio-group-label-');
  protected readonly hasLabel = computed(() => (this.label() ?? '') !== '');
  protected readonly accessibleLabel = computed(() => {
    const ariaLabel = this.ariaLabel();
    return this.hasLabel() || ariaLabel === undefined || ariaLabel === '' ? null : ariaLabel;
  });
  protected readonly labelledBy = computed(() => (this.hasLabel() ? this.labelId : null));
}
