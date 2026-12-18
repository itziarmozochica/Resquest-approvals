import { booleanAttribute, ChangeDetectionStrategy, Component, computed, input, type Signal } from '@angular/core';

import { IgntIconComponent, type IgntIconSize } from '@ignite/icon';

import { IgntTooltipDirective } from '../../../../communication/tooltip/tooltip.directive';
import type { IgntFormFieldLabelVariant } from '../../models/form-field.model';

/**
 * Label of an `ignt-form-field`: the `<label>` of its control, the required marker and the info button. Internal part
 * of the form field, not exported.
 *
 * ### When to use
 * - Only inside `ignt-form-field`
 *
 * ### When NOT to use
 * - On its own: use [Form field](?path=/docs/components-form-field--docs) instead
 *
 * ### Related
 * **Composes**
 * - [Tooltip](?path=/docs/components-tooltip--docs): the text of the info button
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.ignt-form-field-label--floating]': 'isFloating()',
    '[class.ignt-form-field-label--resting]': 'isResting()',
    class: 'ignt-form-field-label',
  },
  imports: [IgntIconComponent, IgntTooltipDirective],
  selector: 'ignt-form-field-label',
  standalone: true,
  styleUrl: './form-field-label.component.scss',
  templateUrl: './form-field-label.component.html',
})
export class IgntFormFieldLabelComponent {
  static readonly floating: IgntFormFieldLabelVariant = 'floating';
  static readonly floatingInfoIconSize: IgntIconSize = 'base';
  static readonly infoIconSize: IgntIconSize = 'h4';
  static readonly resting: IgntFormFieldLabelVariant = 'resting';

  /**
   * Text of the label.
   */
  readonly label = input.required<string>();

  /**
   * Id of the control the `<label>` names.
   */
  readonly controlId = input<string | null>(null);

  /**
   * Accessible name of the info button.
   */
  readonly infoButtonLabel = input<string>('');

  /**
   * Text of the info button tooltip. No button when empty.
   */
  readonly infoTooltip = input<string>('');

  /**
   * Shows the required marker after the label.
   */
  readonly isRequired = input(false, { transform: booleanAttribute });

  /**
   * Id of the label text, for a control that points `aria-labelledby` at it instead of being named by `for`.
   */
  readonly textId = input<string | null>(null);

  /**
   * Look of the label.
   * - `stacked` — above the box.
   * - `resting` — inside the empty, unfocused box, at the size of the value.
   * - `floating` — inside the box, small, above the value.
   */
  readonly variant = input<IgntFormFieldLabelVariant>('stacked');

  protected readonly hasInfoButton: Signal<boolean> = computed(() => this.infoTooltip() !== '');

  protected readonly isFloating: Signal<boolean> = computed(() => this.variant() === IgntFormFieldLabelComponent.floating);

  protected readonly isResting: Signal<boolean> = computed(() => this.variant() === IgntFormFieldLabelComponent.resting);

  // A floating label is one small line tall, so its info icon shrinks to that line and leaves the value uncovered.
  protected readonly infoIconSize: Signal<IgntIconSize> = computed(() =>
    this.isFloating() ? IgntFormFieldLabelComponent.floatingInfoIconSize : IgntFormFieldLabelComponent.infoIconSize,
  );
}
