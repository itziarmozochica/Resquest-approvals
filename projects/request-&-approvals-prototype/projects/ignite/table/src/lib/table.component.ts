import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  contentChildren,
  effect,
  ElementRef,
  inject,
  input,
  model,
  output,
  signal,
  TemplateRef,
} from '@angular/core';

import { IgntPaginationComponent } from '@ignite/common/pagination';
import { IgntSkeletonComponent } from '@ignite/common/skeleton';
import { IgntTooltipDirective } from '@ignite/common/tooltip';
import { createAngularTable, FlexRenderDirective } from '@tanstack/angular-table';
import type { ColumnDef, ExpandedState, Header, Row, SortingState, Table, TableOptions } from '@tanstack/table-core';

import { IgntMediaQueriesService } from '../../../common/src/lib/media-queries/media-queries.service';
import { IgntTableActiveFiltersComponent } from './active-filters/table-active-filters.component';
import { IgntTableColumnResizerComponent } from './column-resizer/ignt-table-column-resizer.component';
import { IgntTableColumnComponent } from './column/table-column.component';
import { IgntTableColumnsComponent } from './columns/ignt-table-columns.component';
import { IgntTableFilterComponent } from './filter/ignt-table-filter.component';
import { IgntTableFooterRowComponent } from './footer-row/table-footer-row.component';
import { IgntTableLoadMoreComponent } from './load-more/table-load-more.component';
import type {
  IgntTableCardRowView,
  IgntTableColumnMeta,
  IgntTableColumnsConfig,
  IgntTableDesktopRowView,
  IgntTableFilterConfig,
  IgntTableHeaderGroupView,
  IgntTableHeaderView,
  IgntTableLayout,
  IgntTableLoadMoreTrigger,
  IgntTablePageChangeEvent,
  IgntTablePaginationMode,
  IgntTableParentRowContext,
  IgntTableRowData,
  IgntTableRowInteractionEvent,
  IgntTableSearchConfig,
  IgntTableSortChangeEvent,
} from './models';
import { IgntTableParentRowLabelComponent } from './parent-row/table-parent-row-label.component';
import { IgntTableParentRowComponent } from './parent-row/table-parent-row.component';
import { IgntTableSearchComponent } from './search/ignt-table-search.component';
import { IgntTableBulkActionComponent } from './selection/table-bulk-action.component';
import { IgntTableBulkBarComponent } from './selection/table-bulk-bar.component';
import { IgntTableSelectCheckboxComponent } from './selection/table-select-checkbox.component';
import { createIgntTableSelection } from './selection/table-selection';
import { IgntTableSortTriggerComponent } from './sort/ignt-table-sort-trigger.component';
import { tablePaginationTranslationsProvider } from './table-pagination-translations.provider';
import { IgntTableRowActivationDirective } from './table-row-activation.directive';
import { IgntTableScrollShadowDirective } from './table-scroll-shadow.directive';
import { IgntTableTranslationsDirective } from './table-translations.directive';
import { buildIgntTableCardRowViews } from './utils/table-card-view.util';
import {
  buildIgntTableDesktopCellView,
  igntTableCachedTemplateCellRenderer,
  igntTableWidthStyleForColumnSize,
  type IgntTableTemplateCellRendererCache,
} from './utils/table-cell-view.util';
import { igntTableColumnResizing } from './utils/table-column-resizing.util';
import { igntTableColumnVisibility, igntTableManagedColumns } from './utils/table-column-visibility.util';
import { igntTableColumnDefWithUserWidth } from './utils/table-column-width.util';
import { registerIgntTableDevWarnings } from './utils/table-dev-warnings.util';
import { createIgntTableFooter } from './utils/table-footer-view.util';
import { buildIgntTableHeaderView, igntTableLinkLeadingResize } from './utils/table-header-view.util';
import { countDataReplacements } from './utils/table-load-more.util';
import { buildIgntTableOptions, igntTablePageIndexFromUpdater, igntTableServerSidePageCount } from './utils/table-options.util';
import { igntTableEmitServerPageChange, igntTablePaginationState, igntTableResetPageOnSizeChange } from './utils/table-pagination.util';
import {
  buildIgntTableDesktopRowViews,
  buildIgntTableParentCellViews,
  igntTableCollapsedIdsFromState,
  igntTableExpandedIdsFromState,
  igntTableExpandedStateExcept,
  igntTableExpandedStateFromIds,
  igntTableFlattenedRowIndex,
  igntTableFlattenedSubRowOffsets,
  igntTableParentLabelColumnId,
  igntTableParentRowLabel,
  resolveIgntTableParentCellSpans,
  resolveIgntTableParentCellTemplates,
  toggleIgntTableParentRow,
} from './utils/table-parent-row-view.util';
import { focusIgntTableRow } from './utils/table-row-focus.util';
import { igntTableDropHiddenSort, igntTableEmitServerSorting, isSortingEqual, nextSortingFromUpdater } from './utils/table-sorting.util';
import { igntTableToolbarView } from './utils/table-toolbar.util';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style.--ignt-table-min-width]': 'resizing.widths().minWidth', '[style.--ignt-table-width]': 'resizing.widths().width' },
  hostDirectives: [IgntTableTranslationsDirective],
  imports: [
    FlexRenderDirective,
    NgTemplateOutlet,
    IgntSkeletonComponent,
    IgntTableActiveFiltersComponent,
    IgntTableBulkBarComponent,
    IgntTableColumnResizerComponent,
    IgntTableColumnsComponent,
    IgntTableFilterComponent,
    IgntTableLoadMoreComponent,
    IgntPaginationComponent,
    IgntTableParentRowLabelComponent,
    IgntTableSearchComponent,
    IgntTableRowActivationDirective,
    IgntTableScrollShadowDirective,
    IgntTableSelectCheckboxComponent,
    IgntTableSortTriggerComponent,
    IgntTooltipDirective,
  ],
  providers: [tablePaginationTranslationsProvider],
  selector: 'ignt-table',
  styleUrl: './table.component.scss',
  templateUrl: './table.component.html',
})
export class IgntTableComponent<TData extends IgntTableRowData> {
  readonly #translations = inject(IgntTableTranslationsDirective).translations;
  readonly #mediaQueriesService = inject(IgntMediaQueriesService);
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Table row data. With server-side pagination, this is the current page only. */
  readonly data = input.required<TData[]>();
  /** Widths in pixels the user dragged columns to, by column id; owned by the host. Read only while `resizableColumns` is on. */
  readonly columnWidths = model<Readonly<Record<string, number>>>({});
  /**
   * Ids of the expanded parents, owned by the host. Left unset, the table owns the expanded state:
   * parents start expanded and every new `data` reference expands them all again. Once set, parents
   * not in the set render collapsed, toggling one updates the set, and a new `data` reference keeps it.
   * Pair it with `getRowId`, since the default ids are positional. A parent in the set stays expandable
   * while it has no sub rows, so it keeps its focus stop, chevron and `aria-expanded` while they load,
   * or once they load empty.
   */
  readonly expandedRowIds = model<ReadonlySet<string> | undefined>(undefined);
  /**
   * Ids of the columns the user hid, owned by the host (persist it to keep the choice). The primary column, action
   * columns and columns without a `key` are never hidden, and the table always keeps one column shown. The toolbar
   * "Columns" button (`columnsConfig`) edits it.
   */
  readonly hiddenColumnIds = model<readonly string[]>([]);
  readonly pageIndex = model<number>(0);
  /**
   * Ids of the selected rows, keyed by `getRowId` (a nested child by `<parentId>.<index>`). Two-way bindable;
   * left unbound, the table keeps its own selection.
   */
  readonly selectedRowIds = model<ReadonlySet<string> | undefined>(undefined);

