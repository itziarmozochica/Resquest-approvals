import type { GridComponentOption } from 'echarts';

interface BuildChartGridOptions {
  isLegendAtBottom: boolean;
  showLegend: boolean;
  /** Keeps the axis titles on the canvas too, not only the axis labels. */
  containAxisNames?: boolean;
}

/**
 * Shared cartesian grid configuration to prevent axis-label clipping and reserve
 * legend space without overlapping the plotting area.
 */
export function chartGrid({ containAxisNames = false, isLegendAtBottom, showLegend }: BuildChartGridOptions): GridComponentOption {
  return {
    bottom: isLegendAtBottom && showLegend ? '15%' : undefined,
    containLabel: !containAxisNames, // While it is on, echarts ignores `outerBounds*` and fits the labels only.
    left: '3%',
    outerBoundsContain: 'all',
    outerBoundsMode: 'same',
    right: '3%',
    top: !isLegendAtBottom && showLegend ? '15%' : undefined,
  };
}
