import { booleanAttribute, ChangeDetectionStrategy, Component, computed, inject, input, output, type Signal } from '@angular/core';

import { IgntIconComponent, type IgntIconName } from '@ignite/icon';

import { IgntButtonComponent } from '../../../../actions/button/button.component';
import { IgntProgressBarComponent } from '../../../../communication/progress-bar/progress-bar.component';
import { IgntTooltipDirective } from '../../../../communication/tooltip/tooltip.directive';
import { IgntFileUploadTranslationsDirective } from '../../file-upload-translations.directive';
import type { IgntFileUploadTranslations } from '../../models/file-upload-translations';
import type { IgntFileUploadFileView } from '../../models/file-upload.model';

/**
 * One file of an `ignt-file-upload` while it uploads: its name, its progress or its failure, and the cancel, retry and
 * remove actions. Internal part of the file upload, not exported.
 *
 * ### When to use
 * - Only inside `ignt-file-upload`
 *
 * ### When NOT to use
 * - On its own: use [File upload](?path=/docs/components-file-upload--docs) instead
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.ignt-file-upload-row--failed]': 'view().isFailed',
    class: 'ignt-file-upload-row',
  },
  imports: [IgntButtonComponent, IgntIconComponent, IgntProgressBarComponent, IgntTooltipDirective],
  selector: 'ignt-file-upload-row',
  standalone: true,
  styleUrl: './file-upload-row.component.scss',
  templateUrl: './file-upload-row.component.html',
})
export class IgntFileUploadRowComponent {
  static readonly failedIcon: IgntIconName = 'exclamation-circle';
  static readonly fileIcon: IgntIconName = 'file-lines';

  /**
   * The file to show, with its texts and flags.
   */
  readonly view = input.required<IgntFileUploadFileView>();

  /**
   * Disables the actions.
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Emitted when the user presses cancel on a queued or uploading file.
   */
  readonly cancelled = output();

  /**
   * Emitted when the user presses remove on a failed file.
   */
  readonly removed = output();

  /**
   * Emitted when the user presses retry on a failed file.
   */
  readonly retried = output();

  protected readonly translations: Signal<IgntFileUploadTranslations> = inject(IgntFileUploadTranslationsDirective).translations;
  protected readonly icon: Signal<IgntIconName> = computed(() =>
    this.view().isFailed ? IgntFileUploadRowComponent.failedIcon : IgntFileUploadRowComponent.fileIcon,
  );
}
