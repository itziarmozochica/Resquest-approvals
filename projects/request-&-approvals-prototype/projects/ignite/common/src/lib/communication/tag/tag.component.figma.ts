import figma, { html } from '@figma/code-connect/html';

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=5490-1648', {
  props: {
    label: figma.textContent('label'),
    icon: figma.boolean('showIcon', {
      true: "{ name: 'cat-space', variant: 'solid' }",
      false: undefined,
    }),
    showDot: figma.boolean('showDot', {
      true: 'true',
      false: undefined,
    }),
    trailingIcon: figma.boolean('showTrailingIcon', {
      true: "{ name: 'cat-space', variant: 'solid' }",
      false: undefined,
    }),
    color: figma.enum('color', {
      gray: undefined,
      brand: 'brand',
      blue: 'blue',
      indigo: 'indigo',
      cyan: 'cyan',
      teal: 'teal',
      purple: 'purple',
      pink: 'pink',
      red: 'red',
      orange: 'orange',
      yellow: 'yellow',
      green: 'green',
      black: 'black',
    }),
    variant: figma.enum('variant', {
      weak: undefined,
      strong: 'strong',
      outline: 'outline',
    }),
    size: figma.enum('size', {
      medium: undefined,
      small: 'small',
    }),
    disabled: figma.enum('disabled', {
      false: undefined,
      true: 'true',
    }),
  },
  example: ({ label, icon, showDot, trailingIcon, color, variant, size, disabled }) =>
    html`<ignt-tag
      label="${label}"
      color="${color}"
      variant="${variant}"
      size="${size}"
      [icon]="${icon}"
      [showDot]="${showDot}"
      [trailingIcon]="${trailingIcon}"
      [disabled]="${disabled}"
    ></ignt-tag>`,
  imports: ["import { IgntTagComponent } from '@ignite/common/tag'"],
});
