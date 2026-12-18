/**
 * Where a file stands in its upload, set by the consumer that runs the upload.
 * - `queued`: picked, waiting for its turn to upload.
 * - `uploading`: on its way, with `progress` as the percentage sent.
 * - `failed`: the upload stopped, so the user can retry it or remove it.
 */
export type IgntFileUploadFileStatus = 'failed' | 'queued' | 'uploading';

export const FILE_UPLOAD_FILE_STATUS = {
  failed: 'failed',
  queued: 'queued',
  uploading: 'uploading',
} as const satisfies Record<IgntFileUploadFileStatus, IgntFileUploadFileStatus>;

/**
 * A file the consumer shows under the drop zone.
 * `sizeInBytes` is optional: a file just picked from the device has one, a file
 * already stored may only have a name.
 * Without a `status` the file is attached and shows as a removable pill; with one it shows as a row with its upload
 * progress.
 */
export interface IgntFileUploadFile {
  readonly name: string;
  /**
   * Why the upload failed, shown under the file while `status` is `failed`. Without it the row says the upload failed.
   */
  readonly errorMessage?: string;
  /**
   * Percentage of the file sent, from 0 to 100, while `status` is `uploading`. Without it the bar shows that the upload
   * is running with no known end.
   */
  readonly progress?: number;
  readonly sizeInBytes?: number;
  readonly status?: IgntFileUploadFileStatus;
}

/**
 * One file as the template renders it: the file, its pill text, and the texts and flags its row reads.
 */
export interface IgntFileUploadFileView {
  readonly cancelLabel: string;
  readonly file: IgntFileUploadFile;
  readonly hasRow: boolean;
  readonly isFailed: boolean;
  readonly isQueued: boolean;
  readonly isUploading: boolean;
  readonly label: string;
  readonly progressLabel: string;
  readonly removeLabel: string;
  readonly retryLabel: string;
  readonly statusText: string;
  readonly trackKey: string;
}