  /** Optional toolbar "Columns" button next to the filter; the user's choice lands in `hiddenColumnIds`. */
  readonly columnsConfig = input<IgntTableColumnsConfig | null>(null);

  /** Optional toolbar filter: `sidePanelContent` / `sidePanelOptions` are passed to `ignt-table-filter`, which opens the side panel. */
  readonly filterConfig = input<IgntTableFilterConfig | null>(null);

  /**
   * Lets a parent expand before its sub rows exist, so the host can load them when it does. Only widens
   * what can expand: a parent holding sub rows is always expandable. Desktop only: the card layout has
   * no parent rows to expand, so children loaded on expand never reach it; use it with `layout="table"`.
   */
  readonly getRowCanExpand = input<(item: TData) => boolean>();

  /** Disables the selection checkbox of the rows it returns `false` for. On a nested table it is asked about child rows; a parent follows its children. */
  readonly getRowCanSelect = input<(item: TData) => boolean>();

  /**
   * Stable id of a top-level row, keying a parent's expanded state and every custom cell's rendered
   * view. Defaults to its position in `data`, where a `data` change rebuilds every custom cell; with it,
   * a `data` change keeps the cells of the rows still present and only updates their inputs. On a nested
   * table it names the parents: a child keeps its position under its parent as id.
   */
  readonly getRowId = input<(item: TData, index: number) => string>();
  /** When true, the toolbar search grows to fill the row left of the actions instead of taking a fixed share of the grid. */
  readonly hasFullWidthSearch = input(false, { transform: booleanAttribute });
  /** In `loadMore` mode, whether the host has another chunk to append: shows the "Load more" button. */
  readonly hasMoreRows = input(false, { transform: booleanAttribute });
  /** Enable client-side pagination. On a table with nested rows a page holds `pageSize` parents with all their children, not `pageSize` rows. */
  readonly hasPagination = input(false, { transform: booleanAttribute });
  /** Enable server-side pagination; use with pageIndex, totalRowCount (for page count and "of Z"), and paginationChange. */
  readonly hasServerSidePagination = input(false, { transform: booleanAttribute });
  /** When true, TanStack does not reorder rows; the host must refetch or refilter `data`. */
  readonly hasServerSideSorting = input(false, { transform: booleanAttribute });
  /**
   * When true, data rows are focusable and respond to pointer and keyboard (Enter/Space); `rowInteraction` emits on activation.
   * When false, rows are not interactive (no row-level handlers, focus ring, or role).
   */
  readonly interactiveRows = input(false, { transform: booleanAttribute });
  /** When true, shows a loading overlay. */
  readonly isLoading = input(false, { transform: booleanAttribute });

