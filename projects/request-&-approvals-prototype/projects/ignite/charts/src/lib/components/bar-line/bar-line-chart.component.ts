import { ChangeDetectionStrategy, Component, computed, inject, input, InputSignal, LOCALE_ID, Signal } from '@angular/core';

import type { EChartsOption } from 'echarts';
import { BarChart, LineChart } from 'echarts/charts';
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import * as echarts from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { NgxEchartsDirective, provideEchartsCore } from 'ngx-echarts';

import { IgntChartAnimationsDirective, withIgntChartAnimations } from '../../directives/chart-animations/chart-animations.directive';
import { IgntChartColorsDirective, withIgntChartColors } from '../../directives/chart-colors/chart-colors.directive';
import { IgntChartLegendDirective, withIgntChartLegend } from '../../directives/chart-legend/chart-legend.directive';
import { IgntChartTooltipDirective, withIgntChartTooltip } from '../../directives/chart-tooltip/chart-tooltip.directive';
import { IgntBarLineSeries, IgntBarLineXAxisConfig, IgntBarLineYAxes } from '../../models/bar-line-chart';
import type { IgntChartDataHue } from '../../models/chart-data-hue';
import type { IgntChartTheme } from '../../models/chart-theme';
import { chartGrid } from '../../utils/chart-grid.util';
import { chartNumber } from '../../utils/chart-number.util';

echarts.use([BarChart, LineChart, GridComponent, LegendComponent, TooltipComponent, CanvasRenderer]);

