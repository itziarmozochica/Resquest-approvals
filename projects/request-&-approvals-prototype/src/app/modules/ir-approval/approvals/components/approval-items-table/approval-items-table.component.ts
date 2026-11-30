import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { FileThumbnailComponent } from '@fz-original/app/modules/ir-approval/shared/components/file-thumbnail/file-thumbnail.component';
import { TranslateModule } from '@ngx-translate/core';

export interface ApprovalItemsTableRow {
  id: string;
  label: string;
  mimeType?: string | null;
  thumbnailUrl?: string | null;
}

/** Compact table of the items an action applies to: a small preview and the name of each. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslateModule, FileThumbnailComponent],
  selector: 'app-approval-items-table',
  standalone: true,
  styleUrl: './approval-items-table.component.scss',
  templateUrl: './approval-items-table.component.html',
})
export class ApprovalItemsTableComponent {
  readonly items = input.required<ApprovalItemsTableRow[]>();
}
