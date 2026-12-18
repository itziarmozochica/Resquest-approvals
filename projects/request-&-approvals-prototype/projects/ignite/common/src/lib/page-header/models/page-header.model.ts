/**
 * Level of the heading element that renders the page header title (`1` for `h1` up to `6` for `h6`).
 */
export type IgntPageHeaderHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * Router link target of the back control: a path or the command array `routerLink` accepts.
 */
export type IgntPageHeaderBackLink = string | readonly string[];
