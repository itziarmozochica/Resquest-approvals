/**
 * Tells whether an item may go from `from` to `to` without shifting a disabled item. Every item between the two
 * positions, and the one at `to`, moves by one place, so none of them may be disabled; nor may the moved item.
 * `disabledStates` has one entry per item, in the order the list shows them.
 */
export function igntIsSortMoveAllowed(disabledStates: readonly boolean[], from: number, to: number): boolean {
  if (from === to || from < 0 || to < 0 || from >= disabledStates.length || to >= disabledStates.length) {
    return false;
  }

  return !disabledStates.slice(Math.min(from, to), Math.max(from, to) + 1).some(Boolean);
}
