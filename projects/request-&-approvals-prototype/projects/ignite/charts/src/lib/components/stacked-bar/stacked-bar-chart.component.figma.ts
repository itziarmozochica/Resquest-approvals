import figma, { html } from '@figma/code-connect/html';

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=7189-631', {
  props: {
    normalized: figma.enum('normalized', { true: 'true', false: undefined }),
    showTotals: figma.boolean('showTotals', { true: 'true', false: undefined }),
    showLegend: figma.boolean('showLegend', { true: undefined, false: 'false' }),
  },
  example: ({ normalized, showTotals, showLegend }) =>
    html`<ignt-stacked-bar-chart
      [categories]="categories"
      [series]="series"
      [normalized]="${normalized}"
      [showTotals]="${showTotals}"
      [showLegend]="${showLegend}"
    ></ignt-stacked-bar-chart>`,
  imports: ["import { IgntStackedBarChartComponent } from '@ignite/charts'"],
});
