import figma, { html } from '@figma/code-connect/html';

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=6258-360', {
  props: {
    label: figma.string('label'),
    value: figma.boolean('indeterminate', {
      true: undefined,
      false: '45',
    }),
    showLabel: figma.boolean('showLabel', {
      true: 'true',
      false: undefined,
    }),
    showValue: figma.boolean('showValue', {
      true: 'true',
      false: undefined,
    }),
    sentiment: figma.enum('sentiment', {
      brand: undefined,
      positive: 'positive',
      warning: 'warning',
      danger: 'danger',
      neutral: 'neutral',
      ai: 'ai',
    }),
    size: figma.enum('size', {
      medium: undefined,
      small: 'small',
    }),
    valuePosition: figma.enum('valuePosition', {
      end: undefined,
      top: 'top',
    }),
  },
  example: ({ label, value, showLabel, showValue, sentiment, size, valuePosition }) =>
    html`<ignt-progress-bar
      label="${label}"
      sentiment="${sentiment}"
      size="${size}"
      valuePosition="${valuePosition}"
      [value]="${value}"
      [showLabel]="${showLabel}"
      [showValue]="${showValue}"
    ></ignt-progress-bar>`,
  imports: ["import { IgntProgressBarComponent } from '@ignite/common/progress-bar'"],
});
