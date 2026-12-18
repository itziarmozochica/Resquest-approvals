import { ChangeDetectionStrategy, Component, computed, inject, input, Signal } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

import { IgntIconService } from './ignt-icon.service';
import type { IgntIconGradient } from './interfaces/ignt-icon-gradient';
import { IgntIconDefinition } from './interfaces/ignt-icon-rendered';
import { IgntIconSize } from './interfaces/ignt-icon-size';
import { IgntIconVariant } from './interfaces/ignt-icon-variant';
import { IgntIconName } from './interfaces/ignt-icon.name';

/**
 * Renders one icon of the Ignite icon sets as inline SVG. Choose it with `name` and `variant` (`solid`, `regular`, `light`, `duotone` or `brand`). Nothing is rendered when the name does not exist in the chosen variant.
 *
 * ### When to use
 * - Next to a label to support its meaning, for example in a menu item, a tab or a list row
 * - A brand logo, with `variant="brand"`
 * - Icons stacked in a column that must line up, with `fixedWidth`
 *
 * ### When NOT to use
 * - An icon the user can click → use [Icon Button](?path=/docs/components-icon-button--docs)
 * - A loading indicator → use [Spinner](?path=/docs/components-spinner--docs)
 * - A count or a dot that says something needs attention → use [Badge](?path=/docs/components-badge--docs)
 *
 * ### Related
 * - [Icon Button](?path=/docs/components-icon-button--docs) — a button that shows only an icon
 * - [Spinner](?path=/docs/components-spinner--docs) — spinning icon that tells assistive technology something is loading
 * - [Badge](?path=/docs/components-badge--docs) — count or dot, which can sit on the corner of an icon button
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.ignt-icon--size-base]': 'size() === "base"',
    '[class.ignt-icon--size-caption]': 'size() === "caption"',
    '[class.ignt-icon--size-display]': 'size() === "display"',
    '[class.ignt-icon--size-h1]': 'size() === "h1"',
    '[class.ignt-icon--size-h2]': 'size() === "h2"',
    '[class.ignt-icon--size-h3]': 'size() === "h3"',
    '[class.ignt-icon--size-h4]': 'size() === "h4"',
    '[class.ignt-icon--size-sm]': 'size() === "sm"',
    '[innerHTML]': 'iconHtml()',
  },
  selector: 'ignt-icon',
  standalone: true,
  styleUrl: './ignt-icon.component.scss',
  template: '',
})
export class IgntIconComponent {
  readonly #domSanitizer = inject(DomSanitizer);
  readonly #igntIconService = inject(IgntIconService);

  /**
   * The name of the icon to display.
   */
  readonly name = input.required<IgntIconName>();
  /**
   * The variant of the icon to display.
   */
  readonly variant = input.required<IgntIconVariant>();
  /**
   * Whether to display the icon with a fixed width.
   */
  readonly fixedWidth = input<boolean>(false);
  /**
   * Paints the icon with a gradient instead of the text colour. Unset, the icon takes the colour of the text around it.
   * - `ai-pulse` — the mark of AI: the icon of something AI does or opens. Decorative, so never the only sign of it.
   */
  readonly gradient = input<IgntIconGradient | undefined>();
  /**
   * The size of the icon to display.
   */
  readonly size = input<IgntIconSize>('base');
  /**
   * Whether to display the icon with a spin animation.
   */
  readonly spin = input<boolean>(false);

  protected readonly iconHtml: Signal<SafeHtml | null> = computed(() => {
    const iconDef: IgntIconDefinition | null = this.#igntIconService.getIconDefinition(this.name(), this.variant(), {
      fixedWidth: this.fixedWidth(),
      spin: this.spin(),
      ...(this.gradient() && { gradient: this.gradient() }),
    });
    return iconDef ? this.#domSanitizer.bypassSecurityTrustHtml(iconDef.svg) : null;
  });
}