  /** Responsive layout: auto (table, cards on mobile), table or card at every width. */
  readonly layout = input<IgntTableLayout>('auto');

  /**
   * What asks for the next chunk in `loadMore` mode.
   * - `button` — only the "Load more" button (default).
   * - `auto` — also the last row scrolling into view; the button stays as a fallback and shows the loading state.
   */
  readonly loadMoreTrigger = input<IgntTableLoadMoreTrigger>('button');

  readonly maxBodyHeight = input<string>();

  /** Page size. */
  readonly pageSize = input<number>(10);

  /**
   * How rows are split.
   * - `pages` — the pager of `hasPagination` / `hasServerSidePagination` (default).
   * - `loadMore` — no pager: the host appends each chunk to `data`, sets `hasMoreRows` and handles `loadMore`.
   *   `totalRowCount`, when set, turns "Showing N" into "Showing N of Z".
   */
  readonly paginationMode = input<IgntTablePaginationMode>('pages');
  /** When true, the user widens or narrows a column by dragging its header edge. Table layout only. */
  readonly resizableColumns = input(false, { transform: booleanAttribute });

  /** Optional toolbar search (`searchQuery` lives on this object; parent updates it from `searchChanged`). */
  readonly searchConfig = input<IgntTableSearchConfig | null>(null);

  /**
   * Adds a leading checkbox column. The header checkbox covers the rows of the current page, or the loaded rows
   * in `loadMore` mode. Pair it with `getRowId`, which keys the selection and so keeps it across sort, search and paging.
   */
  readonly selectable = input(false, { transform: booleanAttribute });

  /** Controlled sorting state (TanStack: `[{ id, desc }]`). Empty = no sort. */
  readonly sorting = input<SortingState>([]);

  /**
   * Key of the property holding each row's child rows. Set it to nest the table: top-level rows
   * render through the projected `ignt-table-parent-row` template and their children render as
   * ordinary rows underneath. Parents start expanded, and a childless parent still renders its parent row.
   * A new `data` reference restores "all expanded", so keep `data` stable between reloads, or own the
   * expanded state with `expandedRowIds` and `getRowId`.
   * One level only — a child holding children of its own renders as a sibling of that child, so the
   * table warns in development instead. Desktop only: the card layout renders every child row flat,
   * with no parent rows, regardless of which parents are collapsed.
   */
  readonly subRows = input<Extract<keyof TData, string>>();

