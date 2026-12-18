import { InjectionToken } from '@angular/core';

/**
 * Lets the `ignt-dialog-header` of a dialog name that dialog: the dialog element points its
 * `aria-labelledby` at the registered title, so screen readers announce the dialog with it.
 */
export interface IgntDialogTitleRegistry {
  registerTitle: (titleId: string) => void;
  unregisterTitle: (titleId: string) => void;
}

export const IGNT_DIALOG_TITLE_REGISTRY = new InjectionToken<IgntDialogTitleRegistry>('IGNT_DIALOG_TITLE_REGISTRY');
