import figma, { html } from '@figma/code-connect/html';

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=5638-1084', {
  props: {
    label: figma.nestedProps('label', {
      text: figma.string('label'),
      required: figma.boolean('showRequiredIndicator', {
        true: 'true',
        false: undefined,
      }),
      infoTooltip: figma.boolean('showInfoIcon', {
        true: 'More information',
        false: undefined,
      }),
    }),
    showLabel: figma.boolean('showLabel', {
      true: undefined,
      false: 'false',
    }),
    labelPosition: figma.enum('labelPosition', {
      outside: undefined,
      inside: 'inside',
    }),
    size: figma.enum('size', {
      large: undefined,
      medium: 'medium',
    }),
    footerSizing: figma.boolean('showFooter', {
      true: undefined,
      false: 'dynamic',
    }),
    footer: figma.boolean('showFooter', {
      true: figma.nestedProps('footer', {
        message: figma.boolean('showMessage', {
          true: figma.nestedProps('message', {
            hint: figma.enum('sentiment', { neutral: figma.string('message') }),
            errorMessage: figma.enum('sentiment', { danger: figma.string('message') }),
            warningMessage: figma.enum('sentiment', { warning: figma.string('message') }),
            positiveMessage: figma.enum('sentiment', { positive: figma.string('message') }),
          }),
          false: { hint: undefined, errorMessage: undefined, warningMessage: undefined, positiveMessage: undefined },
        }),
      }),
      false: {
        message: { hint: undefined, errorMessage: undefined, warningMessage: undefined, positiveMessage: undefined },
      },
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
    leadingIcon: figma.boolean('showLeadingIcon', {
      true: "{ name: 'clock', variant: 'light' }",
      false: undefined,
    }),
    trailing: figma.boolean('showTrailing', {
      true: html`<span igntFormFieldTrailing>CET</span>`,
      false: undefined,
    }),
    value: figma.enum('filled', {
      true: figma.string('value'),
      false: undefined,
    }),
  },
  example: ({ label, showLabel, labelPosition, size, footer, footerSizing, hasError, disabled, readonly, leadingIcon, trailing, value }) =>
    html`<ignt-form-field
      label="${label.text}"
      [showLabel]="${showLabel}"
      labelPosition="${labelPosition}"
      size="${size}"
      footerSizing="${footerSizing}"
      hint="${footer.message.hint}"
      infoTooltip="${label.infoTooltip}"
      errorMessage="${footer.message.errorMessage}"
      warningMessage="${footer.message.warningMessage}"
      positiveMessage="${footer.message.positiveMessage}"
      [hasError]="${hasError}"
      [leadingIcon]="${leadingIcon}"
    >
      <input
        igntInput
        igntInputTime
        type="time"
        value="${value}"
        [required]="${label.required}"
        [disabled]="${disabled}"
        [readonly]="${readonly}"
      />
      ${trailing}
    </ignt-form-field>`,
  imports: [
    "import { IgntFormFieldComponent } from '@ignite/common/form-field'",
    "import { IgntInputDirective } from '@ignite/common/input'",
    "import { IgntInputTimeDirective } from '@ignite/common/input-time'",
  ],
});
