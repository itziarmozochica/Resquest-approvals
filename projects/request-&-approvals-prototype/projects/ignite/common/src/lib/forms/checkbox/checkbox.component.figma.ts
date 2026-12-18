import figma, { html } from '@figma/code-connect/html';

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=16-9614', {
  props: {
    label: figma.boolean('showLabel', {
      true: figma.string('label'),
      false: undefined,
    }),
    ariaLabel: figma.boolean('showLabel', {
      true: undefined,
      false: figma.string('label'),
    }),
    description: figma.boolean('showDescription', {
      true: figma.string('description'),
      false: undefined,
    }),
    size: figma.enum('size', {
      large: undefined,
      medium: 'medium',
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
    checked: figma.enum('checked', {
      false: undefined,
      true: 'true',
      indeterminate: undefined,
    }),
    indeterminate: figma.enum('checked', {
      false: undefined,
      true: undefined,
      indeterminate: 'true',
    }),
  },
  example: ({ label, ariaLabel, description, size, disabled, readonly, hasError, message, checked, indeterminate }) =>
    html`<ignt-checkbox
      label="${label}"
      ariaLabel="${ariaLabel}"
      description="${description}"
      size="${size}"
      errorMessage="${message.text}"
      [hasError]="${hasError}"
      [checked]="${checked}"
      [indeterminate]="${indeterminate}"
      [disabled]="${disabled}"
      [readonly]="${readonly}"
    />`,
  imports: ["import { IgntCheckboxComponent } from '@ignite/common/checkbox'"],
});
