import figma, { html } from '@figma/code-connect/html';

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=6073-3168', {
  props: {
    placeholder: figma.string('placeholder'),
    readonly: figma.enum('state', {
      readonly: 'true',
    }),
    hasError: figma.enum('state', {
      error: 'true',
    }),
    footer: figma.boolean('showFooter', {
      true: figma.nestedProps('footer', {
        message: figma.boolean('showMessage', {
          true: figma.nestedProps('message', {
            hint: figma.enum('sentiment', { neutral: figma.string('message') }),
            errorMessage: figma.enum('sentiment', { danger: figma.string('message') }),
            warningMessage: figma.enum('sentiment', { warning: figma.string('message') }),
          }),
          false: { hint: undefined, errorMessage: undefined, warningMessage: undefined },
        }),
      }),
      false: { message: { hint: undefined, errorMessage: undefined, warningMessage: undefined } },
    }),
  },
  example: ({ placeholder, readonly, hasError, footer }) =>
    html`<ignt-rich-text-editor
      [formControl]="description"
      [features]="features"
      placeholder="${placeholder}"
      hint="${footer.message.hint}"
      errorMessage="${footer.message.errorMessage}"
      warningMessage="${footer.message.warningMessage}"
      [hasError]="${hasError}"
      [readonly]="${readonly}"
    />`,
  imports: ["import { IgntRichTextEditorComponent } from '@ignite/rich-text-editor'"],
});
