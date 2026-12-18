import { ChangeDetectionStrategy, Component, signal } from '@angular/core';

import { IgntFileUploadTranslationsDirective } from '../../../file-upload-translations.directive';
import { fileUploadFileView } from '../../../file-upload.util';
import { FILE_UPLOAD_DEFAULT_TRANSLATIONS } from '../../../models/file-upload-translations';
import type { IgntFileUploadFileView } from '../../../models/file-upload.model';
import { IgntFileUploadRowComponent } from '../file-upload-row.component';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [IgntFileUploadTranslationsDirective],
  imports: [IgntFileUploadRowComponent],
  selector: 'ignt-file-upload-row-host',
  templateUrl: './file-upload-row-host.component.mock.html',
})
export class FileUploadRowHostComponent {
  readonly cancelCount = signal(0);
  readonly disabled = signal(false);
  readonly removeCount = signal(0);
  readonly retryCount = signal(0);
  readonly view = signal<IgntFileUploadFileView>(
    fileUploadFileView({ name: 'hero.png', progress: 45, status: 'uploading' }, FILE_UPLOAD_DEFAULT_TRANSLATIONS),
  );
}
