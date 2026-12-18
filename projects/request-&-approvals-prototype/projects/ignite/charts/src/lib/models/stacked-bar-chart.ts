import type { IgntChartDataHue } from './chart-data-hue';

/** Single data series for the stacked bar chart. */
export interface IgntStackedBarChartSeries {
  /** The series' fv data hue. Default: the hue of its place in the chart's series order. */
  color?: IgntChartDataHue;
  /** Data values for each category. Length must match categories array. Use `null` for gaps. */
  data: (number | null)[];
  /** Series label shown in legend and tooltip. */
  name: string;
  /** Stack group identifier. Series with same stack value are stacked together. Default: `'total'`. */
  stack?: string;
}
