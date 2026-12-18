import figma, { html } from '@figma/code-connect/html';

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=5578-552', {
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
      true: "{ name: 'cat-space', variant: 'solid' }",
      false: undefined,
    }),
    prefixOpen: figma.boolean('showPrefix', { true: '<span igntFormFieldPrefix>', false: undefined }),
    prefixUnit: figma.boolean('showPrefix', { true: figma.string('unit'), false: undefined }),
    prefixClose: figma.boolean('showPrefix', { true: '</span>', false: undefined }),
    suffixOpen: figma.boolean('showSuffix', { true: '<span igntFormFieldSuffix>', false: undefined }),
    suffixUnit: figma.boolean('showSuffix', { true: figma.string('unit'), false: undefined }),
    suffixClose: figma.boolean('showSuffix', { true: '</span>', false: undefined }),
    trailing: figma.boolean('showTrailing', {
      true: html`<span igntFormFieldTrailing>EUR</span>`,
      false: undefined,
    }),
    align: figma.enum('align', {
      end: undefined,
      start: 'start',
    }),
    placeholder: figma.string('placeholder'),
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
    prefixOpen,
    prefixUnit,
    prefixClose,
    suffixOpen,
    suffixUnit,
    suffixClose,
    trailing,
    align,
    placeholder,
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
      [leadingIcon]="${leadingIcon}"
    >
      ${prefixOpen}${prefixUnit}${prefixClose}
      <input
        igntInput
        igntInputNumber
        type="text"
        inputNumberAlign="${align}"
        placeholder="${placeholder}"
        [required]="${label.required}"
        [disabled]="${disabled}"
        [readonly]="${readonly}"
      />
      ${suffixOpen}${suffixUnit}${suffixClose} ${trailing}
    </ignt-form-field>`,
  imports: [
    "import { IgntFormFieldComponent, IgntFormFieldPrefixDirective, IgntFormFieldSuffixDirective } from '@ignite/common/form-field'",
    "import { IgntInputDirective } from '@ignite/common/input'",
    "import { IgntInputNumberDirective } from '@ignite/common/input-number'",
  ],
});
