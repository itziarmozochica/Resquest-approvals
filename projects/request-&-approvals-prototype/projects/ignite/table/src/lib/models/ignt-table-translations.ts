/** Parameters passed to the pagination "of" callback for interpolation. */
export interface IgntTablePaginationOfParams {
  from: number;
  to: number;
  total: number;
}

/** Callback to translate the pagination range (e.g. "1 - 10 of 25") with full control over from/to/total. */
export type IgntTablePaginationOfFn = (params: IgntTablePaginationOfParams) => string;

/** Parameters passed to the load-more "of" callback for interpolation. */
export interface IgntTableLoadMoreCountOfParams {
  shown: number;
  total: number;
}

/** Callback for the toolbar filter button label when filters are active. */
export type IgntTableFilterActiveButtonLabelFn = (count: number) => string;

/** Callback for the sortable column header button aria-label. */
export type IgntTableSortColumnAriaLabelFn = (params: { column: string; direction: 'asc' | 'desc' | 'none' }) => string;

/**
 * Literals for table UI: empty state, pagination label, card expand labels.
 * All keys optional: provide only overrides via `IGNT_TABLE_TRANSLATIONS`; `IgntTableTranslationsDirective` merges them with the library defaults.
 */
export interface IgntTableTranslations {
  /** Active filters clear all button label. */
  clearAllLabel?: string;

  /** Bulk bar button that empties the selection. */
  clearSelectionLabel?: string;
  /** Columns panel: apply button. */
  columnsApplyLabel?: string;
  /** Columns panel: title of the section listing the columns that cannot be hidden. */
  columnsFixedTitle?: string;
  /** Columns panel: title of the section listing the columns the user can show or hide. */
  columnsFlexibleTitle?: string;
  /** Columns panel: bulk button once every toggleable column is shown. */
  columnsHideAllLabel?: string;
  /** Columns panel: why Apply is disabled while no column would stay visible. */
  columnsKeepOneVisibleLabel?: string;
  /** Columns button label. */
  columnsLabel?: string;
  /** Columns panel: message when no column matches the search. */
  columnsNoMatchLabel?: string;
  /** Columns panel: title. */
  columnsPanelTitle?: string;
  /** Columns panel: footer button that gives every column back its original width, on a resizable table. */
  columnsResetWidthsLabel?: string;
  /** Columns panel: placeholder of the column search field, also its accessible name. */
  columnsSearchLabel?: string;
  /** Columns panel: bulk button while some toggleable column is hidden. */
  columnsShowAllLabel?: string;

  emptyMessage?: string;

  /** Toolbar filter button label when filters are active (full string; only `count` is interpolated). */
  filterActiveButtonLabel?: IgntTableFilterActiveButtonLabelFn;

  /** Toolbar filter button label when no filters are active. */
  filterLabel?: string;

  /** Accessible name and tooltip of the bulk bar button that opens the actions that do not fit. */
  moreBulkActionsLabel?: string;

  /** Screen reader announcement after a chunk is appended in `loadMore` mode (e.g. "20 more rows loaded"). */
  loadMoreAnnouncement?: (count: number) => string;

  /** Loaded row count in `loadMore` mode when the host passes no `totalRowCount` (e.g. "Showing 40"). */
  loadMoreCount?: (shown: number) => string;

  /** Loaded row count in `loadMore` mode when the host passes `totalRowCount` (e.g. "Showing 40 of 312"). */
  loadMoreCountOf?: (params: IgntTableLoadMoreCountOfParams) => string;

  /** "Load more" button label. */
  loadMoreLabel?: string;

  /** Resize handle of a column header: accessible name, given the column's header. */
  resizeColumnAriaLabel?: (column: string) => string;

  /** Callback that receives { from, to, total } and returns the pagination range string (e.g. "1 - 10 of 25"). */
  paginationOf?: IgntTablePaginationOfFn;

  /** Toolbar search translations*/
  searchHelperText?: string;
  searchLabel?: string;

  /** Accessible name of the header checkbox that selects the rows of the current page. */
  selectAllRowsAriaLabel?: string;

  /** Bulk bar count, also announced through a live region (e.g. "3 selected"). */
  selectedCount?: (count: number) => string;

  /** Accessible name of a row checkbox; receives the row's primary value (its position when that has no text). */
  selectRowAriaLabel?: (label: string) => string;

  seeLess?: string;
  seeMore?: string;
  /** Sortable column header button aria-label. */
  sortColumnAriaLabel?: IgntTableSortColumnAriaLabelFn;
  /** 1-based row index for screen readers when rows are interactive. */
  interactiveRowAriaLabel?: (num: number) => string;
}

/** Effective copy after merging defaults and all `IGNT_TABLE_TRANSLATIONS` layers (every field is set). */
export type ResolvedIgntTableTranslations = Required<IgntTableTranslations>;
