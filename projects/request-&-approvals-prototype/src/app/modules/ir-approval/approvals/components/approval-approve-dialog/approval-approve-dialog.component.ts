import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';

import { IGNT_DIALOG_DATA, IGNT_DIALOG_REF, IgntButtonComponent, IgntDialogModule, IgntDialogRef } from '@ignite/common';
import { IgntIconComponent } from '@ignite/icon';
import { IgntCheckboxComponent } from '@ignite/legacy/components/ignt-checkbox/ignt-checkbox.component';
import { ApprovalItemsTableComponent, ApprovalItemsTableRow } from '../approval-items-table/approval-items-table.component';
import { TranslateModule } from '@ngx-translate/core';

export interface ApproveDialogItem extends ApprovalItemsTableRow {}

export interface ApproveDialogData {
  /** Approving these leaves nothing to review, so the dialog also warns that the approval will be completed. */
  completesApproval?: boolean;
  items: ApproveDialogItem[];
}

export interface ApproveDialogResult {
  dontShowAgain: boolean;
}

/** Confirmation shown before approving: same layout as the reject dialog, with a check instead of a cross. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ApprovalItemsTableComponent, TranslateModule, IgntDialogModule, IgntButtonComponent, IgntCheckboxComponent, IgntIconComponent],
  selector: 'app-approval-approve-dialog',
  standalone: true,
  styleUrl: './approval-approve-dialog.component.scss',
  templateUrl: './approval-approve-dialog.component.html',
})
export class ApprovalApproveDialogComponent {
  readonly data = inject<ApproveDialogData>(IGNT_DIALOG_DATA);
  readonly #dialogRef = inject(IGNT_DIALOG_REF) as IgntDialogRef<ApproveDialogResult>;

  protected readonly dontShowAgain = signal<boolean>(false);

  confirm(): void {
    this.#dialogRef.close({ dontShowAgain: this.dontShowAgain() });
  }

  cancel(): void {
    this.#dialogRef.close();
  }
}