  /**
   * Total row count for "X - Y of Z" and server-side page count (`ceil(total / pageSize)`). Required when hasServerSidePagination is true.
   * In `loadMore` mode, optional: it adds the total to the loaded count ("Showing 40 of 312").
   */
  readonly totalRowCount = input<number | undefined>();

  /** Page count for TanStack manual pagination: `ceil(totalRowCount / pageSize)` (minimum 1). Client-side pagination uses TanStack built-in pagination row model instead. */
  readonly #serverSidePageCount = computed(() => igntTableServerSidePageCount({ pageSize: this.pageSize(), total: this.totalRowCount() }));
  /** Emitted when the user clears all active filter pills. The selection is cleared first, as the results change. */
  readonly filterClearAll = output();

  /** Emitted when the filter side panel closes (re-emits its close payload); a result, not a dismissal, clears the selection first. */
  readonly filterClosed = output<unknown>();

  /** Emitted when the user removes one active filter pill. The selection is cleared first, as the results change. */
  readonly filterPillRemoved = output<{ id: string }>();

  /** Emitted in `loadMore` mode once per "Load more" click, or once per loaded row count when `loadMoreTrigger` is `auto`: append the next chunk to `data`. */
  readonly loadMore = output();

  /** Emitted when page changes (server-side). Payload pageIndex is 0-based. */
  readonly paginationChange = output<IgntTablePageChangeEvent>();

  /** Emitted when a data row is activated (full row click / Enter / Space) while `interactiveRows` is true. */
  readonly rowInteraction = output<IgntTableRowInteractionEvent<TData>>();

  /** Emitted after the search field value settles (debounced). The selection is cleared first, as the results change. */
  readonly searchChanged = output<string>();

  /** Emitted when sorting changes (server-side). Skip initial run like `paginationChange`. */
  readonly sortingChange = output<IgntTableSortChangeEvent>();

