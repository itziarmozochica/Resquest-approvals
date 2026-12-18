import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  model,
  signal,
  viewChild,
  type TemplateRef,
} from '@angular/core';

import { IgntButtonComponent, type IgntButtonIcon } from '@ignite/common/button';
import {
  IgntDialogContentComponent,
  IgntDialogFooterComponent,
  IgntDialogHeaderComponent,
  IgntDialogService,
  type IgntDialogRef,
} from '@ignite/common/dialog';
import { IgntFormFieldComponent, type IgntFormFieldIcon } from '@ignite/common/form-field';
import { IgntInputDirective } from '@ignite/common/input';
import { IgntSwitchComponent } from '@ignite/common/switch';
import { IgntTagComponent } from '@ignite/common/tag';

import type { IgntTableManagedColumn } from '../models';
import { IgntTableTranslationsDirective } from '../table-translations.directive';
import { igntTableHiddenColumnIds, igntTableNormalizeSearch } from '../utils/table-column-visibility.util';

/**
 * "Columns" button and the side panel it opens, where the user shows or hides the table's columns.
 * Changes stay a draft until "Apply changes"; closing the panel any other way discards them. On a resizable table the
 * footer also offers "Reset column widths", which, like "Clear filters" in a filters panel, acts at once and closes it.
 * Only `ignt-table` renders it, in its toolbar, when the host passes `columnsConfig`.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [IgntTableTranslationsDirective],
  imports: [
    IgntButtonComponent,
    IgntDialogContentComponent,
    IgntDialogFooterComponent,
    IgntDialogHeaderComponent,
    IgntFormFieldComponent,
    IgntInputDirective,
    IgntSwitchComponent,
    IgntTagComponent,
  ],
  selector: 'ignt-table-columns',
  standalone: true,
  styleUrl: './ignt-table-columns.component.scss',
  templateUrl: './ignt-table-columns.component.html',
})
export class IgntTableColumnsComponent {
  readonly #dialogService = inject(IgntDialogService);
  readonly #translations = inject(IgntTableTranslationsDirective).translations;
  #dialogRef: IgntDialogRef | null = null;

  readonly hiddenColumnIds = model.required<readonly string[]>();
  /** Ids the table really hides: it keeps one data column shown even when `hiddenColumnIds` names them all. */
  readonly appliedHiddenColumnIds = input.required<readonly string[]>();
  /** The table's data columns, in declaration order. */
  readonly columns = input.required<readonly IgntTableManagedColumn[]>();
  /** Widths the user gave the columns; "Reset column widths" empties them. */
  readonly columnWidths = model<Readonly<Record<string, number>>>({});
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The table lets the user resize columns, so the panel offers to reset their widths. */
  readonly resizable = input(false, { transform: booleanAttribute });

  protected readonly sidePanel = viewChild.required<TemplateRef<unknown>>('columnsSidePanel');
  protected readonly columnsIcon: IgntButtonIcon = { name: 'table-columns', variant: 'solid' };
  protected readonly translations = this.#translations;
  readonly #draftHiddenIds = signal<ReadonlySet<string>>(new Set());

  protected readonly fixedColumns = computed(() => this.columns().filter(column => !column.hideable));
  protected readonly toggleableColumns = computed(() => this.columns().filter(column => column.hideable));
  protected readonly draftVisibleIds = computed<ReadonlySet<string>>(
    () =>
      new Set(
        this.toggleableColumns()
          .filter(column => !this.#draftHiddenIds().has(column.id))
          .map(column => column.id),
      ),
  );
  readonly #searchTerm = signal('');
  protected readonly searchTerm = this.#searchTerm.asReadonly();
  protected readonly searchIcon: IgntFormFieldIcon = { name: 'search', variant: 'light' };
  protected readonly matchingColumns = computed(() => {
    const term = igntTableNormalizeSearch(this.#searchTerm());
    return term === ''
      ? this.toggleableColumns()
      : this.toggleableColumns().filter(column => igntTableNormalizeSearch(column.label).includes(term));
  });
  protected readonly shownCount = computed(() => this.toggleableColumns().filter(column => this.draftVisibleIds().has(column.id)).length);
  protected readonly countLabel = computed(() => `${this.shownCount()} / ${this.toggleableColumns().length}`);
  protected readonly allShown = computed(() => this.shownCount() === this.toggleableColumns().length);
  protected readonly canApply = computed(() => this.fixedColumns().length > 0 || this.shownCount() > 0);
  /** Read out by the panel's live region: no column matches the search, or why Apply is disabled. */
  protected readonly statusMessages = computed(() => [
    ...(this.matchingColumns().length === 0 ? [{ id: 'empty', text: this.#translations().columnsNoMatchLabel }] : []),
    ...(this.canApply() ? [] : [{ id: 'keep-one', text: this.#translations().columnsKeepOneVisibleLabel }]),
  ]);
  protected readonly canResetWidths = computed(() => this.resizable());
  protected readonly hasCustomWidths = computed(() => Object.keys(this.columnWidths()).length > 0);
  protected readonly toggleAllLabel = computed(() =>
    this.allShown() ? this.#translations().columnsHideAllLabel : this.#translations().columnsShowAllLabel,
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => this.#dialogRef?.close());
  }

  protected apply(): void {
    if (!this.canApply()) return;
    this.hiddenColumnIds.set(
      igntTableHiddenColumnIds({
        columns: this.columns(),
        currentHiddenColumnIds: this.hiddenColumnIds(),
        visibleColumnIds: this.draftVisibleIds(),
      }),
    );
    this.#dialogRef?.close();
    this.#dialogRef = null;
  }

  protected open(): void {
    if (this.disabled()) return;
    this.#searchTerm.set('');
    this.#draftHiddenIds.set(new Set(this.appliedHiddenColumnIds()));
    this.#dialogRef = this.#dialogService.openSidePanel(this.sidePanel());
  }

  protected resetWidths(): void {
    this.columnWidths.set({});
    this.#dialogRef?.close();
    this.#dialogRef = null;
  }

  protected search(term: string): void {
    this.#searchTerm.set(term);
  }

  protected setColumnVisible(columnId: string, visible: boolean): void {
    const next = new Set(this.#draftHiddenIds());
    if (visible) next.delete(columnId);
    else next.add(columnId);
    this.#draftHiddenIds.set(next);
  }

  protected toggleAll(): void {
    this.#draftHiddenIds.set(this.allShown() ? new Set(this.toggleableColumns().map(column => column.id)) : new Set());
  }
}
