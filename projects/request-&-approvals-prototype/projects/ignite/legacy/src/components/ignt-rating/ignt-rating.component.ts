import { NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

import { SizeProp } from '@fortawesome/fontawesome-svg-core';
import { IconsModule } from '@fz-original/app/shared/icons/icons.module';

/** A score with one decimal, a halfway score rounded up: 4.85 prints "4.9", where `toFixed(1)` alone prints "4.8". */
function formatRatingScore(score: number): string {
  return (Math.round(score * 10) / 10).toFixed(1);
}

/** Stars snapped to the nearest half, the rule `fv-rating` follows in webclient3: 4.97 fills five, 4.1 fills four. */
function countHalfStars(score: number): number {
  return Math.round(score * 2);
}

/**
 * Shows a score from 0 to 5 as stars. It is read-only: the user cannot change the score.
 *
 * ### When to use
 * - The average score of an item with its number of ratings (`variant="full"`)
 * - A compact score with one star and the number, such as 4.5/5 (`variant="short"`)
 * - A score on a dark background (`contrast`)
 *
 * ### When NOT to use
 * - The user must give a score: this component has no output and takes no input from the user
 * - A scale with a maximum other than 5: the maximum is fixed
 * - Progress towards a goal → use [Progress Bar](?path=/docs/components-progress-bar--docs)
 *
 * ### Related
 * - [Icon](?path=/docs/components-icon--docs) — a single icon with no score
 * - [Progress Bar](?path=/docs/components-progress-bar--docs) — a continuous amount, not a score
 */
@Component({
  selector: 'ignt-rating',
  standalone: true,
  imports: [NgFor, NgIf, IconsModule],
  templateUrl: './ignt-rating.component.html',
  styleUrls: ['./ignt-rating.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IgntRatingComponent {
  get iconSize(): SizeProp | undefined {
    switch (this.size) {
      case 'base':
        return 'lg';
      case 'caption':
        return 'sm';
      default:
        return undefined;
    }
  }

  @Input()
  get score(): number {
    return this._score;
  }
  set score(value: number) {
    this._score = value;
    this.updateRatingValues();
  }
  @Input() contrast = false;
  emptyStars: number[] = [];
  formattedScore = formatRatingScore(0);
  fullStars: number[] = [];
  halfStar = false;
  maxRating = 5;
  @Input() ratingsCount = 0;
  @Input() realValuation = true;
  @Input() reviewsAmount = true;
  @Input() showFive = true;
  @Input() size: 'base' | 'small' | 'caption' = 'base';
  @Input() variant: 'full' | 'short' = 'full';
  private _score = 0;

  trackByIndex(index: number): number {
    return index;
  }

  private updateRatingValues(): void {
    const cappedRating = Math.min(this.score, this.maxRating);
    const halfStars = countHalfStars(cappedRating);
    this.formattedScore = formatRatingScore(cappedRating);
    this.fullStars = new Array(Math.floor(halfStars / 2));
    this.halfStar = halfStars % 2 !== 0;
    this.emptyStars = new Array(5 - Math.ceil(halfStars / 2));
  }
}
