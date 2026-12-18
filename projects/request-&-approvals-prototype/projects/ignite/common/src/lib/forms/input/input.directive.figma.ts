import figma, { html } from '@figma/code-connect/html';

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=5527-349', {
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
        characterLimit: figma.boolean('showCounter', {
          true: '60',
          false: undefined,
        }),
      }),
      false: {
        message: { hint: undefined, errorMessage: undefined, warningMessage: undefined, positiveMessage: undefined },
        characterLimit: undefined,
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
      true: "{ name: 'cat-space', variant: 'solid' }",
      false: undefined,
    }),
    trailing: figma.boolean('showTrailing', {
      true: html`<span igntFormFieldTrailing>EUR</span>`,
      false: undefined,
    }),
    placeholder: figma.enum('filled', {
      false: figma.string('placeholder'),
      true: undefined,
    }),
    value: figma.enum('filled', {
      true: figma.textContent('value'),
      false: undefined,
    }),
  },
  example: ({
    label,
    showLabel,
    labelPosition,
    size,
    footer,
    footerSizing,
    hasError,
    disabled,
    readonly,
    leadingIcon,
    trailing,
    placeholder,
    value,
  }) =>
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
      [characterLimit]="${footer.characterLimit}"
      [leadingIcon]="${leadingIcon}"
    >
      <input
        igntInput
        placeholder="${placeholder}"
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
  ],
});
