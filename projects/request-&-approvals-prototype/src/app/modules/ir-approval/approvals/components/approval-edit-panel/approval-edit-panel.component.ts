import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { AlertConfigFormComponent } from '@fz-original/app/modules/ir-approval/shared/components/alert-config-form/alert-config-form.component';
import { AlertConfigFormValue } from '@fz-original/app/modules/ir-approval/shared/models/alert-config.model';
import { fromAlertConfigPayload } from '@fz-original/app/modules/ir-approval/shared/utils/alert-config-payload.util';
import {
  IGNT_DIALOG_DATA,
  IGNT_DIALOG_REF,
  IgntButtonComponent,
  IgntDialogModule,
  IgntFormFieldComponent,
  IgntInputDirective,
  IgntTextareaDirective,
} from '@ignite/common';
import { TranslateModule } from '@ngx-translate/core';

import { Approval } from '../../models/approval.model';

export interface ApprovalEditPanelData {
  approval: Approval;
  partnerId: number | null;
  currentUserEmail: string | null;
}

export interface ApprovalEditPanelResult {
  title: string;
  description: string;
  createdBy: string;
  dueDate: string | null;
  alertConfig: AlertConfigFormValue | null;
  alertConfigChanged: boolean;
}

/** Side panel to edit an approval in one place: what was created (title, description, sent by, due date) and its notifications. */
@Component({
  selector: 'app-approval-edit-panel',
  templateUrl: './approval-edit-panel.component.html',
  styleUrls: ['./approval-edit-panel.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    TranslateModule,
    IgntDialogModule,
    IgntButtonComponent,
    IgntFormFieldComponent,
    IgntInputDirective,
    IgntTextareaDirective,
    AlertConfigFormComponent,
  ],
})
export class ApprovalEditPanelComponent {
  readonly #data = inject<ApprovalEditPanelData>(IGNT_DIALOG_DATA);
  readonly #dialogRef = inject(IGNT_DIALOG_REF);

  readonly partnerId = this.#data.partnerId;
  readonly currentUserEmail = this.#data.currentUserEmail;
  readonly form = new FormGroup({
    title: new FormControl(this.#data.approval.title ?? '', { nonNullable: true }),
    description: new FormControl(this.#data.approval.description ?? '', { nonNullable: true }),
    createdBy: new FormControl(this.#data.approval.createdBy ?? '', { nonNullable: true }),
    dueDate: new FormControl((this.#data.approval.dueDate ?? '').slice(0, 10), { nonNullable: true }),
  });
  readonly alertConfigControl = new FormControl<AlertConfigFormValue | null>(fromAlertConfigPayload(this.#data.approval.alertConfig));

  save(): void {
    const value = this.form.getRawValue();
    const result: ApprovalEditPanelResult = {
      title: value.title.trim(),
      description: value.description.trim(),
      createdBy: value.createdBy.trim(),
      dueDate: value.dueDate || null,
      alertConfig: this.alertConfigControl.value,
      alertConfigChanged: this.alertConfigControl.dirty,
    };
    this.#dialogRef.close(result);
  }
}
