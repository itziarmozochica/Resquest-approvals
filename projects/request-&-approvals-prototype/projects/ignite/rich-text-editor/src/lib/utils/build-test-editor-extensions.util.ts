import type { AnyExtension } from '@tiptap/core';
import { ListKeymap } from '@tiptap/extension-list';
import { TextAlign } from '@tiptap/extension-text-align';
import { Dropcursor, Gapcursor, TrailingNode, UndoRedo } from '@tiptap/extensions';

import { buildParagraphExtension } from '../extensions/rich-text-editor-paragraph.extension';
import { DEFAULT_IGNT_RICH_TEXT_EDITOR_BLOCK_TAG, type IgntRichTextEditorBlockTag } from '../models/enums/rich-text-editor-block-tag.enum';
import { buildCoreExtensions } from './build-core-extensions.util';

export interface IgntRichTextEditorTestExtensionsOptions {
  blockTag?: IgntRichTextEditorBlockTag;
  listsEnabled?: boolean;
  textAlign?: boolean;
  textAlignDefaultLeft?: boolean;
}

export function buildTestEditorExtensions(options: IgntRichTextEditorTestExtensionsOptions = {}): AnyExtension[] {
  const blockTag: IgntRichTextEditorBlockTag = options.blockTag ?? DEFAULT_IGNT_RICH_TEXT_EDITOR_BLOCK_TAG;
  const extensions: AnyExtension[] = [
    ...buildCoreExtensions(),
    Dropcursor,
    Gapcursor,
    UndoRedo,
    TrailingNode,
    buildParagraphExtension(blockTag),
  ];

  if (options.listsEnabled) {
    extensions.push(ListKeymap);
  }

  if (options.textAlign) {
    extensions.push(
      TextAlign.configure({
        alignments: ['left', 'center', 'right'],
        defaultAlignment: options.textAlignDefaultLeft ? 'left' : null,
        types: ['heading', 'paragraph'],
      }),
    );
  }

  return extensions;
}
