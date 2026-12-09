import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import {
  IGNT_DIALOG_DATA,
  IgntButtonComponent,
  IgntDialogCloseDirective,
  IgntDialogContentComponent,
  IgntDialogFooterComponent,
  IgntDialogHeaderComponent,
} from '@ignite/common';
import { IgntIconComponent, IgntIconName } from '@ignite/icon';

import { ConfirmActionDialogData, ConfirmActionKind } from './confirm-action-dialog.model';

/**
 * Confirmation for cancelling, removing or duplicating something: the action on the right (danger, brand for a duplicate)
 * repeats the title, the way out
 * is secondary on the left, and the body shows an icon, the consequence and the question. Opened with
 * `IgntDialogService.openModal`; it closes with `true` when the action is confirmed.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IgntButtonComponent,
    IgntDialogCloseDirective,
    IgntDialogContentComponent,
    IgntDialogFooterComponent,
    IgntDialogHeaderComponent,
    IgntIconComponent,
  ],
  selector: 'app-confirm-action-dialog',
  styleUrl: './confirm-action-dialog.component.scss',
  templateUrl: './confirm-action-dialog.component.html',
})
export class ConfirmActionDialogComponent {
  static readonly icons: Record<ConfirmActionKind, IgntIconName> = {
    cancel: 'times-circle',
    duplicate: 'copy',
    remove: 'triangle-exclamation',
  };

  readonly data = inject<ConfirmActionDialogData>(IGNT_DIALOG_DATA);
  readonly icon = ConfirmActionDialogComponent.icons[this.data.kind];
  readonly sentiment = this.data.kind === 'duplicate' ? 'brand' : 'danger';
}
