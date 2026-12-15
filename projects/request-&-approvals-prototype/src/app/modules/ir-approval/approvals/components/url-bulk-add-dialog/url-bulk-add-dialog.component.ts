import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

import { IGNT_DIALOG_DATA, IGNT_DIALOG_REF, IgntButtonComponent, IgntDialogModule, IgntDialogRef, IgntFileUploadComponent } from '@ignite/common';
import { IgntTagComponent } from '@ignite/legacy/components/ignt-tag/ignt-tag.component';
import { IgntTextareaFieldComponent } from '@ignite/legacy/components/ignt-textarea-field/ignt-textarea-field.component';
import { TranslateModule } from '@ngx-translate/core';

import { extractUrls, readUrlsFromSpreadsheet } from './url-bulk-add.util';

export interface UrlBulkAddDialogData {
  /** URLs already in the approval: they are skipped, not added twice. */
  existingUrls: readonly string[];
}

/**
 * "Add in bulk" for the URL list of New approval: paste many URLs (one card each) or drop an Excel/CSV file.
 * Closes with the new URLs, deduplicated and without the ones already added.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, TranslateModule, IgntDialogModule, IgntButtonComponent, IgntTextareaFieldComponent, IgntFileUploadComponent, IgntTagComponent],
  selector: 'app-url-bulk-add-dialog',
  standalone: true,
  styleUrl: './url-bulk-add-dialog.component.scss',
  templateUrl: './url-bulk-add-dialog.component.html',
})
export class UrlBulkAddDialogComponent {
  readonly #data = inject<UrlBulkAddDialogData | null>(IGNT_DIALOG_DATA, { optional: true });
  readonly #dialogRef = inject(IGNT_DIALOG_REF) as IgntDialogRef<string[]>;
  readonly #existing = new Set(this.#data?.existingUrls ?? []);

  readonly pasteControl = new FormControl('', { nonNullable: true });
  readonly #pasted = toSignal(this.pasteControl.valueChanges, { initialValue: '' });
  /** URLs read from the dropped file, and its name for the tag. */
  readonly fileUrls = signal<string[]>([]);
  readonly fileName = signal<string | null>(null);
  readonly fileError = signal<boolean>(false);
  readonly reading = signal<boolean>(false);

  readonly acceptedFiles = ['.xlsx', '.csv', '.txt'];

  /** Every new URL found (pasted + file), once, without the ones already in the approval. */
  readonly newUrls = computed(() => {
    const all = [...extractUrls(this.#pasted()), ...this.fileUrls()];
    return [...new Set(all)].filter(url => !this.#existing.has(url));
  });
  readonly skippedCount = computed(() => {
    const all = new Set([...extractUrls(this.#pasted()), ...this.fileUrls()]);
    return [...all].filter(url => this.#existing.has(url)).length;
  });

  async onFilesSelected(files: readonly File[]): Promise<void> {
    const file = files[0];
    if (!file) {
      return;
    }
    this.reading.set(true);
    this.fileError.set(false);
    try {
      const urls = await readUrlsFromSpreadsheet(file);
      this.fileUrls.set(urls);
      this.fileName.set(file.name);
      this.fileError.set(urls.length === 0);
    } catch {
      this.fileUrls.set([]);
      this.fileName.set(file.name);
      this.fileError.set(true);
    } finally {
      this.reading.set(false);
    }
  }

  removeFile(): void {
    this.fileUrls.set([]);
    this.fileName.set(null);
    this.fileError.set(false);
  }

  confirm(): void {
    this.#dialogRef.close(this.newUrls());
  }

  cancel(): void {
    this.#dialogRef.close();
  }
}
