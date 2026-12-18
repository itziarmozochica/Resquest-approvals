import { InjectionToken, type Signal } from '@angular/core';

/**
 * Literals the sortable list renders or announces on its own. Provide any subset through
 * `IGNT_SORTABLE_LIST_TRANSLATIONS`; the host directive merges the layers over `SORTABLE_LIST_DEFAULT_TRANSLATIONS`.
 */
export interface IgntSortableListTranslations {
  /**
   * Text announced to screen readers once an item shows at its new position. `label` is the `label` of the item;
   * `position` starts at 1.
   */
  moved: (params: { label: string; position: number; total: number }) => string;

  /**
   * Accessible name of the button that moves an item to the next position. `label` is the `label` of the item.
   */
  moveDown: (label: string) => string;

  /**
   * Accessible name of the button that moves an item to the previous position. `label` is the `label` of the item.
   */
  moveUp: (label: string) => string;
}

/**
 * Default copy for the sortable list. Used when no provider overrides it.
 */
export const SORTABLE_LIST_DEFAULT_TRANSLATIONS: IgntSortableListTranslations = {
  moved: ({ label, position, total }) => `${label} moved to position ${position} of ${total}`,
  moveDown: label => `Move ${label} down`,
  moveUp: label => `Move ${label} up`,
};

/**
 * Injection token for sortable list translations. Provide a `Signal<Partial<IgntSortableListTranslations>>` with
 * `multi: true`; when several layers exist the later ones win. Same contract as `IGNT_PAGE_HEADER_TRANSLATIONS`.
 */
export const IGNT_SORTABLE_LIST_TRANSLATIONS = new InjectionToken<Signal<Partial<IgntSortableListTranslations>>>(
  'IGNT_SORTABLE_LIST_TRANSLATIONS',
);
