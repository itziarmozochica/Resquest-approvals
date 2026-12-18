import { Directive } from '@angular/core';

/**
 * Marks a preset of the screen's own projected into `ignt-range-calendar`, such as an `ignt-pill-button` labelled
 * "Next 90 days". Projected presets take the row of the default ones and keep its layout; the screen owns their
 * labels, their pressed state and what a click does (usually writing `start` and `end`).
 *
 * ### When to use
 * - A period the preset keys do not cover, inside [Range Calendar](?path=/docs/components-range-calendar--docs)
 *
 * ### When NOT to use
 * - A period one of the preset keys covers: pass the key in the `presets` input instead
 */
@Directive({
  selector: '[igntRangeCalendarPresets]',
  standalone: true,
})
export class IgntRangeCalendarPresetsDirective {}
