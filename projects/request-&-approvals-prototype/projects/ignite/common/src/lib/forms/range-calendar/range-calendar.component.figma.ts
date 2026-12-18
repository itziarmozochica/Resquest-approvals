import figma, { html } from '@figma/code-connect/html';

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=6013-483', {
  props: {
    presets: figma.boolean('showPresets', {
      true: undefined,
      false: '[]',
    }),
  },
  example: ({ presets }) =>
    html`<ignt-range-calendar [(start)]="start" [(end)]="end" [presets]="${presets}" (rangePicked)="onRangePicked($event)" />`,
  imports: ["import { IgntRangeCalendarComponent } from '@ignite/common/range-calendar'"],
});
