import figma, { html } from '@figma/code-connect/html';

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=6315-716', {
  props: {
    label: figma.boolean('showLabel', {
      true: figma.nestedProps('label', {
        text: figma.string('label'),
        infoTooltip: figma.boolean('showInfoIcon', {
          true: 'More information',
          false: undefined,
        }),
      }),
      false: { text: 'Label', infoTooltip: undefined },
    }),
    showLabel: figma.boolean('showLabel', {
      true: undefined,
      false: 'false',
    }),
    orientation: figma.enum('orientation', {
      vertical: undefined,
      horizontal: 'horizontal',
    }),
    alignWithFields: figma.boolean('alignWithFields', {
      true: 'true',
      false: undefined,
    }),
    size: figma.enum('size', {
      large: undefined,
      medium: 'medium',
    }),
    message: figma.boolean('showFooter', {
      true: figma.nestedProps('message', {
        hint: figma.enum('sentiment', { neutral: figma.string('message') }),
        errorMessage: figma.enum('sentiment', { danger: figma.string('message') }),
      }),
      false: { hint: undefined, errorMessage: undefined },
    }),
    hasError: figma.enum('state', {
      error: 'true',
    }),
    disabled: figma.enum('state', {
      disabled: 'true',
    }),
    readonly: figma.enum('state', {
      readonly: 'true',
    }),
    options: figma.children(['checkbox', 'Checkbox']),
  },
  example: ({ label, showLabel, orientation, alignWithFields, size, message, hasError, disabled, readonly, options }) =>
    html`<ignt-checkbox-group
      label="${label.text}"
      [showLabel]="${showLabel}"
      infoTooltip="${label.infoTooltip}"
      orientation="${orientation}"
      [alignWithFields]="${alignWithFields}"
      size="${size}"
      hint="${message.hint}"
      errorMessage="${message.errorMessage}"
      [hasError]="${hasError}"
      [disabled]="${disabled}"
      [readonly]="${readonly}"
      [(value)]="value"
    >
      ${options}
    </ignt-checkbox-group>`,
  imports: ["import { IgntCheckboxComponent, IgntCheckboxGroupComponent } from '@ignite/common/checkbox'"],
});
