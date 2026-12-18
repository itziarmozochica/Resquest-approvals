import figma, { html } from '@figma/code-connect/html';

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=5957-534', {
  props: {
    hourCycle: figma.enum('hourCycle', {
      h23: undefined,
      h12: 'h12',
    }),
  },
  example: ({ hourCycle }) => html`<ignt-time-picker [(value)]="time" hourCycle="${hourCycle}" />`,
  imports: ["import { IgntTimePickerComponent } from '@ignite/common/time-picker'"],
});
