import figma, { html } from '@figma/code-connect/html';

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=16-12504', {
  variant: { interaction: 'toggle' },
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
    showCloseButton: figma.boolean('closeButton', {
      true: 'true',
      false: undefined,
    }),
    tag: figma.boolean('showTag', {
      true: html`<ignt-tag color="black" label="Default" size="small" variant="strong" />`,
      false: undefined,
    }),
  },
  example: ({ label, size, checked, disabled, icon, showCloseButton, tag }) =>
    html`<ignt-pill-button
      label="${label}"
      value="${label}"
      size="${size}"
      [icon]="${icon}"
      [checked]="${checked}"
      [disabled]="${disabled}"
      [showCloseButton]="${showCloseButton}"
    >
      ${tag}
    </ignt-pill-button>`,
  imports: ["import { IgntPillButtonComponent } from '@ignite/common/pill-button'"],
});

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=16-12504', {
  variant: { interaction: 'none' },
  props: {
    label: figma.string('value'),
    size: figma.enum('size', {
      large: undefined,
      medium: 'medium',
      small: 'small',
    }),
    disabled: figma.enum('disabled', {
      true: 'true',
      false: undefined,
    }),
    icon: figma.boolean('showIcon', {
      true: "{ name: 'cat-space', variant: 'solid' }",
      false: undefined,
    }),
    showCloseButton: figma.boolean('closeButton', {
      true: 'true',
      false: undefined,
    }),
    tag: figma.boolean('showTag', {
      true: html`<ignt-tag color="black" label="Default" size="small" variant="strong" />`,
      false: undefined,
    }),
  },
  example: ({ label, size, disabled, icon, showCloseButton, tag }) =>
    html`<ignt-pill-button
      label="${label}"
      size="${size}"
      [icon]="${icon}"
      [interactive]="false"
      [disabled]="${disabled}"
      [showCloseButton]="${showCloseButton}"
    >
      ${tag}
    </ignt-pill-button>`,
  imports: ["import { IgntPillButtonComponent } from '@ignite/common/pill-button'"],
});
