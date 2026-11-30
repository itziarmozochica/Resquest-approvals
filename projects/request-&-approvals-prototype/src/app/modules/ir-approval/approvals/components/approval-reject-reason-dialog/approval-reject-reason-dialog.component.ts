import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';

import { IGNT_DIALOG_DATA, IGNT_DIALOG_REF, IgntButtonComponent, IgntDialogModule, IgntDialogRef } from '@ignite/common';
import { IgntIconComponent } from '@ignite/icon';
import { IgntTextareaFieldComponent } from '@ignite/legacy/components/ignt-textarea-field/ignt-textarea-field.component';
import { ApprovalItemsTableComponent, ApprovalItemsTableRow } from '../approval-items-table/approval-items-table.component';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

import { approvalItemCommentMaxLength } from '../../models/approval-item-comment.model';

export interface RejectReasonDialogItem extends ApprovalItemsTableRow {}

export interface RejectReasonDialogData {
  items: RejectReasonDialogItem[];
  initialReasons?: Record<string, string>;
}

export type RejectReasonDialogResult = Record<string, string>;

@Component({
  selector: 'app-approval-reject-reason-dialog',
  templateUrl: './approval-reject-reason-dialog.component.html',
  styleUrls: ['./approval-reject-reason-dialog.component.scss'],
  imports: [ApprovalItemsTableComponent, TranslateModule, ReactiveFormsModule, IgntDialogModule, IgntButtonComponent, IgntIconComponent, IgntTextareaFieldComponent],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApprovalRejectReasonDialogComponent {
  readonly data = inject<RejectReasonDialogData>(IGNT_DIALOG_DATA);
  readonly #dialogRef = inject(IGNT_DIALOG_REF) as IgntDialogRef<RejectReasonDialogResult>;
  readonly #destroyRef = inject(DestroyRef);

  protected readonly maxLength = approvalItemCommentMaxLength;
  /**
   * One reason for everything being rejected: with several items the modal lists them and the same reason becomes the comment of each.
   * A draft left by an earlier attempt pre-fills it. The version signal re-evaluates the confirm button on every keystroke.
   */
  protected readonly reasonControl = new FormControl<string>(
    this.data.items.map(item => this.data.initialReasons?.[item.id] ?? '').find(reason => reason.trim().length > 0) ?? '',
    { nonNullable: true },
  );
  readonly #version = signal<number>(0);
  readonly #translate = inject(TranslateService);
  /** The field only shows "required" once Reject was pressed with no reason. */
  protected readonly reasonErrors = [
    { message: this.#translate.instant('approvals.detail.rejectDialog.reasonRequired'), type: 'required' },
  ];

  constructor() {
    this.reasonControl.valueChanges.pipe(takeUntilDestroyed(this.#destroyRef)).subscribe(() => this.#version.update(version => version + 1));
  }

  isReasonValid(): boolean {
    this.#version();
    const reason = this.reasonControl.value.trim();
    return reason.length > 0 && reason.length <= approvalItemCommentMaxLength;
  }

  confirm(): void {
    if (!this.isReasonValid()) {
      this.reasonControl.addValidators(Validators.required);
      this.reasonControl.markAsTouched();
      this.reasonControl.updateValueAndValidity();
      return;
    }
    const reason = this.reasonControl.value.trim();
    const result: RejectReasonDialogResult = {};
    for (const item of this.data.items) {
      result[item.id] = reason;
    }
    this.#dialogRef.close(result);
  }

  cancel(): void {
    this.#dialogRef.close();
  }
}
