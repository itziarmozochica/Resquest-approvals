import { CdkMenuItem } from '@angular/cdk/menu';
import { NgTemplateOutlet } from '@angular/common';
import { booleanAttribute, ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { IgntIconComponent } from '@ignite/icon';

import type { IgntTagColor, IgntTagVariant } from '../../../communication/tag/models/tag.model';
import { IgntTagComponent } from '../../../communication/tag/tag.component';
import { IgntMenuComponent } from '../../menu.component';
import {
  IGNT_MENU_ITEM_TAG_DEFAULT_COLOR,
  IGNT_MENU_ITEM_TAG_DEFAULT_VARIANT,
  type IgntMenuItemIcon,
  type IgntMenuItemSentiment,
  type IgntMenuItemTag,
} from '../../models/menu-item.model';
import { menuItemSecondaryText } from '../../utils/menu-item.util';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.ignt-menu-item--danger]': 'sentiment() === "danger"',
  },
  hostDirectives: [
    {
      directive: CdkMenuItem,
      inputs: ['cdkMenuItemDisabled: disabled'],
      outputs: ['cdkMenuItemTriggered: triggered'],
    },
  ],
  imports: [IgntIconComponent, IgntTagComponent, NgTemplateOutlet],
  selector: 'ignt-menu-item',
  standalone: true,
  styleUrl: './menu-item.component.scss',
  templateUrl: './menu-item.component.html',
})
export class IgntMenuItemComponent {
  readonly #cdkMenuItemRef = inject(CdkMenuItem);
  readonly #parentMenu = inject(IgntMenuComponent);

  /* Text to be displayed */
  readonly label = input.required<string>();
  /* Value to be emitted by the Menu when the given Menu Item is selected. Intended to be unique. */
  readonly value = input.required<string>();
  /* Second line under the label */
  readonly description = input<string>();
  /* Whether the Menu Item is disabled or not */
  readonly disabled = input(false, { transform: booleanAttribute });
  /* Why a disabled item cannot be picked. Replaces the description while the item is disabled. */
  readonly disabledReason = input<string>();
  /* Icon before the label, at the size of a Select option's icon, from the `light` or `regular` set. A projected `ignt-icon` is still drawn when it is not set, and follows the same rule. */
  readonly icon = input<IgntMenuItemIcon>();
  /* The sentiment of the Menu Item */
  readonly sentiment = input<IgntMenuItemSentiment>();
  /* Tag after the label */
  readonly tag = input<IgntMenuItemTag>();

  protected readonly menuItemCustomTemplate = computed(() => this.#parentMenu.menuItemCustomTemplate());
  protected readonly secondaryText = computed(() => menuItemSecondaryText(this.description(), this.disabledReason(), this.disabled()));
  protected readonly tagColor = computed<IgntTagColor>(() => this.tag()?.color ?? IGNT_MENU_ITEM_TAG_DEFAULT_COLOR);
  protected readonly tagVariant = computed<IgntTagVariant>(() => this.tag()?.variant ?? IGNT_MENU_ITEM_TAG_DEFAULT_VARIANT);
  protected readonly templateContext = computed(() => ({
    $implicit: {
      description: this.description(),
      disabled: this.disabled(),
      label: this.label(),
      sentiment: this.sentiment(),
      tag: this.tag(),
      value: this.value(),
    },
  }));

  constructor() {
    this.#cdkMenuItemRef.triggered.pipe(takeUntilDestroyed()).subscribe(() => {
      this.#parentMenu.menuItemSelected.emit(this.value());
    });
  }
}
