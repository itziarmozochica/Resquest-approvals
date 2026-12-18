import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { IGNT_DIALOG_DATA, IgntDialogCloseDirective, IgntDialogModule } from '@ignite/common';
import { IgntButtonComponent } from '@ignite/legacy/components/ignt-button/ignt-button.component';
import { TranslateModule } from '@ngx-translate/core';

export type SaveStatusChoice = 'save' | 'save-and-change';

/** Shown when saving changes: just save, or save and hand the request to the other side (changes its status). */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IgntDialogModule, IgntDialogCloseDirective, IgntButtonComponent, TranslateModule],
  selector: 'app-save-status-dialog',
  standalone: true,
  template: `
    <ignt-dialog-header>{{ 'recordTurn.saveDialog.title' | translate }}</ignt-dialog-header>
    <ignt-dialog-content>{{ 'recordTurn.saveDialog.message' | translate: { status: targetLabel } }}</ignt-dialog-content>
    <ignt-dialog-footer hideCancelButton>
      <button type="button" igntButton sentiment="tertiary" [igntDialogClose]="'save'" data-testid="save-status-only">
        {{ 'recordTurn.saveDialog.justSave' | translate }}
      </button>
      <button type="button" igntButton sentiment="primary" [igntDialogClose]="'save-and-change'" data-testid="save-status-change">
        {{ 'recordTurn.saveDialog.saveAndChange' | translate }}
      </button>
    </ignt-dialog-footer>
  `,
})
export class SaveStatusDialogComponent {
  /** Name of the status the record would move to, already translated. */
  protected readonly targetLabel = inject<{ targetLabel: string }>(IGNT_DIALOG_DATA).targetLabel;
}
