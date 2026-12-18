import { NgClass, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, HostBinding, Input } from '@angular/core';

/**
 * Feature-specific: only the Ambassadors pages use it. It stays in Ignite while it moves to the new
 * foundations, and should later move to `src/app/ambassadors/components/` built on the Ignite Card.
 */
@Component({
  selector: 'ignt-points-card',
  templateUrl: './ignt-points-card.component.html',
  styleUrls: ['./ignt-points-card.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgClass, NgIf],
})
export class IgntPointsCardComponent {
  @HostBinding('class.is-disabled')
  get isDisabledClass(): boolean {
    return this.status === 'soldout' || this.status === 'unavailable' || this.disabled;
  }

  @HostBinding('class.is-selected')
  get isSelectedClass(): boolean {
    return this.isSelected;
  }
  @Input() availableCount?: number;
  @Input() availableText = 'Available';
  @Input() disabled = false;
  @Input() isSelected = false;
  @Input() points = 0;
  @Input() pointsText = 'Points';
  @Input() size: 'small' | 'medium' = 'medium';
  @Input() soldoutText = 'Soldout';
  @Input() status: 'available' | 'soldout' | 'unavailable' = 'available';
  @Input() title = '';
  @Input() unavailableText = 'Not available';
  @Input() validUntil: string | null = '';
  @Input() validUntilText = 'Valid until:';
}
