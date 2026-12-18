import type { IgntFileUploadTranslations } from './models/file-upload-translations';
import { FILE_UPLOAD_FILE_STATUS, type IgntFileUploadFile, type IgntFileUploadFileView } from './models/file-upload.model';

const bytesPerUnit = 1024;
const sizeUnits = ['K', 'M', 'G'];

export function fileUploadFileViews(
  files: readonly IgntFileUploadFile[],
  translations: IgntFileUploadTranslations,
): readonly IgntFileUploadFileView[] {
  const seenPerName = new Map<string, number>();

  return files.map((file: IgntFileUploadFile) => {
    const sameNameBefore = seenPerName.get(file.name) ?? 0; // bugbot-ignore: a file is a plain value the consumer rebuilds on every progress tick, so it has no identity to track; the name plus its count is the key the PR pins
    seenPerName.set(file.name, sameNameBefore + 1);
    return fileUploadFileView(file, translations, sameNameBefore);
  });
}

export function fileUploadFileView(
  file: IgntFileUploadFile,
  translations: IgntFileUploadTranslations,
  sameNameBefore = 0,
): IgntFileUploadFileView {
  const isFailed = file.status === FILE_UPLOAD_FILE_STATUS.failed;
  const isQueued = file.status === FILE_UPLOAD_FILE_STATUS.queued;

  return {
    cancelLabel: translations.cancelUploadOf(file.name),
    file,
    hasRow: file.status !== undefined,
    isFailed,
    isQueued,
    isUploading: file.status === FILE_UPLOAD_FILE_STATUS.uploading,
    label: fileUploadPillLabel(file),
    progressLabel: translations.uploadProgressOf(file.name),
    removeLabel: translations.removeFile(file.name),
    retryLabel: translations.retryUploadOf(file.name),
    statusText: fileUploadStatusText(file, isFailed, isQueued, translations),
    trackKey: `${file.name}#${sameNameBefore}`,
  };
}

function fileUploadStatusText(
  file: IgntFileUploadFile,
  isFailed: boolean,
  isQueued: boolean,
  translations: IgntFileUploadTranslations,
): string {
  if (isFailed) {
    return file.errorMessage ?? translations.uploadFailed;
  }

  return isQueued ? translations.queued : '';
}

export function fileUploadPillLabel(file: IgntFileUploadFile): string {
  if (file.sizeInBytes === undefined) {
    return file.name;
  }

  return `${file.name} (${fileUploadSizeLabel(file.sizeInBytes)})`;
}

function fileUploadSizeLabel(sizeInBytes: number): string {
  const wholeBytes = Math.round(sizeInBytes);

  if (wholeBytes < bytesPerUnit) {
    return `${wholeBytes}B`;
  }

  let value = wholeBytes / bytesPerUnit;
  let unitIndex = 0;

  while (value >= bytesPerUnit && unitIndex < sizeUnits.length - 1) {
    value /= bytesPerUnit;
    unitIndex += 1;
  }

  const rounded = value < 10 ? Math.round(value * 10) / 10 : Math.round(value);

  return `${rounded}${sizeUnits[unitIndex]}`;
}
