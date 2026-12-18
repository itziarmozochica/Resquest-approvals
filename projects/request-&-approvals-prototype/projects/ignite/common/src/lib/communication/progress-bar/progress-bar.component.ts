import { booleanAttribute, ChangeDetectionStrategy, Component, computed, input, type Signal } from '@angular/core';

import type {
  IgntProgressBarSentiment,
  IgntProgressBarSize,
  IgntProgressBarValueFormat,
  IgntProgressBarValuePosition,
} from './models/progress-bar.model';

const defaultMax = 100;

/**
 * Shows how far a task has got, as a percentage or a count, or that it is still running when the end is unknown.
 *
 * ### When to use
 * - Progress of a background task, an upload or a bulk operation, in a table cell or inside a dialog
 * - Completion of a set of items, such as a review or a checklist
 * - How full a quota is, or how much of a running time has elapsed
 * - Work with no known end (`value` omitted), when you still want to show that it is running
 * - Work that AI does and whose progress you can measure (`sentiment="ai"`)
 *
 * ### When NOT to use
 * - Progress through named steps the user moves between → [Progress Stepper](?path=/docs/components-progress-stepper--docs) instead
 * - Content is loading into a layout you already know → [Skeleton](?path=/docs/components-skeleton--docs) instead
 * - A short wait with nothing to measure → [Spinner](?path=/docs/components-spinner--docs) instead
 * - A button waiting on its own action → use the `loading` input of [Button](?path=/docs/components-button--docs) instead
 * - A circular gauge, which this component does not draw
 *
 * ### Related
 * **Alternatives**
 * - [Progress Stepper](?path=/docs/components-progress-stepper--docs): progress as a sequence of named steps, not a continuous amount
 * - [Skeleton](?path=/docs/components-skeleton--docs): you know the layout of the content that is loading, such as a list, a card or a dashboard
 * - [Spinner](?path=/docs/components-spinner--docs): you do not know the layout of what is loading, or the wait is short
 *
 * ### Accessibility
 * The bar has `role="progressbar"` with `aria-valuenow`, `aria-valuemin` and `aria-valuemax`; an indeterminate bar
 * has no `aria-valuenow`. With `valueFormat` `fraction`, `aria-valuetext` carries the count, for example `18/40`, so a
 * screen reader does not announce it as a percentage. The visible label and value text are hidden from assistive
 * technology because the attributes already carry them. Colour is never the only signal: pair a `danger` or `warning`
 * bar with text that says why. The indeterminate animation stops when the user prefers reduced motion.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.ignt-progress-bar--ai]': 'sentiment() === "ai"',
    '[class.ignt-progress-bar--danger]': 'sentiment() === "danger"',
    '[class.ignt-progress-bar--indeterminate]': 'isIndeterminate()',
    '[class.ignt-progress-bar--neutral]': 'sentiment() === "neutral"',
    '[class.ignt-progress-bar--positive]': 'sentiment() === "positive"',
    '[class.ignt-progress-bar--small]': 'size() === "small"',
    '[class.ignt-progress-bar--warning]': 'sentiment() === "warning"',
    '[style.--progress-bar-percentage]': 'fillCssValue()',
    class: 'ignt-progress-bar',
  },
  imports: [],
  selector: 'ignt-progress-bar',
  standalone: true,
  styleUrl: './progress-bar.component.scss',
  templateUrl: './progress-bar.component.html',
})
export class IgntProgressBarComponent {
  /**
   * Accessible name of the bar, for example "Importing orders". Required: a progress bar without a name tells a
   * screen reader user nothing. It is also the visible text when `showLabel` is on.
   */
  readonly label = input.required<string>();

  /**
   * Value that means 100 %. Defaults to 100, so `value` reads as a percentage. A number that is not greater than 0
   * falls back to 100.
   */
  readonly max = input(defaultMax);

  /**
   * Colour intent of the fill.
   * - `brand` — the default, for progress with no judgement attached.
   * - `positive` — a finished or healthy state, for example a completed upload.
   * - `warning` — a state close to a limit, for example a quota nearly full.
   * - `danger` — a failed or exceeded state.
   * - `neutral` — secondary progress that should not draw the eye.
   * - `ai` — work that AI does, for example generating descriptions in bulk: the fill takes the AI Pulse and the label and value text the AI text colour.
   */
  readonly sentiment = input<IgntProgressBarSentiment>('brand');

  /**
   * Shows the label as visible text above the bar, on the opposite side of the value when `valuePosition` is `top`.
   */
  readonly showLabel = input(false, { transform: booleanAttribute });

  /**
   * Shows the value text, in the format `valueFormat` says and in the place `valuePosition` says.
   * An indeterminate bar has no value to show.
   */
  readonly showValue = input(false, { transform: booleanAttribute });

  /**
   * Thickness of the bar.
   * - `small` — inside a table cell or another compact row.
   * - `medium` — the default, for a dialog or a section.
   */
  readonly size = input<IgntProgressBarSize>('medium');

  /**
   * Current progress, from 0 to `max`. A number outside that range is clamped to it. Leave it out, or pass
   * `undefined`, `null` or `NaN`, for an indeterminate bar.
   */
  readonly value = input<number | null | undefined>();

  /**
   * How the value text reads when `showValue` is on.
   * - `percentage` — the share of `max`, rounded to a whole number, for example `45%`. The default.
   * - `fraction` — the clamped value over `max`, for example `18/40`, for a count of items such as tickets printed.
   */
  readonly valueFormat = input<IgntProgressBarValueFormat>('percentage');

  /**
   * Where the value text goes when `showValue` is on.
   * - `end` — beside the bar, after it. The default.
   * - `top` — above the bar, at the end of the row.
   */
  readonly valuePosition = input<IgntProgressBarValuePosition>('end');

  protected readonly resolvedMax: Signal<number> = computed(() => {
    const max = this.max();
    return Number.isFinite(max) && max > 0 ? max : defaultMax;
  });

  protected readonly clampedValue: Signal<number | null> = computed(() => {
    const value = this.value();
    if (value === undefined || value === null || Number.isNaN(value)) {
      return null;
    }
    return Math.min(Math.max(value, 0), this.resolvedMax());
  });

  protected readonly isIndeterminate: Signal<boolean> = computed(() => this.clampedValue() === null);

  protected readonly fillPercentage: Signal<number | null> = computed(() => {
    const value = this.clampedValue();
    return value === null ? null : (value / this.resolvedMax()) * 100;
  });

  protected readonly fillCssValue: Signal<string | null> = computed(() => {
    const percentage = this.fillPercentage();
    return percentage === null ? null : `${percentage}%`;
  });

  protected readonly valueText: Signal<string> = computed(() => {
    const value = this.clampedValue();
    const percentage = this.fillPercentage();
    if (value === null || percentage === null) {
      return '';
    }
    return this.valueFormat() === 'fraction' ? `${value}/${this.resolvedMax()}` : `${Math.round(percentage)}%`;
  });

  protected readonly ariaValueText: Signal<string | null> = computed(() =>
    this.valueFormat() === 'fraction' && !this.isIndeterminate() ? this.valueText() : null,
  );

  protected readonly showTopValue: Signal<boolean> = computed(
    () => this.showValue() && !this.isIndeterminate() && this.valuePosition() === 'top',
  );

  protected readonly showEndValue: Signal<boolean> = computed(
    () => this.showValue() && !this.isIndeterminate() && this.valuePosition() === 'end',
  );

  protected readonly hasHeader: Signal<boolean> = computed(() => this.showLabel() || this.showTopValue());
}
