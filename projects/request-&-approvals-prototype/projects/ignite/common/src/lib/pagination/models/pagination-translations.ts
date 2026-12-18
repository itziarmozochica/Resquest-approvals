import { InjectionToken, type Signal } from '@angular/core';

/**
 * Values passed to the range label callback.
 */
export interface IgntPaginationRangeParams {
  /**
   * First item of the page, 1-based.
   */
  from: number;
  /**
   * Last item of the page, 1-based.
   */
  to: number;
  /**
   * Total number of items.
   */
  total: number;
}

/**
 * Callback that returns the range text of the `range` variant, such as "1 - 10 of 25".
 */
export type IgntPaginationRangeLabelFn = (params: IgntPaginationRangeParams) => string;

/**
 * Callback that returns the accessible name of a page number button, such as "Page 3".
 */
export type IgntPaginationPageLabelFn = (page: number) => string;

/**
 * Literals the pagination renders on its own. Provide any subset through `IGNT_PAGINATION_TRANSLATIONS`; the host
 * directive merges the layers over `PAGINATION_DEFAULT_TRANSLATIONS`.
 */
export interface IgntPaginationTranslations {
  /**
   * Accessible name of the pagination landmark. Overridden per instance by the `ariaLabel` input.
   */
  navigationLabel: string;
  /**
   * Accessible name of the next page arrow.
   */
  next: string;
  /**
   * Accessible name of a page number button. Receives the 1-based page number.
   */
  pageLabel: IgntPaginationPageLabelFn;
  /**
   * Visible label of the page size selector.
   */
  pageSizeLabel: string;
  /**
   * Accessible name of the previous page arrow.
   */
  previous: string;
  /**
   * Range text of the `range` variant. Receives `{ from, to, total }`.
   */
  rangeLabel: IgntPaginationRangeLabelFn;
}

/**
 * Default copy for the pagination. Used when no provider overrides it.
 */
export const PAGINATION_DEFAULT_TRANSLATIONS: IgntPaginationTranslations = {
  navigationLabel: 'Pagination',
  next: 'Next page',
  pageSizeLabel: 'Rows per page',
  previous: 'Previous page',
  pageLabel: page => `Page ${page}`,
  rangeLabel: ({ from, to, total }) => `${from} - ${to} of ${total}`,
};

/**
 * Injection token for pagination translations. Provide a `Signal<Partial<IgntPaginationTranslations>>` with
 * `multi: true`; when several layers exist the later ones win. Same contract as `IGNT_PAGE_HEADER_TRANSLATIONS`.
 */
export const IGNT_PAGINATION_TRANSLATIONS = new InjectionToken<Signal<Partial<IgntPaginationTranslations>>>('IGNT_PAGINATION_TRANSLATIONS');
