# AI Agent Guidelines for `@ignite/table`

**Parent:** [../AGENTS.md](../AGENTS.md)

## Skills To Invoke

The repo-root [`AGENTS.md`](../../../AGENTS.md) carries the full activation table and the precedence rules.

- `using-ignite-fever` — design-system components, and filter pills in its table-filters reference

## Purpose

`@ignite/table` is the Ignite design-system table built on [TanStack Table](https://tanstack.com/table). It provides a declarative column API (`ignt-table-column`), optional toolbar (search, pagination, filter), responsive card/desktop layouts, and **active filter pills** for surfacing applied filter state.

> The table library is **stateless for filters**. It renders pills and emits events; the consuming feature owns filter state, side-panel forms, and store/query updates.

## Package Facts

| Item             | Value                                                       |
| ---------------- | ----------------------------------------------------------- |
| Import path      | `@ignite/table`                                             |
| Source root      | [`projects/ignite/table/src/`](src/)                        |
| Public API entry | [`src/public-api.ts`](src/public-api.ts)                    |
| Selector prefix  | `ignt`                                                      |
| Angular          | 21.2 (standalone components, signals, native control flow)  |
| Lint config      | [`projects/ignite/eslint.config.mjs`](../eslint.config.mjs) |

### Key exports

| Symbol                             | Role                                      |
| ---------------------------------- | ----------------------------------------- |
| `IgntTableComponent`               | Root table; toolbar, active filters, rows |
| `IgntTableColumnComponent`         | Column definition (content projection)    |
| `IgntTableColumnTemplateDirective` | Custom cell templates                     |
| `IgntTableHeaderTemplateDirective` | Custom column header templates            |
| `IgntTableFooterRowComponent`      | Totals row projected into the `<tfoot>`   |
| `IgntTableFooterCellComponent`     | One footer cell, targeting a column       |
| `IgntTableBulkActionComponent`     | One action of the selection bulk bar      |
| `IgntTableAppliedFilter`           | Active filter pill shape                  |
| `IgntTableFilterConfig`            | Toolbar filter + active pills config      |
| `IgntTableSearchConfig`            | Toolbar search config                     |
| `IgntTableSortChangeEvent`         | Server-side sorting change payload        |
| `IgntTablePaginationMode`          | `'pages'` or `'loadMore'`                 |
| `IgntTableLoadMoreTrigger`         | `'button'` or `'auto'` (load-more mode)   |
| `SortingState`                     | TanStack sorting state (re-export)        |
| `IGNT_TABLE_TRANSLATIONS`          | i18n token for table copy                 |

`IgntTableActiveFiltersComponent` (`ignt-table-active-filters`) is exported but **normally used only inside** `IgntTableComponent`. Consumers wire filters through `filterConfig` and outputs on `ignt-table`.

---

## Architecture

```
table/src/lib/
├── table.component.ts/html/scss     # Root table + toolbar + active filters slot
├── active-filters/
│   └── table-active-filters.component.*   # Pills bar + "Clear all"
├── filter/
│   └── ignt-table-filter.component.*      # Toolbar filter button → side panel
├── search/                                # Toolbar search
├── load-more/                             # Load-more footer: count, button, live region, auto-load sentinel
├── selection/                             # Row checkbox, bulk bar, bulk action, selection state helpers
├── table-pagination-translations.provider.ts  # Feeds ignt-pagination (from @ignite/common) the table paginationOf copy
├── column/                                # Column API
├── footer-row/                            # Footer row + footer cell (projected, declarative)
└── models/
    ├── ignt-table-filter.model.ts         # IgntTableFilterConfig, IgntTableAppliedFilter
    └── ignt-table-translations*.ts        # IGNT_TABLE_TRANSLATIONS
```

### Filter data flow

```
┌─────────────────────────────────────────────────────────────┐
│ Feature host (smart container)                               │
│  • Builds appliedFilters from store/query                    │
│  • Handles filterClosed / filterPillRemoved / filterClearAll │
│  • Owns side-panel filter form component                     │
└───────────────┬─────────────────────────────────────────────┘
                │ [filterConfig] + outputs
                ▼
┌─────────────────────────────────────────────────────────────┐
│ IgntTableComponent                                           │
│  ├─ ignt-table-filter → IgntDialogService.openSidePanel      │
│  └─ ignt-table-active-filters (when appliedFilters.length)   │
└─────────────────────────────────────────────────────────────┘
```

1. User clicks **Filter** → `IgntTableFilterComponent` opens `filterConfig.sidePanelContent` with `filterConfig.sidePanelOptions`.
2. Side panel closes with a result → table re-emits `(filterClosed)`.
3. Host updates state → recomputes `appliedFilters` → pills appear below the toolbar.
4. User removes one pill → `(filterPillRemoved)` with `{ id }` → host patches state.
5. User clicks **Clear all** → `(filterClearAll)` → host resets all filters.

---

## API Reference

### `IgntTableAppliedFilter`

Defined in [`ignt-table-filter.model.ts`](src/lib/models/ignt-table-filter.model.ts).

```typescript
interface IgntTableAppliedFilter {
  /** Stable id the consumer can parse when a pill is removed. */
  id: string;
  /** Visible pill label. */
  label: string;
  /** When true, pill click is ignored (pill still renders). */
  disabled?: boolean;
}
```

The library does **not** interpret `id`. The consumer should use a parseable convention (e.g. `type:value`) so removal handlers can route to the correct state update.

### `IgntTableFilterConfig`

```typescript
interface IgntTableFilterConfig {
  /** Pills shown in the active-filters bar. Omit or pass [] to hide the bar. */
  appliedFilters?: readonly IgntTableAppliedFilter[];
  /** Side panel component or template. Required for the filter button. */
  sidePanelContent: ComponentType<unknown> | TemplateRef<unknown>;
  /** Passed to IgntDialogService.openSidePanel (includes `data` for the panel). */
  sidePanelOptions: IgntDialogSidePanelConfig;
  /** When true, filter button uses primary sentiment. */
  isActive?: boolean;
  isDisabled?: boolean;
  /** Default true. Set false to hide the filter button. */
  isVisible?: boolean;
}
```

`IgntTableComponent` derives, through `igntTableToolbarView` (`src/lib/utils/table-toolbar.util.ts`, which also decides what the toolbar shows):

- `showActiveFilters` → `appliedFilters.length > 0`
- `filterIsActive` → `filterConfig.isActive ?? false`

### `IgntTableComponent` filter outputs

| Output              | Payload          | When                                      |
| ------------------- | ---------------- | ----------------------------------------- |
| `filterClosed`      | `unknown`        | Side panel closes (Apply, Clear, dismiss) |
| `filterPillRemoved` | `{ id: string }` | User removes one pill                     |
| `filterClearAll`    | —                | User clicks "Clear all"                   |

### `IgntTableComponent` responsive layout

The `layout` input controls which row presentation the component renders:

| Value   | Behaviour                                                               |
| ------- | ----------------------------------------------------------------------- |
| `auto`  | Table above mobile; cards below the mobile breakpoint (default)         |
| `table` | Table at every viewport width; the host owns any required minimum width |
| `card`  | Cards at every viewport width                                           |

The table presentation already lives inside `.ignt-table__scroll`, which scrolls horizontally when its contents are wider than the available space. A consumer using `layout="table"` should set a suitable minimum width for its columns.

### `IgntTableComponent` row height

A data row is 48px tall at minimum and grows to fit its tallest cell, so a cell rendering two lines
makes its row taller instead of clipping the second one. There is no row-height input and nothing to
opt into.

A column template needs no wrapper to stack two lines. Every projected template renders inside
`ignt-table-cell-outlet`, and that outlet — not the template's own elements — is the flex item of
`.ignt-table__cell-inner`, so siblings inside the template stack as ordinary blocks:

```html
<ignt-table-column columnType="primary" key="date" header="Session">
  <ng-template let-item="item" [igntTableColumnTemplateType]="rows()[0]">
    <span class="cell__date">{{ item.date }}</span>
    <span class="cell__time">{{ item.time }}</span>
  </ng-template>
</ignt-table-column>
```

- **Set a `[width]` on a column that stacks.** Row height is content-driven, so a narrow column with a
  long first line wraps and grows the row further than the design intends.
- **Horizontal clipping is unchanged.** `.ignt-table__cell-inner` keeps `overflow: hidden`, which under
  `table-layout: fixed` stops a long value spilling into the next column.
- **Content can end in an ellipsis.** The outlet sets `min-width: 0`, so an element that truncates its own
  text (`text-overflow: ellipsis`, as a tag does) shrinks to the column and shows "…". Without it the outlet
  kept the content's full width, and the cell clipped the text mid-word.
- **Header, skeleton and card-header rows keep a fixed height** — none of them has a second line.

**Storybook:** `SingleLineRows` and `TwoLineRows` in
[`table-row-height.stories.ts`](../../ignite-storybook/src/table/table-row-height.stories.ts).

### `IgntTableComponent` sticky header and pinned columns

`.ignt-table__scroll` has `overflow-x: auto` so a wide table scrolls sideways. Setting `overflow` on one axis
makes the element a scroll container for **both** axes (the other axis computes to `auto`), and with no height
limit it never scrolls vertically. A `position: sticky; top: 0` header sticks to its nearest scrolling ancestor,
so it sticks to that box and scrolls away with the page. Two ways out: bound the box so it scrolls vertically, or
render the header outside it (not built; see the follow-up below).

| Input                          | Type                 | Description                                                                                    |
| ------------------------------ | -------------------- | ---------------------------------------------------------------------------------------------- |
| `maxBodyHeight` (`ignt-table`) | `string`             | Any CSS length (`'480px'`, `'60vh'`). Bounds the desktop table body and scrolls rows inside it |
| `pinned` (`ignt-table-column`) | `'start'` \| `'end'` | Pins the column to that edge on horizontal scroll. Unset: only `primary` stays at `start`      |

- **`maxBodyHeight` is opt-in.** Unset, no class and no style are added: the table grows with its rows. It has no
  effect on the card layout. It is an input rather than a CSS custom property so it is typed and visible in the
  API; the value lands on `.ignt-table__scroll` as `max-height`, with `.ignt-table__scroll--bounded` adding `overflow-y: auto`.
- **Pinning is opt-in.** No column pins to `end` unless it sets `pinned="end"`, so existing tables keep their
  layout. On a wide table, pin the action column to keep the row actions in view:
  `<ignt-table-column columnType="action" pinned="end" />`. On a table that does not overflow, sticky has no
  visible effect.
- **One pinned column per edge.** Pinned columns use `inset-inline-start: 0` / `inset-inline-end: 0`, not cumulative
  offsets, so two on the same edge overlap. The primary column already owns `start`: pin a first column with
  `[pinned]="'start'"` only when no column is `columnType="primary"`. Give pinned columns a `[width]`.
- **Layering.** Header cells are `z-index: 2`; primary and pinned header cells are `5` (corner cells sit above
  the scrolling header, a header cell whose resizer is in use, and the pinned body cells); pinned body cells are `1`. Every cell has an opaque background so
  content scrolling underneath does not show through.
- **Shadow only while content is underneath.** `IgntTableScrollShadowDirective` (selector `.ignt-table__scroll`)
  toggles `.ignt-table__scroll--shadow-start` (scrolled away from the start) and `--shadow-end` (more content past
  the end) from a passive `scroll` listener and a `ResizeObserver`, outside the zone and writing classes directly,
  so scrolling triggers no change detection. The pinned edges use `--fv-elevation-edge-left` / `--fv-elevation-edge-right`,
  swapped under `:dir(rtl)`. The scroll box also sets `--ignt-table-pinned-start-shadow` /
  `--ignt-table-pinned-end-shadow`, which the footer row's pinned cells read, since the table's styles do not reach them.
- **RTL** works through `inset-inline-*`, the logical shadow swap, and `Math.abs(scrollLeft)` (negative in RTL).
- **Browsers.** `position: sticky` inside an `overflow` box behaves differently across engines. Check Chrome and
  Safari, in particular that the header stays pinned while the body scrolls and that the pinned corner cells paint above both.

**Follow-up (not built):** a header that sticks to the _page_ rather than a box means rendering it outside the scroll
box and syncing its horizontal scroll.

**Storybook:** `StickyHeaderBoundedBody` and `PinnedColumns` in
[`table-sticky-pinned.stories.ts`](../../ignite-storybook/src/table/table-sticky-pinned.stories.ts).

### `IgntTableComponent` toolbar layout

The toolbar is a grid with three bands: one column below `tablet`, `8fr 7fr` from `tablet`, and
three equal columns from `desktop-sm` — search first, the actions (pagination, filter) last.
`[hasFullWidthSearch]="true"` replaces the last of those with `1fr auto`, so the search grows into
whatever the actions do not need and the actions size to their content.

| Input                | Type                                            | Description                                                                                        |
| -------------------- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `hasFullWidthSearch` | `input(false, { transform: booleanAttribute })` | From `desktop-sm` up, the search fills the row left of the actions instead of taking a third of it |

It stops at `desktop-sm` deliberately. The `8fr 7fr` band already hands the search the larger half,
and an `auto` track is sized before the `1fr` one: on the Control Panel directory, whose actions are
a pagination range and a filter trigger, `1fr auto` measures 44% of the row at 620px against that
band's 52%, so applying it there would have made the search smaller. Below `tablet` the toolbar is a
single column either way, so the search is already 100%.

The modifier only applies while a search is rendered. An actions-only toolbar keeps the
`:only-child` rule that spans the row, which the modifier's own `grid-column: 2` would otherwise
win from on a specificity tie.

Opt-in, and the only way to change the toolbar layout — the class names it needs
(`.ignt-table__toolbar`, `.ignt-table__toolbar-search`, `.ignt-table__toolbar-actions`) are internal
to this template, and a consumer reaching them through `::ng-deep` or a global layer both breaks on
any change here and has to win a specificity tie it did not set up.

### `IgntTableComponent` sorting

Opt-in per column via `[sortable]="true"` on `ignt-table-column` (requires `key`; disabled for `columnType="action"`).

| Input / output         | Type                                 | Description                                                                                             |
| ---------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| `sorting`              | `input<SortingState>([])`            | Controlled sort state (`[{ id, desc }]`; empty = none)                                                  |
| `hasServerSideSorting` | `input<boolean>(false)`              | `manualSorting: true`; table does not reorder `data` locally                                            |
| `sortingChange`        | `output<IgntTableSortChangeEvent>()` | Emitted on sort change when `hasServerSideSorting` is true (skips initial run, like `paginationChange`) |

**Column inputs:** `sortable`, optional `sortingFn` (TanStack sorting function), optional `sortDescFirst` (whether the first click sorts descending; unset, TanStack picks from the first row's value: ascending for a string, descending for anything else, numbers, dates and objects included).

**Desktop only:** sortable headers render a button with sort icons (`sort-alt`, `sort-amount-up-alt`, `sort-amount-down-alt`). Card/mobile view has no sort UI but inherits sorted row order.

When `hasServerSidePagination` and sorting change together, `pageIndex` resets to `0`.

**Storybook:** **`WithClientSideSorting`**, **`WithServerSideSorting`** in [`ignite-storybook/src/table/`](../../ignite-storybook/src/table/).

### `IgntTableComponent` load more

For lists that load rows in chunks, `paginationMode="loadMore"` replaces the pager with a footer after the rows (after the cards in card view): the loaded count, a "Load more" button and a polite live region. The table never fetches: the host appends each chunk to `data`. The footer follows the Figma atom `_table / load-more`: the count (`fv-font-label-sm-default`) sits above a large, secondary, neutral button, centred in table view and full width in card view. Keep the default `button` trigger; turn on `auto` only on a screen whose users browse rather than look for one row.

| Input / output    | Type                                            | Description                                                                                           |
| ----------------- | ----------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `paginationMode`  | `input<'pages' \| 'loadMore'>('pages')`         | `loadMore` renders no pager and ignores `hasPagination` / `hasServerSidePagination`                   |
| `hasMoreRows`     | `input(false, { transform: booleanAttribute })` | The host has another chunk; shows the button. Unset after the last chunk                              |
| `loadMoreTrigger` | `input<'button' \| 'auto'>('button')`           | `auto` also asks for the next chunk when the last row scrolls into view; the button stays as fallback |
| `totalRowCount`   | `input<number \| undefined>()`                  | Optional here: "Showing 40 of 312" with it, "Showing 40" without                                      |
| `isLoading`       | `input(false, { transform: booleanAttribute })` | With rows on screen: rows stay, the button shows its loading state. With none: the skeleton           |
| `loadMore`        | `output<void>()`                                | Once per click, or once per loaded row count on auto-load. Append the next chunk to `data`            |

**Host contract**

1. Keep the loaded rows in one array and set `[data]` to it; on `(loadMore)` fetch the next chunk and set `data` to `[...loaded, ...chunk]`.
2. Set `[isLoading]` while a chunk is in flight. The button keeps its place and its focus while the chunk loads (it is `aria-disabled`, not removed); once the chunk lands, focus moves to its first new row.
3. Set `[hasMoreRows]` from the response: `Boolean(next)` for a next-link endpoint, `loaded < total` for one with a total. Pass `[totalRowCount]` only when the endpoint returns a total.
4. **A sort, search or filter change resets to the first chunk**, the same rule `pageIndex` follows in `pages` mode: on `sortingChange` (use `hasServerSideSorting`, since a client-side sort only reorders the rows loaded so far), `searchChanged`, `filterClosed`, `filterPillRemoved` or `filterClearAll`, replace `data` with the first chunk of the new query (or `[]` while it loads, which shows the skeleton) and recompute `hasMoreRows` and `totalRowCount`. Drop responses of the previous query. The table tells an append from a replacement by the rows themselves: when `data` no longer starts and continues with the rows loaded so far, it counts as a new first chunk, even at the same length, so the announcement clears and auto-load asks again.
5. Set `[getRowId]`. Appending then keeps every rendered row in place, so the scroll position holds, and a card's "See more" and, on a nested table, a parent the user collapsed survive the append; parents in a new chunk start expanded. Without it, row ids are positions, which an append keeps, but a reset hands the old expanded state to whatever lands in that position.

- **The count is `data.length`**: on a nested table it counts parents, so pass a `totalRowCount` of parents too.
- **The live region announces "N more rows loaded"** after each append the button or the auto-load asked for. Shrinking `data` (a reset) clears it; the first chunk is never announced.
- **Focus moves to the first new row** when a chunk the "Load more" button asked for lands (the GitLab Pajamas loading pattern): the first new `tr` in table layout, the first new card in card layout, on the last chunk too, where the button disappears. The new rows sit above the button, so without it a keyboard user would Shift+Tab back. The row gets `tabindex="-1"` only while it holds the focus, so Tab order does not change, and it shows the standard focus ring. Focus does not move when the chunk came from auto-load, when the host replaced the rows (sort, search or filter reset), or when the user has already moved focus out of the footer. On a nested table the target is the first new parent row, or in card layout the first new parent's first child.
- **Auto-load needs a scroll ancestor or the page to scroll.** The sentinel is observed with an `IntersectionObserver` on the viewport, clipped by every scrolling ancestor; when the first chunk does not fill the viewport, the next one loads straight away, one chunk at a time, until it does or `hasMoreRows` turns false.

Translations: `loadMoreLabel`, `loadMoreCount`, `loadMoreCountOf` and `loadMoreAnnouncement` (see [Translations](#translations)). FeverZone maps them from `common.loadMore.*` in `ignite-table-translations.factory.ts`, and B2BM from `common.pagination.loadMore*` in `table-translations.util.ts`.

**Storybook:** **`WithLoadMore`**, **`WithLoadMoreAndTotal`** and **`WithAutoLoad`** in [`table-load-more.stories.ts`](../../ignite-storybook/src/table/table-load-more.stories.ts) under **Table / Load More**, in a file of their own because `table.component.stories.ts` sits at its `max-lines` cap.

#### Migrating a hand-written load more

The FeverZone lists below bolt chunk loading around a table today. Moving one keeps its data service and request; only the paging plumbing changes. Do it table by table, in the story of that table.

| Today                                                                                   | Becomes                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app-paginated-table-container` with `[requestPage]`, `[filters]` and `(searchResults)` | Call the page request from the host: page 1 when the filters change, the next page on `(loadMore)`. Append `response.data` to `data`, set `hasMoreRows` from `response.getNextPaginationPage()`, `isLoading` around the request. Its no-results, no-filters and error templates become the host's own `@if` around `ignt-table` (or the table's `emptyMessage`). The "end of results" line goes: the button disappearing and the count say it. |
| `appInfiniteScrollLoader` with `[pageRequestCallback]` and `[active]`                   | Same as above with `loadMoreTrigger="auto"` if the list loaded on scroll and Design keeps that. Drop the directive, its `active` observable and the page counter it kept; the host tracks the next page (or next link) itself. A `[scrollContainer]` needs nothing: the observer sees scrolling ancestors.                                                                                                                                     |
| A `window:scroll` listener comparing `scrollY` with the document height                 | Remove the listener; `loadMoreTrigger="auto"` (or the default button).                                                                                                                                                                                                                                                                                                                                                                         |
| An `IntersectionObserver` sentinel (`#loadMoreSentinel`, as in the cashless lists)      | Remove the sentinel, its `viewChild`, the observer `effect` and the spinner under the table; `loadMoreTrigger="auto"`, `[isLoading]` for the in-flight chunk and `(loadMore)` for the `fetchTrigger$.next()` call.                                                                                                                                                                                                                             |
| A hand-written "Load more" button under the table                                       | Remove it; `(loadMore)` calls what its `(click)` called.                                                                                                                                                                                                                                                                                                                                                                                       |

Search, filter and sort handlers that already restart from the first page keep doing so (host contract step 4).

### `IgntTableComponent` row identity

`[getRowId]` gives every top-level row a stable id, on flat and nested tables alike. Without it a row's id is its position in `data`, so the table cannot tell an item that moved or was replaced from one that was edited in place, and a `data` change rebuilds the view of every custom cell (a column with a projected `ng-template`). With it, a `data` change keeps the cell views of the rows still present and only updates their inputs: at 100 rows × 40 template columns one data change drops from roughly 900 ms to under 200 ms in Jest, and the rendered elements inside the cells survive, so a focused input or an open menu in an unchanged row stays put. Set it on any table whose custom cells hold state or whose `data` is replaced often, and return an id that is unique within `data`.

- **`getRowId` names top-level rows.** On a nested table a child keeps its position under its parent as id (`<parentId>.<index>`), so a child's cell view can carry over to the child that takes its slot when siblings are inserted, removed or reordered.
- **Without `getRowId` nothing carries over.** Every custom cell is rebuilt on every `data` change, as it was before row identity existed.

### `IgntTableComponent` nested rows

For data that arrives already nested — a parent object holding an array of children — set `[subRows]` to the key of the child array. Top-level rows then render as parent rows instead of through the columns. `[subRows]` alone is enough: the library ships the parent row, and `ignt-table-parent-row` only exists to override it.

| Input / content          | Type                                        | Description                                                                                                                   |
| ------------------------ | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `subRows`                | `input<keyof TData>()`                      | Key of the child array (e.g. `'assignedAssets'`). Unset = flat table, no nesting                                              |
| `expandedRowIds`         | `model<ReadonlySet<string> \| undefined>()` | Optional. Ids of the expanded parents, owned by the host. Unset = the table owns them                                         |
| `getRowId`               | `input<(item, index) => string>()`          | Optional. Stable id of a top-level row (see [row identity](#ignttablecomponent-row-identity)). Unset = its position in `data` |
| `getRowCanExpand`        | `input<(item) => boolean>()`                | Optional. Lets a parent expand before its children are loaded. Desktop only                                                   |
| `ignt-table-parent-row`  | projected component                         | Optional. Overrides the built-in parent row with a projected `ng-template`                                                    |
| `ignt-table-parent-cell` | projected component                         | Optional. Fills one column of the parent row; targets it by `key` or `columnType`                                             |

Nested rows activate as soon as `subRows` names a key. Built on TanStack's `getSubRows` + `getExpandedRowModel`.

**The built-in parent row** renders a chevron, the parent's own value in the label column (the primary column, or the first when none is primary), and its child count. A childless parent shows a count of `0` and no chevron, so the childless case needs no handling from the consumer. Project `ignt-table-parent-row` only when that is not enough — doing so replaces the built-in row entirely, and the `isExpandable`-not-`isExpanded` rule below becomes yours to honour. To keep the built-in look and add something beside it, render `IgntTableParentRowLabelComponent` (exported from `@ignite/table`) inside the projected template and feed it the context's `label`, `isExpandable`, `isExpanded` and `subRowCount`, rather than rebuilding the chevron and the count by hand.

> **Why "nested rows" and not "grouping".** This is TanStack's **expanding** feature — `getSubRows` + `getExpandedRowModel`. TanStack's _grouping_ is a different thing: `grouping: ['columnId']` + `getGroupedRowModel()` + per-column `aggregationFn` / `aggregatedCell`, which derives parents from a **flat** array by a column value and aggregates child values upward. None of that is implemented here, and it is the API a consumer with flat rows will eventually want. The `group` vocabulary is therefore left free for it: a future `[groupBy]` can take `ignt-table-group-row` / `ignt-table-group-cell` without colliding with these names or contradicting TanStack's own meaning.
>
> Use **nested rows** when `data` is already nested and each parent is a real entity with its own fields (a department's `site`, an asset type's name) — values that cannot be aggregated from children, and parents that must render even with zero children.

**Parent row template context** (`IgntTableParentRowContext`): `item` / `$implicit`, `index`, `isExpandable`, `isExpanded`, `label`, `subRowCount`, `toggle()`.

```html
<ignt-table [data]="parents()" [subRows]="'members'">
  <ignt-table-parent-row>
    <ng-template
      [igntTableParentRowTemplateType]="parents()[0]"
      let-item="item"
      let-isExpandable="isExpandable"
      let-isExpanded="isExpanded"
    >
      @if (isExpandable) {
      <ignt-icon [name]="isExpanded ? 'chevron-down' : 'chevron-right'" variant="light" />
      } {{ item.name }}
    </ng-template>
  </ignt-table-parent-row>

  <ignt-table-column key="name" header="Name" columnType="primary" />
</ignt-table>
```

Behaviour worth knowing:

- **Parents start expanded** (`expanded: true`) unless the host sets `expandedRowIds`, so `isExpanded` is `true` for every parent on first render — including parents with no children. In a **projected** template, branch on **`isExpandable`**, not `isExpanded`, to tell a parent with nothing to toggle apart. The built-in row already does.
- **A new `data` array resets expansion** unless the host sets `expandedRowIds`. TanStack keys expansion by row id, and the default row ids are positional, so carrying the old state across a reload would collapse whichever parent landed in a collapsed slot — and leave genuinely new parents collapsed, since an id absent from the state counts as collapsed. Every new `data` reference therefore restores "all expanded". Keep `data` referentially stable between reloads (set it from the response, don't rebuild it in the template), or own the state with `expandedRowIds` and `getRowId` (see [Controlling expansion](#controlling-expansion)).
- **One level of nesting only.** A child holding children of its own renders as a sibling of that child — same indent, no toggle, no distinct index — because only depth-0 rows become parent rows. The table `console.warn`s in development when `data` nests deeper, so flatten the data to one level before handing it over. Card view is the exception: it lists every descendant flat, at any depth.
- **Childless parents still render a parent row.** This is why nesting uses sub rows rather than TanStack's `getGroupedRowModel`, which derives parents from existing rows and so cannot produce an empty one.
- **The parent row spans every column** in a single cell by default, so the consumer owns its internal layout (label, counters, actions).
- **The parent row is the toggle**: `tabindex="0"`, `aria-expanded` and Enter/Space handling are applied by the library, but only while the parent is expandable (it has children, `getRowCanExpand` allows it, or the host keeps it in `expandedRowIds`) — any other parent row is not focusable, carries no `aria-expanded`, and ignores activation, since there is nothing for the announced state to describe. The row keeps its native `row` role rather than taking `role="button"`, which is children-presentational and would hide the controls inside it from assistive tech. Call `$event.stopPropagation()` on any interactive control inside the template so it does not also toggle the parent.
- **A column cell template's `index` uses the same numbering as `rowInteraction.index`** — `data`'s rows with parents flattened, not TanStack's `row.index`, which restarts at `0` under every parent and would hand the first child of each parent the same number.
- **`rowInteraction.index` counts `data`'s rows with parents flattened.** Parent rows never emit, and a child's index is its position among all children in `data` — the first child of the second parent of two-child parents is `2`. It is deliberately not the rendered position, so it survives paging, sorting and an unrelated parent being collapsed, and a consumer can use it as a row identity the way a flat table's `index` already is. The row number announced to assistive tech is the rendered position instead, which is why the two diverge once a parent is collapsed.
- **Desktop only.** Card view drops parent rows and lists every child flat, so a nested table loses its nesting below the mobile breakpoint. Collapsing a parent on desktop does not hide its children from the card list — expansion is a desktop affordance, and the card list reads the pre-expanded row model. Sort order still carries over; client-side pagination does not, so a nested card list shows all children on one scroll — and the pagination controls hide themselves there, since they would otherwise report parent counts and page a list that never visibly changes. Server-side pagination keeps its controls in card view, because the host refetches each page and `data` really does change.
- **With `hasPagination`, a page holds `pageSize` parents, not `pageSize` rows.** A parent and all of its children always render together (`paginateExpandedRows: false`), so a page renders more rows than `pageSize` and the "X - Y of Z" total counts parents. Without this, TanStack paginates the flattened rows: a parent row lands on one page and its children on the next, and the total shifts every time a parent is collapsed. Server-side pagination is not covered — with `hasServerSidePagination` the host pages the data itself and `totalRowCount` is whatever the host reports.

#### Controlling expansion

Set `[(expandedRowIds)]` to own which parents are expanded, and `[getRowId]` to give each parent a stable id. Parents outside the set render collapsed, so a table can start collapsed; toggling a parent writes the next set back through `expandedRowIdsChange`; and a new `data` reference keeps the set, since the ids no longer depend on position. Clearing the model back to `undefined` hands the state to the table again.

Add `[getRowCanExpand]` to load children on demand: a parent it returns `true` for shows the chevron, takes focus and toggles while it has no children, so the host can fetch them when its id joins the set and hand them over in the next `data`. It only widens what can expand — a parent holding children is always expandable.

A parent in `expandedRowIds` stays expandable while it has no children, whatever `getRowCanExpand` says. A row the user just expanded therefore keeps its chevron, `tabindex` and `aria-expanded` while its children load, and when they load empty, so keyboard focus never drops off it; collapsing it then takes it out of the set. From that point it renders inert unless `getRowCanExpand` still allows it, and turning a focused row inert drops focus off it. So keep `getRowCanExpand` returning `true` for a parent that loaded empty, and hand it a child row saying it is empty if it needs one, rather than letting the collapse strand the user.

```html
<ignt-table
  [data]="groups()"
  [getRowCanExpand]="hasUnloadedEvents"
  [getRowId]="groupId"
  [subRows]="'events'"
  [(expandedRowIds)]="expandedGroupIds"
  (expandedRowIdsChange)="loadEventsOfNewlyExpanded($event)"
>
  <ignt-table-column key="name" header="Group" columnType="primary" />
</ignt-table>
```

- **`getRowId` names parents only.** A child keeps a positional id under its parent (`<parentId>.<index>`), since only parents carry an expanded state. Its custom cell views are kept by that positional id (see [row identity](#ignttablecomponent-row-identity)).
- **Set `getRowId` whenever you set `expandedRowIds`.** Without it the ids are positions in `data`, so a reload that reorders or inserts parents expands the wrong ones; the table `console.warn`s in development.
- **Card view ignores the set.** It still lists every child flat, whatever the set holds.
- **Loading on demand needs `layout="table"`.** Card view has no parent rows, so nothing can join the set below the mobile breakpoint, children loaded on expand never arrive, and the list stays empty. The table `console.warn`s in development when `getRowCanExpand` is set while it renders cards.

#### Aligning the parent row to the column grid

Project one or more `ignt-table-parent-cell` to swap the spanning cell for one cell per column, so a parent can summarise its children under the same headers they use. The parent row's label — built-in or projected — then fills the **primary** column (the first column when none is primary), and each parent cell fills the column it targets. Parent cells receive the same context as the parent row template.

```html
<ignt-table-parent-row>
  <ng-template [igntTableParentRowTemplateType]="parents()[0]" let-item="item">{{ item.name }}</ng-template>

  <ignt-table-parent-cell key="capacity">
    <ng-template let-item="item">{{ capacityRange(item) }}</ng-template>
  </ignt-table-parent-cell>

  <ignt-table-parent-cell columnType="action">
    <ng-template let-item="item"><ignt-icon-button ... /></ng-template>
  </ignt-table-parent-cell>
</ignt-table-parent-row>
```

- **Target by `key` first**; fall back to `columnType` for columns declared without a key (typically the action column). A parent cell is dropped silently when its target does not resolve, and also when it names no target at all — otherwise it would match the first column that declares no `columnType` and quietly fill the wrong one.
- **Untargeted columns render an empty cell** — the parent row never re-spans a gap.
- **Child rows gain `.ignt-table__row--sub`** and indent their primary cell, so the hierarchy survives the columns lining up. This applies to every nested table, spanning or aligned.
- **Declaring no parent cell keeps the spanning behaviour**, so this is additive for existing nested tables.

**Storybook:** **`NestedRows`**, **`NestedRowsAlignedToColumns`** and **`NestedRowsCustomParentRow`** in [`ignite-storybook/src/table/table.component.stories.ts`](../../ignite-storybook/src/table/table.component.stories.ts). Nested rows are a feature of the table, not a component of its own, so its stories belong to the single **Table** entry — a second stories file would add a sibling entry to the Storybook sidebar and read as a separate component. Story hosts live one-per-file under `src/table/demos/` with `templateUrl`, which is what keeps the stories file inside the `max-lines` / `max-classes-per-file` caps that `lint-diff` enforces with `--no-inline-config`. **`ControlledExpansion`**, for `expandedRowIds`, `getRowId` and `getRowCanExpand`, is the one exception: it lives in [`table-nested-rows-expansion.stories.ts`](../../ignite-storybook/src/table/table-nested-rows-expansion.stories.ts) under **Table / Nested Rows Expansion**, because adding it here would push this file past `max-lines`, the same reason **Header Template** has its own file.

#### Spanning cells

`ignt-table-parent-cell` takes an optional `colSpan` (default 1). The cell covers the column it targets and the ones after it, so the parent's own figure can sit under several headers. The covered columns render nothing, a parent cell targeting one of them is dropped, and a span is clamped to the columns left. The attribute is only written when the span is above 1, so tables that do not span keep their markup.

### `IgntTableComponent` footer row

Project `ignt-table-footer-row` into `ignt-table` to end the table with a totals row, rendered in a real `<tfoot>` with one `<tr>`. Each `ignt-table-footer-cell` fills the column it targets, using the same rules as `ignt-table-parent-cell`.

| Selector                 | Kind                | Inputs / notes                                                                                            |
| ------------------------ | ------------------- | --------------------------------------------------------------------------------------------------------- |
| `ignt-table-footer-row`  | projected component | Optional. Holds the footer cells. Renders nothing itself.                                                 |
| `ignt-table-footer-cell` | projected component | `key` (column key), `columnType` (used when no `key`), `colSpan` (default 1). Projects one `ng-template`. |

```html
<ignt-table [data]="rows()">
  <ignt-table-column key="name" header="Name" columnType="primary" />
  <ignt-table-column key="type" header="Type" columnType="secondary" />
  <ignt-table-column key="issued" header="Issued" columnType="secondary" align="right" />

  <ignt-table-footer-row>
    <ignt-table-footer-cell key="name" [colSpan]="2">
      <ng-template>Total</ng-template>
    </ignt-table-footer-cell>
    <ignt-table-footer-cell key="issued">
      <ng-template>{{ totals().issued }}</ng-template>
    </ignt-table-footer-cell>
  </ignt-table-footer-row>
</ignt-table>
```

- **Target by `key` first**, then `columnType` for columns declared without a key. A footer cell is dropped silently when its target does not resolve or when it names no target.
- **Untargeted columns render an empty cell**, so every cell lines up under its column at every width where the table layout is used.
- **`colSpan`** covers the targeted column and the ones after it. The covered columns render nothing, a footer cell targeting one of them is dropped, and a span is clamped to the columns left. Column alignment comes from the first column covered.
- **The table never aggregates.** The footer renders whatever the host passes. **Pagination caveat:** with client-side or server-side pagination, or load more, the footer is not the sum of the visible page. Pass the grand total from the host, or the page total if that is what the screen means, and label it accordingly. The table does not know the rows it is not holding.
- **Hidden while loading and when there are no rows**, so a total never sits under the skeleton or the empty message.
- **Card layout:** below the mobile breakpoint the footer renders as a summary card after the list (`.ignt-table__card--summary`), not a `<tfoot>`. A cell that spans columns, or targets the primary column, titles the card; every other cell is a label/value row labelled with its column header. Columns with a non-string header get an empty label.
- **No visual change without a footer.** A table that declares no footer row renders the same markup as before.
- **Assistant summarizer:** `FzAssistantTableSummarizer` skips `<tfoot>` rows, so a totals row is never counted as data or read as a header. A totals row is never a data row.
- **Out of scope:** `rowspan`, multi-row headers and TanStack aggregation (`aggregationFn`).

**Storybook:** **`WithFooterTotals`** and **`WithSpanningLabel`** in [`ignite-storybook/src/table/table-footer.stories.ts`](../../ignite-storybook/src/table/table-footer.stories.ts), under `Components/Table/Footer`.

### `IgntTableComponent` selection

`[selectable]` adds a leading checkbox column (the Ignite `ignt-checkbox` from `@ignite/common/checkbox`, `size="medium"`). It is not a TanStack column: it is never a sort target and column templates, `ignt-table-parent-cell` targets and `columnType` lookups do not see it. A table without `selectable` renders the markup it always did.

| Input / output / content | Type                                            | Description                                                                                                                                                        |
| ------------------------ | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `selectable`             | `input(false, { transform: booleanAttribute })` | Renders the checkbox column, the header checkbox and the bulk bar                                                                                                  |
| `selectedRowIds`         | `model<ReadonlySet<string> \| undefined>()`     | Ids of the selected rows, keyed by `getRowId`. Unbound, the table keeps its own set                                                                                |
| `getRowCanSelect`        | `input<(item) => boolean>()`                    | Optional. Disables the checkbox of the rows it rejects. On a nested table it is asked about child rows; a parent follows its children                              |
| `getRowId`               | `input<(item, index) => string>()`              | Required in practice: it keys the selection, so it survives sort, search, paging and reloads. The table `console.warn`s in development without it                  |
| `ignt-table-bulk-action` | projected component, one per action             | Optional. `label`, `sentiment` (any button sentiment, `danger` for a destructive action), `disabled` and the `triggered` output. The bar lays them out (see below) |

- **The header checkbox covers the current page**: the rows `data` holds (with `hasPagination` the rendered page; with server-side pagination the page the host loaded; in `loadMore` mode every loaded row; with nested rows the children of every parent on the page, collapsed or not). It is unchecked, indeterminate or checked, skips rows `getRowCanSelect` rejects, and is disabled when the page has nothing to select. Ids of other pages stay in `selectedRowIds`, so the count spans every page the user visited.
- **Selecting across server pages is not built.** "Select all N results" and the `allMatchingSelected` flag wait for decision D6 (B2BP-1755). The selection logic lives in [`table-selection.util.ts`](src/lib/selection/table-selection.util.ts) as functions over a list of leaf rows, so a later "all matching" state can be added beside `selectedRowIds` without touching the row views.
- **Row click and keyboard**: the checkbox stops `click` and `keydown` from reaching the row, so `interactiveRows` does not fire from it. Space toggles it, as on any checkbox.
- **Accessible names**: the header checkbox is "Select all rows on this page", a row checkbox "Select row {primary value}". The primary value is the label column's value (the primary column, or the first); a row whose value is not text is named by its 1-based position.
- **Bulk bar**: while `selectedRowIds` is not empty the bar shows in its own row, after the toolbar and the active filter pills and before the rows. The toolbar does not change, so search, the filter button and pagination stay available while selecting. On the brand weak static surface (`color-surface.static.brand.weak`), so it reads with the selected rows and not with the grey filter pills, it shows "N selected", the actions and, at the end of the row, an icon-only clear (named "Clear selection"). A visually hidden `role="status"` / `aria-live="polite"` region, present from the start so the first change is announced, carries the count.
- **Actions and overflow**: the bar never shows more than four action controls. Up to four `ignt-table-bulk-action`s render as secondary buttons; with five or more, the first three do and the rest go into an ellipsis icon button with an `ignt-menu` ("More actions", `moreBulkActionsLabel`). Each action keeps its `sentiment`, and a `danger` one keeps it in the menu. The buttons are `size="small"` until the medium button size lands (B2BP-3189), when they move to `medium`.
- **Fitting the row**: the bar never wraps. When the row is too narrow for the buttons, the ones that do not fit move into the menu too, in order from the last. It measures like Tabs and Segmented Control: every candidate button stays laid out, a hidden one out of the flow with `visibility: hidden` so its natural width stays known; the room is the action list's own width, which grows into the free space and never depends on what it shows, so a re-measure gives the same plan and the `ResizeObserver` cannot loop. Widths are read again only when the candidate actions or their labels change or the observer reports a resize, never per selected row.
- **Extra content**: an element marked `igntTableBulkBarExtra` projects into the bar after the actions and before the clear. It never goes into the menu, and the actions fit in the room it leaves. Use it for something that is not an action on the selection; an action is an `ignt-table-bulk-action`.
- **Search and filters clear the selection**: the results change, so the table empties a non-empty selection before it emits `searchChanged`, `filterPillRemoved` or `filterClearAll`, and before `filterClosed` when the panel closes with a result (a dismissed panel, `undefined`, keeps it). Paging and sorting keep it.
- **Nested rows**: children are the selectable rows and the set holds their ids, `<parentId>.<index>`. A parent checkbox is checked, indeterminate or unchecked from its selectable children and toggles all of them; a childless parent is a leaf and toggles its own id. The parent's own `getRowCanSelect` is not asked.
- **Card layout**: each card has its checkbox before the title, a select-all row (visible label) sits above the list and the bulk bar above it. The bar is compact: the count and the clear share the first line, at either end, and the actions take the second, with the same cap and fitting as in the table. It sticks to the top while the cards scroll. Selected rows and cards use the brand weak selected surface; a selected card paints it once, on the card, and its fields take no fill of their own, so the translucent surface does not stack.

Translations: `selectAllRowsAriaLabel`, `selectRowAriaLabel`, `selectedCount`, `clearSelectionLabel` and `moreBulkActionsLabel` (see [Translations](#translations)). FeverZone maps them from `common.tableSelection.*` in `ignite-table-translations.factory.ts`.

**Storybook:** **`WithSelection`**, **`WithSelectionAndBulkActions`**, **`WithManyBulkActions`**, **`WithSelectionServerSide`** and **`WithSelectionNestedRows`** in [`table-selection.stories.ts`](../../ignite-storybook/src/table/table-selection.stories.ts) under **Table / Selection**.

### `IgntTableComponent` column header templates

A column header is a plain string by default. Project an `ng-template igntTableHeaderTemplate` into `ignt-table-column` when the header needs markup a string cannot carry — the usual case being an info icon with `igntTooltip`.

```html
<ignt-table-column key="access" header="Access">
  <ng-template igntTableHeaderTemplate>
    Access
    <ignt-icon
      aria-label="Who can buy this event."
      name="info-circle"
      role="img"
      size="sm"
      tabindex="0"
      variant="solid"
      igntTooltip
      tooltipLabel="Who can buy this event."
    />
  </ng-template>

  <ng-template let-item="item" [igntTableColumnTemplateType]="rows()[0]">
    <ignt-tag>{{ item.access }}</ignt-tag>
  </ng-template>
</ignt-table-column>
```

The icon is focusable, so it carries `role="img"` and an `aria-label`: `IgntIconComponent` sets no host a11y attributes, and a focusable element with no accessible name is a WCAG failure.

- **`header` stays required**, and is still the card-view field label, the sort button's label, and the `th`'s `aria-label` when a template renders — so an icon-only header is still announced. It is also what renders when no template is projected, which is why this is additive for every existing column.
- **The template carries no context.** A header describes the column, not a row; anything it needs comes from the consuming component.
- **Not combined with `[sortable]`.** A sortable header is a `<button>`, and the documented template is a focusable tooltip icon: focusable content inside a button is invalid HTML, the icon never gets its own tab stop, a click on it would also toggle the sort, and the button's `aria-label` would hide the template from the accessible name. A column declaring both renders the sort button with the plain `header` string and ignores the template, and the table `console.warn`s in development. Pick one.
- **Card view keeps the string.** Card field labels are text, so the template is a desktop-only affordance.
- **Mark the cell template when a column has both.** The cell template is resolved from `[igntTableColumnTemplateType]` first; only when no marked template exists does the column fall back to the first bare `<ng-template>` declared directly on it. The fallback is deliberately narrow, because the content query also reports the implicit anchors `@if` / `@for` create.
- **A bare `@if` directly inside `ignt-table-column` hijacks an unmarked cell template**, and always has — the anchor it creates is a `TemplateRef` declared on the column like any other. Marking the cell template avoids it. Control flow _inside_ the header template is fine.

**Storybook:** **`WithHeaderTooltip`** in [`ignite-storybook/src/table/table-header-template.stories.ts`](../../ignite-storybook/src/table/table-header-template.stories.ts).

### `IgntTableComponent` column visibility

The user shows and hides columns from a side panel opened by a "Columns" button the table shows in its own toolbar, next to the filter, when the host passes `columnsConfig`. The table stays stateless here too: the host owns the hidden ids and persists them if it wants the choice to survive.

```html
<ignt-table [columnsConfig]="{ isVisible: true }" [data]="orders()" [(hiddenColumnIds)]="hiddenColumnIds">
  <ignt-table-column key="orderId" header="Order ID" columnType="primary" />
  <ignt-table-column key="channel" header="Channel" />
</ignt-table>
```

| Input / output    | Type                                          | Description                                                                                      |
| ----------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `columnsConfig`   | `input<IgntTableColumnsConfig \| null>(null)` | Shows the "Columns" button in the toolbar; `isDisabled` disables it, `isVisible: false` hides it |
| `hiddenColumnIds` | `model<readonly string[]>([])`                | Ids of the hidden columns, owned by the host                                                     |

- **A search field narrows the switches** by label, ignoring case and accents; it starts empty each time the panel opens, and the count keeps counting every toggleable column.
- **Changes are a draft until "Apply changes".** Closing the panel any other way keeps the table as it was.
- **`@if` or `hiddenColumnIds`: they answer different questions.** Wrap a column in `@if` when it does not exist in that context (Orders renders Status only while cancelled orders are listed); `hiddenColumnIds` holds what the user chose to hide. They work together: the table keeps the user's choice for a column while it is absent.
- **A hidden column never sorts the table.** When the column the table is sorted by is hidden, on load or once the user hides it, the table drops that sort and, with `hasServerSideSorting`, emits `sortingChange` without it, so the host can reset its own sort (Orders clears `sort_by`). With `@if` the host must do it, since the table no longer knows the column.
- **The panel never empties the table.** With no fixed column, "Apply changes" is disabled while every column is switched off. A column the table adds while the panel is open starts switched on. The table keeps the same rule: when the host's `hiddenColumnIds` (or a stored value) would hide every data column, the first of them stays shown.
- **Ids of columns the table does not render right now are kept.** A host that declares a column only in some contexts (`@if` around an `ignt-table-column`) does not lose the user's choice for it while it is absent.
- **Only keyed columns can be hidden.** A column without `key` gets a generated id that changes every time it renders, so a stored choice could not follow it: it is listed as fixed. The `primary` column (the card title) is always fixed too. In a nested table (`subRows`), so is the column that labels the parent rows (the primary one, or the first when none is), so parent rows never lose their label, chevron and count.
- **Action columns and columns without header text (a selection checkbox) are never listed**, nor hidden even when the host lists their id, and an id naming the primary column is ignored, so a stale stored id never hides the column that identifies a row.
- **Card view follows it**: hidden columns leave the cards too.
- **Only from the table's toolbar.** The button and its panel are not exported on their own, so every screen gets them the same way: a screen with its own toolbar moves to the table's to offer them.

**Storybook:** **`ShowAndHideColumns`** in [`table-columns.stories.ts`](../../ignite-storybook/src/table/table-columns.stories.ts).

### `IgntTableComponent` column resizing

Set `resizableColumns` and the user widens or narrows a column by dragging the edge of its header, between 96 and 600 px, or down or up to the column's declared `[width]` when that falls outside. A column already wider than 600 px when the drag starts (the table stretched it because few columns show) can narrow from there but not grow. The host owns the widths through `[(columnWidths)]`, a map of column id to pixels, and persists it if it wants the choice kept.

```html
<ignt-table resizableColumns [data]="orders()" [(columnWidths)]="columnWidths">
  <ignt-table-column key="orderId" header="Order ID" columnType="primary" />
  <ignt-table-column key="channel" header="Channel" />
</ignt-table>
```

| Input / output     | Type                                            | Description                                                   |
| ------------------ | ----------------------------------------------- | ------------------------------------------------------------- |
| `resizableColumns` | `input(false, { transform: booleanAttribute })` | Turns the drag handles on; table layout only                  |
| `columnWidths`     | `model<Readonly<Record<string, number>>>({})`   | Widths by column id; read only while `resizableColumns` is on |

- **Every edge between two columns gets a handle** (`ignt-table-column-resizer`, `role="separator"`), the sticky primary column included; the action column has none, and neither does a column without `key`, whose generated id is set per instance, so it is not stable across page loads and could not keep a stored width. The table's outer edges have none either: the last column resizes from the edge before it, as the first column has no edge before it. An edge is grabbed through two halves of 12 px, together a full touch target (`--fv-size-touch-target-minimum`), so it reacts as far from either side: the focusable separator at the inline end of the column's own cell, and a pointer-only handle (`edge="start"`, `aria-hidden`) at the inline start of the next header cell, which resizes the column before it (the header view's `leadingResize`). Each half stays inside its own cell, within the header padding, because the next sticky cell paints over anything hanging into it. On hover, drag and focus a small button with the `arrows-left-right` icon (regular, like the sort icons) sits centred on the line, as Design chose; the hovered cell is lifted above its neighbours meanwhile, never above the sticky primary cell (a cell scrolled under it would paint its label over it; the primary cell's edge grabbed from the next cell shows the button from the primary cell's own half), and header labels end in an ellipsis so nothing else spills over. The button takes no pointer, and a press that does not move resizes nothing. It announces its width (`aria-valuenow`), measured on focus for a browser-sized column.
- **Keyboard:** Tab to the handle, ArrowLeft / ArrowRight move the edge 16 px, Shift 48 px. RTL flips the direction.
- **A drag rebuilds nothing until it ends.** While the pointer moves the handle reports the width (`dragged`), which the table keeps in a signal read only by the header cell's width and the table's width variables, and it emits the width once on release (`resized`), so a 50-row table does not rebuild its rows on every pixel. The table renders the stored width in the same pass that drops the drag's widths, so it never paints a frame with the old ones. A release within 3 px of where the drag started emits nothing. Escape, a cancelled or lost pointer (`pointercancel`, `lostpointercapture`), turning `isLoading` on or removing the column mid-drag put the column back and emit nothing.
- **The table's layers are its own.** `.ignt-table__scroll` sets `isolation: isolate`, so the `z-index` values inside the table (sticky cells, the primary header cell at 5, a hovered header cell at 4, the handle at 1) only order the table's own cells and never compete with the page. They are local layers, not page layers, so they stay plain numbers instead of the `--fv-z-index-*` tokens, which are page layers (`raised`, `sticky`, `dropdown`…) that would not order cells within one table.
- **A width the user gives wins over the column's `[width]`**, kept above the column's min; it may pass 600 px when the drag started from a wider column (capped at 4000 px, against corrupt stored values). A declared `[width]` renders as declared, even outside 96–600 px, and widens the bounds to include it, so the column never jumps when a drag starts. A column with neither stays browser-sized and shares the free space.
- **The table never squeezes a column to nothing.** A resizable table takes as minimum width its sized columns plus 120 px per unsized one (`--ignt-table-min-width`, set on the host), so widening a column past the free space scrolls the table sideways. Once every visible column has a width, the table is exactly their sum (`--ignt-table-width`; every host defaults both, so a table nested in a resizable one never takes them) and leaves the free space on its right, also while the last column without a width is dragged, as the ticket allows: stretched columns would jump on the first drag and store a width the user never saw.
- **Reset:** on a resizable table, the "Columns" panel (`columnsConfig`) adds "Reset column widths" to its footer, disabled while no column has a width of its own. Like "Clear filters" it acts at once: it empties `columnWidths` and closes the panel, leaving the switches as applied.
- **Not while loading:** with `isLoading` on, the handles keep their line but take no pointer, key or focus (`aria-disabled`), as the sort buttons are disabled meanwhile.
- **Card view has nothing to resize**: below the mobile breakpoint the handles are not rendered.

**Storybook:** **`ResizeColumns`** in [`table-columns.stories.ts`](../../ignite-storybook/src/table/table-columns.stories.ts).

### Translations

Provide `IGNT_TABLE_TRANSLATIONS` on the host component (or a parent) when using search, filter, or active filters. Keys merge with [`DEFAULT_TABLE_TRANSLATIONS`](src/lib/models/ignt-table-translations-token.ts).

| Key                          | Used by                                | Default                                              |
| ---------------------------- | -------------------------------------- | ---------------------------------------------------- |
| `clearAllLabel`              | Active filters bar                     | `'Clear all'`                                        |
| `columnsLabel`               | Columns button                         | `'Columns'`                                          |
| `columnsPanelTitle`          | Columns panel title                    | `'Manage columns'`                                   |
| `columnsFixedTitle`          | Columns panel fixed section title      | `'Fixed Columns'`                                    |
| `columnsFlexibleTitle`       | Columns panel toggleable section title | `'Flexible Columns'`                                 |
| `columnsShowAllLabel`        | Columns panel bulk button              | `'Show all'`                                         |
| `columnsHideAllLabel`        | Columns panel bulk button (all shown)  | `'Hide all'`                                         |
| `columnsApplyLabel`          | Columns panel apply button             | `'Apply changes'`                                    |
| `columnsResetWidthsLabel`    | Columns panel reset button (resizable) | `'Reset column widths'`                              |
| `resizeColumnAriaLabel`      | Column resize handle                   | `(column) => 'Resize the {column} column'`           |
| `columnsSearchLabel`         | Columns panel search placeholder       | `'Search for columns'`                               |
| `columnsNoMatchLabel`        | Columns panel, no column matches       | `'No columns found'`                                 |
| `columnsKeepOneVisibleLabel` | Columns panel, why Apply is disabled   | `'At least one column must stay visible'`            |
| `filterLabel`                | Filter button (no active filters)      | `'Filters'`                                          |
| `filterActiveButtonLabel`    | Full filter button label when active   | `(count) => \`Filters \| ${count} active\``          |
| `searchLabel`                | Search field                           | `'Search by'`                                        |
| `sortColumnAriaLabel`        | Sortable header button                 | `(params) => 'Sort by {column}, {direction}'`        |
| `emptyMessage`               | Empty table state                      | `'No data'`                                          |
| `loadMoreLabel`              | Load-more button                       | `'Load more'`                                        |
| `selectAllRowsAriaLabel`     | Header checkbox (`selectable`)         | `'Select all rows on this page'`                     |
| `selectRowAriaLabel`         | Row checkbox                           | `(label) => 'Select row {label}'`                    |
| `selectedCount`              | Bulk bar count and live region         | `(count) => '{count} selected'`                      |
| `clearSelectionLabel`        | Bulk bar clear button                  | `'Clear selection'`                                  |
| `moreBulkActionsLabel`       | Bulk bar overflow menu button          | `'More actions'`                                     |
| `loadMoreCount`              | Loaded count without `totalRowCount`   | `(shown) => 'Showing {shown}'`                       |
| `loadMoreCountOf`            | Loaded count with `totalRowCount`      | `({ shown, total }) => 'Showing {shown} of {total}'` |
| `loadMoreAnnouncement`       | Live region after a chunk is added     | `(count) => '{count} more rows loaded'`              |

Example with `@ngx-translate/core`:

```typescript
providers: [
  {
    deps: [TranslateService],
    multi: true,
    provide: IGNT_TABLE_TRANSLATIONS,
    useFactory: (translate: TranslateService): Signal<IgntTableTranslations> =>
      signal({
        clearAllLabel: String(translate.instant('common.filter.clearAll')),
        emptyMessage: String(translate.instant('myFeature.tableEmptyMessage')),
        filterLabel: String(translate.instant('common.filter.label')),
        filterActiveButtonLabel: (count) => String(translate.instant('common.filter.activeButtonLabel', { count })),
        searchLabel: String(translate.instant('myFeature.tableSearchLabel')),
      }),
  },
],
```

---

## Responsibilities

| Layer                | Owns                                                                                        | Does not own                                                                                  |
| -------------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| **`@ignite/table`**  | Rendering toolbar, pills, table rows, sortable headers; opening side panel; emitting events | Filter state, API queries, pill id semantics, side-panel form logic, server-side data refetch |
| **Feature consumer** | Store/query state, `appliedFilters` builder, removal/clear utils, filter panel component    | Table row rendering internals                                                                 |

**Design system rule:** Do not add analytics (`[trackClick]`, `[trackView]`, `@fz/fz-tracking`) inside `projects/ignite/**`. Instrument in the consuming feature if needed.

---

## Integrating active filters in a feature

Filter state, side-panel forms, and pill semantics belong to the **consuming feature**. The library only renders UI and emits events.

| Resource                          | Purpose                                                                                                                                                                        |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Storybook **`WithActiveFilters`** | Interactive library demo — side panel, `appliedFilters`, pill removal, Clear all ([`table.component.stories.ts`](../../ignite-storybook/src/table/table.component.stories.ts)) |
| Skill `using-ignite-fever`        | Step-by-step integration workflow                                                                                                                                              |
| `table-filters-examples.md` in it | Storybook walkthrough + full feature example (`@fz/fz-shop-products`)                                                                                                          |

Storybook **`WithFilterToolbar`** covers the filter button and side panel only (no active pills).

---

## Testing hooks

Active filters expose stable `data-testid` attributes for component and E2E tests:

| testid                            | Element                                |
| --------------------------------- | -------------------------------------- |
| `ignt-table-active-filters`       | Pills container (hidden when no pills) |
| `ignt-table-active-filters-clear` | "Clear all" button                     |
| `ignt-table-toolbar`              | Toolbar wrapper                        |
| `ignt-table-load-more`            | Load-more footer (count and button)    |
| `ignt-table-load-more-button`     | "Load more" button                     |
| `ignt-table-load-more-count`      | Loaded count                           |
| `ignt-table-filter`               | Filter button (in filter component)    |

Unit specs for the library live next to sources (`*.spec.ts`). Feature specs should mock the store and assert pill visibility/removal via these testids.

---

## Related

- Storybook: [`projects/ignite-storybook/src/table/`](../../ignite-storybook/src/table/) — **`WithActiveFilters`** (full pills demo), **`WithFilterToolbar`** (side panel only), **`WithClientSideSorting`**, **`WithServerSideSorting`**; **`WithLoadMore`**, **`WithLoadMoreAndTotal`**, **`WithAutoLoad`** under Table / Load More
- Integration skill: `using-ignite-fever` (its table-filters reference)
