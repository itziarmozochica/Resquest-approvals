import { booleanAttribute, ChangeDetectionStrategy, Component, computed, inject, input, type Signal } from '@angular/core';

import { IgntUUIDDirective } from '../../../../core/directives/uuid.directive';
import type { IgntRadioGroupContext, IgntRadioSize } from '../../models/radio-group.model';
import { igntInjectRadioGroup } from '../../utils/radio-group.util';

/**
 * Lets users pick one option of a [Radio Group](?path=/docs/components-radio-group--docs), with a label and an optional
 * description.
 *
 * ### When to use
 * - Each choice of an `ignt-radio-group`
 * - An option that needs a line of detail under its label (`description`)
 *
 * ### When NOT to use
 * - On its own, outside a group: it throws, because a radio needs the group that names and checks it
 * - A choice inside a menu → use [Menu](?path=/docs/components-menu--docs) instead
 *
 * It only works inside `ignt-radio-group`, which owns the value, the name, the size and the form state.
 *
 * ### Related
 * **Alternatives**
 * - [Option Tile](?path=/docs/components-option-tile--docs): a whole card as the option
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.ignt-radio--checked]': 'isChecked()',
    '[class.ignt-radio--disabled]': 'isDisabled()',
    '[class.ignt-radio--invalid]': 'isInvalid()',
    '[class.ignt-radio--medium]': 'isMedium()',
    '[class.ignt-radio--readonly]': 'isReadonly()',
    class: 'ignt-radio',
  },
  hostDirectives: [IgntUUIDDirective],
  selector: 'ignt-radio',
  standalone: true,
  styleUrl: './radio.component.scss',
  templateUrl: './radio.component.html',
})
export class IgntRadioComponent<T> {
  static readonly medium: IgntRadioSize = 'medium';

  readonly #group: IgntRadioGroupContext = igntInjectRadioGroup();
  readonly #uuid: string = inject(IgntUUIDDirective).uuid;

  /**
   * Visible name of the option, read as the radio's accessible name.
   */
  readonly label = input.required<string>();

  /**
   * Value the group takes when this option is checked. Compared with `Object.is`. `null` is the group's empty value,
   * so an option valued `null` is never checked and a click on it changes nothing.
   */
  readonly value = input.required<T>();

  /**
   * Secondary text under the label, read as the radio's accessible description.
   */
  readonly description = input<string>('');

  /**
   * Prevents choosing this option. The arrow keys skip it. A disabled group disables every option.
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  protected readonly descriptionId = `ignt-radio-description-${this.#uuid}`;
  protected readonly inputId = `ignt-radio-input-${this.#uuid}`;
  protected readonly labelId = `ignt-radio-label-${this.#uuid}`;
  protected readonly name: string = this.#group.name;
  protected readonly hasDescription: Signal<boolean> = computed(() => this.description() !== '');
  protected readonly isChecked: Signal<boolean> = computed(() => {
    const groupValue: unknown = this.#group.value();
    return groupValue !== null && Object.is(groupValue, this.value());
  });
  protected readonly isDisabled: Signal<boolean> = computed(() => this.disabled() || this.#group.isDisabled());
  protected readonly isInvalid: Signal<boolean> = computed(() => this.#group.isInvalid() && !this.isDisabled());
  protected readonly isReadonly: Signal<boolean> = this.#group.isReadonly;
  protected readonly isMedium: Signal<boolean> = computed(() => this.#group.size() === IgntRadioComponent.medium);

  protected onChange(): void {
    this.#group.select(this.value());
  }

  protected onClick(event: MouseEvent): void {
    if (this.isReadonly() || this.value() === null) {
      event.preventDefault();
    }
  }
}
