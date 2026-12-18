import { afterNextRender, computed, Directive, ElementRef, inject, Signal, signal, Type, WritableSignal } from '@angular/core';

import type { IgntChartDataHue } from '../../models/chart-data-hue';
import { IgntChartTheme } from '../../models/chart-theme';
import { chartTheme } from '../../utils/chart-theme.util';

type IgntChartColorVariant = 'area' | 'bar' | 'line';

type IgntChartDataStep = 'medium' | 'strong' | 'weak';

type IgntChartFill = 'area' | 'solid';

/**
 * Opacity of fills drawn with the `medium` step, measured as the closest match to the palette the charts
 * had before the fv data colours. Lines, points' edges and strokes stay opaque.
 */
const FILL_OPACITY: Readonly<Record<IgntChartFill, number>> = { area: 0.5, solid: 0.7 };

interface ChartColorOption {
  readonly area: string;
  readonly bar: string;
  readonly line: string;
}

@Directive({
  standalone: true,
})
export class IgntChartColorsDirective {
  /**
   * @deprecated The static palette the charts drew with before the fv data colours. It ignores the brand and the
   * theme, and the charts no longer read it; it stays only for the fz-reporting charts until they move to the fv
   * data tokens.
   */
  static readonly colors = {
    basic: { area: '#7d8e98', bar: '#7d8e98', line: '#2c4751' },
    brown: { area: '#f47556', bar: '#f47556', line: '#cf4825' },
    gold: { area: '#c5af00', bar: '#c5af00', line: '#a39001' },
    green: { area: '#57bc35', bar: '#57bc35', line: '#429127' },
    lilac: { area: '#ce74f3', bar: '#ce74f3', line: '#b032de' },
    pink: { area: '#f46a9c', bar: '#f46a9c', line: '#d42f77' },
    purple: { area: '#9295f3', bar: '#9295f3', line: '#6c63ee' },
    turquoise: { area: '#3ab0d0', bar: '#3ab0d0', line: '#2c88a1' },
  } as const satisfies Record<string, ChartColorOption>;

  /**
   * The fv data hues in series order; the first one is the single-series colour. Each hue is the closest match to
   * the static palette entry the charts used in that position (basic, purple, turquoise, lilac, pink, green, gold,
   * brown), so series keep their colour order. `brand` is left out: its token is reserved for a series that
   * represents the brand itself.
   */
  static readonly colorPriority = ['gray', 'indigo', 'cyan', 'purple', 'pink', 'green', 'yellow', 'orange'] as const;

  /** Every variant takes the `medium` step, the data step for series and strokes; `strong` is the text step. */
  static readonly variantSteps: Readonly<Record<IgntChartColorVariant, IgntChartDataStep>> = {
    area: 'medium',
    bar: 'medium',
    line: 'medium',
  };

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
  /**
   * Set after the first render: before it the host may not be in the document yet, and every token would read empty.
   * Read once: the tokens are assumed set when the page loads and never to change while a chart is on screen.
   */
  readonly #hostStyles: WritableSignal<CSSStyleDeclaration | undefined> = signal<CSSStyleDeclaration | undefined>(undefined);

