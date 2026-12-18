import { InjectionToken, type Signal } from '@angular/core';

/**
 * Literals the file upload renders on its own. Provide any subset through `IGNT_FILE_UPLOAD_TRANSLATIONS`; the host
 * directive merges the layers over `FILE_UPLOAD_DEFAULT_TRANSLATIONS`.
 */
export interface IgntFileUploadTranslations {
  /**
   * Text of the button that stops a queued or running upload.
   */
  cancel: string;
  /**
   * Shown in place of the bar while a file waits for its turn.
   */
  queued: string;
  /**
   * Text of the button that removes a failed file.
   */
  remove: string;
  /**
   * Text of the button that starts a failed upload again.
   */
  retry: string;
  /**
   * Shown under a failed file that brings no error message of its own.
   */
  uploadFailed: string;
  /**
   * Accessible name of the cancel button, which names the file it stops.
   */
  cancelUploadOf: (fileName: string) => string;
  /**
   * Accessible name of the remove button of a failed file.
   */
  removeFile: (fileName: string) => string;
  /**
   * Accessible name of the retry button, which names the file it uploads again.
   */
  retryUploadOf: (fileName: string) => string;
  /**
   * Accessible name of the progress bar of a file.
   */
  uploadProgressOf: (fileName: string) => string;
}

export const FILE_UPLOAD_DEFAULT_TRANSLATIONS: IgntFileUploadTranslations = {
  cancel: 'Cancel',
  queued: 'Waiting to upload',
  remove: 'Remove',
  retry: 'Retry',
  uploadFailed: 'Upload failed',
  cancelUploadOf: (fileName: string): string => `Cancel upload of ${fileName}`,
  removeFile: (fileName: string): string => `Remove ${fileName}`,
  retryUploadOf: (fileName: string): string => `Retry upload of ${fileName}`,
  uploadProgressOf: (fileName: string): string => `Upload progress of ${fileName}`,
};

export const IGNT_FILE_UPLOAD_TRANSLATIONS = new InjectionToken<Signal<Partial<IgntFileUploadTranslations>>>(
  'IGNT_FILE_UPLOAD_TRANSLATIONS',
);
