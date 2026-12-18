import figma, { html } from '@figma/code-connect/html';

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=7186-720', {
  variant: { yAxes: 'single' },
  props: {
    yAxisName: figma.boolean('showYAxisName', { true: figma.string('yAxisName'), false: undefined }),
    wholeNumbers: figma.enum('wholeNumbers', { true: ', wholeNumbers: true', false: undefined }),
    xAxisName: figma.boolean('showXAxisName', { true: figma.string('xAxisName'), false: undefined }),
    showSymbol: figma.boolean('showSymbol', { true: undefined, false: 'false' }),
    showLegend: figma.boolean('showLegend', { true: undefined, false: 'false' }),
  },
  example: ({ yAxisName, wholeNumbers, xAxisName, showSymbol, showLegend }) =>
    html`<ignt-bar-line-chart
      [series]="series"
      [xAxisData]="xAxisData"
      [yAxes]="[{ name: '${yAxisName}', position: 'left'${wholeNumbers} }]"
      [xAxisConfig]="{ name: '${xAxisName}' }"
      [showSymbol]="${showSymbol}"
      [showLegend]="${showLegend}"
    ></ignt-bar-line-chart>`,
  imports: ["import { IgntBarLineChartComponent } from '@ignite/charts'"],
});

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=7186-720', {
  variant: { yAxes: 'dual' },
  props: {
    yAxisName: figma.boolean('showYAxisName', { true: figma.string('yAxisName'), false: undefined }),
    wholeNumbers: figma.enum('wholeNumbers', { true: ', wholeNumbers: true', false: undefined }),
    xAxisName: figma.boolean('showXAxisName', { true: figma.string('xAxisName'), false: undefined }),
    showSymbol: figma.boolean('showSymbol', { true: undefined, false: 'false' }),
    showLegend: figma.boolean('showLegend', { true: undefined, false: 'false' }),
    yAxis2Name: figma.boolean('showYAxis2Name', { true: figma.string('yAxis2Name'), false: undefined }),
  },
  example: ({ yAxisName, yAxis2Name, wholeNumbers, xAxisName, showSymbol, showLegend }) =>
    html`<ignt-bar-line-chart
      [series]="series"
      [xAxisData]="xAxisData"
      [yAxes]="[{ name: '${yAxisName}', position: 'left'${wholeNumbers} }, { name: '${yAxis2Name}', position: 'right' }]"
      [xAxisConfig]="{ name: '${xAxisName}' }"
      [showSymbol]="${showSymbol}"
      [showLegend]="${showLegend}"
    ></ignt-bar-line-chart>`,
  imports: ["import { IgntBarLineChartComponent } from '@ignite/charts'"],
});
