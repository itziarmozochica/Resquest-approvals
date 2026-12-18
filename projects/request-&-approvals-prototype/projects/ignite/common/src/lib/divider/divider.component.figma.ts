import figma, { html } from '@figma/code-connect/html';

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=49-25618', {
  props: {
    orientation: figma.enum('orientation', {
      horizontal: undefined,
      vertical: 'vertical',
    }),
    variant: figma.enum('variant', {
      solid: undefined,
      dashed: 'dashed',
    }),
    spacing: figma.enum('spacing', {
      none: undefined,
      small: 'small',
      medium: 'medium',
      large: 'large',
    }),
    label: figma.boolean('showLabel', {
      true: figma.string('label'),
      false: undefined,
    }),
  },
  example: ({ orientation, variant, spacing, label }) =>
    html`<ignt-divider orientation="${orientation}" variant="${variant}" spacing="${spacing}" label="${label}"></ignt-divider>`,
  imports: ["import { IgntDividerComponent } from '@ignite/common/divider'"],
});
