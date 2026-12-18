import { InjectionToken, type Signal } from '@angular/core';

/**
 * Literals the select renders on its own. Provide any subset through `IGNT_SELECT_TRANSLATIONS`; the host directive
 * merges the layers over `SELECT_DEFAULT_TRANSLATIONS`.
 */
export interface IgntSelectTranslations {
  /**
   * Accessible name of the button that empties the value.
   */
  clear: string;
  /**
   * Text of the tag of an option the user has created and not saved yet, in an Input Search.
   */
  newOption: string;
  /**
   * Row the list shows, and announces, while it cannot load its options. A select's `loadErrorMessage` replaces it.
   */
  loadError: string;
  /**
   * Row the list shows, and announces, while its options load. A select's `loadingMessage` replaces it.
   */
  loading: string;
  /**
   * Row the list shows, and announces, when a search matches no option. A select's `noResultsMessage` replaces it.
   */
  noResults: string;
  /**
   * Announced after the label of an option of a multiple select whose checkbox shows its partial state.
   */
  partiallySelected: string;
  /**
   * Placeholder and accessible name of the search box of a searchable select. A select's `searchPlaceholder` replaces
   * it.
   */
  searchPlaceholder: string;
  /**
   * Label of the option of a multiple select that chooses, or removes, every enabled option listed.
   */
  selectAll: string;
  /**
   * Row of an Input Search that creates an option from the typed text.
   */
  create: (text: string) => string;
  /**
   * Announced once an Input Search holds the option the user has created.
   */
  created: (text: string) => string;
  /**
   * Reason shown on, and announced for, the options a multiple select disables once it holds its maximum.
   */
  limitReached: (count: number, max: number) => string;
  /**
   * Shown after the first labels in the field of a multiple select, for the values left out.
   */
  moreCount: (count: number) => string;
  /**
   * Announced after the search text changes, with the number of options it lists.
   */
  resultsCount: (count: number) => string;
  /**
   * Footer of a multiple select with no maximum, and the count announced when the values change.
   */
  selectedCount: (count: number) => string;
  /**
   * Footer of a multiple select with a maximum.
   */
  selectedCountOfMax: (count: number, max: number) => string;
}

/**
 * Default copy for the select. Used when no provider overrides it.
 */
export const SELECT_DEFAULT_TRANSLATIONS: IgntSelectTranslations = {
  clear: 'Clear',
  newOption: 'New',
  loadError: "We couldn't load the options",
  loading: 'Loading…',
  noResults: 'No results',
  partiallySelected: 'Partially selected',
  searchPlaceholder: 'Search',
  selectAll: 'Select all',
  create: (text: string): string => `Create “${text}”`,
  created: (text: string): string => `Created “${text}”`,
  limitReached: (count: number, max: number): string => `Limit reached · ${count} of ${max}`,
  moreCount: (count: number): string => `+${count}`,
  resultsCount: (count: number): string => (count === 1 ? '1 result' : `${count} results`),
  selectedCount: (count: number): string => `${count} selected`,
  selectedCountOfMax: (count: number, max: number): string => `${count} of ${max} selected`,
};

/**
 * Injection token for select translations. Provide a `Signal<Partial<IgntSelectTranslations>>` with `multi: true`;
 * when several layers exist the later ones win. Same contract as `IGNT_FORM_FIELD_TRANSLATIONS`.
 */
export const IGNT_SELECT_TRANSLATIONS = new InjectionToken<Signal<Partial<IgntSelectTranslations>>>('IGNT_SELECT_TRANSLATIONS');
