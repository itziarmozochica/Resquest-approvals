import type { Editor } from '@tiptap/core';

import { IgntRichTextEditorFeature } from '../models/enums/rich-text-editor-feature.enum';

const FORMAT_ACTIONS: Readonly<Partial<Record<IgntRichTextEditorFeature, (editor: Editor) => boolean>>> = {
  [IgntRichTextEditorFeature.Bold]: editor => editor.chain().focus().toggleBold().run(),
  [IgntRichTextEditorFeature.BulletList]: editor => editor.chain().focus().toggleBulletList().run(),
  [IgntRichTextEditorFeature.Clean]: editor => editor.chain().focus().unsetAllMarks().clearNodes().run(),
  [IgntRichTextEditorFeature.Italic]: editor => editor.chain().focus().toggleItalic().run(),
  [IgntRichTextEditorFeature.OrderedList]: editor => editor.chain().focus().toggleOrderedList().run(),
  [IgntRichTextEditorFeature.Strike]: editor => editor.chain().focus().toggleStrike().run(),
  [IgntRichTextEditorFeature.Underline]: editor => editor.chain().focus().toggleUnderline().run(),
};

/**
 * Runs the formatting command of a toolbar action, such as bold or a bullet list, on the editor. Returns `false` when
 * the action is not a formatting command.
 */
export function runIgntRichTextEditorFormatAction(editor: Editor, action: IgntRichTextEditorFeature): boolean {
  const run = FORMAT_ACTIONS[action];

  if (run === undefined) {
    return false;
  }

  run(editor);

  return true;
}
