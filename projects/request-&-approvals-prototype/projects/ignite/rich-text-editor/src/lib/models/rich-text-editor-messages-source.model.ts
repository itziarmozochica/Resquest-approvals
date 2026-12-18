import type { Signal } from '@angular/core';

/**
 * What the editor knows about itself and its message inputs, read by `IgntRichTextEditorMessages`.
 */
export interface IgntRichTextEditorMessagesSource {
  readonly disabled: Signal<boolean>;
  readonly errorMessage: Signal<string>;
  readonly hasError: Signal<boolean>;
  readonly hint: Signal<string>;
  readonly idPrefix: string;
  readonly readonly: Signal<boolean>;
  readonly value: Signal<string>;
  readonly warningMessage: Signal<string>;
}
