import { ChangeDetectionStrategy, Component, computed, inject, input, InputSignal, Signal } from '@angular/core';

import type { BarSeriesOption, EChartsOption, TooltipComponentOption } from 'echarts';
import { BarChart } from 'echarts/charts';
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import * as echarts from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { NgxEchartsDirective, provideEchartsCore } from 'ngx-echarts';

import { IgntChartAnimationsDirective, withIgntChartAnimations } from '../../directives/chart-animations/chart-animations.directive';
import { IgntChartColorsDirective, withIgntChartColors } from '../../directives/chart-colors/chart-colors.directive';
import { IgntChartLegendDirective, withIgntChartLegend } from '../../directives/chart-legend/chart-legend.directive';
import { IgntChartTooltipDirective, withIgntChartTooltip } from '../../directives/chart-tooltip/chart-tooltip.directive';
import type { IgntChartTheme } from '../../models/chart-theme';
import { IgntStackedBarChartSeries } from '../../models/stacked-bar-chart';
import {
  formatStackedBarShare,
  formatStackedBarTotal,
  formatStackedBarValue,
  formatStackedBarValueAndShare,
} from '../../utils/stacked-bar-label.util';

echarts.use([BarChart, GridComponent, LegendComponent, TooltipComponent, CanvasRenderer]);

const barWidth = '60%';
const barGrid = { bottom: 60, left: 80, right: 80, top: 60 } as const;