  protected readonly bulkActions = contentChildren(IgntTableBulkActionComponent);
  protected readonly columnComponents = contentChildren(IgntTableColumnComponent);
  protected readonly parentRowComponent = contentChild(IgntTableParentRowComponent);
  protected readonly footerRowComponent = contentChild(IgntTableFooterRowComponent);
  protected readonly parentRowTemplate = computed(() => this.parentRowComponent()?.rowTemplate());
  protected readonly isLoadMoreMode = computed(() => this.paginationMode() === 'loadMore');
  protected readonly dataReplacements = countDataReplacements(this.data);
  readonly #expandedState = signal<ExpandedState>(true);
  readonly #collapsedRowIds = signal<ReadonlySet<string>>(new Set());
  readonly #hasStableRowIds = computed(() => this.getRowId() !== undefined);
  readonly #keepsExpansionOnAppend = computed(
    () => this.isLoadMoreMode() && this.#hasStableRowIds() && this.expandedRowIds() === undefined,
  );
  readonly #parentRowIds = computed(() => this.data().map((item, index) => this.getRowId()?.(item, index) ?? String(index)));
  readonly #expanded = computed<ExpandedState>(() => {
    const expandedRowIds = this.expandedRowIds();
    if (expandedRowIds !== undefined) return igntTableExpandedStateFromIds(expandedRowIds);

    return this.#keepsExpansionOnAppend()
      ? igntTableExpandedStateExcept({ collapsedIds: this.#collapsedRowIds(), ids: this.#parentRowIds() })
      : this.#expandedState();
  });
  /** Nested rows are active as soon as a sub-row key is given; the parent row template is optional. */
  readonly #hasNestedRows = computed(() => (this.subRows() ?? '') !== '');
  readonly #keysByPosition = computed(() => this.#hasNestedRows() && this.expandedRowIds() !== undefined && this.getRowId() === undefined);
  readonly #parentSubRowOffsets = computed<number[] | undefined>(() => {
    const subRowsKey = this.subRows();
    if (!this.#hasNestedRows() || subRowsKey === undefined) return undefined;

    return igntTableFlattenedSubRowOffsets({ data: this.data(), subRowsKey });
  });
  readonly #templateCellRenderers: IgntTableTemplateCellRendererCache<TData> = new WeakMap();
  readonly #columnDefs = computed<ColumnDef<TData>[]>(() => {
    const columnWidths = this.columnWidths();
    const resizable = this.resizableColumns();
    const defs = this.columnComponents().map(col => {
      const def = igntTableColumnDefWithUserWidth({ columnWidths, declared: col.columnDef(), resizable });
      const cellTemplateRef = (def.meta as IgntTableColumnMeta<TData> | undefined)?.cellTemplateRef;

      if (cellTemplateRef) {
        return {
          ...def,
          cell: igntTableCachedTemplateCellRenderer<TData>({
            cache: this.#templateCellRenderers,
            cellTemplateRef,
            indexOf: row => igntTableFlattenedRowIndex({ offsets: this.#parentSubRowOffsets(), row }),
          }),
        };
      }
      return def;
    });
    return defs as ColumnDef<TData>[];
  });
  readonly #parentLabelColumnId = computed(() => igntTableParentLabelColumnId(this.#columnDefs()));
  readonly #nestedLabelColumnId = computed(() => (this.#hasNestedRows() ? this.#parentLabelColumnId() : undefined));
  protected readonly managedColumns = computed(() => igntTableManagedColumns(this.#columnDefs(), this.#nestedLabelColumnId()));
  readonly #columnVisibility = computed(() =>
    igntTableColumnVisibility({ columns: this.#columnDefs(), hiddenColumnIds: this.hiddenColumnIds() }, this.#nestedLabelColumnId()),
  );
  protected readonly appliedHiddenColumnIds = computed(() => Object.keys(this.#columnVisibility()));
  readonly #parentCells = computed(() => {
    const params = { cells: this.parentRowComponent()?.cells() ?? [], columnDefs: this.#columnDefs() };
    return { spans: resolveIgntTableParentCellSpans<TData>(params), templates: resolveIgntTableParentCellTemplates<TData>(params) };
  });
  readonly #clientPageIndex = signal(0);
  readonly #sortingState = signal<SortingState>([]);
  readonly #hasSortableColumns = computed(() => this.#columnDefs().some(def => def.enableSorting === true));
  #cachedTableColumnSignature = '';
  #cachedTableInstance: Table<TData> | null = null;
  protected readonly expandedCardRowIds = signal<Set<string>>(new Set());
  protected readonly isCardView = computed<boolean>(() => {
    if (this.layout() === 'card') return true;
    if (this.layout() === 'table') return false;

    return this.#mediaQueriesService.isMobile();
  });
  /** Table options for TanStack Table; recomputes when data, pagination, or sorting inputs change. */
  readonly #tableOptions = computed<TableOptions<TData>>(() =>
    buildIgntTableOptions<TData>({
      clientPageIndex: this.#clientPageIndex(),
      columns: this.#columnDefs(),
      columnVisibility: this.#columnVisibility(),
      data: this.data(),
      expanded: this.#expanded(),
      expandedRowIds: this.expandedRowIds(),
      getRowCanExpand: this.getRowCanExpand(),
      getRowId: this.getRowId(),
      nested: this.#hasNestedRows(),
      pageIndex: this.pageIndex(),
      pageSize: this.pageSize(),
      pagination: this.hasPagination() && !this.isLoadMoreMode(),
      serverSidePageCount: this.#serverSidePageCount(),
      serverSidePagination: this.hasServerSidePagination() && !this.isLoadMoreMode(),
      serverSideSorting: this.hasServerSideSorting(),
      sorting: this.#sortingState(),
      sortingEnabled: this.#hasSortableColumns(),
      subRowsKey: this.subRows(),
      onClientPaginationChange: updater => {
        this.#clientPageIndex.set(igntTablePageIndexFromUpdater({ current: this.#clientPageIndex(), pageSize: this.pageSize(), updater }));
      },
      onExpandedChange: updater => {
        this.#applyExpanded(typeof updater === 'function' ? updater(this.#expanded()) : updater);
      },
      onServerPaginationChange: updater => {
        this.pageIndex.set(igntTablePageIndexFromUpdater({ current: this.pageIndex(), pageSize: this.pageSize(), updater }));
      },
      onSortingChange: updater => {
        this.#applySorting(nextSortingFromUpdater(this.#sortingState(), updater));
      },
    }),
  );

  protected readonly table = computed<Table<TData> | null>(() => {
    const defs = this.#columnDefs();
    this.#tableOptions();
    this.sorting();
    this.totalRowCount();
    if (defs.length === 0) {
      this.#cachedTableInstance = null;
      this.#cachedTableColumnSignature = '';
      return null;
    }

    const columnSignature = defs.map(def => def.id ?? '').join('|');
    if (this.#cachedTableInstance === null || this.#cachedTableColumnSignature !== columnSignature) {
      this.#cachedTableInstance = createAngularTable<TData>(() => this.#tableOptions());
      this.#cachedTableColumnSignature = columnSignature;
    }

    return this.#cachedTableInstance;
  });

  /** Resolved translation: empty state message. */
  protected readonly emptyMessage = computed(() => this.#translations().emptyMessage);
  /** `role="button"` on rows when `interactiveRows` is enabled. */
  protected readonly rowInteractiveRole = computed(() => (this.interactiveRows() ? 'button' : null));

  /** `tabindex="0"` on rows when `interactiveRows` is enabled. */
  protected readonly rowInteractiveTabIndex = computed(() => (this.interactiveRows() ? 0 : null));

  /** Pagination state when table and pagination are active; null otherwise. */
  protected readonly paginationState = computed(() =>
    igntTablePaginationState({
      paginated: !this.isLoadMoreMode() && (this.hasPagination() || this.hasServerSidePagination()),
      table: this.table(),
      totalRowCount: this.totalRowCount(),
    }),
  );

  /**
   * Pre-computed card row views for template (avoids method calls in card loop).
   * Tables with nested rows read the pre-expanded model so every child is listed flat, in sort order,
   * whatever the desktop parent rows are collapsed to.
   */
  protected readonly cardRowsData = computed<IgntTableCardRowView<TData>[]>(() => {
    this.#columnVisibility();
    const table = this.table();
    if (!table || !this.isCardView()) return [];
    return buildIgntTableCardRowViews({
      expandedRowIds: this.expandedCardRowIds(),
      keepCustomViews: this.#hasStableRowIds(),
      nested: this.#hasNestedRows(),
      table,
      translations: this.#translations(),
    });
  });
  /** Pre-computed desktop header group views for template, none in the card view. */
  protected readonly headerGroupViews = computed<IgntTableHeaderGroupView<TData>[]>(() => {
    this.#sortingState();
    this.#columnVisibility();
    const table = this.table();
    // The card view renders no header, so it has none: a drag its handles started ends with them.
    if (!table || this.isCardView()) return [];
    return table.getHeaderGroups().map(headerGroup => ({
      headers: igntTableLinkLeadingResize(headerGroup.headers.map(header => this.#buildHeaderView(header))),
      id: headerGroup.id,
    }));
  });

  /** Header views of the first header group, for skeleton row cells (desktop loading). */
  protected readonly skeletonDesktopHeaderViews = computed(() => this.headerGroupViews()[0]?.headers ?? []);

  /** The drag in progress and the table widths that follow it. */
  protected readonly resizing = igntTableColumnResizing({ headers: this.skeletonDesktopHeaderViews, resizable: this.resizableColumns });

  /** Pre-computed desktop table row views (body cells) for template. */
  protected readonly desktopRowsData = computed<IgntTableDesktopRowView<TData>[]>(() => {
    this.#sortingState();
    this.#columnVisibility();
    const table = this.table();
    if (!table) return [];
    const { spans, templates } = this.#parentCells();
    const keepCustomViews = this.#hasStableRowIds();

    return buildIgntTableDesktopRowViews({
      hasParentCells: templates.size > 0,
      nested: this.#hasNestedRows(),
      rows: table.getRowModel().rows,
      buildCellView: cell => buildIgntTableDesktopCellView({ cell, keepCustomViews }),
      buildParentCellViews: row =>
        buildIgntTableParentCellViews({
          labelColumnId: this.#parentLabelColumnId(),
          // The projected parent row component is not generic, so its template is declared against the base row type.
          labelTemplate: this.parentRowTemplate() as TemplateRef<IgntTableParentRowContext<TData>> | undefined,
          row,
          spans,
          templates,
          widthStyleFromColumnSize: igntTableWidthStyleForColumnSize,
        }),
      parentLabelOf: row => igntTableParentRowLabel({ labelColumnId: this.#parentLabelColumnId(), row }),
    });
  });

  /** Desktop table rows from row model; empty when no table. */
  protected readonly tableRows = computed<Row<TData>[]>(() => this.table()?.getRowModel().rows ?? []);

  /** True when desktop table has no rows (show empty row). */
  protected readonly isEmptyTable = computed(() => this.tableRows().length === 0);

  /** True when the card list has no cards (show empty state); parent rows never count as cards. */
  protected readonly isEmptyCardList = computed(() => this.cardRowsData().length === 0);

  /** Colspan for the empty-state cell in desktop table. */
  protected readonly emptyColSpan = computed(() => (this.headerGroupViews()[0]?.headers.length ?? 1) + (this.selectable() ? 1 : 0));

  /** Row indices for desktop skeleton (3 rows). */
  protected readonly skeletonDesktopRowIndices: readonly number[] = [0, 1, 2];

  /** Indices for the 3 skeleton list placeholders in card (mobile) view. */
  protected readonly skeletonCardIndices: readonly number[] = [0, 1, 2];

  /**
   * Whether to show pagination (has state and has rows); remains visible during loading.
   * Hidden for a nested card list paged client-side: that list renders every child in one scroll,
   * so the controls would report parent counts and page a list nobody can see changing.
   */
  protected readonly showPagination = computed(() => {
    const state = this.paginationState();
    if (!state || state.totalRows <= 0) return false;
    return !(this.isCardView() && this.#hasNestedRows() && !this.hasServerSidePagination());
  });

  /** Pagination state when visible; null when hidden. */
  protected readonly visiblePaginationState = computed(() => (this.showPagination() ? this.paginationState() : null));

  protected readonly selection = createIgntTableSelection<TData>({
    canSelect: this.getRowCanSelect,
    cardRows: this.cardRowsData,
    desktopRows: this.desktopRowsData,
    isCardView: this.isCardView,
    labelColumnId: this.#parentLabelColumnId,
    selectable: this.selectable,
    selected: this.selectedRowIds,
    translations: this.#translations,
  });

  protected readonly toolbar = computed(() =>
    igntTableToolbarView({
      columnsConfig: this.columnsConfig(),
      filterConfig: this.filterConfig(),
      paginationVisible: this.visiblePaginationState() !== null,
      searchConfig: this.searchConfig(),
    }),
  );
  protected readonly filterSidePanelContent = computed(() => this.filterConfig()?.sidePanelContent ?? null);
  protected readonly filterSidePanelOptions = computed(() => this.filterConfig()?.sidePanelOptions ?? null);

  /** Skeleton in place of the rows while loading, except under rows already loaded in `loadMore` mode, which stay put. */
  protected readonly showsSkeleton = computed(() => this.isLoading() && !(this.isLoadMoreMode() && this.data().length > 0));

  protected readonly footer = createIgntTableFooter<TData>({
    columnDefs: this.#columnDefs,
    footerRow: this.footerRowComponent,
    isCardListEmpty: this.isEmptyCardList,
    isTableEmpty: this.isEmptyTable,
    selectable: this.selectable,
    showsSkeleton: this.showsSkeleton,
    table: this.table,
  });

  /** Desktop tbody state: skeleton rows, empty message, or data rows. */
  protected readonly desktopBodyMode = computed<'skeleton' | 'empty' | 'data'>(() => {
    if (this.showsSkeleton()) return 'skeleton';
    if (this.isEmptyTable()) return 'empty';
    return 'data';
  });

  constructor() {
    effect(() => {
      this.#sortingState.set(this.sorting());
    });
    effect(() => {
      this.data();
      this.#expandedState.set(true);
    });
    registerIgntTableDevWarnings<TData>({
      columnComponents: this.columnComponents,
      data: this.data,
      hasNestedRows: this.#hasNestedRows,
      hasStableRowIds: this.#hasStableRowIds,
      isCardView: this.isCardView,
      keysByPosition: this.#keysByPosition,
      loadsChildrenOnDemand: computed(() => this.getRowCanExpand() !== undefined),
      selectable: this.selectable,
      subRows: this.subRows,
    });
    igntTableResetPageOnSizeChange({
      pageSize: this.pageSize,
      reset: () => {
        if (this.hasPagination()) this.#clientPageIndex.set(0);
        if (this.hasServerSidePagination()) this.pageIndex.set(0);
      },
    });
    igntTableEmitServerPageChange({
      enabled: this.hasServerSidePagination,
      pageIndex: this.pageIndex,
      emit: pageIndex => {
        this.expandedCardRowIds.set(new Set());
        this.paginationChange.emit({ pageIndex });
      },
    });
    igntTableEmitServerSorting({
      enabled: this.hasServerSideSorting,
      sorting: this.#sortingState,
      emit: sorting => {
        this.sortingChange.emit({ sorting });
      },
    });
    igntTableDropHiddenSort({ apply: this.#applySorting.bind(this), sorting: this.#sortingState, visibility: this.#columnVisibility });
  }

  protected ariaLabelForDataRow(rowIndex: number): string {
    return this.#translations().interactiveRowAriaLabel(rowIndex + 1);
  }

  /**
   * Emits `rowInteraction` for a row activated by pointer or keyboard (Enter/Space) while `interactiveRows` is true.
   * Nested controls (buttons, links, etc.) should call `stopPropagation()` on `click` and `keydown` (Enter/Space) so the row does not also activate.
   */
  protected emitRowInteraction(event: MouseEvent | KeyboardEvent, row: Row<TData>): void {
    if (event instanceof KeyboardEvent) {
      event.preventDefault();
    }
    const index = igntTableFlattenedRowIndex({ offsets: this.#parentSubRowOffsets(), row });
    this.rowInteraction.emit({ index, item: row.original, originalEvent: event });
  }

  protected focusFirstNewRow(rowIndex: number): void {
    focusIgntTableRow({ host: this.#host.nativeElement, offsets: this.isCardView() ? this.#parentSubRowOffsets() : undefined, rowIndex });
  }

  /** Stores the width the user dragged a column to; the host persists `columnWidths` if it wants it kept. */
  protected onColumnResized(columnId: string, width: number): void {
    this.columnWidths.set({ ...this.columnWidths(), [columnId]: width });
  }

  protected onPaginationPageChange(direction: 'previous' | 'next', table: Table<TData>): void {
    if (this.hasServerSidePagination()) {
      const nextIndex = this.pageIndex() + (direction === 'next' ? 1 : -1);
      this.pageIndex.set(nextIndex);
    } else if (direction === 'previous') table.previousPage();
    else table.nextPage();
  }

  protected toggleCardExpanded(rowId: string): void {
    const set = new Set(this.expandedCardRowIds());
    if (set.has(rowId)) set.delete(rowId);
    else set.add(rowId);
    this.expandedCardRowIds.set(set);
  }

  /**
   * Expands or collapses a parent row activated by pointer or keyboard (Enter/Space); `igntTableRowActivation`
   * only fires while the parent is expandable. Controls inside the parent row template should call
   * `stopPropagation()` so they do not also toggle it.
   */
  protected toggleParentRow(event: MouseEvent | KeyboardEvent, row: Row<TData>): void {
    if (event instanceof KeyboardEvent) {
      event.preventDefault();
    }
    toggleIgntTableParentRow(row);
  }

  /** Stores the next expanded state where it lives: the host's `expandedRowIds` when it set one, the table otherwise. */
  #applyExpanded(next: ExpandedState): void {
    if (this.#keepsExpansionOnAppend()) {
      this.#collapsedRowIds.set(
        igntTableCollapsedIdsFromState({ collapsedIds: this.#collapsedRowIds(), ids: this.#parentRowIds(), state: next }),
      );
      return;
    }
    const current = this.expandedRowIds();
    if (current === undefined) {
      this.#expandedState.set(next);
      return;
    }
    this.expandedRowIds.set(igntTableExpandedIdsFromState({ current, state: next }));
  }

  /** Applies a new sorting state and sends the reader back to the first page, which the old sort ordered. */
  #applySorting(next: SortingState): void {
    if (isSortingEqual(next, this.#sortingState())) return;
    this.#sortingState.set(next);
    if (this.hasPagination() && !this.hasServerSidePagination()) this.#clientPageIndex.set(0);
    if (this.hasServerSidePagination()) this.pageIndex.set(0);
  }

  #buildHeaderView(header: Header<TData, unknown>): IgntTableHeaderView<TData> {
    return buildIgntTableHeaderView({
      header,
      resizable: this.resizableColumns(),
      widthStyleFromColumnSize: igntTableWidthStyleForColumnSize,
      resizeColumnAriaLabel: column => this.#translations().resizeColumnAriaLabel(column),
      sortColumnAriaLabel: params => this.#translations().sortColumnAriaLabel(params),
    });
  }
}
