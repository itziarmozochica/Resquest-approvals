import { computed, type ModelSignal, type Signal } from '@angular/core';

import type { Row } from '@tanstack/table-core';

import type { IgntTableRowData, ResolvedIgntTableTranslations } from '../models';
import { igntTableParentRowLabel } from '../utils/table-parent-row-view.util';
import {
  IGNT_TABLE_NO_SELECTION,
  igntTableLeafRows,
  igntTableSelectionState,
  igntTableSelectionWith,
  type IgntTableCanSelect,
  type IgntTableSelectionState,
} from './table-selection.util';

export interface IgntTableRowSelectionView extends IgntTableSelectionState {
  ariaLabel: string;
}

export interface IgntTableSelection<TData extends IgntTableRowData> {
  announcement: Signal<string>;
  bulkBarVisible: Signal<boolean>;
  clear: () => void;
  /** Empties a non-empty selection when the filter panel closes with a result; a dismissed panel (`undefined`) keeps it. */
  clearForFilterPanelResult: (result: unknown) => void;
  /** Empties a non-empty selection when search or filters change the results; an empty one is left untouched. */
  clearForNewResults: () => void;
  count: Signal<number>;
  headerState: Signal<IgntTableSelectionState>;
  rowViews: Signal<Map<string, IgntTableRowSelectionView>>;
  selectAllLabel: Signal<string>;
  toggleAll: (checked: boolean) => void;
  toggleRow: (row: Row<TData>, checked: boolean) => void;
}

export function createIgntTableSelection<TData extends IgntTableRowData>(params: {
  canSelect: Signal<IgntTableCanSelect<TData> | undefined>;
  cardRows: Signal<readonly { row: Row<TData> }[]>;
  desktopRows: Signal<readonly { row: Row<TData> }[]>;
  isCardView: Signal<boolean>;
  labelColumnId: Signal<string | undefined>;
  selectable: Signal<boolean>;
  selected: ModelSignal<ReadonlySet<string> | undefined>;
  translations: Signal<ResolvedIgntTableTranslations>;
}): IgntTableSelection<TData> {
  const { isCardView, labelColumnId, selectable, selected, translations } = params;
  const canSelect = computed<IgntTableCanSelect<TData>>(() => params.canSelect() ?? (() => true));
  const pageRows = computed(() => {
    if (!selectable()) return [];

    return (isCardView() ? params.cardRows() : params.desktopRows()).map(view => view.row);
  });
  const selectedIds = computed(() => selected() ?? IGNT_TABLE_NO_SELECTION);
  const pageLeafRows = computed(() =>
    pageRows()
      .filter(row => isCardView() || row.depth === 0)
      .flatMap(row => igntTableLeafRows(row)),
  );
  const count = computed(() => selectedIds().size);
  const clearForNewResults = (): void => {
    if (count() > 0) {
      selected.set(new Set());
    }
  };
  const write = (leaves: readonly Row<TData>[], checked: boolean): void => {
    selected.set(igntTableSelectionWith({ canSelect: canSelect(), checked, leaves, selected: selectedIds() }));
  };

  return {
    announcement: computed(() => (count() > 0 ? translations().selectedCount(count()) : '')),
    bulkBarVisible: computed(() => selectable() && count() > 0),
    clear: () => {
      selected.set(new Set());
    },
    clearForFilterPanelResult: (result: unknown) => {
      if (result !== undefined) {
        clearForNewResults();
      }
    },
    clearForNewResults,
    count,
    headerState: computed(() => igntTableSelectionState({ canSelect: canSelect(), leaves: pageLeafRows(), selected: selectedIds() })),
    rowViews: computed(() => {
      const ids = selectedIds();
      const can = canSelect();
      const { selectRowAriaLabel } = translations();

      return new Map(
        pageRows().map(row => {
          const label = igntTableParentRowLabel({ labelColumnId: labelColumnId(), row });
          const state = igntTableSelectionState({ canSelect: can, leaves: igntTableLeafRows(row), selected: ids });

          return [row.id, { ...state, ariaLabel: selectRowAriaLabel(label === '' ? String(row.index + 1) : label) }] as const;
        }),
      );
    }),
    selectAllLabel: computed(() => translations().selectAllRowsAriaLabel),
    toggleAll: (checked: boolean) => {
      write(pageLeafRows(), checked);
    },
    toggleRow: (row: Row<TData>, checked: boolean) => {
      write(igntTableLeafRows(row), checked);
    },
  };
}
