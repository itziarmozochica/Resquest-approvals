import { booleanAttribute, ChangeDetectionStrategy, Component, computed, input, output, signal, type Signal } from '@angular/core';

import type { IgntButtonIcon } from '../../actions/button/models/button.model';
import { IgntIconButtonComponent } from '../../actions/icon-button/icon-button.component';
import type { IgntIconButtonSize } from '../../actions/icon-button/models/icon-button.model';
import {
  QUANTITY_SELECTOR_DECIMAL_SEPARATOR_PATTERN,
  QUANTITY_SELECTOR_DECREASE_ICON,
  QUANTITY_SELECTOR_DIGITS_PATTERN,
  QUANTITY_SELECTOR_EMPTY_VALUE,
  QUANTITY_SELECTOR_ICON_BUTTON_SIZES,
  QUANTITY_SELECTOR_INCREASE_ICON,
  QUANTITY_SELECTOR_MEDIUM_SIZE,
  QUANTITY_SELECTOR_NON_DIGITS_PATTERN,
  QUANTITY_SELECTOR_PLAIN_VARIANT,
  QUANTITY_SELECTOR_REMOVE_ICON,
  QUANTITY_SELECTOR_TYPED_INPUT_TYPE,
  type IgntQuantitySelectorSize,
  type IgntQuantitySelectorVariant,
} from './models/quantity-selector.model';

