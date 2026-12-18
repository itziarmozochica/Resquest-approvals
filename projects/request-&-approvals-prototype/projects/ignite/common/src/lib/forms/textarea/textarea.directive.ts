import {
  afterNextRender,
  afterRenderEffect,
  computed,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  input,
  numberAttribute,
  Renderer2,
  type Signal,
} from '@angular/core';

import { IgntInputDirective } from '../input/input.directive';
import type { IgntTextareaResize, IgntTextareaScrollPosition } from './models/textarea.model';

/**
 * Lets users enter text over several lines, such as a description or a note.
 *
 * ### When to use
 * - Plain text that can take several lines: a description, a note, a message to a customer
 * - Text with a character limit shown under the box, through `characterLimit` on the field
 *
 * ### When NOT to use
 * - One line of text, an email, a phone or a search → [Input Text](?path=/docs/components-input-text--docs) instead
 * - Formatted text with bold, lists or links → [Rich Text Editor](?path=/docs/components-rich-text-editor--docs) instead
 *
 * The box starts at three lines and grows as they type, up to eight; past that, the text scrolls. It can also show a
 * handle in its corner so people drag it to the height they need. The label, hint, error and character counter work as
 * on any other field.
 *
 * In code, put `<textarea igntInput igntTextarea>` inside an `ignt-form-field`: `igntInput` connects it to the field and
 * `igntTextarea` sets its height. Change the lines with `textareaMinRows` and `textareaMaxRows`, not with the native
 * `rows` attribute, and show the handle with `textareaResize="manual"`. The label always sits above the box and the
 * textarea has one size: `labelPosition="inside"` and `size="medium"` on the field are ignored.
 *
 * ### Accessibility
 * It stays a native `textarea`. Its label, its messages, `aria-invalid` and `aria-required` come from `igntInput` and
 * the [Form field](?path=/docs/components-form-field--docs) it sits in, as on any other field.
 *
 * ### Related
 * **Alternatives**
 * - [Input Text](?path=/docs/components-input-text--docs): a single line of text
 * - [Rich Text Editor](?path=/docs/components-rich-text-editor--docs): rich text with a toolbar instead of plain text
 *
 * **Composes**
 * - [Form field](?path=/docs/components-form-field--docs): the shell that renders its label, box and messages
 */
@Directive({
  host: {
    '[class.ignt-textarea--manual]': 'isManual()',
    '[style.--ignt-textarea-max-rows]': 'textareaMaxRows()',
    '[style.--ignt-textarea-min-rows]': 'textareaMinRows()',
    class: 'ignt-textarea',
    rows: '1',
  },
  selector: 'textarea[igntTextarea]',
  standalone: true,
})
export class IgntTextareaDirective {
  static readonly autoHeight = 'auto';
  static readonly height = 'height';
  static readonly manual: IgntTextareaResize = 'manual';

  readonly #destroyRef = inject(DestroyRef);
  readonly #element: HTMLTextAreaElement = inject<ElementRef<HTMLTextAreaElement>>(ElementRef).nativeElement;
  readonly #input = inject(IgntInputDirective, { self: true });
  readonly #renderer = inject(Renderer2);
  #width = 0;

  /**
   * Most lines the textarea grows to before its text scrolls. Also the tallest a user can drag it with `manual`.
   */
  readonly textareaMaxRows = input(8, { transform: numberAttribute });

  /**
   * Lines the textarea shows while empty: 3 by default, a 96 px box.
   */
  readonly textareaMinRows = input(3, { transform: numberAttribute });

  /**
   * How the textarea gets its height.
   * - `auto` — the default: it grows with the text, from `textareaMinRows` to `textareaMaxRows` lines.
   * - `manual` — it keeps the height the user drags it to with the resize handle, and its text scrolls.
   */
  readonly textareaResize = input<IgntTextareaResize>('auto');

  protected readonly isManual: Signal<boolean> = computed(() => this.textareaResize() === IgntTextareaDirective.manual);

  constructor() {
    afterRenderEffect(() => {
      this.#input.value();
      this.textareaMinRows();
      this.textareaMaxRows();
      if (!this.isManual()) {
        this.#fit();
      }
    });
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') {
        return;
      }
      const observer = new ResizeObserver((entries: ResizeObserverEntry[]) => {
        this.#onResize(entries);
      });
      observer.observe(this.#element);
      this.#destroyRef.onDestroy(() => {
        observer.disconnect();
      });
    });
  }

  #fit(): void {
    const scrolledAncestors: IgntTextareaScrollPosition[] = this.#scrolledAncestors();
    const scrollTop: number = this.#element.scrollTop;
    this.#renderer.setStyle(this.#element, IgntTextareaDirective.height, IgntTextareaDirective.autoHeight);
    this.#renderer.setStyle(this.#element, IgntTextareaDirective.height, `${this.#element.scrollHeight}px`);
    this.#element.scrollTop = scrollTop;
    for (const ancestor of scrolledAncestors) {
      ancestor.element.scrollTop = ancestor.scrollTop;
    }
  }

  #onResize(entries: readonly ResizeObserverEntry[]): void {
    const width: number = entries.at(-1)?.contentRect.width ?? this.#width;
    if (width === this.#width) {
      return;
    }
    this.#width = width;
    if (!this.isManual()) {
      this.#fit();
    }
  }

  #scrolledAncestors(): IgntTextareaScrollPosition[] {
    const scrolled: IgntTextareaScrollPosition[] = [];
    for (let element: Element | null = this.#element.parentElement; element !== null; element = element.parentElement) {
      if (element.scrollTop > 0) {
        scrolled.push({ element, scrollTop: element.scrollTop });
      }
    }
    return scrolled;
  }
}
