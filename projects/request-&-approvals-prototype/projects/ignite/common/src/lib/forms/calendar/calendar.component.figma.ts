import figma, { html } from '@figma/code-connect/html';

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=6012-700', {
  props: {
    disabled: figma.enum('disabled', {
      true: 'true',
      false: undefined,
    }),
    presets: figma.boolean('showPresets', {
      true: undefined,
      false: '[]',
    }),
  },
  example: ({ disabled, presets }) =>
    html`<ignt-calendar [(value)]="value" [presets]="${presets}" [disabled]="${disabled}" (picked)="onPicked($event)" />`,
  imports: ["import { IgntCalendarComponent } from '@ignite/common/calendar'"],
});
