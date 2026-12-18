import type { IgntChartTheme, IgntChartTokenResolver } from '../models/chart-theme';

function pixels(value: string | undefined): number | undefined {
  return value === undefined ? undefined : Number.parseFloat(value);
}

/**
 * Builds the ECharts theme from the fv tokens. Each slot takes the token closest to the ECharts
 * default it replaces. Colours are resolved because ECharts draws on a canvas; the tooltip is
 * HTML, so its radius and shadow stay as `var(--…)` in `extraCssText`.
 *
 * @param seriesColors Token names of the series palette, used for anything a chart does not colour itself.
 * @param resolve Reads a CSS custom property on the chart host.
 */
export function chartTheme(seriesColors: readonly string[], resolve: IgntChartTokenResolver): IgntChartTheme {
  const contentPrimary = resolve('--fv-color-content-static-primary');
  const contentSecondary = resolve('--fv-color-content-static-secondary');
  const contentTertiary = resolve('--fv-color-content-static-tertiary');
  const borderPrimary = resolve('--fv-color-border-static-primary');
  const borderSecondary = resolve('--fv-color-border-static-secondary');
  const borderTertiary = resolve('--fv-color-border-static-tertiary');
  const surfacePrimary = resolve('--fv-color-surface-static-primary');
  const surfaceSecondary = resolve('--fv-color-surface-static-secondary');

  const axis = {
    axisLabel: { color: contentSecondary },
    axisLine: { lineStyle: { color: borderPrimary } },
    axisTick: { lineStyle: { color: borderPrimary } },
    nameTextStyle: { color: contentSecondary },
    splitLine: { lineStyle: { color: borderTertiary } },
  };

  return {
    // ECharts picks a light, stroked label for fills darker than the legacy palette; an explicit colour keeps it plain.
    bar: { label: { color: contentPrimary } },
    calendar: {
      dayLabel: { color: contentSecondary },
      itemStyle: { borderColor: borderTertiary, color: surfacePrimary },
      monthLabel: { color: contentSecondary },
      // The month boundary sits on top of cells that reach the opaque `strong` step, darker than any static border.
      splitLine: { lineStyle: { color: contentPrimary } },
      yearLabel: { color: contentTertiary },
    },
    categoryAxis: axis,
    color: seriesColors.map(token => resolve(token)),
    legend: {
      inactiveColor: borderSecondary,
      pageIconColor: contentSecondary,
      pageIconInactiveColor: contentTertiary,
      pageTextStyle: { color: contentPrimary },
      textStyle: { color: contentPrimary },
    },
    // An explicit colour drops the halo ECharts paints around outside labels, guessed from a white background.
    pie: { label: { color: contentPrimary } },
    radar: {
      axisLine: { lineStyle: { color: borderTertiary } },
      axisName: { color: contentSecondary },
      // Half opacity keeps the bands faint, so the series area still reads as one shape on top of them.
      splitArea: { areaStyle: { color: [surfacePrimary, surfaceSecondary], opacity: 0.5 } },
      splitLine: { lineStyle: { color: borderTertiary } },
    },
    textStyle: {
      fontFamily: resolve('--fv-font-caption-default-font-family'),
      fontSize: pixels(resolve('--fv-font-caption-default-font-size')),
    },
    tooltip: {
      backgroundColor: surfacePrimary,
      extraCssText: 'border-radius: var(--fv-border-radius-container-sm); box-shadow: var(--fv-elevation-floating);',
      textStyle: { color: contentSecondary },
    },
    valueAxis: axis,
    visualMap: { textStyle: { color: contentPrimary } },
  };
}
