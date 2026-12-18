import { UniqueSelectionDispatcher } from '@angular/cdk/collections';
import { CdkMenuItemRadio } from '@angular/cdk/menu';
import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { IgntIconComponent } from '@ignite/icon';

import type { IgntTagColor, IgntTagVariant } from '../../../communication/tag/models/tag.model';
import { IgntTagComponent } from '../../../communication/tag/tag.component';
import { IgntMenuComponent } from '../../menu.component';
import {
  IGNT_MENU_ITEM_TAG_DEFAULT_COLOR,
  IGNT_MENU_ITEM_TAG_DEFAULT_VARIANT,
  type IgntMenuItemIcon,
  type IgntMenuItemTag,
} from '../../models/menu-item.model';
import { menuItemSecondaryText } from '../../utils/menu-item.util';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.aria-checked]': 'isChecked()',
    class: 'ignt-menu-item-radio',
  },
  hostDirectives: [
    {
      directive: CdkMenuItemRadio,
      inputs: ['cdkMenuItemDisabled: disabled'],
      outputs: ['cdkMenuItemTriggered: triggered'],
    },
  ],
  imports: [IgntIconComponent, IgntTagComponent, NgTemplateOutlet],
  selector: 'ignt-menu-item-radio',
  styleUrl: './menu-item-radio.component.scss',
  templateUrl: './menu-item-radio.component.html',
})
export class IgntMenuItemRadioComponent {
  readonly #cdkMenuItemRadio = inject(CdkMenuItemRadio);
  readonly #parentMenu = inject(IgntMenuComponent);
  readonly #selectionDispatcher = inject(UniqueSelectionDispatcher);

  /* Text to be displayed */
  readonly label = input.required<string>();
  /* Value to be emitted by the Menu when the given item is picked. Intended to be unique within its group. */
  readonly value = input.required<string>();
  /* Whether the item is the checked option of its radio group */
  readonly checked = input(false, { transform: booleanAttribute });
  /* Second line under the label */
  readonly description = input<string>();
  /* Whether the item is disabled or not */
  readonly disabled = input(false, { transform: booleanAttribute });
  /* Why a disabled item cannot be picked. Replaces the description while the item is disabled. */
  readonly disabledReason = input<string>();
  /* Icon before the label, at the size of a Select option's icon, from the `light` or `regular` set. A projected `ignt-icon` is still drawn when it is not set, and follows the same rule. */
  readonly icon = input<IgntMenuItemIcon>();
  /* Tag after the label */
  readonly tag = input<IgntMenuItemTag>();

  protected readonly isChecked = signal(false);
  protected readonly menuItemCustomTemplate = computed(() => this.#parentMenu.menuItemCustomTemplate());
  protected readonly secondaryText = computed(() => menuItemSecondaryText(this.description(), this.disabledReason(), this.disabled()));
  protected readonly tagColor = computed<IgntTagColor>(() => this.tag()?.color ?? IGNT_MENU_ITEM_TAG_DEFAULT_COLOR);
  protected readonly tagVariant = computed<IgntTagVariant>(() => this.tag()?.variant ?? IGNT_MENU_ITEM_TAG_DEFAULT_VARIANT);
  protected readonly templateContext = computed(() => ({
    $implicit: {
      checked: this.isChecked(),
      description: this.description(),
      disabled: this.disabled(),
      label: this.label(),
      tag: this.tag(),
      value: this.value(),
    },
  }));

  constructor() {
    const removeListener = this.#selectionDispatcher.listen(() => {
      this.isChecked.set(this.#cdkMenuItemRadio.checked);
    });
    inject(DestroyRef).onDestroy(removeListener);

    this.#cdkMenuItemRadio.triggered.pipe(takeUntilDestroyed()).subscribe(() => {
      this.#parentMenu.menuItemSelected.emit(this.value());
    });

    effect(() => {
      const checked = this.checked();
      untracked(() => {
        if (checked) {
          this.#selectionDispatcher.notify('ignt-menu-item-radio', '');
        }
        this.#cdkMenuItemRadio.checked = checked;
        this.isChecked.set(checked);
      });
    });
  }
}
