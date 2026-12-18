import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
  type Signal,
} from '@angular/core';

import { IgntIconComponent } from '@ignite/icon';

import { IgntButtonComponent } from '../../actions/button/button.component';
import { IgntUUIDDirective } from '../../core/directives/uuid.directive';
import { IgntPillButtonComponent } from '../../selection/pill-button/pill-button.component';
import { IgntFormFieldFooterComponent } from '../form-field/components/footer/form-field-footer.component';
import { IgntFormFieldLabelComponent } from '../form-field/components/label/form-field-label.component';
import { IgntFormFieldTranslationsDirective } from '../form-field/form-field-translations.directive';
import type { IgntFormFieldIds } from '../form-field/models/form-field.model';
import { igntFormFieldIds } from '../form-field/utils/form-field-ids.util';
import { IgntFileUploadRowComponent } from './components/file-upload-row/file-upload-row.component';
import { IgntFileUploadTranslationsDirective } from './file-upload-translations.directive';
import { fileUploadFileViews } from './file-upload.util';
import type { IgntFileUploadTranslations } from './models/file-upload-translations';
import type { IgntFileUploadFile, IgntFileUploadFileView } from './models/file-upload.model';

/**
 * Lets users upload a file by dragging it onto a zone or picking it from their device, such as a CSV of capacities or
 * the photos of a gallery.
 *
 * ### When to use
 * - Letting a user upload a file by dragging it onto a zone or picking it from their device
 * - Any form step that accepts a document, image, or data file
 * - Showing the files the consumer already holds, each as a pill that can be removed
 * - Accepting several files in one gesture, with `multiple`
 *
 * - Showing each file's upload while it runs: queued, uploading with its progress, or failed with a retry
 *
 * It sits in the same frame as the other form inputs: a label above (hidden unless `showLabel` is on), and the hint or
 * the error below. It is not a form control: the consumer holds the files and the error, and passes them in.
 *
 * ### When NOT to use
 * - Selecting from files that already live on the server → use a picker or list instead
 *
 * It wraps the native `<input type="file">` behind a drag-and-drop zone and a "browse" action, so consumers never render
 * a raw input.
 *
 * ### Related
 * **Composes**
 * - [Button](?path=/docs/components-button--docs): the browse action, and the cancel, retry and remove actions of a file
 * - [Pill button](?path=/docs/components-pill-button--docs): each attached file is a pill button with its close action
 * - [Progress bar](?path=/docs/components-progress-bar--docs): the progress of each file that is uploading
 * - [Tooltip](?path=/docs/components-tooltip--docs): the text of the label's info button
 *
 * ### Accessibility
 * The component is a `group` named by its label, also while the label is hidden, and described by the hint or the
 * error. The error is announced when it appears. Each file that is uploading has its own `progressbar` named after the
 * file, and the cancel, retry and remove buttons name the file they act on. A failed file shows an icon and a text, so
 * the failure never rests on colour alone. Translate the literals with `IGNT_FILE_UPLOAD_TRANSLATIONS`.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.aria-describedby]': 'describedBy()',
    '[attr.aria-labelledby]': 'labelledBy()',
    '[class.ignt-file-upload-field--disabled]': 'disabled()',
    '[class.ignt-file-upload-field--invalid]': 'hasError()',
    class: 'ignt-file-upload-field',
    role: 'group',
  },
  hostDirectives: [IgntFileUploadTranslationsDirective, IgntFormFieldTranslationsDirective, IgntUUIDDirective],
  imports: [
    IgntButtonComponent,
    IgntFileUploadRowComponent,
    IgntFormFieldFooterComponent,
    IgntFormFieldLabelComponent,
    IgntIconComponent,
    IgntPillButtonComponent,
  ],
  selector: 'ignt-file-upload',
  standalone: true,
  styleUrl: './file-upload.component.scss',
  templateUrl: './file-upload.component.html',
})
export class IgntFileUploadComponent {
  readonly #formFieldTranslations = inject(IgntFormFieldTranslationsDirective).translations;
  readonly #uuid: string = inject(IgntUUIDDirective).uuid;

  /**
   * Accepted file types (e.g. `['.csv']`, `['image/png', 'image/jpeg']`), enforced on the chosen
   * file (drop or dialog) and joined into the native input's `accept` attribute. Empty allows any file.
   *
   * The native attribute only filters the file dialog; a file dropped on the zone bypasses it, so a
   * non-matching file is reported through `filesRejected` instead of being dropped silently.
   */
  readonly accept = input<string[]>([]);

  /**
   * Label for the built-in "browse" button that opens the file dialog.
   */
  readonly actionLabel = input<string>('');

  /**
   * Prevents interaction: dimmed appearance, drag-and-drop off, browse button disabled.
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Text of the error, shown under the drop zone while `hasError` is on. The drop zone border turns to danger with it.
   */
  readonly errorMessage = input<string>('');

  /**
   * Files the consumer wants shown under the drop zone: the files with a `status` as upload rows first, then the
   * attached files as removable pills, each group in the order of this array.
   * Each pill shows the name and, when `sizeInBytes` is set, a compact size.
   * The component does not append or remove files: a pick arrives through `filesSelected`,
   * and the ✕ emits `fileRemoved`.
   */
  readonly files = input<readonly IgntFileUploadFile[]>([]);

  /**
   * Shows the component in error, for a file the consumer refused or a required file that is missing.
   */
  readonly hasError = input(false, { transform: booleanAttribute });

  /**
   * Help text under the drop zone, such as the accepted formats or the size limit. Hidden while the error shows.
   */
  readonly hint = input<string>('');

  /**
   * Text of an info button after the label. No button when empty, or while the label is hidden.
   */
  readonly infoTooltip = input<string>('');

  /**
   * Names the field: what the file is for. Read as the accessible name of the component; shown above the drop zone
   * only when `showLabel` is on.
   */
  readonly label = input<string>('');

  /**
   * Allows more than one file in a single pick or drop, matching the native `multiple` attribute.
   * Off by default, so a consumer that wants one file passes nothing.
   */
  readonly multiple = input(false, { transform: booleanAttribute });

  /**
   * Instruction shown inside the drop zone (e.g. "Drag your file here").
   */
  readonly placeholder = input<string>('');

  /**
   * Shows the label above the drop zone. Off by default: the label still names the component for assistive
   * technology.
   */
  readonly showLabel = input(false, { transform: booleanAttribute });

  /**
   * Emitted with the file whose pill, or failed row, the user removed, so the consumer can drop it from `files`.
   * Not emitted while `disabled`.
   */
  readonly fileRemoved = output<IgntFileUploadFile>();

  /**
   * Emitted at most once per pick or drop with the files that do not match `accept`, so consumers
   * can explain why they were not attached. With `multiple` off only the first file of the gesture is
   * checked, and any others are ignored, not rejected. Never emitted with an empty array.
   * Never emitted while `disabled`, nor when `accept` is empty (every file matches).
   */
  readonly filesRejected = output<readonly File[]>();

  /**
   * Emitted at most once per pick or drop with the files that match `accept`. Never emitted with an empty array.
   * With `multiple` off it holds the first file of the gesture and any others are ignored. With `multiple` on,
   * a gesture mixing valid and invalid files emits both this and `filesRejected`.
   */
  readonly filesSelected = output<readonly File[]>();

  /**
   * Emitted with the queued or uploading file whose cancel button the user pressed, so the consumer can stop its
   * upload and drop it from `files`. Not emitted while `disabled`.
   */
  readonly uploadCancelled = output<IgntFileUploadFile>();

  /**
   * Emitted with the failed file whose retry button the user pressed, so the consumer can start its upload again.
   * Not emitted while `disabled`.
   */
  readonly uploadRetried = output<IgntFileUploadFile>();

  #dragDepth = 0;
  protected readonly fileInput = viewChild.required<ElementRef<HTMLInputElement>>('fileInput');
  protected readonly isDragOver = signal(false);
  protected readonly ids: IgntFormFieldIds = igntFormFieldIds(`ignt-file-upload-${this.#uuid}`);
  protected readonly labelId = `ignt-file-upload-label-${this.#uuid}`;
  readonly #translations: Signal<IgntFileUploadTranslations> = inject(IgntFileUploadTranslationsDirective).translations;
  protected readonly fileViews: Signal<readonly IgntFileUploadFileView[]> = computed(() =>
    fileUploadFileViews(this.files(), this.#translations()),
  );
  protected readonly rowViews: Signal<readonly IgntFileUploadFileView[]> = computed(() => this.fileViews().filter(view => view.hasRow));
  protected readonly pillViews: Signal<readonly IgntFileUploadFileView[]> = computed(() => this.fileViews().filter(view => !view.hasRow));
  protected readonly infoButtonLabel: Signal<string> = computed(() => this.#formFieldTranslations().infoButtonLabel);
  protected readonly labelInfoTooltip: Signal<string> = computed(() => (this.showLabel() ? this.infoTooltip() : ''));
  protected readonly labelledBy: Signal<string | null> = computed(() => (this.label() === '' ? null : this.labelId));
  protected readonly errorText: Signal<string> = computed(() => (this.hasError() ? this.errorMessage() : ''));
  protected readonly hintText: Signal<string> = computed(() => (this.errorText() === '' ? this.hint() : ''));
  protected readonly describedBy: Signal<string | null> = computed(() => {
    if (this.errorText() !== '') {
      return this.ids.error;
    }
    return this.hintText() === '' ? null : this.ids.hint;
  });

  /**
   * Opens the browser file dialog, as the browse button does, so a consumer can offer its own trigger,
   * for example a "Replace file" button while the drop zone is hidden. The picked file goes through
   * `filesSelected` and `filesRejected` as usual. Does nothing while `disabled`.
   */
  openFilePicker(): void {
    if (!this.disabled()) {
      this.fileInput().nativeElement.click();
    }
  }

  protected onBrowseClick(): void {
    this.openFilePicker();
  }

  protected onDragEnter(event: DragEvent): void {
    event.preventDefault();
    this.#dragDepth += 1;

    if (!this.disabled()) {
      this.isDragOver.set(true);
    }
  }

  protected onDragLeave(): void {
    this.#dragDepth -= 1;

    if (this.#dragDepth <= 0) {
      this.#dragDepth = 0;
      this.isDragOver.set(false);
    }
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();

    if (!this.disabled()) {
      this.isDragOver.set(true);
    }
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.#dragDepth = 0;
    this.isDragOver.set(false);

    const files = Array.from(event.dataTransfer?.files ?? []);

    if (this.disabled() || files.length === 0) {
      return;
    }

    this.#emitSelection(files);
  }

  protected onFileChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    const files = Array.from(target.files ?? []);
    target.value = '';

    if (files.length === 0) {
      return;
    }

    this.#emitSelection(files);
  }

  protected onFileRemoved(file: IgntFileUploadFile): void {
    if (this.disabled()) {
      return;
    }

    this.fileRemoved.emit(file);
  }

  protected onUploadCancelled(file: IgntFileUploadFile): void {
    if (this.disabled()) {
      return;
    }

    this.uploadCancelled.emit(file);
  }

  protected onUploadRetried(file: IgntFileUploadFile): void {
    if (this.disabled()) {
      return;
    }

    this.uploadRetried.emit(file);
  }

  #emitSelection(files: readonly File[]): void {
    const considered = this.multiple() ? files : files.slice(0, 1);
    const accepted = considered.filter(file => this.#matchesAccept(file));
    const rejected = considered.filter(file => !this.#matchesAccept(file));

    if (rejected.length > 0) {
      this.filesRejected.emit(rejected);
    }

    if (accepted.length > 0) {
      this.filesSelected.emit(accepted);
    }
  }

  #matchesAccept(file: File): boolean {
    const tokens = this.accept()
      .map(token => token.trim().toLowerCase())
      .filter(token => token.length > 0);

    if (tokens.length === 0) {
      return true;
    }

    const fileName = file.name.toLowerCase();
    const fileType = file.type.toLowerCase();

    return tokens.some(token => {
      if (token.startsWith('.')) {
        return fileName.endsWith(token);
      }

      if (token.endsWith('/*')) {
        return fileType.startsWith(token.slice(0, -1));
      }

      return fileType === token;
    });
  }
}
