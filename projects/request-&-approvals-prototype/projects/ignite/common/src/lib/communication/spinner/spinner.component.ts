import { booleanAttribute, ChangeDetectionStrategy, Component, computed, inject, input, type Signal } from '@angular/core';

import { IgntIconComponent, type IgntIconGradient } from '@ignite/icon';

import type { IgntSpinnerSentiment, IgntSpinnerSize } from './models/spinner.model';
import { IgntSpinnerTranslationsDirective } from './spinner-translations.directive';

/**
 * Indeterminate loading indicator: a spinning icon that tells the user something is in progress and exposes it to
 * assistive technology as a status. Comes in three sizes, with an optional visible label.
 *
 * ### When to use
 * - A short wait, or content whose layout you cannot know in advance, such as search results
 * - Covering a region while it refreshes (`overlay`)
 * - Waiting while AI works (`sentiment="ai"`)
 *
 * ### When NOT to use
 * - Content is loading into a layout you already know → [Skeleton](?path=/docs/components-skeleton--docs) instead
 * - A process whose progress you can measure → [Progress Bar](?path=/docs/components-progress-bar--docs) instead
 * - A button waiting on its own action → use the `loading` input of [Button](?path=/docs/components-button--docs) instead
 * - Progress through a known number of steps → use [Progress Stepper](?path=/docs/components-progress-stepper--docs) instead
 *
 * ### Accessibility
 * The spinner has `role="status"` and is named by `label`, or by the translated "Loading" when `label` is empty. The
 * icon is hidden from assistive technology. Translate the default name with `IGNT_SPINNER_TRANSLATIONS`.
 *
 * ### Related
 * **Alternatives**
 * - [Skeleton](?path=/docs/components-skeleton--docs): you know the layout of what is loading, such as a list, a card or a dashboard
 * - [Progress Bar](?path=/docs/components-progress-bar--docs): you can measure how much of a process is done, such as an upload or an export
 * - [Alert](?path=/docs/components-alert--docs): a persistent message instead of a transient wait
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.aria-label]': 'accessibleName()',
    '[class.ignt-spinner--ai]': 'isAi()',
    '[class.ignt-spinner--large]': 'size() === "large"',
    '[class.ignt-spinner--overlay]': 'overlay()',
    '[class.ignt-spinner--small]': 'size() === "small"',
    class: 'ignt-spinner',
    role: 'status',
  },
  hostDirectives: [IgntSpinnerTranslationsDirective],
  imports: [IgntIconComponent],
  selector: 'ignt-spinner',
  standalone: true,
  styleUrl: './spinner.component.scss',
  templateUrl: './spinner.component.html',
})
export class IgntSpinnerComponent {
  readonly #translations = inject(IgntSpinnerTranslationsDirective).translations;

  /**
   * Names what is loading, for example "Loading orders". Becomes the accessible name and, with `showLabel`, the visible text.
   * Falls back to the translated default ("Loading") when empty.
   */
  readonly label = input<string | undefined>();

  /**
   * Covers its nearest positioned ancestor with a scrim and centres the spinner over it.
   * The parent needs `position: relative` (or any other positioning), otherwise the overlay covers the page.
   */
  readonly overlay = input(false, { transform: booleanAttribute });

  /**
   * Colour intent of the spinner.
   * - `brand` — the default, in the brand colour.
   * - `ai` — while AI works: the icon takes the AI Pulse and the label the AI text colour, in every size. The Pulse is
   *   decorative, so the status name still says what is loading. An `overlay` spinner keeps its white label, as the AI
   *   text colour is not made for the dark scrim.
   */
  readonly sentiment = input<IgntSpinnerSentiment>('brand');

  /**
   * Shows the label as visible text beside the spinner (below it for `large` and in `overlay`).
   */
  readonly showLabel = input(false, { transform: booleanAttribute });

  /**
   * Size of the spinner.
   * - `small` — inline with text or inside a compact control.
   * - `medium` — the default, for a card or a section.
   * - `large` — for a whole page or panel.
   */
  readonly size = input<IgntSpinnerSize>('medium');

  protected readonly isAi: Signal<boolean> = computed(() => this.sentiment() === 'ai');

  protected readonly iconGradient: Signal<IgntIconGradient | undefined> = computed(() => (this.isAi() ? 'ai-pulse' : undefined));

  protected readonly accessibleName: Signal<string> = computed(() => {
    const label = this.label();
    return label !== undefined && label !== '' ? label : this.#translations().loadingLabel;
  });
}
