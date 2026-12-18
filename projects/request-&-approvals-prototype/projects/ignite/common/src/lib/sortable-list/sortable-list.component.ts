import { LiveAnnouncer } from '@angular/cdk/a11y';
import { CdkDropList, moveItemInArray, type CdkDragDrop } from '@angular/cdk/drag-drop';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  effect,
  inject,
  Injector,
  input,
  output,
  type Signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { IgntSortableItemComponent } from './components/sortable-item/sortable-item.component';
import type { IgntSortableListOrientation, IgntSortableListReorder } from './models/sortable-list.model';
import { IgntSortableListTranslationsDirective } from './sortable-list-translations.directive';
import { IGNT_SORTABLE_LIST, type IgntSortableListContext } from './tokens/sortable-list.token';
import { igntIsSortMoveAllowed } from './utils/sortable-list.util';

interface PendingMove {
  readonly currentIndex: number;
  readonly expectedOrder: readonly IgntSortableItemComponent[];
  readonly focusOffset: -1 | 1 | null;
  readonly item: IgntSortableItemComponent;
}

/**
 * A list the user reorders by dragging an item or with the move up and move down buttons each item has, so a keyboard
 * or a screen reader can reorder it too. It wraps the CDK drag and drop and never changes your data: it emits where
 * the item went and you move it in your own array.
 *
 * Put an `ignt-sortable-item` for each element as a direct child, usually in an `@for` that tracks by a stable key, and
 * project the content in it. The list is a `list` and each item a `listitem`. After the parent applies the move, the
 * list announces the new position to screen readers and keeps the focus on the moved item's button. If the parent
 * does not apply the move, nothing is announced. A move is only honoured by the next change of the items: when that
 * change is not exactly the move, or when the user moves another item first, it is dropped and nothing is announced. Track the items by a key that survives the move: when the parent
 * replaces the items with copies, the list cannot tell which one moved and stays silent.
 *
 * A disabled item (see `disabled` of `ignt-sortable-item`, and `disabled` of the list) stays where it is: it cannot be
 * dragged, its buttons are off, and the items next to it cannot take its place, by drag or by keyboard.
 *
 * ```html
 * <ignt-sortable-list ariaLabel="Contact fields" (reordered)="move($event)">
 *   @for (field of fields(); track field.id) {
 *     <ignt-sortable-item [disabled]="field.locked" [label]="field.name">
 *       <ignt-list-item sortable [label]="field.name" />
 *     </ignt-sortable-item>
 *   }
 * </ignt-sortable-list>
 * ```
 *
 * ### When to use
 * - Rows of a settings list, the options of a field, the blocks of a form builder or the ticket types of an event, reordered by the user
 * - Images or cards in a gallery, in a `grid`
 * - Any reorder screen that has to work with the keyboard
 *
 * ### When NOT to use
 * - Moving items between two lists, a kanban board or a calendar drag → no component for it; use the CDK drag and drop directly
 * - Reordering the rows of tabular data → [Table](?path=/docs/components-table--docs) instead
 * - A list the user only reads or picks from → [List item](?path=/docs/components-list-item--docs) instead
 *
 * ### Related
 * **Composes**
 * - [List item](?path=/docs/components-list-item--docs): the usual content of an item, with `sortable` for the drag handle
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.aria-label]': 'ariaLabel() ?? null',
    '[class.ignt-sortable-list--grid]': "orientation() === 'grid'",
    class: 'ignt-sortable-list',
    role: 'list',
  },
  hostDirectives: [CdkDropList, IgntSortableListTranslationsDirective],
  imports: [],
  providers: [{ provide: IGNT_SORTABLE_LIST, useExisting: IgntSortableListComponent }],
  selector: 'ignt-sortable-list',
  standalone: true,
  styleUrl: './sortable-list.component.scss',
  template: '<ng-content />',
})
export class IgntSortableListComponent implements IgntSortableListContext {
  readonly #announcer = inject(LiveAnnouncer);
  readonly #dropList = inject(CdkDropList);
  readonly #injector = inject(Injector);
  readonly #translations = inject(IgntSortableListTranslationsDirective).translations;

  #pendingMove: PendingMove | null = null;

  /**
   * Accessible name of the list, such as "Contact fields".
   */
  readonly ariaLabel = input<string | undefined>();

  /**
   * Keeps every item in place: no drag and no move buttons.
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Layout of the items.
   * - `vertical` — default, one item per row.
   * - `grid` — items wrap into columns, as the images of a gallery.
   */
  readonly orientation = input<IgntSortableListOrientation>('vertical');

  /**
   * Shows the position of each item, starting at 1, before it. It is hidden from assistive technology: the list
   * already gives the position of each item.
   */
  readonly showPosition = input(false, { transform: booleanAttribute });

  /**
   * Emits when the user moves an item, by drag or with the move buttons, with its previous and current index. It
   * never emits for a move that would shift a disabled item. Move the item in your own array: the list shows the
   * order of its children.
   */
  readonly reordered = output<IgntSortableListReorder>();

  protected readonly items = contentChildren(IgntSortableItemComponent);

  readonly #disabledStates: Signal<readonly boolean[]> = computed(() => this.items().map(item => item.isDisabled()));

  constructor() {
    this.#dropList.enterPredicate = (drag): boolean => drag.dropContainer === this.#dropList;
    this.#dropList.sortPredicate = (index, drag): boolean => {
      const dragged: unknown = drag.data;
      const from = this.items().findIndex(item => item === dragged);

      return index === from || igntIsSortMoveAllowed(this.#disabledStates(), from, index);
    };

    effect(() => {
      this.#dropList.disabled = this.disabled();
      this.#dropList.orientation = this.orientation() === 'grid' ? 'mixed' : 'vertical';
    });

    this.#dropList.dropped.pipe(takeUntilDestroyed()).subscribe(event => {
      this.#onDrop(event);
    });

    effect(() => {
      this.#settlePendingMove(this.items());
    });
  }

  /**
   * @internal
   */
  canMove(item: object, offset: -1 | 1): boolean {
    const index = this.indexOf(item);

    return index >= 0 && igntIsSortMoveAllowed(this.#disabledStates(), index, index + offset);
  }

  /**
   * @internal
   */
  indexOf(item: object): number {
    return this.items().findIndex(candidate => candidate === item);
  }

  /**
   * @internal
   */
  move(item: object, offset: -1 | 1): void {
    const previousIndex = this.indexOf(item);

    if (!this.canMove(item, offset)) {
      return;
    }

    this.#request(previousIndex, previousIndex + offset, offset);
  }

  #onDrop(event: CdkDragDrop<unknown>): void {
    if (
      event.previousContainer !== event.container ||
      !igntIsSortMoveAllowed(this.#disabledStates(), event.previousIndex, event.currentIndex)
    ) {
      return;
    }

    this.#request(event.previousIndex, event.currentIndex, null);
  }

  #request(previousIndex: number, currentIndex: number, focusOffset: -1 | 1 | null): void {
    const expectedOrder = [...this.items()];

    moveItemInArray(expectedOrder, previousIndex, currentIndex);
    this.#pendingMove = { currentIndex, expectedOrder, focusOffset, item: this.items()[previousIndex] };
    this.reordered.emit({ currentIndex, previousIndex });
  }

  #settlePendingMove(items: readonly IgntSortableItemComponent[]): void {
    const pending = this.#pendingMove;

    if (pending === null) {
      return;
    }

    this.#pendingMove = null;

    if (items.length !== pending.expectedOrder.length || items.some((item, index) => item !== pending.expectedOrder[index])) {
      return;
    }

    this.#announcer
      .announce(
        this.#translations().moved({ label: pending.item.label(), position: pending.currentIndex + 1, total: items.length }),
        'polite',
      )
      .catch((): undefined => undefined);

    const { focusOffset } = pending;

    if (focusOffset !== null) {
      afterNextRender(
        () => {
          pending.item.focusMoveButton(focusOffset);
        },
        { injector: this.#injector },
      );
    }
  }
}
