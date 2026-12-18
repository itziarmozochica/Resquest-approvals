import { ChangeDetectionStrategy, Component, computed, inject, input, InputSignal, Signal } from '@angular/core';

import type { EChartsOption } from 'echarts';
import { HeatmapChart } from 'echarts/charts';
import { CalendarComponent, TooltipComponent, VisualMapComponent } from 'echarts/components';
import * as echarts from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { NgxEchartsDirective, provideEchartsCore } from 'ngx-echarts';

import { IgntChartAnimationsDirective, withIgntChartAnimations } from '../../directives/chart-animations/chart-animations.directive';
import { IgntChartColorsDirective, withIgntChartColors } from '../../directives/chart-colors/chart-colors.directive';
import { IgntChartTooltipDirective, withIgntChartTooltip } from '../../directives/chart-tooltip/chart-tooltip.directive';
import {
  IgntCalendarHeatmapCalendarConfig,
  IgntCalendarHeatmapData,
  IgntCalendarHeatmapVisualMapConfig,
} from '../../models/calendar-heatmap-chart';
import type { IgntChartTheme } from '../../models/chart-theme';

echarts.use([HeatmapChart, CalendarComponent, TooltipComponent, VisualMapComponent, CanvasRenderer]);

/**
 * Calendar heatmap chart component for visualizing time-series data across a calendar year.
 *
 * Shared inputs (animation, tooltip) are provided by chart host directives
 * (see `directives/chart-*`) via `hostDirectives` and are not declared in this class.
 *
 * ### When to use
 * - One numeric value per day over a calendar range (the current year by default)
 * - Finding the days, weeks, or seasons with high and low values
 * - A quick view of intensity: the colour scale (`visualMapConfig`) maps each value to a colour
 *
 * ### When NOT to use
 * - The reader needs the exact value of each day → use [Table](?path=/docs/components-table--docs)
 * - Several series must be compared over time → use [Bar Line](?path=/docs/components-charts-bar-line--docs) or [Area](?path=/docs/components-charts-area--docs)
 * - The data is per category, not per date → use [Bar Line](?path=/docs/components-charts-bar-line--docs)
 *
 * ### Related
 * - [Area](?path=/docs/components-charts-area--docs) — the trend of a value over ordered categories
 * - [Bar Line](?path=/docs/components-charts-bar-line--docs) — values per category as bars or lines, for one or more series
 *
 * @example
 * <ignt-calendar-heatmap-chart
 *   [calendarConfig]="{ range: '2017' }"
 *   [data]="[['2017-01-01', 100], ['2017-01-02', 200]]"
 * />
 *
 * @see Storybook: Components / Data Visualization / Charts / Calendar Heatmap
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [withIgntChartAnimations(), withIgntChartColors(), withIgntChartTooltip()],
  imports: [NgxEchartsDirective],
  providers: [provideEchartsCore({ echarts })],
  selector: 'ignt-calendar-heatmap-chart',
  standalone: true,
  styleUrl: './calendar-heatmap-chart.component.scss',
  templateUrl: './calendar-heatmap-chart.component.html',
})
export class IgntCalendarHeatmapChartComponent {
  readonly #heatmapOpacities: number[] = [0.2, 0.6, 1.0];

  readonly #chartAnimations = inject(IgntChartAnimationsDirective);
  readonly #chartColors = inject(IgntChartColorsDirective);
  readonly #chartTooltip = inject(IgntChartTooltipDirective);

  /** Calendar configuration including date range and layout options. See {@link IgntCalendarHeatmapCalendarConfig}. */
  readonly calendarConfig: InputSignal<IgntCalendarHeatmapCalendarConfig> = input<IgntCalendarHeatmapCalendarConfig>({
    range: new Date().getFullYear().toString(),
  });

  /** Heatmap data as `[date, value]` tuples. Date format: `YYYY-MM-DD`. See {@link IgntCalendarHeatmapData}. */
  readonly data: InputSignal<IgntCalendarHeatmapData> = input<IgntCalendarHeatmapData>([]);

  /** Default cell size in pixels for square cells. */
  readonly defaultCellSize: InputSignal<number> = input<number>(13);

  /** VisualMap configuration for color gradient min/max and visibility. See {@link IgntCalendarHeatmapVisualMapConfig}. */
  readonly visualMapConfig: InputSignal<IgntCalendarHeatmapVisualMapConfig> = input<IgntCalendarHeatmapVisualMapConfig>({});

  /** Weekday labels array starting from Sunday. Allows i18n customization. */
  readonly weekdayLabels: InputSignal<string[]> = input<string[]>(['S', 'M', 'T', 'W', 'T', 'F', 'S']);

  /** ECharts theme built from the fv tokens, see {@link IgntChartColorsDirective.theme}. */
  protected readonly chartTheme: Signal<IgntChartTheme> = this.#chartColors.theme;

  readonly chartOptions: Signal<EChartsOption> = computed<EChartsOption>(() => {
    const config = this.calendarConfig();
    const visualConfig = this.visualMapConfig();
    const dataValues = this.data().map(item => item[1]);
    const derivedMin = dataValues.length > 0 ? Math.min(...dataValues) : 0;
    const derivedMax = dataValues.length > 0 ? Math.max(...dataValues) : 0;
    const showDayLabel = config.showDayLabel ?? true;
    const cellSize = config.cellSize ?? this.defaultCellSize();
    const gradientColors = this.#chartColors.resolveGradientColors(0, 'area', this.#heatmapOpacities);

    return {
      animation: this.#chartAnimations.animation(),
      calendar: {
        cellSize: [cellSize, cellSize],
        dayLabel: showDayLabel
          ? {
              firstDay: 0,
              nameMap: [...this.weekdayLabels()],
            }
          : { show: false },
        left: 'center',
        range: config.range,
        top: config.top ?? 70,
      },
      series: [
        {
          coordinateSystem: 'calendar',
          data: this.data(),
          type: 'heatmap',
        },
      ],
      tooltip: this.#chartTooltip.tooltipConfig('item'),
      visualMap: {
        inRange: {
          color: gradientColors,
        },
        max: visualConfig.max ?? derivedMax,
        min: visualConfig.min ?? derivedMin,
        show: visualConfig.show ?? true,
      },
    };
  });
}