/**
 * Bar and line combination chart for visualizing categorical data with one or two Y-axes.
 *
 * Shared inputs (animation, legend, tooltip) are provided by chart host directives
 * (see `directives/chart-*`) via `hostDirectives` and are not declared in this class.
 *
 * ### When to use
 * - Values per category shown as bars, as lines, or as both in the same chart
 * - Comparing a measure (bars) with a trend or a target (line)
 * - Two measures with different units: give each one its own Y-axis (`yAxes` with `left` and `right`)
 * - Charts that are read side by side: fix the scale with `min` and `max` in `yAxes`
 * - Series or categories that carry a fixed meaning (e.g. one colour per gender): name an fv data hue with `color` on
 *   a series, or with `colors` per bar
 *
 * ### When NOT to use
 * - The series are parts that add up to a total per category → use [Stacked Bar Chart](?path=/docs/components-charts-stacked-bar-chart--docs)
 * - The share of each category in one total → use [Pie](?path=/docs/components-charts-pie--docs) or [Doughnut](?path=/docs/components-charts-doughnut--docs)
 * - Two numeric measures per observation, with no category axis → use [Scatter](?path=/docs/components-charts-scatter--docs)
 * - A filled area under the line → use [Area](?path=/docs/components-charts-area--docs)
 *
 * ### Related
 * - [Stacked Bar Chart](?path=/docs/components-charts-stacked-bar-chart--docs) — bars stacked into a total per category
 * - [Area](?path=/docs/components-charts-area--docs) — a trend over categories drawn as a filled area
 * - [Scatter](?path=/docs/components-charts-scatter--docs) — two numeric measures per point, with no category axis
 *
 * @example
 * <ignt-bar-line-chart
 *   [series]="[{ name: 'Sales', type: 'bar', data: [150, 230] }, { name: 'Trend', type: 'line', data: [140, 200] }]"
 *   [xAxisData]="['Mon', 'Tue']"
 * />
 *
 * @see Storybook: Components / Data Visualization / Charts / Bar Line
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [withIgntChartAnimations(), withIgntChartColors(), withIgntChartLegend(), withIgntChartTooltip()],
  imports: [NgxEchartsDirective],
  providers: [provideEchartsCore({ echarts })],
  selector: 'ignt-bar-line-chart',
  standalone: true,
  styleUrl: './bar-line-chart.component.scss',
  templateUrl: './bar-line-chart.component.html',
})
export class IgntBarLineChartComponent {
  static readonly BAR_OPACITY_WHEN_MIXED = 0.4;

  readonly #chartAnimations = inject(IgntChartAnimationsDirective);
  readonly #chartColors = inject(IgntChartColorsDirective);
  readonly #chartLegend = inject(IgntChartLegendDirective);
  readonly #chartTooltip = inject(IgntChartTooltipDirective);
  readonly #locale = inject(LOCALE_ID);

  /**
   * Bar and/or line series to render. Each series takes the palette hue of its place in the series order unless it
   * names one with `color`; a bar series can also name a hue per bar with `colors`. See {@link IgntBarLineSeries}.
   */
  readonly series: InputSignal<IgntBarLineSeries[]> = input<IgntBarLineSeries[]>([]);

  /** Whether line series draw a dot at each data point. Turn it off when the points crowd the line. Bar series are unaffected. Defaults to `true`. */
  readonly showSymbol: InputSignal<boolean> = input<boolean>(true);

  /** Optional X-axis configuration: label name and rotation angle. See {@link IgntBarLineXAxisConfig}. */
  readonly xAxisConfig: InputSignal<IgntBarLineXAxisConfig | undefined> = input<IgntBarLineXAxisConfig | undefined>();

  /** Category labels displayed on the X-axis, in the same order as each series `data` array. */
  readonly xAxisData: InputSignal<string[]> = input<string[]>([]);

  /** One or two Y-axes. Use two for dual-axis charts (e.g. revenue + growth rate). Defaults to a single left axis. See {@link IgntBarLineYAxes}. */
  readonly yAxes: InputSignal<IgntBarLineYAxes> = input<IgntBarLineYAxes>([{ position: 'left' }]);

  static readonly WHOLE_NUMBERS_LOWEST_MAX = 5;

  static readonly X_AXIS_LABEL_MAX_WIDTH = 90;

  static readonly Y_AXIS_NAME_GAP = 44;

  /** ECharts theme built from the fv tokens, see {@link IgntChartColorsDirective.theme}. */
  protected readonly chartTheme: Signal<IgntChartTheme> = this.#chartColors.theme;

  readonly chartOptions: Signal<EChartsOption> = computed<EChartsOption>(() => {
    const isLegendAtBottom = (this.#chartLegend.legend().position ?? 'bottom') === 'bottom';
    const rotate = this.xAxisConfig()?.rotate ?? 0;
    // Push the centered axis title below rotated labels so it never overlaps them:
    // a label truncated to X_AXIS_LABEL_MAX_WIDTH projects sin(rotate) * width downwards.
    const nameGap = 28 + Math.round(Math.abs(Math.sin((rotate * Math.PI) / 180)) * IgntBarLineChartComponent.X_AXIS_LABEL_MAX_WIDTH);

    const baseTooltip = this.#chartTooltip.tooltipConfig('axis');
    const tooltip =
      'trigger' in baseTooltip
        ? { ...baseTooltip, valueFormatter: (value: unknown): string => chartNumber(value, this.#locale) }
        : baseTooltip;

    return {
      animation: this.#chartAnimations.animation(),
      grid: chartGrid({
        containAxisNames: this.yAxes().some(axis => Boolean(axis.name)),
        isLegendAtBottom,
        showLegend: this.#chartLegend.showLegend(),
      }),
      legend: this.#chartLegend.legendConfig(this.series().map(serie => serie.name)),
      series: this.#buildSeriesData(this.series()),
      tooltip,
      xAxis: {
        axisLabel: {
          hideOverlap: true,
          overflow: 'truncate',
          rotate,
          width: IgntBarLineChartComponent.X_AXIS_LABEL_MAX_WIDTH,
        },
        boundaryGap: true,
        data: this.xAxisData(),
        name: this.xAxisConfig()?.name,
        nameGap,
        nameLocation: 'middle',
        type: 'category',
      },
      yAxis: this.yAxes().map((axis, index) => ({
        // The second axis takes the first one's grid lines. Not with a fixed `max`, where the steps would not be round.
        alignTicks: index > 0 && axis.max === undefined,
        axisLabel: { formatter: (value: number): string => chartNumber(value, this.#locale) },
        // Not `minInterval: 1`: echarts ignores it on an axis with `alignTicks`.
        dataMax: axis.wholeNumbers ? IgntBarLineChartComponent.WHOLE_NUMBERS_LOWEST_MAX : undefined,
        dataMin: axis.wholeNumbers ? 0 : undefined, // Without it, echarts drops `dataMax` when the axis has no visible data.
        max: axis.max,
        min: axis.min,
        name: axis.name,
        nameGap: IgntBarLineChartComponent.Y_AXIS_NAME_GAP,
        nameLocation: 'middle',
        position: axis.position ?? 'left',
        type: 'value',
      })),
    };
  });

  #buildSeriesData(series: IgntBarLineSeries[]): EChartsOption['series'] {
    const total = series.length;
    const hasMixedTypes = series.some(serie => serie.type === 'bar') && series.some(serie => serie.type === 'line');

    return series.map((serie, index) => {
      const isBar = serie.type === 'bar';
      const color = this.#strokeColor(serie.color, index, total, serie.type);
      const itemColor = isBar && !hasMixedTypes ? this.#solidBarColor(serie.color, index, total) : color;
      const opacity = hasMixedTypes && isBar ? IgntBarLineChartComponent.BAR_OPACITY_WHEN_MIXED : undefined;

      return {
        data: isBar && serie.colors ? this.#coloredBarData(serie.data, serie.colors, hasMixedTypes) : serie.data,
        itemStyle: { color: itemColor, opacity },
        lineStyle: { color },
        name: serie.name,
        showSymbol: serie.type === 'line' ? this.showSymbol() : undefined,
        smooth: serie.type === 'line' ? (serie.smooth ?? false) : undefined,
        type: serie.type,
        yAxisIndex: serie.yAxisIndex ?? 0,
      };
    });
  }

  // A bar with a hue of its own takes the same fill as a whole series would: solid when bars are alone, and the
  // opaque stroke colour faded by the series' itemStyle opacity when bars share the chart with a line.
  #coloredBarData(
    data: (number | null)[],
    colors: (IgntChartDataHue | null)[],
    hasMixedTypes: boolean,
  ): (number | null | { itemStyle: { color: string | undefined }; value: number | null })[] {
    return data.map((value, index) => {
      // `at` because `colors` may be shorter than `data`; a bar past its end keeps the series colour.
      const hue = colors.at(index);

      if (hue === null || hue === undefined) {
        return value;
      }

      const color = hasMixedTypes ? this.#chartColors.resolveColor(hue, 'bar') : this.#chartColors.resolveFillColor(hue, 'bar');

      return { itemStyle: { color }, value };
    });
  }

  #solidBarColor(hue: IgntChartDataHue | undefined, index: number, total: number): string | undefined {
    return hue === undefined
      ? this.#chartColors.resolveSeriesFillColor(index, total, 'solid')
      : this.#chartColors.resolveFillColor(hue, 'bar');
  }

  #strokeColor(hue: IgntChartDataHue | undefined, index: number, total: number, variant: IgntBarLineSeries['type']): string | undefined {
    return hue === undefined ? this.#chartColors.resolveSeriesColor(index, total, variant) : this.#chartColors.resolveColor(hue, variant);
  }
}
