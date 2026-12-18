/** Reads a CSS custom property and returns its value, or `undefined` when the token is not defined. */
export type IgntChartTokenResolver = (token: string) => string | undefined;

interface IgntChartThemeText {
  color: string | undefined;
}

interface IgntChartThemeLine {
  lineStyle: { color: string | undefined };
}

interface IgntChartThemeAxis {
  axisLabel: IgntChartThemeText;
  axisLine: IgntChartThemeLine;
  axisTick: IgntChartThemeLine;
  nameTextStyle: IgntChartThemeText;
  splitLine: IgntChartThemeLine;
}

/** ECharts theme object built from the fv tokens, passed to the `theme` input of `ngx-echarts`. */
export interface IgntChartTheme {
  bar: { label: IgntChartThemeText };
  calendar: {
    dayLabel: IgntChartThemeText;
    itemStyle: { borderColor: string | undefined; color: string | undefined };
    monthLabel: IgntChartThemeText;
    splitLine: IgntChartThemeLine;
    yearLabel: IgntChartThemeText;
  };
  categoryAxis: IgntChartThemeAxis;
  color: (string | undefined)[];
  legend: {
    inactiveColor: string | undefined;
    pageIconColor: string | undefined;
    pageIconInactiveColor: string | undefined;
    pageTextStyle: IgntChartThemeText;
    textStyle: IgntChartThemeText;
  };
  pie: { label: IgntChartThemeText };
  radar: {
    axisLine: IgntChartThemeLine;
    axisName: IgntChartThemeText;
    splitArea: { areaStyle: { color: (string | undefined)[]; opacity: number } };
    splitLine: IgntChartThemeLine;
  };
  textStyle: { fontFamily: string | undefined; fontSize: number | undefined };
  tooltip: {
    backgroundColor: string | undefined;
    extraCssText: string;
    textStyle: IgntChartThemeText;
  };
  valueAxis: IgntChartThemeAxis;
  visualMap: { textStyle: IgntChartThemeText };
}
