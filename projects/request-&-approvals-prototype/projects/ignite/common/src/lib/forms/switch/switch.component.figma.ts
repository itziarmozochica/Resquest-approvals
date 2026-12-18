import figma, { html } from '@figma/code-connect/html';

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/ignt.components?node-id=16-13797', {
  props: {
    label: figma.boolean('showLabel', {
      true: figma.string('label'),
      false: undefined,
    }),
    ariaLabel: figma.boolean('showLabel', {
      true: undefined,
      false: figma.string('label'),
    }),
    description: figma.boolean('showLabel', {
      true: figma.boolean('showDescription', {
        true: figma.string('description'),
        false: undefined,
      }),
      false: undefined,
    }),
    checked: figma.enum('checked', {
      true: 'true',
      false: undefined,
    }),
    disabled: figma.enum('state', {
      disabled: 'true',
    }),
    readonly: figma.enum('state', {
      readonly: 'true',
    }),
    hasError: figma.enum('state', {
      error: 'true',
    }),
    message: figma.enum('state', {
      rest: { text: undefined },
      hover: { text: undefined },
      focus: { text: undefined },
      readonly: { text: undefined },
      disabled: { text: undefined },
      error: figma.boolean('showMessage', {
        true: figma.nestedProps('message', {
          text: figma.string('message'),
        }),
        false: { text: undefined },
      }),
    }),
  },
  example: ({ label, ariaLabel, description, checked, disabled, readonly, hasError, message }) =>
    html`<ignt-switch
      label="${label}"
      description="${description}"
      ariaLabel="${ariaLabel}"
      errorMessage="${message.text}"
      [hasError]="${hasError}"
      [checked]="${checked}"
      [disabled]="${disabled}"
      [readonly]="${readonly}"
    />`,
  imports: ["import { IgntSwitchComponent } from '@ignite/common/switch'"],
});
