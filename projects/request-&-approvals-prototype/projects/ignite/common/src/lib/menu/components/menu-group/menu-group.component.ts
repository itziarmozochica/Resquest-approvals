import { _IdGenerator } from '@angular/cdk/a11y';
import { CdkMenuGroup } from '@angular/cdk/menu';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';

/**
 * A titled group of menu items, drawn like a group of the Select panel: a title, then its items, and a line above
 * every group but the first.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.aria-labelledby]': 'labelId',
    class: 'ignt-menu-group',
  },
  hostDirectives: [CdkMenuGroup],
  selector: 'ignt-menu-group',
  standalone: true,
  styleUrl: './menu-group.component.scss',
  templateUrl: './menu-group.component.html',
})
export class IgntMenuGroupComponent {
  /* Title of the group, already translated. It is not an item and cannot be picked. */
  readonly label = input.required<string>();

  protected readonly labelId = inject(_IdGenerator).getId('ignt-menu-group-label-');
}
