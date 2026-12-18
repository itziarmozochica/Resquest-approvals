import figma, { html } from '@figma/code-connect/html';

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=16-13587', {
  props: {
    label: figma.string('label'),
    value: figma.string('label'),
    description: figma.boolean('showDescription', {
      true: figma.string('description'),
      false: undefined,
    }),
    disabled: figma.enum('state', {
      disabled: 'true',
    }),
  },
  example: ({ label, value, description, disabled }) =>
    html`<ignt-radio label="${label}" description="${description}" value="${value}" [disabled]="${disabled}" />`,
  imports: ["import { IgntRadioComponent } from '@ignite/common/radio-group'"],
});
