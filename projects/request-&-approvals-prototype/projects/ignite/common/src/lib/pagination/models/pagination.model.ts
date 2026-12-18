/**
 * Layout of the pagination.
 * - `range` — "1 - 10 of 41" with previous and next arrows. Use it where the total is large or approximate.
 * - `numbered` — previous and next arrows around the page numbers, with the current page marked.
 */
export type IgntPaginationVariant = 'numbered' | 'range';

/**
 * Direction of an arrow press, emitted by `pageChange`.
 */
export type IgntPaginationDirection = 'next' | 'previous';
