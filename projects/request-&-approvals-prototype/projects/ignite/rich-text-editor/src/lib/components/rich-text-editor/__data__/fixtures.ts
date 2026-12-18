import { IGNT_RICH_TEXT_EDITOR_PRESET_MINIMAL } from '../../../models/constants/rich-text-editor-presets.const';
import { IgntRichTextEditorFeature } from '../../../models/enums/rich-text-editor-feature.enum';

export const featuresWithSourceHtml: ReadonlySet<IgntRichTextEditorFeature> = new Set([
  ...IGNT_RICH_TEXT_EDITOR_PRESET_MINIMAL,
  IgntRichTextEditorFeature.SourceHtml,
]);

export const featuresWithLink: ReadonlySet<IgntRichTextEditorFeature> = new Set([
  ...IGNT_RICH_TEXT_EDITOR_PRESET_MINIMAL,
  IgntRichTextEditorFeature.Link,
]);

export const featuresWithImage: ReadonlySet<IgntRichTextEditorFeature> = new Set([
  ...IGNT_RICH_TEXT_EDITOR_PRESET_MINIMAL,
  IgntRichTextEditorFeature.Image,
]);
