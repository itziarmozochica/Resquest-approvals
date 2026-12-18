import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, TemplateRef } from '@angular/core';

import { IgntUUIDDirective } from '../../core/directives/uuid.directive';
import type { IgntTooltipPlacement } from './models/tooltip.model';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.id]': 'tooltipId',
    '[class.ignt-tooltip--bottom]': 'placement() === "bottom"',
    '[class.ignt-tooltip--left]': 'placement() === "left"',
    '[class.ignt-tooltip--right]': 'placement() === "right"',
    '[style.max-width]': 'maxWidthStyle()',
    role: 'tooltip',
  },
  hostDirectives: [IgntUUIDDirective],
  imports: [NgTemplateOutlet],
  selector: 'ignt-tooltip-overlay',
  standalone: true,
  styleUrl: './tooltip-overlay.component.scss',
  templateUrl: './tooltip-overlay.component.html',
})
export class IgntTooltipOverlayComponent {
  readonly label = input<string | null>(null);
  readonly maxWidth = input<number>(256);
  readonly placement = input<IgntTooltipPlacement>('top');
  readonly tooltipTemplate = input<TemplateRef<unknown> | null>(null);

  protected readonly maxWidthStyle = computed(() => `min(${this.maxWidth()}px, calc(100vw - 16px))`);

  readonly #uuidDirective = inject(IgntUUIDDirective);
  readonly tooltipId = this.#uuidDirective.uuid;
}
