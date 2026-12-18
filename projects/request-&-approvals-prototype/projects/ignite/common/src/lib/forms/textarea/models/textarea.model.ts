/**
 * How a textarea gets its height: `auto` grows it with its text, `manual` lets the user drag it.
 */
export type IgntTextareaResize = 'auto' | 'manual';

/**
 * Where an element that scrolls was scrolled to, kept while the textarea measures its text.
 */
export interface IgntTextareaScrollPosition {
  element: Element;
  scrollTop: number;
}
