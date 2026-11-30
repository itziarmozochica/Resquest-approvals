import { Observable } from 'rxjs';

export interface PreviewFile {
  /** The approval item the file belongs to, when the host can review it from the preview. */
  itemId?: string;
  driveFileId: string;
  webViewLink: string;
  originalName: string;
  mimeType: string;
  /** Backend-signed (presigned) S3 URL for files not yet synced to Drive. */
  signedUrl?: string;
  refreshSignedUrl?: () => Observable<string>;
}

export type PreviewKind = 'image' | 'video' | 'audio' | 'embed' | 'other';