/**
 * Stacked bar chart component for comparing categorical data across multiple series.
 *
 * Supports normalization (100% stacked) and horizontal orientation.
 * Shared inputs are provided by chart host directives (see `directives/ignt-chart-*`)
 * via `hostDirectives` and are not declared in this class.
 *
 * ### When to use
 * - Several series that add up to a total per category
 * - Comparing shares across categories: `normalized` scales every bar to 100%
 * - Several stacks side by side in each category: give the series a `stack` key
 * - Categories that read better as rows: set `orientation` to `horizontal`
 *
 * ### When NOT to use
 * - Bars that must not be stacked, or bars combined with a line → use [Bar Line](?path=/docs/components-charts-bar-line--docs)
 * - The share of each category in one single total → use [Pie](?path=/docs/components-charts-pie--docs) or [Doughnut](?path=/docs/components-charts-doughnut--docs)
 * - A trend over ordered categories for one or a few series → use [Area](?path=/docs/components-charts-area--docs)
 *
 * ### Related
 * - [Bar Line](?path=/docs/components-charts-bar-line--docs) — bars side by side or combined with lines, with an optional second Y-axis
 * - [Pie](?path=/docs/components-charts-pie--docs) — shares of one single total
 * - [Doughnut](?path=/docs/components-charts-doughnut--docs) — shares of one single total, drawn as a ring
 * - [Area](?path=/docs/components-charts-area--docs) — a trend over ordered categories
 *
 * @example
 * <ignt-stacked-bar-chart
 *   [categories]="['Mon', 'Tue', 'Wed']"
 *   [series]="[{ name: 'Series A', data: [100, 200, 300] }]"
 *   [normalized]="true"
 *   [showLabels]="true"
 * />
 *
 * @example
 * <!-- Each bar topped by its total, each tooltip row with its value and its share -->
 * <ignt-stacked-bar-chart [categories]="days" [series]="channels" [showShare]="true" [showTotals]="true" />
 *
 * @see Storybook: Components / Data Visualization / Stacked Bar Chart
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [withIgntChartAnimations(), withIgntChartColors(), withIgntChartLegend(), withIgntChartTooltip()],
  imports: [NgxEchartsDirective],
  providers: [provideEchartsCore({ echarts })],
  selector: 'ignt-stacked-bar-chart',
  standalone: true,
  styleUrl: './stacked-bar-chart.component.scss',
  templateUrl: './stacked-bar-chart.component.html',
})
export class IgntStackedBarChartComponent {
  readonly #chartAnimations = inject(IgntChartAnimationsDirective);
  readonly #chartColors = inject(IgntChartColorsDirective);
  readonly #chartLegend = inject(IgntChartLegendDirective);
  readonly #chartTooltip = inject(IgntChartTooltipDirective);

  /** Default stack identifier when not specified. */
  readonly #defaultStack = 'total';

  /** Category labels for the axis. */
  readonly categories: InputSignal<string[]> = input<string[]>([]);

  /** Whether to normalize data to 100% (percentage stacked). */
  readonly normalized: InputSignal<boolean> = input<boolean>(false);

  /** Chart orientation. */
  readonly orientation: InputSignal<'vertical' | 'horizontal'> = input<'vertical' | 'horizontal'>('vertical');

  /** Data series to display. See {@link IgntStackedBarChartSeries}. */
  readonly series: InputSignal<IgntStackedBarChartSeries[]> = input<IgntStackedBarChartSeries[]>([]);

  /** Whether to show value/percentage labels on bars. */
  readonly showLabels: InputSignal<boolean> = input<boolean>(false);

  /**
   * Whether each tooltip row shows the series' value and its share of the stack's total together, as `1,234 · 45.6%`,
   * normalized or not. Default: only the value, or only the share when `normalized`.
   */
  readonly showShare: InputSignal<boolean> = input<boolean>(false);

  /**
   * Whether the tooltip header gives the stack's exact total after the category (`Dec 15 · 1,234`), when the bars hold
   * one stack. `showTotals` already does it; this one does it without writing the totals over the bars.
   */
  readonly showTooltipTotal: InputSignal<boolean> = input<boolean>(false);

  /**
   * Whether to write each stack's total above its bar (beside it when horizontal), in compact form (`1.2K`). It is the
   * sum of the values, also when `normalized`, and counts every series, including the ones hidden from the legend. When
   * the bars are too narrow for every total, the ones that would overlap are left out. With one stack, the tooltip
   * header also gives the exact total, after the category.
   */
  readonly showTotals: InputSignal<boolean> = input<boolean>(false);

  /** ECharts theme built from the fv tokens, see {@link IgntChartColorsDirective.theme}. */
  protected readonly chartTheme: Signal<IgntChartTheme> = this.#chartColors.theme;

  readonly chartOptions: Signal<EChartsOption> = computed<EChartsOption>(() => {
    const isVertical = this.orientation() === 'vertical';
    const normalized = this.normalized();

    const categoryAxis = { data: this.categories(), type: 'category' as const };
    // Normalized values are shares of 1, so the axis reads them as percentages up to 100%.
    const valueAxis = normalized
      ? { axisLabel: { hideOverlap: true, formatter: (value: number) => `${Math.round(value * 100)}%` }, max: 1, type: 'value' as const }
      : { axisLabel: { hideOverlap: true }, type: 'value' as const };

    const baseTooltip = this.#chartTooltip.tooltipConfig('axis');
    const tooltip =
      'trigger' in baseTooltip
        ? {
            ...baseTooltip,
            order: 'valueDesc' as const,
            ...this.#totalHeader(),
            ...(normalized && {
              valueFormatter: (value: unknown) => {
                if (typeof value === 'number') {
                  return formatStackedBarShare(value);
                }
                return typeof value === 'string' ? value : '';
              },
            }),
          }
        : baseTooltip;

    return {
      animation: this.#chartAnimations.animation(),
      grid: barGrid,
      legend: this.#chartLegend.legendConfig(this.series().map(serie => serie.name)),
      series: [...this.#buildSeries(), ...this.#buildTotalSeries(isVertical)],
      tooltip,
      xAxis: isVertical ? categoryAxis : valueAxis,
      yAxis: isVertical ? valueAxis : categoryAxis,
    };
  });

  #buildSeries(): BarSeriesOption[] {
    const seriesData = this.series();
    const normalized = this.normalized();
    const showLabels = this.showLabels();
    const showShare = this.showShare();

    const stackTotals = normalized || showShare ? this.#computeStackTotals(seriesData) : new Map<string, number[]>();

    return seriesData.map((serie, seriesIndex) => {
      const stack = serie.stack ?? this.#defaultStack;
      const totals = stackTotals.get(stack) ?? [];
      const values = serie.data.map(value => this.#toNumber(value));

      const data = values.map((numValue, categoryIndex) =>
        normalized && totals[categoryIndex] > 0 ? numValue / totals[categoryIndex] : numValue,
      );

      return {
        barWidth,
        data,
        itemStyle: { color: this.#chartColors.resolveFillColor(serie.color ?? seriesIndex, 'area') },
        label: showLabels
          ? {
              show: true,
              formatter: (params: { value?: unknown }) => {
                const value = typeof params.value === 'number' ? params.value : null;
                return normalized && value !== null ? formatStackedBarShare(value) : String(value ?? '');
              },
            }
          : undefined,
        name: serie.name,
        stack,
        // The series' own formatter receives the category, so it reads the value before normalization and its stack's total.
        ...(showShare && {
          tooltip: {
            valueFormatter: (_value: unknown, dataIndex: number) =>
              formatStackedBarValueAndShare(values[dataIndex] ?? 0, totals[dataIndex] ?? 0),
          },
        }),
        type: 'bar',
      } as BarSeriesOption;
    });
  }

  #buildTotalSeries(isVertical: boolean): BarSeriesOption[] {
    if (!this.showTotals()) return [];

    return [...this.#computeStackTotals(this.series())].map(
      ([stack, totals]): BarSeriesOption => ({
        barWidth,
        // Normalized shares can add up to a hair over 1, which would clip the empty bar and its label off the axis.
        clip: false,
        data: totals.map(() => 0),
        itemStyle: { color: 'transparent' },
        label: {
          fontWeight: 'bold',
          // The gap hideOverlap keeps between totals, so two that would touch do not read as one number.
          minMargin: 12,
          position: isVertical ? 'top' : 'right',
          show: true,
          formatter: (params: { dataIndex: number }) => {
            const total = totals[params.dataIndex] ?? 0;
            return total > 0 ? formatStackedBarTotal(total) : '';
          },
        },
        // With many bars the totals would overlap: ECharts drops the ones that collide, as the Reporting Overview chart does.
        labelLayout: { hideOverlap: true },
        legendHoverLink: false,
        silent: true,
        stack,
        tooltip: { show: false },
        type: 'bar',
      }),
    );
  }

  #computeStackTotals(seriesData: IgntStackedBarChartSeries[]): Map<string, number[]> {
    const stackTotals = new Map<string, number[]>();

    if (seriesData.length === 0) return stackTotals;

    const categoryCount = seriesData[0].data.length;

    for (const serie of seriesData) {
      const stack = serie.stack ?? this.#defaultStack;

      let totals = stackTotals.get(stack);
      if (totals === undefined) {
        totals = new Array<number>(categoryCount).fill(0);
        stackTotals.set(stack, totals);
      }

      for (let index = 0; index < serie.data.length; index += 1) {
        totals[index] += this.#toNumber(serie.data[index]);
      }
    }

    return stackTotals;
  }

  #toNumber(value: number | null): number {
    return value ?? 0;
  }

  /**
   * One empty bar on top of each stack, carrying the stack's total as its label. It sits outside the legend, which lists
   * the series by name, and outside the tooltip and the hover, so the reader only sees the number.
   */
  /**
   * With `showTotals` or `showTooltipTotal` and one stack, the tooltip header reads the category and its exact total
   * (`Dec 15 · 1,234`), as the bar label is compact. ECharts builds the axis tooltip header with the axis pointer's label
   * formatter.
   */
  #totalHeader(): Pick<TooltipComponentOption, 'axisPointer'> {
    const stackTotals =
      this.showTotals() || this.showTooltipTotal() ? this.#computeStackTotals(this.series()) : new Map<string, number[]>();
    if (stackTotals.size !== 1) return {};

    const [totals] = [...stackTotals.values()];

    return {
      axisPointer: {
        label: {
          formatter: ({ seriesData, value }: { seriesData: { dataIndex: number }[]; value: unknown }) => {
            const category = typeof value === 'string' || typeof value === 'number' ? String(value) : '';
            const total = totals[seriesData[0]?.dataIndex ?? -1] ?? 0;
            return total > 0 ? `${category} · ${formatStackedBarValue(total)}` : category;
          },
        },
      },
    };
  }
}
