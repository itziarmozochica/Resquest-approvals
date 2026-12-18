import type { IgntTableAppliedFilter, IgntTableColumnsConfig, IgntTableFilterConfig, IgntTableSearchConfig } from '../models';

export interface IgntTableToolbarView {
  readonly actionsVisible: boolean;
  readonly columnsDisabled: boolean;
  readonly columnsVisible: boolean;
  readonly filterDisabled: boolean;
  readonly filterIsActive: boolean;
  readonly filterVisible: boolean;
  readonly searchVisible: boolean;
  readonly selectedPills: readonly IgntTableAppliedFilter[];
  readonly showActiveFilters: boolean;
  readonly visible: boolean;
}

function isShown(config: { readonly isVisible?: boolean } | null): boolean {
  return config !== null && config.isVisible !== false;
}

/** What the toolbar renders: search on one side, then pagination, filter and the "Columns" button on the other. */
export function igntTableToolbarView(params: {
  columnsConfig: IgntTableColumnsConfig | null;
  filterConfig: IgntTableFilterConfig | null;
  paginationVisible: boolean;
  searchConfig: IgntTableSearchConfig | null;
}): IgntTableToolbarView {
  const searchVisible = isShown(params.searchConfig);
  const filterVisible = isShown(params.filterConfig);
  const columnsVisible = isShown(params.columnsConfig);
  const actionsVisible = params.paginationVisible || filterVisible || columnsVisible;
  const selectedPills = params.filterConfig?.appliedFilters ?? [];
  return {
    actionsVisible,
    columnsDisabled: params.columnsConfig?.isDisabled ?? false,
    columnsVisible,
    filterDisabled: params.filterConfig?.isDisabled ?? false,
    filterIsActive: params.filterConfig?.isActive ?? false,
    filterVisible,
    searchVisible,
    selectedPills,
    showActiveFilters: selectedPills.length > 0,
    visible: searchVisible || actionsVisible,
  };
}
