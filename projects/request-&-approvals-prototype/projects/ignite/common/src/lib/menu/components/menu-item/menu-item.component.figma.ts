import figma, { html } from '@figma/code-connect/html';

const props = {
  label: figma.string('label'),
  icon: figma.boolean('showLeading', {
    true: "{ name: 'pen', variant: 'light' }",
    false: undefined,
  }),
  description: figma.boolean('showDescription', {
    true: figma.string('description'),
    false: undefined,
  }),
  tag: figma.boolean('showBottom', {
    true: "{ label: 'Label' }",
    false: undefined,
  }),
  disabled: figma.enum('state', {
    rest: undefined,
    hover: undefined,
    focus: undefined,
    disabled: 'true',
  }),
};

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=16-15799', {
  variant: { selection: 'none' },
  props: {
    ...props,
    sentiment: figma.enum('sentiment', {
      default: undefined,
      danger: 'danger',
    }),
  },
  example: ({ label, icon, description, tag, disabled, sentiment }) =>
    html`<ignt-menu-item
      label="${label}"
      value="${label}"
      description="${description}"
      [tag]="${tag}"
      sentiment="${sentiment}"
      [icon]="${icon}"
      [disabled]="${disabled}"
    />`,
  imports: ["import { MENU } from '@ignite/common/menu'"],
});

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=16-15799', {
  variant: { selection: 'single' },
  props: {
    ...props,
    checked: figma.enum('checked', {
      true: 'true',
      false: undefined,
    }),
  },
  example: ({ label, icon, description, tag, disabled, checked }) =>
    html`<ignt-menu-item-radio
      label="${label}"
      value="${label}"
      description="${description}"
      [tag]="${tag}"
      [checked]="${checked}"
      [icon]="${icon}"
      [disabled]="${disabled}"
    />`,
  imports: ["import { MENU } from '@ignite/common/menu'"],
});
