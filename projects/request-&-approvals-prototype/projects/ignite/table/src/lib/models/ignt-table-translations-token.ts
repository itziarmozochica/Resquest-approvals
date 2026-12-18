import { InjectionToken, type Signal } from '@angular/core';

import type { IgntTableTranslations } from './ignt-table-translations';

/** Default copy for table UI. Used when no provider overrides. */
export const DEFAULT_TABLE_TRANSLATIONS: Required<IgntTableTranslations> = {
  clearAllLabel: 'Clear all',
  clearSelectionLabel: 'Clear selection',
  columnsApplyLabel: 'Apply changes',
  columnsFixedTitle: 'Fixed Columns',
  columnsFlexibleTitle: 'Flexible Columns',
  columnsHideAllLabel: 'Hide all',
  columnsKeepOneVisibleLabel: 'At least one column must stay visible',
  columnsLabel: 'Columns',
  columnsNoMatchLabel: 'No columns found',
  columnsPanelTitle: 'Manage columns',
  columnsResetWidthsLabel: 'Reset column widths',
  columnsSearchLabel: 'Search for columns',
  columnsShowAllLabel: 'Show all',
  emptyMessage: 'No data',
  filterActiveButtonLabel: (count: number) => `Filters | ${count} active`,
  filterLabel: 'Filters',
  interactiveRowAriaLabel: (num: number) => `Row ${num}`,
  loadMoreAnnouncement: (count: number) => (count === 1 ? '1 more row loaded' : `${count} more rows loaded`),
  loadMoreCount: (shown: number) => `Showing ${shown}`,
  loadMoreCountOf: ({ shown, total }) => `Showing ${shown} of ${total}`,
  loadMoreLabel: 'Load more',
  moreBulkActionsLabel: 'More actions',
  paginationOf: ({ from, to, total }) => `${from} - ${to} of ${total}`,
  resizeColumnAriaLabel: (column: string) => `Resize the ${column} column`,
  searchHelperText: '',
  searchLabel: 'Search by',
  selectAllRowsAriaLabel: 'Select all rows on this page',
  selectedCount: (count: number) => `${count} selected`,
  selectRowAriaLabel: (label: string) => `Select row ${label}`,
  seeLess: 'See less',
  seeMore: 'See more',
  sortColumnAriaLabel: ({ column, direction }) => `Sort by ${column}, ${direction}`,
};

/**
 * Injection token for table translations. Provide a `Signal<IgntTableTranslations>` with any subset of keys.
 * When defined at multiple levels (use multi: true), literals are merged with priority to the lowest level (closest to the table).
 */
export const IGNT_TABLE_TRANSLATIONS = new InjectionToken<Signal<IgntTableTranslations>>('IGNT_TABLE_TRANSLATIONS');
