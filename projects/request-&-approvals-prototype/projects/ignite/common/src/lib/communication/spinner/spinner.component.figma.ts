import figma, { html } from '@figma/code-connect/html';

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=6617-86', {
  props: {
    label: figma.string('label'),
    showLabel: figma.boolean('showLabel', {
      true: 'true',
      false: undefined,
    }),
    size: figma.enum('size', {
      large: 'large',
      medium: undefined,
      small: 'small',
    }),
    overlay: figma.enum('overlay', {
      true: 'true',
      false: undefined,
    }),
    sentiment: figma.enum('sentiment', {
      brand: undefined,
      ai: 'ai',
    }),
  },
  example: ({ label, showLabel, size, overlay, sentiment }) =>
    html`<ignt-spinner
      label="${label}"
      sentiment="${sentiment}"
      size="${size}"
      [overlay]="${overlay}"
      [showLabel]="${showLabel}"
    ></ignt-spinner>`,
  imports: ["import { IgntSpinnerComponent } from '@ignite/common/spinner'"],
});
