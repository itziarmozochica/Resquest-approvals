import { ChangeDetectionStrategy, Component, computed, inject, input, InputSignal, Signal } from '@angular/core';

import type { EChartsOption, LineSeriesOption } from 'echarts';
import { LineChart } from 'echarts/charts';
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import * as echarts from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { NgxEchartsDirective, provideEchartsCore } from 'ngx-echarts';

import { IgntChartAnimationsDirective, withIgntChartAnimations } from '../../directives/chart-animations/chart-animations.directive';
import { IgntChartColorsDirective, withIgntChartColors } from '../../directives/chart-colors/chart-colors.directive';
import { IgntChartLegendDirective, withIgntChartLegend } from '../../directives/chart-legend/chart-legend.directive';
import { IgntChartTooltipDirective, withIgntChartTooltip } from '../../directives/chart-tooltip/chart-tooltip.directive';
import { IgntAreaSeries } from '../../models/area-chart';
import type { IgntChartTheme } from '../../models/chart-theme';
import { chartGrid } from '../../utils/chart-grid.util';

echarts.use([LineChart, GridComponent, LegendComponent, TooltipComponent, CanvasRenderer]);

/**
 * Area chart component for visualizing trends over categories.
 *
 * Shared inputs (animation, legend, tooltip) and the color palette are provided by chart
 * host directives (see `directives/ignt-chart-*`) via `hostDirectives` and are not declared
 * in this class.
 *
 * ### When to use
 * - One or more numeric series over ordered categories, such as days or months
 * - The question is how a value rises and falls, not the exact value of one point
 * - A series with missing points: a `null` value leaves a gap in the area
 *
 * ### When NOT to use
 * - The series are parts that add up to a total per category (areas overlap, they are not stacked) → use [Stacked Bar Chart](?path=/docs/components-charts-stacked-bar-chart--docs)
 * - Bars, plain lines without a fill, or two measures on different Y-axes → use [Bar Line](?path=/docs/components-charts-bar-line--docs)
 * - The relation between two numeric measures → use [Scatter](?path=/docs/components-charts-scatter--docs)
 * - One value per day across a whole year → use [Calendar Heatmap](?path=/docs/components-charts-calendar-heatmap--docs)
 *
 * ### Related
 * - [Bar Line](?path=/docs/components-charts-bar-line--docs) — bars and lines over the same kind of category axis, with an optional second Y-axis
 * - [Stacked Bar Chart](?path=/docs/components-charts-stacked-bar-chart--docs) — series that add up to a total per category
 * - [Calendar Heatmap](?path=/docs/components-charts-calendar-heatmap--docs) — one value per day across a calendar range
 *
 * @example
 * <ignt-area-chart
 *   [categories]="['Mon', 'Tue', 'Wed']"
 *   [series]="[{ name: 'Series', data: [820, 932, 901] }]"
 * />
 *
 * @see Storybook: Components / Data Visualization / Area Chart
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [withIgntChartAnimations(), withIgntChartColors(), withIgntChartLegend(), withIgntChartTooltip()],
  imports: [NgxEchartsDirective],
  providers: [provideEchartsCore({ echarts })],
  selector: 'ignt-area-chart',
  standalone: true,
  styleUrl: './area-chart.component.scss',
  templateUrl: './area-chart.component.html',
})
export class IgntAreaChartComponent {
  readonly #chartAnimations = inject(IgntChartAnimationsDirective);
  readonly #chartColors = inject(IgntChartColorsDirective);
  readonly #chartLegend = inject(IgntChartLegendDirective);
  readonly #chartTooltip = inject(IgntChartTooltipDirective);

  /** Category labels for the x-axis. */
  readonly categories: InputSignal<string[]> = input<string[]>([]);

  /** Data series to display. See {@link IgntAreaSeries}. */
  readonly series: InputSignal<IgntAreaSeries[]> = input<IgntAreaSeries[]>([]);

  /** ECharts theme built from the fv tokens, see {@link IgntChartColorsDirective.theme}. */
  protected readonly chartTheme: Signal<IgntChartTheme> = this.#chartColors.theme;

  /** Resolved chart options consumed by the underlying rendering library. */
  readonly chartOptions: Signal<EChartsOption> = computed<EChartsOption>(() => {
    const categories = this.categories();
    const series = this.series();
    const isLegendAtBottom = (this.#chartLegend.legend().position ?? 'bottom') === 'bottom';

    return {
      animation: this.#chartAnimations.animation(),
      grid: chartGrid({ isLegendAtBottom, showLegend: this.#chartLegend.showLegend() }),
      legend: this.#chartLegend.legendConfig(series.map(seriesItem => seriesItem.name)),
      series: this.#buildSeries(series),
      tooltip: this.#chartTooltip.tooltipConfig('axis'),
      xAxis: {
        boundaryGap: false,
        data: categories,
        type: 'category',
      },
      yAxis: {
        type: 'value',
      },
    };
  });

  #buildSeries(series: IgntAreaSeries[]): LineSeriesOption[] {
    const total = series.length;

    return series.map((serie, index) => {
      const lineColor = this.#chartColors.resolveSeriesColor(index, total, 'line');
      const areaColor = this.#chartColors.resolveSeriesFillColor(index, total, 'area');

      return {
        areaStyle: { color: areaColor, opacity: 1 },
        data: serie.data,
        itemStyle: { color: lineColor },
        lineStyle: { color: lineColor },
        name: serie.name,
        type: 'line',
      };
    });
  }
}
