import { LiveAnnouncer } from '@angular/cdk/a11y';
import { Clipboard } from '@angular/cdk/clipboard';
import { Directive, inject, input, output } from '@angular/core';

import { IgntCopyToClipboardTranslationsDirective } from './copy-to-clipboard-translations.directive';

/**
 * Copies a value to the clipboard when its host is clicked, announces the result to assistive technology and emits it.
 * Works on any clickable host: a button, an icon button, a link. The directive adds no visuals, so showing a "copied"
 * state is up to the host, driven by `copied`.
 *
 * ### When to use
 * - Copy an identifier, a URL or a secret next to the value it belongs to
 * - Copy a value from an icon button inside a table row
 * - Copy with a confirmation the consumer chooses (icon swap, toast), reacting to `copied`
 *
 * ### When NOT to use
 * - Copying text the user selected → leave it to the browser
 * - Reading from the clipboard (paste) → use the native paste event
 *
 * ### Accessibility
 * The result of each copy is announced through a polite live region: "Copied to clipboard" or "Could not copy to
 * clipboard". Translate both with `IGNT_COPY_TO_CLIPBOARD_TRANSLATIONS`. The directive listens to `click` only and
 * adds no role, no name and no keyboard handling, so the host has to be a native button or link with its own name.
 *
 * ### Related
 * **Alternatives**
 * - [Button](?path=/docs/components-button--docs): the usual host when the action needs a visible label
 * - [Toast](?path=/docs/components-toast--docs): visible confirmation, shown by the consumer from `copied`
 */
@Directive({
  host: {
    '(click)': 'onClick()',
  },
  hostDirectives: [IgntCopyToClipboardTranslationsDirective],
  selector: '[igntCopyToClipboard]',
  standalone: true,
})
export class IgntCopyToClipboardDirective {
  /**
   * Text copied to the clipboard on click.
   */
  readonly igntCopyToClipboard = input.required<string>();

  /**
   * Emitted after every copy attempt. `true` when the text reached the clipboard, `false` when the browser refused it.
   */
  readonly copied = output<boolean>();

  readonly #clipboard = inject(Clipboard);
  readonly #liveAnnouncer = inject(LiveAnnouncer);
  readonly #translations = inject(IgntCopyToClipboardTranslationsDirective).translations;

  protected async onClick(): Promise<void> {
    const succeeded = this.#clipboard.copy(this.igntCopyToClipboard());
    const translations = this.#translations();

    this.copied.emit(succeeded);
    await this.#liveAnnouncer.announce(succeeded ? translations.copied : translations.failed, 'polite');
  }
}
