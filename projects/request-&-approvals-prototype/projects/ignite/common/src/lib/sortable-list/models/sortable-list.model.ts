/**
 * Layout of the items of a sortable list.
 * - `vertical` — one item per row, reordered up and down.
 * - `grid` — items wrap into columns, reordered in both directions.
 */
export type IgntSortableListOrientation = 'grid' | 'vertical';

/**
 * Payload of the `reordered` output of the sortable list. Both indexes count the items in the order the
 * list shows them, starting at 0. Move the item in your own array, for example with `moveItemInArray`.
 */
export interface IgntSortableListReorder {
  /**
   * Position the item has after the move.
   */
  readonly currentIndex: number;

  /**
   * Position the item had before the move.
   */
  readonly previousIndex: number;
}
