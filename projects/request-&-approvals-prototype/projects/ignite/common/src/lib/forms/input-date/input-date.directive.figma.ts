import figma, { html } from '@figma/code-connect/html';

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=5638-1514', {
  variant: { type: 'single' },
  props: {
    label: figma.nestedProps('label', {
      text: figma.string('label'),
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
    control: figma.boolean('showTime', {
      true: figma.enum('state', {
        rest: html`<ignt-input-date-time [formControl]="startsAt" />`,
        hover: html`<ignt-input-date-time [formControl]="startsAt" />`,
        active: html`<ignt-input-date-time [formControl]="startsAt" />`,
        warning: html`<ignt-input-date-time [formControl]="startsAt" />`,
        error: html`<ignt-input-date-time [formControl]="startsAt" />`,
        disabled: html`<ignt-input-date-time [formControl]="startsAt" />`,
        readonly: html`<ignt-input-date-time [formControl]="startsAt" inputDateTimeReadonly />`,
      }),
      false: figma.enum('state', {
        rest: html`<input igntInput igntInputDate type="date" [formControl]="date" />`,
        hover: html`<input igntInput igntInputDate type="date" [formControl]="date" />`,
        active: html`<input igntInput igntInputDate type="date" [formControl]="date" />`,
        warning: html`<input igntInput igntInputDate type="date" [formControl]="date" />`,
        error: html`<input igntInput igntInputDate type="date" [formControl]="date" />`,
        disabled: html`<input igntInput igntInputDate type="date" [formControl]="date" />`,
        readonly: html`<input igntInput igntInputDate type="date" [formControl]="date" readonly />`,
      }),
    }),
    trailing: figma.boolean('showTrailing', {
      true: html`<span igntFormFieldTrailing>CET</span>`,
      false: undefined,
    }),
  },
  example: ({ label, showLabel, labelPosition, size, footer, footerSizing, hasError, control, trailing }) =>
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
      [leadingIcon]="{ name: 'calendar', variant: 'light' }"
    >
      ${control} ${trailing}
    </ignt-form-field>`,
  imports: [
    "import { IgntFormFieldComponent } from '@ignite/common/form-field'",
    "import { IgntInputDirective } from '@ignite/common/input'",
    "import { IgntInputDateDirective } from '@ignite/common/input-date'",
    "import { IgntInputDateTimeComponent } from '@ignite/common/input-date-time'",
  ],
});
