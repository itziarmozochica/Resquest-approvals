import { ChangeDetectionStrategy, Component, computed, inject, input, type Signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';

import { IgntIconComponent, type IgntIconName } from '@ignite/icon';
import { debounceTime, skip } from 'rxjs';

import { IgntFormFieldTranslationsDirective } from '../../form-field-translations.directive';
import type { IgntFormFieldFooterSizing, IgntFormFieldIds, IgntFormFieldSentiment } from '../../models/form-field.model';

/**
 * Footer of an `ignt-form-field`: the message row (hint, error, warning or positive message) and the character
 * counter, with the live regions that announce them. Its host provides `IgntFormFieldTranslationsDirective`.
 *
 * ### When to use
 * - Inside `ignt-form-field`, and inside a control that draws its own box, such as `ignt-rich-text-editor`
 *
 * ### When NOT to use
 * - Under a control that fits in a field: use [Form field](?path=/docs/components-form-field--docs) instead
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.ignt-form-field-footer--collapsed]': 'isCollapsed()',
    class: 'ignt-form-field-footer',
  },
  imports: [IgntIconComponent],
  selector: 'ignt-form-field-footer',
  standalone: true,
  styleUrl: './form-field-footer.component.scss',
  templateUrl: './form-field-footer.component.html',
})
export class IgntFormFieldFooterComponent {
  static readonly counterAnnouncementDelay = 1000;
  static readonly dynamic: IgntFormFieldFooterSizing = 'dynamic';
  static readonly positive: IgntFormFieldSentiment = 'positive';
  static readonly positiveIcon: IgntIconName = 'check-circle';
  static readonly warning: IgntFormFieldSentiment = 'warning';
  static readonly warningIcon: IgntIconName = 'exclamation-triangle';

  readonly #translations = inject(IgntFormFieldTranslationsDirective).translations;

  /**
   * Ids of the message, status, hint and counter elements.
   */
  readonly ids = input.required<IgntFormFieldIds>();

  /**
   * Maximum of the counter. No counter when undefined.
   */
  readonly characterLimit = input<number | undefined>(undefined);

  /**
   * Error text, shown in the alert region.
   */
  readonly errorText = input<string>('');

  /**
   * Hint text, shown when no other message is.
   */
  readonly hintText = input<string>('');

  /**
   * Sentiment of the warning or positive message.
   */
  readonly sentiment = input<IgntFormFieldSentiment>('neutral');

  /**
   * Whether the row keeps its space with no message (`fixed`) or takes it only while there is one (`dynamic`).
   */
  readonly sizing = input<IgntFormFieldFooterSizing>('fixed');

  /**
   * Warning or positive text, shown in the status region.
   */
  readonly statusText = input<string>('');

  /**
   * Number of characters of the control value.
   */
  readonly valueLength = input<number>(0);

  protected readonly hasCounter: Signal<boolean> = computed(() => this.characterLimit() !== undefined);

  protected readonly isCollapsed: Signal<boolean> = computed(
    () =>
      this.sizing() === IgntFormFieldFooterComponent.dynamic &&
      !this.hasCounter() &&
      this.errorText() === '' &&
      this.hintText() === '' &&
      this.statusText() === '',
  );

  protected readonly isPositive: Signal<boolean> = computed(() => this.sentiment() === IgntFormFieldFooterComponent.positive);

  protected readonly isWarning: Signal<boolean> = computed(() => this.sentiment() === IgntFormFieldFooterComponent.warning);

  protected readonly statusIcon: Signal<IgntIconName> = computed(() =>
    this.isWarning() ? IgntFormFieldFooterComponent.warningIcon : IgntFormFieldFooterComponent.positiveIcon,
  );

  protected readonly counterText: Signal<string> = computed(() => `${this.valueLength()}/${this.characterLimit() ?? 0}`);

  protected readonly isCounterExceeded: Signal<boolean> = computed(() => {
    const limit: number | undefined = this.characterLimit();
    return limit !== undefined && this.valueLength() > limit;
  });

  /**
   * What `aria-describedby` reads for the counter: the limit, and the excess while the value is over it, so a value
   * that starts over the limit is described as such before the user types.
   */
  protected readonly counterLimitText: Signal<string> = computed(() => {
    const limit: number | undefined = this.characterLimit();
    if (limit === undefined) {
      return '';
    }
    const limitText: string = this.#translations().counterLimit(limit);
    const excess: number = this.valueLength() - limit;
    return excess > 0 ? `${limitText}. ${this.#translations().counterCharactersTooMany(excess)}` : limitText;
  });

  readonly #counterRemainingText: Signal<string> = computed(() => {
    const limit: number | undefined = this.characterLimit();
    if (limit === undefined) {
      return '';
    }
    const remaining: number = limit - this.valueLength();
    return remaining < 0
      ? this.#translations().counterCharactersTooMany(-remaining)
      : this.#translations().counterCharactersRemaining(remaining);
  });

  protected readonly counterAnnouncement: Signal<string> = toSignal(
    toObservable(this.#counterRemainingText).pipe(skip(1), debounceTime(IgntFormFieldFooterComponent.counterAnnouncementDelay)),
    { initialValue: '' },
  );
}
