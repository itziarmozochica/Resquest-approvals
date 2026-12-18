import { computed, Directive, inject, type Signal } from '@angular/core';

import { igntMergeTranslations } from '../../core/utils/merge-translations.util';
import {
  FILE_UPLOAD_DEFAULT_TRANSLATIONS,
  IGNT_FILE_UPLOAD_TRANSLATIONS,
  type IgntFileUploadTranslations,
} from './models/file-upload-translations';

/**
 * Host directive of `ignt-file-upload`: merges the `IGNT_FILE_UPLOAD_TRANSLATIONS` layers over the English defaults.
 */
@Directive({
  standalone: true,
})
export class IgntFileUploadTranslationsDirective {
  readonly #injectedTranslations = inject(IGNT_FILE_UPLOAD_TRANSLATIONS, { optional: true });

  /**
   * Resolved file upload translations: defaults plus every provided layer.
   */
  readonly translations: Signal<IgntFileUploadTranslations> = computed(() =>
    igntMergeTranslations<IgntFileUploadTranslations>(this.#injectedTranslations, FILE_UPLOAD_DEFAULT_TRANSLATIONS),
  );
}
