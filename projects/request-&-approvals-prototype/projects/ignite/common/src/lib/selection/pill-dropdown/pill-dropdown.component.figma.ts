import figma, { html } from '@figma/code-connect/html';

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=16-12504', {
  variant: { interaction: 'dropdown' },
  props: {
    label: figma.string('value'),
    size: figma.enum('size', {
      large: undefined,
      medium: 'medium',
      small: 'small',
    }),
    checked: figma.enum('checked', {
      true: 'true',
      false: undefined,
    }),
    disabled: figma.enum('disabled', {
      true: 'true',
      false: undefined,
    }),
    icon: figma.boolean('showIcon', {
      true: "{ name: 'cat-space', variant: 'solid' }",
      false: undefined,
    }),
  },
  example: ({ label, size, checked, disabled, icon }) =>
    html`<ignt-pill-dropdown
      label="${label}"
      size="${size}"
      [icon]="${icon}"
      [checked]="${checked}"
      [disabled]="${disabled}"
      [menu]="menu"
    />`,
  imports: ["import { IgntPillDropdownComponent } from '@ignite/common/pill-dropdown'"],
});
