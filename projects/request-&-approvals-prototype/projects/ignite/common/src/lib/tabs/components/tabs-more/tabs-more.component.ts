import { ChangeDetectionStrategy, Component, computed, ElementRef, input, output, viewChild, type Signal } from '@angular/core';

import { IgntIconComponent } from '@ignite/icon';

import { IgntBadgeComponent } from '../../../communication/badge/badge.component';
import { IgntMenuItemComponent } from '../../../menu/components/menu-item/menu-item.component';
import { IgntMenuItemCustomTemplateDirective } from '../../../menu/directives/menu-item-custom-template.directive';
import { IgntMenuTriggerForDirective } from '../../../menu/directives/menu-trigger-for.directive';
import { IgntMenuComponent } from '../../../menu/menu.component';
import type { IgntTabsMoreItem } from '../../models/tabs.model';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'ignt-tabs-more',
  },
  imports: [
    IgntBadgeComponent,
    IgntIconComponent,
    IgntMenuComponent,
    IgntMenuItemComponent,
    IgntMenuItemCustomTemplateDirective,
    IgntMenuTriggerForDirective,
  ],
  selector: 'ignt-tabs-more',
  standalone: true,
  styleUrl: './tabs-more.component.scss',
  templateUrl: './tabs-more.component.html',
})
export class IgntTabsMoreComponent {
  readonly items = input.required<readonly IgntTabsMoreItem[]>();

  readonly label = input.required<string>();

  readonly picked = output<string>();

  readonly button = viewChild.required<ElementRef<HTMLElement>>('button');

  protected readonly itemsById: Signal<Readonly<Partial<Record<string, IgntTabsMoreItem>>>> = computed(() =>
    Object.fromEntries(this.items().map(item => [item.id, item])),
  );
}
