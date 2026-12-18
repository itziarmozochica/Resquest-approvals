import { CdkDragHandle } from '@angular/cdk/drag-drop';
import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';

import { IgntIconComponent, type IgntIconName, type IgntIconVariant } from '@ignite/icon';

import { IgntDividerComponent } from '../divider/divider.component';
import { IGNT_SORTABLE_ITEM } from '../sortable-list/tokens/sortable-list.token';

interface HandleIcon {
  readonly name: IgntIconName;
  readonly variant: IgntIconVariant;
}

const GRIP_ICON: HandleIcon = { name: 'grip-vertical', variant: 'solid' };
const LOCK_ICON: HandleIcon = { name: 'lock-keyhole', variant: 'light' };

const NESTED_CONTROL_SELECTOR = 'a, button, input, label, select, textarea, [contenteditable], [tabindex], .ignt-list-item__handle';

/**
 * One row of a list: a label with an optional description, a leading slot before the text, a trailing
 * slot after it, and a slot for content under the row.
 *
 * Slots: `igntListItemLeading` (icon, image, avatar, checkbox), `igntListItemTrailing` (text, icon, tag,
 * switch, button) and the default slot (anything under the row, such as radio buttons or a select). A
 * slot with nothing in it takes no space.
 *
 * ### When to use
 * - A row that shows a label, a description and a value, such as the details of a patron or an order
 * - A row with a control at the end, such as a switch for a notification setting
 * - A row the user clicks to open a detail or to pick it, marked with `selected` when it is the current one
 * - Rows the user reorders by dragging, with `sortable`
 *
 * ### When NOT to use
 * - Rows of tabular data with columns → [Table](?path=/docs/components-table--docs) instead
 * - An action inside a menu → [Menu](?path=/docs/components-menu--docs) instead
 * - A choice among options laid out as tiles → [Option tile](?path=/docs/components-option-tile--docs) instead
 *
 * ### Accessibility
 * The host has `role="listitem"`, so place the items inside an element with `role="list"`. Inside an
 * `ignt-sortable-item` it has no role, because the item is the `listitem`. An interactive row holds its text in a
 * native `button`. `selected` sets `aria-current`, on that button when the row is interactive, so it is announced
 * where the focus lands. A disabled row has `aria-disabled`. The drag handle of a `sortable` row is hidden from
 * assistive technology.
 *
 * ### Related
 * **Alternatives**
 * - [Option tile](?path=/docs/components-option-tile--docs): a bordered tile that is itself a radio or a checkbox; pick it when the choice is the whole content
 * **Composes**
 * - [Divider](?path=/docs/components-divider--docs): the line under the row when `divider` is set
 *
 * ### Sorting
 * `sortable` shows the drag handle and wires it as the CDK `cdkDragHandle`. To let the user reorder rows, put the
 * `<ignt-list-item sortable>` inside an `ignt-sortable-item` of an `ignt-sortable-list`
 * ([Sortable list](?path=/docs/components-sortable-list--docs)): the list adds the drag, the placeholder and the
 * move buttons for the keyboard, and the handle shows the lock when the item is disabled, with no `sortableDisabled` of your own.
 * Outside a sortable list the handle works with a pointer only: you put `cdkDrag` on `<ignt-list-item>` and
 * `cdkDropList` on the container, and give keyboard users another way to reorder. A `cdkDrag` with no handle is dragged
 * from anywhere on the row: that is how the CDK works. When sorting can be turned off there, also bind `[cdkDragDisabled]`
 * on the row, because removing `sortable` only removes the handle.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(click)': 'onHostClick($event)',
    '[attr.aria-current]': "selected() && !isInteractive() ? 'true' : null",
    '[attr.aria-disabled]': "disabled() ? 'true' : null",
    '[attr.role]': 'role',
    '[class.ignt-list-item--disabled]': 'disabled()',
    '[class.ignt-list-item--interactive]': 'isInteractive()',
    '[class.ignt-list-item--padded]': 'hasPadding()',
    '[class.ignt-list-item--selected]': 'selected()',
    class: 'ignt-list-item',
  },
  imports: [CdkDragHandle, IgntDividerComponent, IgntIconComponent, NgTemplateOutlet],
  selector: 'ignt-list-item',
  standalone: true,
  styleUrl: './list-item.component.scss',
  templateUrl: './list-item.component.html',
})
export class IgntListItemComponent {
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly #sortableItem = inject(IGNT_SORTABLE_ITEM, { optional: true });

  /**
   * Short text shown under the label, such as a price or an address. It stays on one line and is cut
   * with an ellipsis. Leave it empty when the label says it all.
   */
  readonly description = input('');

  /**
   * Prevents interaction and dims the row. An interactive row stops reacting to clicks and leaves the tab order.
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Draws a line under the row, as wide as the text area: it starts after the drag handle and follows
   * the inline padding.
   */
  readonly divider = input(false, { transform: booleanAttribute });

  /**
   * Whether the row has inline space around its content. Turn it off when the row sits inside a
   * surface that already pads its content, such as a card, so the text and the divider line up with it.
   */
  readonly hasPadding = input(true, { transform: booleanAttribute });

  /**
   * Makes the row a button: it highlights on hover, takes focus and emits `triggered` on click or on
   * Enter and Space. A control in a slot keeps its own click and does not emit `triggered`.
   */
  readonly isInteractive = input(false, { transform: booleanAttribute });

  /**
   * Main text of the row. It is bold, stays on one line and is cut with an ellipsis.
   */
  readonly label = input('');

  /**
   * Marks the row as the current one. It gets a tinted background and `aria-current`, set on the
   * button of an interactive row so it is announced where the focus lands.
   */
  readonly selected = input(false, { transform: booleanAttribute });

  /**
   * Shows the drag handle at the start of the row. The handle is the `cdkDragHandle` of a `cdkDrag`
   * set on the `<ignt-list-item>` element, so the row is dragged by the handle only.
   * It does not turn dragging on or off: without it, a `cdkDrag` on the row is dragged from anywhere.
   */
  readonly sortable = input(false, { transform: booleanAttribute });

  /**
   * Keeps a sortable row in place: the handle shows a lock and does not start a drag. Ignored without `sortable`.
   * Inside an `ignt-sortable-item` the lock also shows when the item is disabled.
   */
  readonly sortableDisabled = input(false, { transform: booleanAttribute });

  /**
   * Emits when the user activates an interactive row, by click or by keyboard. Never while `disabled`.
   */
  readonly triggered = output();

  protected readonly handleLocked = computed(() => this.sortableDisabled() || (this.#sortableItem?.isDisabled() ?? false));

  protected readonly handleIcon = computed(() => (this.handleLocked() ? LOCK_ICON : GRIP_ICON));

  protected readonly role = this.#sortableItem === null ? 'listitem' : null;

  protected readonly textButton = viewChild<ElementRef<HTMLButtonElement>>('textButton');

  protected onHostClick(event: Event): void {
    if (!this.isInteractive() || this.disabled()) {
      return;
    }

    const control = event.target instanceof Element ? event.target.closest(NESTED_CONTROL_SELECTOR) : null;
    const isNestedControl = control !== null && control !== this.textButton()?.nativeElement && this.#host.nativeElement.contains(control);

    if (!isNestedControl) {
      this.triggered.emit();
    }
  }
}
