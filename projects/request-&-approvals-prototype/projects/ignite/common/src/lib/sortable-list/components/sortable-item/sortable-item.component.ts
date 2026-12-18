import { CdkDrag } from '@angular/cdk/drag-drop';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  viewChild,
  type Signal,
} from '@angular/core';

import { IgntIconComponent } from '@ignite/icon';

import { IgntSortableListTranslationsDirective } from '../../sortable-list-translations.directive';
import { IGNT_SORTABLE_ITEM, IGNT_SORTABLE_LIST } from '../../tokens/sortable-list.token';

/**
 * One item of an `ignt-sortable-list`: it is dragged, shows the move up and move down buttons and wraps the content
 * you project, such as an `ignt-list-item` with `sortable`, an image or a form block.
 *
 * It is a `listitem` of the list and is dragged as a whole. When the content has a drag handle, such as the one of
 * `ignt-list-item` with `sortable`, the item is dragged by the handle only. An `ignt-list-item` inside it drops its
 * own `listitem` role and shows its lock when the item is disabled.
 *
 * ### When to use
 * - Each element of an `ignt-sortable-list`, always as a direct child of the list, usually inside an `@for` that tracks by a stable key
 *
 * ### When NOT to use
 * - Outside an `ignt-sortable-list`: it needs the list and throws without it
 *
 * ### Related
 * **Composes**
 * - [List item](?path=/docs/components-list-item--docs): the usual content, with `sortable` for the drag handle
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.ignt-sortable-item--grid]': "orientation() === 'grid'",
    class: 'ignt-sortable-item',
    role: 'listitem',
  },
  hostDirectives: [{ directive: CdkDrag, inputs: ['cdkDragDisabled: disabled'] }, IgntSortableListTranslationsDirective],
  imports: [IgntIconComponent],
  providers: [{ provide: IGNT_SORTABLE_ITEM, useExisting: IgntSortableItemComponent }],
  selector: 'ignt-sortable-item',
  standalone: true,
  styleUrl: './sortable-item.component.scss',
  templateUrl: './sortable-item.component.html',
})
export class IgntSortableItemComponent {
  readonly #list = inject(IGNT_SORTABLE_LIST);

  /**
   * Name of the item. It names the move buttons and is announced after a move, such as "Move VIP up", so give every
   * item a different one.
   */
  readonly label = input.required<string>();

  /**
   * Keeps the item in place: it cannot be dragged or moved with the buttons, and the items next to it cannot take
   * its position. A disabled `ignt-list-item` inside shows the lock.
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Whether the item is locked, because it is `disabled` or the whole list is.
   */
  readonly isDisabled: Signal<boolean> = computed(() => this.#list.disabled() || this.disabled());

  protected readonly canMoveDown = computed(() => this.#list.canMove(this, 1));

  protected readonly canMoveUp = computed(() => this.#list.canMove(this, -1));

  protected readonly moveDownButton = viewChild<ElementRef<HTMLButtonElement>>('moveDownButton');

  protected readonly moveUpButton = viewChild<ElementRef<HTMLButtonElement>>('moveUpButton');

  protected readonly orientation = this.#list.orientation;

  protected readonly position = computed(() => this.#list.indexOf(this) + 1);

  protected readonly showPosition = this.#list.showPosition;

  protected readonly translations = inject(IgntSortableListTranslationsDirective).translations;

  constructor() {
    inject(CdkDrag).data = this;
  }

  /**
   * Puts the focus on the move button for `offset`, or on the other one when that one is off. Used by the list
   * once the move shows, so the focus stays on the item that moved.
   */
  focusMoveButton(offset: -1 | 1): void {
    const buttons = offset === -1 ? [this.moveUpButton(), this.moveDownButton()] : [this.moveDownButton(), this.moveUpButton()];

    buttons
      .map(button => button?.nativeElement)
      .find(element => element !== undefined && !element.disabled)
      ?.focus();
  }

  protected moveBy(offset: -1 | 1): void {
    this.#list.move(this, offset);
  }
}