/**
 * Lets people choose how many of something they want, one unit at a time: a minus (−) and a plus (+) button
 * around the current number.
 *
 * The quantity selector does not change the number by itself. It shows the number it receives and reports
 * which button was pressed, so the screen that uses it decides the new quantity and its limits (minimum,
 * maximum, stock).
 *
 * - **Sizes**: `large` for touch screens and main purchase flows, `medium` for dense layouts such as tables and lists.
 * - **Variants**: `default` has a border and its own background; `plain` has neither, for places that already
 *   frame it, such as a card or a list row.
 *
 * ### When to use
 * - Choosing a small quantity of tickets, products or guests, one step at a time
 * - A cart line where minus turns into a remove (trash) button at the last unit (`showRemove`)
 * - A quantity people may also want to type, such as a group booking (`editable`)
 *
 * ### When NOT to use
 * - A setting that is either on or off → use a [switch](?path=/docs/components-switch--docs) instead
 * - Large numbers or wide ranges, where reaching the value would take many clicks → use [Input Number](?path=/docs/components-input-number--docs) instead
 * - A free numeric value with no steps, such as a price or a percentage → use [Input Number](?path=/docs/components-input-number--docs)
 *
 * ### Related
 * **Composes**
 * - [Icon Button](?path=/docs/components-icon-button--docs): the decrease, remove and increase buttons
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IgntIconButtonComponent],
  selector: 'ignt-quantity-selector',
  standalone: true,
  styleUrl: './quantity-selector.component.scss',
  templateUrl: './quantity-selector.component.html',
})
export class IgntQuantitySelectorComponent {
  /** Accessible name of the whole quantity selector, usually the item it counts (for example "Adult"). */
  readonly ariaLabel = input.required<string>();

  /** Accessible name of the decrease button, already translated (for example "Remove one adult"). */
  readonly decreaseLabel = input.required<string>();

  /** Accessible name of the increase button, already translated (for example "Add one adult"). */
  readonly increaseLabel = input.required<string>();

  /** Quantity shown between the buttons. The parent owns it and updates it after each output. */
  readonly value = input.required<number>();

  /** Disables only the decrease or remove button, for example when the quantity is at its minimum. */
  readonly decreaseDisabled = input(false, { transform: booleanAttribute });

  /** Disables both buttons and, when `editable`, the quantity field. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Turns the quantity into a numeric field the user can type into. Each edit emits `valueChange`
   * with the typed number (an empty field counts as 0).
   */
  readonly editable = input(false, { transform: booleanAttribute });

  /** Disables only the increase button, for example when the quantity is at its maximum or out of stock. */
  readonly increaseDisabled = input(false, { transform: booleanAttribute });

  /**
   * Accessible name of the remove (trash) button, already translated. Set it whenever `showRemove`
   * can be `true`: while it is empty the remove button is announced with `decreaseLabel`. Ignored otherwise.
   */
  readonly removeLabel = input<string>('');

  /**
   * Shows a remove (trash) button in place of the decrease button. The parent decides when, for
   * example at the last unit of a cart line. A click emits `removed` instead of `decreased`.
   */
  readonly showRemove = input(false, { transform: booleanAttribute });

  /** Size of the buttons: `large` (40px, inside a 44px touch target) or `medium` (32px, no extra touch target). */
  readonly size = input<IgntQuantitySelectorSize>('large');

  /** Visual treatment: `default` (border and surface fill) or `plain` (no border or background, same size). */
  readonly variant = input<IgntQuantitySelectorVariant>('default');

  /** Emitted when the user presses the decrease button. The parent computes the new quantity. */
  readonly decreased = output();

  /** Emitted when the user presses the increase button. The parent computes the new quantity. */
  readonly increased = output();

  /** Emitted when the user presses the remove (trash) button shown by `showRemove`. */
  readonly removed = output();

  /**
   * Emitted only when `editable`, with the typed number on every edit (an empty field counts as 0).
   * Use it for live updates; the field keeps what the user typed until it loses focus.
   */
  readonly valueChange = output<number>();

  /**
   * Emitted only when `editable`, on Enter and on every blur of the field, with the number it holds. Use it to
   * normalise the final quantity (minimum, step, stock). The field then shows `value` again.
   */
  readonly valueCommitted = output<number>();

  // The remove button never ends up without a name: a caller that turns on `showRemove` and forgets `removeLabel`
  // would otherwise render `aria-label=""`, which a screen reader announces as an unnamed button.
  protected readonly decreaseButtonLabel: Signal<string> = computed(() => {
    const removeLabel = this.removeLabel();

    return this.showRemove() && removeLabel.length > 0 ? removeLabel : this.decreaseLabel();
  });
  protected readonly isDecreaseDisabled: Signal<boolean> = computed(() => this.disabled() || this.decreaseDisabled());
  protected readonly isIncreaseDisabled: Signal<boolean> = computed(() => this.disabled() || this.increaseDisabled());
  protected readonly displayValue: Signal<string> = computed(() => String(this.value()));
  readonly #draft = signal<string | null>(null);
  // While the user edits, the field binds to their own text, so a parent that feeds `valueChange` back into `value`
  // never rewrites the field: that would move the caret to the end and replace a draft such as an empty field.
  protected readonly fieldValue: Signal<string> = computed(() => this.#draft() ?? this.displayValue());
  protected readonly iconButtonSize: Signal<IgntIconButtonSize> = computed(() => QUANTITY_SELECTOR_ICON_BUTTON_SIZES[this.size()]);
  protected readonly decreaseIcon: Signal<IgntButtonIcon> = computed(() =>
    this.showRemove() ? QUANTITY_SELECTOR_REMOVE_ICON : QUANTITY_SELECTOR_DECREASE_ICON,
  );
  protected readonly increaseIcon: IgntButtonIcon = QUANTITY_SELECTOR_INCREASE_ICON;
  protected readonly isMedium: Signal<boolean> = computed(() => this.size() === QUANTITY_SELECTOR_MEDIUM_SIZE);
  protected readonly isPlain: Signal<boolean> = computed(() => this.variant() === QUANTITY_SELECTOR_PLAIN_VARIANT);

  #keepSelectionOnMouseUp = false;

  protected onBeforeInput(event: InputEvent): void {
    const text = event.data ?? event.dataTransfer?.getData('text/plain') ?? null;

    if (text === null) {
      return;
    }
    // A typed character must be a digit. A paste or a drop goes through so `onInput` keeps its digits, unless it
    // holds a decimal separator: dropping that would change the quantity's magnitude (`1.5` would become `15`).
    const isBlocked =
      event.inputType === QUANTITY_SELECTOR_TYPED_INPUT_TYPE
        ? !QUANTITY_SELECTOR_DIGITS_PATTERN.test(text)
        : QUANTITY_SELECTOR_DECIMAL_SEPARATOR_PATTERN.test(text);

    if (isBlocked) {
      event.preventDefault();
    }
  }

  protected onBlur(element: HTMLInputElement): void {
    this.#commit(element);
  }

  protected onDecrease(): void {
    if (this.showRemove()) {
      this.removed.emit();
      return;
    }
    this.decreased.emit();
  }

  // Enter does not blur the field, so it commits here too: a form submitted by that Enter then sees the committed `value`.
  protected onEnter(element: HTMLInputElement): void {
    this.#commit(element);
  }

  protected onFocus(element: HTMLInputElement): void {
    element.select();
  }

  protected onIncrease(): void {
    this.increased.emit();
  }

  protected onInput(element: HTMLInputElement): void {
    // `onBeforeInput` cannot see the text of a paste or drop that carries none, so a decimal separator can still land
    // here. Undo that edit: stripping the separator would change the quantity's magnitude (`1.5` would become `15`).
    if (QUANTITY_SELECTOR_DECIMAL_SEPARATOR_PATTERN.test(element.value)) {
      element.value = this.fieldValue();
      return;
    }
    // Pasted, dropped and autocompleted text is not blocked by `onBeforeInput`, so drop anything that is not a digit.
    const digits = element.value.replace(QUANTITY_SELECTOR_NON_DIGITS_PATTERN, QUANTITY_SELECTOR_EMPTY_VALUE);

    if (digits !== element.value) {
      element.value = digits;
    }
    this.#draft.set(digits);
    this.valueChange.emit(this.#parse(digits));
  }

  protected onMouseDown(element: HTMLInputElement): void {
    this.#keepSelectionOnMouseUp = element.ownerDocument.activeElement !== element;
  }

  // The `mouseup` of the click that focused the field would place the caret and drop the `onFocus` selection.
  protected onMouseUp(event: MouseEvent): void {
    if (this.#keepSelectionOnMouseUp) {
      event.preventDefault();
      this.#keepSelectionOnMouseUp = false;
    }
  }

  // The parent's answer to `valueCommitted` only reaches `value` on the next change detection, so the field is put
  // back on the text it is bound to and the `[value]` binding then shows whatever the parent committed. Writing
  // `value` here would write the previous quantity, which the binding skips when it matches the committed text.
  #commit(element: HTMLInputElement): void {
    const boundValue = this.fieldValue();

    this.valueCommitted.emit(this.#parse(element.value));
    this.#draft.set(null);
    element.value = boundValue;
  }

  #parse(raw: string): number {
    const parsed = Number(raw);

    return Number.isNaN(parsed) ? 0 : parsed;
  }
}
