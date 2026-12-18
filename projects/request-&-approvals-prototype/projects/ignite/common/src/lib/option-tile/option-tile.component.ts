import { NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { IgntIconComponent } from '@ignite/icon';

import { IgntCheckboxIndicatorComponent } from '../selection/checkbox-indicator/checkbox-indicator.component';
import { IgntOptionTileDescriptionComponent } from './components/option-tile-description/option-tile-description.component';
import { IgntOptionTileFooterComponent } from './components/option-tile-footer/option-tile-footer.component';
import { IgntOptionTileHeadingComponent } from './components/option-tile-heading/option-tile-heading.component';
import type { IgntOptionTileAlign, IgntOptionTileFooterSentiment, IgntOptionTileMaxLines } from './models/option-tile.model';

/**
 * Selectable card for one option of a choice. Stateless: the parent owns `selected` and reacts to `tileClick`.
 *
 * ### When to use
 * - Choosing between a few options that need more than a word, such as payment methods or sessions.
 * - A multiple choice of those options, with `multiple`.
 *
 * ### When NOT to use
 * - A single action → use [Button](?path=/docs/components-button--docs) instead.
 * - A filter on a list or table → use [Pill Button](?path=/docs/components-pill-button--docs) instead.
 *
 * ### Accessibility
 * The `footerAvailability` line is colour only. When the status matters, add a `footerLabel` that says it in words.
 *
 * ### Related
 * **Alternatives**
 * - [Pill Button](?path=/docs/components-pill-button--docs): compact toggleable chip for filters.
 * **Composes**
 * - [Icon](?path=/docs/components-icon--docs): option, description and footer icons.
 *
 * ### Content slots
 * - `[igntOptionTileMedia]`: media beside the content of a wide tile.
 * - `ignt-tag`: tag next to the title.
 * - `[igntOptionTileBody]`: replaces the description.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[style.--ignt-option-tile-min-height]': 'minHeight()',
  },
  imports: [
    IgntCheckboxIndicatorComponent,
    IgntIconComponent,
    IgntOptionTileDescriptionComponent,
    IgntOptionTileFooterComponent,
    IgntOptionTileHeadingComponent,
    NgOptimizedImage,
  ],
  selector: 'ignt-option-tile',
  standalone: true,
  styleUrl: './option-tile.component.scss',
  templateUrl: './option-tile.component.html',
})
export class IgntOptionTileComponent {
  /**
   * Name of the option; the accessible name when `hideTitle` is on.
   */
  readonly title = input.required<string>();

  /**
   * Horizontal alignment of the content.
   * - `center`: compact tiles in a grid.
   * - `start`: wide tiles in a list, with longer copy or media.
   */
  readonly align = input<IgntOptionTileAlign>('center');

  /**
   * Text under the title. A projected `[igntOptionTileBody]` replaces it.
   */
  readonly description = input<string>();

  /**
   * Icon before the description. Ignored without a `description`.
   */
  readonly descriptionIcon = input<string>();

  /**
   * Dims the tile and prevents interaction.
   */
  readonly disabled = input(false);

  /**
   * Shows the footer as a short coloured line instead of the tinted strip.
   */
  readonly footerAvailability = input(false);

  /**
   * Text of the status footer, such as the tickets left.
   */
  readonly footerLabel = input<string>();

  /**
   * Colour intent of the footer.
   * - `info`: plain information, the default.
   * - `positive`: plenty available.
   * - `accent`: something to highlight, such as an offer.
   * - `warning`: running low.
   * - `danger`: sold out or blocked.
   * - `neutral`: no particular intent.
   */
  readonly footerSentiment = input<IgntOptionTileFooterSentiment>('info');

  /**
   * Hides the title visually and keeps it as the accessible name.
   */
  readonly hideTitle = input(false);

  /**
   * Icon above the title. Ignored when `imageUrl` is set.
   */
  readonly iconName = input<string>();

  /**
   * Image above the title, in place of the icon.
   */
  readonly imageUrl = input<string>();

  /**
   * Least height of the tile, as a CSS length such as `6.25rem`. The tile still grows to fit its content.
   * Without it the tile is as tall as its content.
   */
  readonly minHeight = input<string>();

  /**
   * Shows a checkbox, checked with `selected`, for a multiple choice.
   */
  readonly multiple = input(false);

  /**
   * Shows the tile as chosen: thicker brand border and bold title.
   */
  readonly selected = input(false);

  /**
   * Short line under the title, such as a price or a date.
   */
  readonly supportingText = input<string>();

  /**
   * Most lines the supporting text shows; longer text ends in an ellipsis. Unset, it wraps in full.
   */
  readonly supportingTextMaxLines = input<IgntOptionTileMaxLines>();

  /**
   * Most lines the title shows; a longer title ends in an ellipsis. Unset, it wraps in full.
   * The full title stays the button's accessible name.
   */
  readonly titleMaxLines = input<IgntOptionTileMaxLines>();

  /**
   * Emits when the user activates the tile. Not while `disabled`.
   */
  readonly tileClick = output();

  protected readonly hasFooter = computed(() => this.footerAvailability() || (this.footerLabel() ?? '') !== '');
  protected readonly alignClass = computed(() => `ignt-option-tile ignt-option-tile--align-${this.align()}`);
}
