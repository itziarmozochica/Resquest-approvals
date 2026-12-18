import { ChangeDetectionStrategy, Component, computed, inject, input, InputSignal, Signal } from '@angular/core';

import type { EChartsOption, PieSeriesOption } from 'echarts';
import { PieChart } from 'echarts/charts';
import { LegendComponent, TooltipComponent } from 'echarts/components';
import * as echarts from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { NgxEchartsDirective, provideEchartsCore } from 'ngx-echarts';

import { IgntChartAnimationsDirective, withIgntChartAnimations } from '../../directives/chart-animations/chart-animations.directive';
import { IgntChartColorsDirective, withIgntChartColors } from '../../directives/chart-colors/chart-colors.directive';
import { IgntChartLegendDirective, withIgntChartLegend } from '../../directives/chart-legend/chart-legend.directive';
import {
  IgntChartRadialRadiusDirective,
  withIgntChartRadialRadius,
} from '../../directives/chart-radial-radius/chart-radial-radius.directive';
import { IgntChartTooltipDirective, withIgntChartTooltip } from '../../directives/chart-tooltip/chart-tooltip.directive';
import type { IgntChartTheme } from '../../models/chart-theme';
import { IgntPieChartDataItem } from '../../models/pie-chart';

echarts.use([PieChart, LegendComponent, TooltipComponent, CanvasRenderer]);

/**
 * Proportional pie or ring. `radius`: one number (full disc, default {@link IgntChartRadialRadiusDirective.defaultRadius}) or `[inner, outer]` percents of chart area ({@link IgntChartRadialRadiusDirective}).
 *
 * ### When to use
 * - The share of each category in one total
 * - A small number of categories, or a two-way split such as yes and no
 * - A full disc by default; pass `radius` as `[inner, outer]` to draw a ring
 *
 * ### When NOT to use
 * - A ring is wanted by default → use [Doughnut](?path=/docs/components-charts-doughnut--docs)
 * - Shares must be compared across several categories or periods → use [Stacked Bar Chart](?path=/docs/components-charts-stacked-bar-chart--docs) with `normalized`
 * - Many categories with similar small values: the slices are hard to tell apart → use [Stacked Bar Chart](?path=/docs/components-charts-stacked-bar-chart--docs) or [Table](?path=/docs/components-table--docs)
 * - The values do not add up to a meaningful total → use [Bar Line](?path=/docs/components-charts-bar-line--docs)
 *
 * ### Related
 * - [Doughnut](?path=/docs/components-charts-doughnut--docs) — the same data as a ring by default
 * - [Stacked Bar Chart](?path=/docs/components-charts-stacked-bar-chart--docs) — shares compared across several categories, with `normalized`
 *
 * @example
 * <ignt-pie-chart [data]="[{ name: 'A', value: 40 }, { name: 'B', value: 60 }]" />
 *
 * @example
 * <ignt-pie-chart [data]="data" [radius]="[40, 70]" />
 *
 * @example
 * <ignt-pie-chart [data]="data" [radius]="55" />
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [
    withIgntChartAnimations(),
    withIgntChartColors(),
    withIgntChartLegend(),
    withIgntChartRadialRadius(),
    withIgntChartTooltip(),
  ],
  imports: [NgxEchartsDirective],
  providers: [provideEchartsCore({ echarts })],
  selector: 'ignt-pie-chart',
  standalone: true,
  styleUrl: './pie-chart.component.scss',
  templateUrl: './pie-chart.component.html',
})
export class IgntPieChartComponent {
  readonly #chartAnimations = inject(IgntChartAnimationsDirective);
  readonly #chartColors = inject(IgntChartColorsDirective);
  readonly #chartLegend = inject(IgntChartLegendDirective);
  readonly #chartRadialRadius = inject(IgntChartRadialRadiusDirective);
  readonly #chartTooltip = inject(IgntChartTooltipDirective);

  readonly data: InputSignal<IgntPieChartDataItem[]> = input<IgntPieChartDataItem[]>([]);

  /** ECharts theme built from the fv tokens, see {@link IgntChartColorsDirective.theme}. */
  protected readonly chartTheme: Signal<IgntChartTheme> = this.#chartColors.theme;

  readonly chartOptions: Signal<EChartsOption> = computed<EChartsOption>(() => {
    const data = this.data();

    return {
      animation: this.#chartAnimations.animation(),
      legend: this.#chartLegend.legendConfig(data.map(item => item.name)),
      series: this.#buildSeries(data),
      tooltip: this.#chartTooltip.tooltipConfig('item'),
    };
  });

  #buildSeries(data: IgntPieChartDataItem[]): PieSeriesOption[] {
    const emptyDataLength = 0;
    if (data.length === emptyDataLength) {
      return [];
    }

    return [
      {
        data: data.map((item, index) => ({
          itemStyle: { color: this.#chartColors.resolveFillColor(index, 'bar') },
          name: item.name,
          value: item.value,
        })),
        radius: this.#chartRadialRadius.radialExtent(),
        type: 'pie',
      },
    ];
  }
}
