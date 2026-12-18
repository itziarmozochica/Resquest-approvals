import { ChangeDetectionStrategy, Component, signal } from '@angular/core';

import { IgntFileUploadComponent } from '../file-upload.component';
import type { IgntFileUploadFile } from '../models/file-upload.model';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IgntFileUploadComponent],
  selector: 'ignt-file-upload-states-host',
  templateUrl: './file-upload-states-host.component.mock.html',
})
export class FileUploadStatesHostComponent {
  readonly cancelled = signal<IgntFileUploadFile | undefined>(undefined);
  readonly disabled = signal(false);
  readonly errorMessage = signal('');
  readonly files = signal<readonly IgntFileUploadFile[]>([]);
  readonly hasError = signal(false);
  readonly hint = signal('');
  readonly label = signal('');
  readonly placeholder = signal('');
  readonly removed = signal<IgntFileUploadFile | undefined>(undefined);
  readonly retried = signal<IgntFileUploadFile | undefined>(undefined);
  readonly showLabel = signal(false);
}