  /** ECharts theme that styles axes, grid, legend, tooltip, radar, calendar and visual map with the fv tokens. */
  readonly theme: Signal<IgntChartTheme> = computed<IgntChartTheme>(() =>
    chartTheme(
      IgntChartColorsDirective.colorPriority.map(hue => this.#dataToken(hue, IgntChartColorsDirective.variantSteps.line)),
      token => this.resolveToken(token),
    ),
  );

  constructor() {
    afterNextRender(() => {
      this.#hostStyles.set(getComputedStyle(this.#host.nativeElement));
    });
  }

  /**
   * Returns the resolved color for a given series index or fv data hue, and variant.
   * An index takes its hue from the priority palette and wraps around using modulo.
   * `'bar'` is a semantic alias for `'area'` and resolves to the same color.
   */
  resolveColor(indexOrHue: number | IgntChartDataHue, variant: IgntChartColorVariant): string | undefined {
    const hue =
      typeof indexOrHue === 'number'
        ? IgntChartColorsDirective.colorPriority[indexOrHue % IgntChartColorsDirective.colorPriority.length]
        : indexOrHue;

    return this.resolveToken(this.#dataToken(hue, IgntChartColorsDirective.variantSteps[variant]));
  }

  /**
   * Returns the solid fill of a series as an rgba color.
   * The opacity lives in the color, not in `itemStyle.opacity`, so labels and label lines drawn with the
   * item stay opaque.
   */
  resolveFillColor(indexOrHue: number | IgntChartDataHue, variant: 'area' | 'bar'): string | undefined {
    return this.resolveGradientColors(indexOrHue, variant, [FILL_OPACITY.solid])?.[0];
  }

  /**
   * Returns an array of rgba colors with varying opacities for gradient effects.
   * Useful for heatmaps and other visualizations that need opacity-based gradients.
   */
  resolveGradientColors(
    indexOrHue: number | IgntChartDataHue,
    variant: IgntChartColorVariant,
    opacities: readonly number[],
  ): string[] | undefined {
    const baseColor = this.resolveColor(indexOrHue, variant);

    return baseColor === undefined ? undefined : opacities.map(opacity => this.#hexToRgba(baseColor, opacity));
  }

  /**
   * Returns the resolved color for a series within a multi-series chart, using the convention
   * shared by line-style charts (area, bar/line combo): a single series uses the first palette
   * entry, while multi-series charts skip it and wrap through the rest of the palette only.
   *
   * Use this instead of {@link resolveColor} when the chart treats the first color as a
   * "single-series" accent that should not collide with palette colors when more series appear.
   *
   * @param index Zero-based index of the current series in the series array.
   * @param total Total number of series in the chart.
   * @param variant Color variant to resolve (`'area'`, `'bar'`, or `'line'`).
   */
  resolveSeriesColor(index: number, total: number, variant: IgntChartColorVariant): string | undefined {
    return this.resolveColor(this.#seriesColorIndex(index, total), variant);
  }

  /**
   * Returns the fill of a series as an rgba color, picked as {@link resolveSeriesColor} does: `'area'` for the area
   * under a line, `'solid'` for a bar. The opacity lives in the color, so an `areaStyle` that takes it sets
   * `opacity: 1` over the ECharts default of 0.7.
   */
  resolveSeriesFillColor(index: number, total: number, fill: IgntChartFill): string | undefined {
    return this.resolveGradientColors(this.#seriesColorIndex(index, total), 'area', [FILL_OPACITY[fill]])?.[0];
  }

  /**
   * Reads a CSS custom property on the chart host, so the value follows the brand and theme the host sits in.
   * ECharts draws on a canvas and cannot read `var(--…)` itself. Returns `undefined` when the token is not defined.
   */
  resolveToken(token: string): string | undefined {
    const value = this.#hostStyles()?.getPropertyValue(token).trim() ?? '';

    return value === '' ? undefined : value;
  }

  #dataToken(hue: IgntChartDataHue, step: IgntChartDataStep): string {
    return `--fv-color-data-${hue}-${step}`;
  }

  #hexToRgba(hex: string, opacity: number): string {
    const red = parseInt(hex.slice(1, 3), 16);
    const green = parseInt(hex.slice(3, 5), 16);
    const blue = parseInt(hex.slice(5, 7), 16);

    return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
  }

  #seriesColorIndex(index: number, total: number): number {
    return total === 1 ? 0 : (index % (IgntChartColorsDirective.colorPriority.length - 1)) + 1;
  }
}

export function withIgntChartColors(): {
  directive: Type<IgntChartColorsDirective>;
  inputs: string[];
  outputs: string[];
} {
  return {
    directive: IgntChartColorsDirective,
    inputs: [],
    outputs: [],
  };
}
