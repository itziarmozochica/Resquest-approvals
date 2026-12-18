import { computed, inject, signal, type Signal } from '@angular/core';

import {
  IGNT_ERROR_STATE_MATCHER,
  IgntFormControlState,
  igntFormFieldErrorText,
  igntFormFieldIds,
  IgntFormFieldTranslationsDirective,
  type IgntFormFieldControlError,
  type IgntFormFieldIds,
  type IgntFormFieldSentiment,
} from '@ignite/common/form-field';

import type { IgntRichTextEditorMessagesSource } from '../models/rich-text-editor-messages-source.model';

/**
 * State of the message row under the editor: the hint, the error once the control is invalid and touched, and the
 * warning, with the sentiment that colours the border. Follows the same rule as `ignt-form-field`. Create it in a field
 * initializer of the editor, which provides `IgntFormFieldTranslationsDirective`, and call `check()` whenever the
 * bound form control can have changed: on `writeValue` and once the view is ready.
 */
export class IgntRichTextEditorMessages {
  static readonly danger: IgntFormFieldSentiment = 'danger';
  static readonly neutral: IgntFormFieldSentiment = 'neutral';
  static readonly warning: IgntFormFieldSentiment = 'warning';

  readonly #errorStateMatcher = inject(IGNT_ERROR_STATE_MATCHER);
  readonly #isDirty = signal<boolean>(false);
  readonly #source: IgntRichTextEditorMessagesSource;
  readonly #translations = inject(IgntFormFieldTranslationsDirective).translations;
  readonly #formState: IgntFormControlState;
  readonly #isReportingControlErrors: Signal<boolean>;

  readonly ids: IgntFormFieldIds;
  readonly sentiment: Signal<IgntFormFieldSentiment>;
  readonly isDanger: Signal<boolean>;
  readonly isWarning: Signal<boolean>;
  readonly errorText: Signal<string>;
  readonly statusText: Signal<string>;
  readonly hintText: Signal<string>;
  readonly describedBy: Signal<string | null>;
  readonly ariaInvalid: Signal<'true' | null>;
  readonly editorAttributes: Signal<Record<string, string>>;

  constructor(source: IgntRichTextEditorMessagesSource) {
    this.#source = source;
    this.#formState = new IgntFormControlState({
      dirty: this.#isDirty.asReadonly(),
      disabled: source.disabled,
      readonly: source.readonly,
      required: signal(false).asReadonly(),
      value: source.value,
    });
    this.ids = igntFormFieldIds(source.idPrefix);
    this.#isReportingControlErrors = computed(() =>
      this.#errorStateMatcher.isErrorState({
        isDirty: this.#formState.dirty(),
        isInvalid: this.#formState.invalid(),
        isPending: this.#formState.pending(),
        isSubmitted: this.#formState.submitted(),
        isTouched: this.#formState.touched(),
      }),
    );
    this.sentiment = computed(() => this.#resolveSentiment());
    this.isDanger = computed(() => this.sentiment() === IgntRichTextEditorMessages.danger);
    this.isWarning = computed(() => this.sentiment() === IgntRichTextEditorMessages.warning);
    this.errorText = computed(() => this.#resolveErrorText());
    this.statusText = computed(() => (this.isWarning() ? this.#source.warningMessage() : ''));
    this.hintText = computed(() => (this.sentiment() === IgntRichTextEditorMessages.neutral ? this.#source.hint() : ''));
    this.describedBy = computed(() => this.#resolveDescribedBy());
    this.ariaInvalid = computed(() => (this.isDanger() ? 'true' : null));
    this.editorAttributes = computed(() => this.#resolveEditorAttributes());
  }

  /**
   * Follows the bound form control and re-reads its state.
   */
  check(): void {
    this.#formState.check();
  }

  /**
   * Records that the user changed the value. Read only when no form binds the editor.
   */
  markDirty(): void {
    this.#isDirty.set(true);
  }

  #resolveDescribedBy(): string | null {
    const ids: readonly string[] = [
      this.hintText() === '' ? '' : this.ids.hint,
      this.errorText() === '' ? '' : this.ids.error,
      this.statusText() === '' ? '' : this.ids.status,
    ].filter((id: string) => id !== '');

    return ids.length === 0 ? null : ids.join(' ');
  }

  #resolveEditorAttributes(): Record<string, string> {
    const describedBy: string | null = this.describedBy();
    const attributes: Record<string, string> = this.isDanger() ? { 'aria-invalid': 'true' } : {};

    return describedBy === null ? attributes : { ...attributes, 'aria-describedby': describedBy };
  }

  #resolveErrorText(): string {
    if (!this.isDanger()) {
      return '';
    }
    const errors: readonly IgntFormFieldControlError[] = this.#isReportingControlErrors() ? this.#formState.errors() : []; // bugbot-ignore: hasError shows the error everywhere but read-only, the same rule as ignt-form-field, as the PR pins

    return igntFormFieldErrorText(this.#source.errorMessage(), errors, this.#translations());
  }

  #resolveSentiment(): IgntFormFieldSentiment {
    if (this.#source.readonly()) {
      return IgntRichTextEditorMessages.neutral;
    }
    if (this.#source.hasError() || this.#isReportingControlErrors()) {
      return IgntRichTextEditorMessages.danger;
    }
    if (this.#source.warningMessage() !== '') {
      return IgntRichTextEditorMessages.warning;
    }

    return IgntRichTextEditorMessages.neutral;
  }
}
