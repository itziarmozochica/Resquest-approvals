import figma, { html } from '@figma/code-connect/html';

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=35-1934', {
  props: {
    label: figma.string('label'),
    leadingIcon: figma.boolean('showLeadingIcon', {
      true: "{ name: 'ticket-alt', variant: 'light' }",
      false: undefined,
    }),
    count: figma.boolean('showCount', {
      true: figma.nestedProps('count', {
        value: figma.textContent('count'),
      }),
      false: { value: undefined },
    }),
    disabled: figma.enum('state', {
      rest: undefined,
      hover: undefined,
      focus: undefined,
      disabled: 'true',
    }),
  },
  example: ({ label, leadingIcon, count, disabled }) =>
    html`<button
      igntTab
      type="button"
      label="${label}"
      value="${label}"
      [leadingIcon]="${leadingIcon}"
      [count]="${count.value}"
      [disabled]="${disabled}"
    ></button>`,
  imports: ["import { IgntTabComponent } from '@ignite/common/tabs'"],
});
