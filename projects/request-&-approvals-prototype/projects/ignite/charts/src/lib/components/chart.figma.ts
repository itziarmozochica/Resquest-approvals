import figma, { html } from '@figma/code-connect/html';

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=6841-459', {
  variant: { type: 'area' },
  props: {
    showLegend: figma.boolean('showLegend', { true: undefined, false: 'false' }),
  },
  example: ({ showLegend }) =>
    html`<ignt-area-chart [categories]="categories" [series]="series" [showLegend]="${showLegend}"></ignt-area-chart>`,
  imports: ["import { IgntAreaChartComponent } from '@ignite/charts'"],
});

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=6841-459', {
  variant: { type: 'pie' },
  props: {
    showLegend: figma.boolean('showLegend', { true: undefined, false: 'false' }),
  },
  example: ({ showLegend }) => html`<ignt-pie-chart [data]="data" [showLegend]="${showLegend}"></ignt-pie-chart>`,
  imports: ["import { IgntPieChartComponent } from '@ignite/charts'"],
});

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=6841-459', {
  variant: { type: 'doughnut' },
  props: {
    showLegend: figma.boolean('showLegend', { true: undefined, false: 'false' }),
  },
  example: ({ showLegend }) => html`<ignt-doughnut-chart [data]="data" [showLegend]="${showLegend}"></ignt-doughnut-chart>`,
  imports: ["import { IgntDoughnutChartComponent } from '@ignite/charts'"],
});

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=6841-459', {
  variant: { type: 'radar' },
  props: {
    showLegend: figma.boolean('showLegend', { true: undefined, false: 'false' }),
  },
  example: ({ showLegend }) =>
    html`<ignt-radar-chart [indicators]="indicators" [series]="series" [showLegend]="${showLegend}"></ignt-radar-chart>`,
  imports: ["import { IgntRadarChartComponent } from '@ignite/charts'"],
});

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=6841-459', {
  variant: { type: 'scatter' },
  props: {
    showLegend: figma.boolean('showLegend', { true: undefined, false: 'false' }),
  },
  example: ({ showLegend }) =>
    html`<ignt-scatter-chart datasetLabel="Dataset" [data]="data" [showLegend]="${showLegend}"></ignt-scatter-chart>`,
  imports: ["import { IgntScatterChartComponent } from '@ignite/charts'"],
});

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=6841-459', {
  variant: { type: 'calendar-heatmap' },
  example: () => html`<ignt-calendar-heatmap-chart [calendarConfig]="calendarConfig" [data]="data"></ignt-calendar-heatmap-chart>`,
  imports: ["import { IgntCalendarHeatmapChartComponent } from '@ignite/charts'"],
});
