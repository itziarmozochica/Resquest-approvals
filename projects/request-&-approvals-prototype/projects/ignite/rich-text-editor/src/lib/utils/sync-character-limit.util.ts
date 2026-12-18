import type { Editor } from '@tiptap/core';

/**
 * Sets the limit of the editor's character count extension; `null` removes it. Does nothing without an editor or the
 * extension.
 */
export function syncIgntRichTextEditorCharacterLimit(editor: Editor | null, limit: number | null): void {
  const characterCountExtension = editor?.extensionManager.extensions.find(extension => extension.name === 'characterCount');

  if (!characterCountExtension) {
    return;
  }

  const options = characterCountExtension.options as { limit?: number | null | undefined };
  options.limit = limit ?? undefined;
}
