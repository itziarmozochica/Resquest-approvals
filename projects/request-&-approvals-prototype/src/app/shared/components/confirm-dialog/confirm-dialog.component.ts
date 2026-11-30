import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';

import {
  IGNT_DIALOG_DATA,
  IGNT_DIALOG_REF,
  IgntButtonComponent as IgntCommonButtonComponent,
  IgntDialogModule,
  IgntDialogRef,
} from '@ignite/common';
import { IgntIconComponent } from '@ignite/icon';
import { IgntButtonComponent } from '@ignite/legacy/components/ignt-button/ignt-button.component';
import { IgntCheckboxComponent } from '@ignite/legacy/components/ignt-checkbox/ignt-checkbox.component';
import { TranslateModule } from '@ngx-translate/core';

export interface ConfirmDialogData {
  cancelKey?: string;
  confirmKey?: string;
  /** Translation key of an opt-out checkbox ("don't show this again"). When set, the result carries its value. */
  dontShowAgainKey?: string;
  /**
   * Centres the message under the (already centred) dialog title. Opt-in: the callers that pass a
   * paragraph of explanation read better left-aligned, so only short one-liners should ask for it.
   */
  isCentered?: boolean;
  /**
   * Alert layout: icon, centred message with an optional bold `questionKey` below it, and two
   * full-width Ignite buttons. The checkbox of `dontShowAgainKey` is not shown in this layout.
   */
  isAlert?: boolean;
  questionKey?: string;
  /** Styles the confirm button as destructive (red) for irreversible actions. */
  isDestructive?: boolean;
  messageKey: string;
  titleKey: string;
  /** Interpolation params for the title translation (e.g. `{ count }`). */
  titleParams?: Record<string, unknown>;
}

export interface ConfirmDialogResult {
  confirmed: boolean;
  dontShowAgain?: boolean;
}

/** Generic yes/no confirmation modal. Caller passes translation keys; the result is `{ confirmed }`. */
@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IgntButtonComponent, IgntCommonButtonComponent, IgntCheckboxComponent, IgntDialogModule, IgntIconComponent, TranslateModule],
  templateUrl: './confirm-dialog.component.html',
  styleUrl: './confirm-dialog.component.scss',
})
export class ConfirmDialogComponent {
  readonly #dialogRef = inject<IgntDialogRef<ConfirmDialogResult>>(IGNT_DIALOG_REF);

  protected readonly data = inject<ConfirmDialogData>(IGNT_DIALOG_DATA);
  protected readonly confirmKey = this.data.confirmKey ?? 'common.confirm';
  protected readonly cancelKey = this.data.cancelKey ?? 'common.cancel';
  protected readonly dontShowAgain = signal<boolean>(false);

  onConfirm(): void {
    this.#dialogRef.close({ confirmed: true, ...(this.data.dontShowAgainKey ? { dontShowAgain: this.dontShowAgain() } : {}) });
  }

  onCancel(): void {
    this.#dialogRef.close({ confirmed: false });
  }
}
