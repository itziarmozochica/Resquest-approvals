import {
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
  type ElementRef,
  type Signal,
} from '@angular/core';

import type { IgntButtonIcon } from '../actions/button/models/button.model';
import { IgntIconButtonComponent } from '../actions/icon-button/icon-button.component';
import type { I18nDirection } from '../core/models/i18n-direction.model';
import { I18N_DIRECTION } from '../core/tokens/i18n-direction.token';
import type { IgntPaginationItem } from './models/pagination-item.model';
import type { IgntPaginationDirection, IgntPaginationVariant } from './models/pagination.model';
import { IgntPaginationTranslationsDirective } from './pagination-translations.directive';
import { buildPaginationSlots } from './utils/pagination-slots.util';

/**
 * Moves through a paged set of items: previous and next arrows with either a "1 - 10 of 41" range or the page numbers,
 * and an optional page size selector. It renders a `nav` landmark and holds no state: the parent owns `pageIndex` and
 * `pageSize` and updates them from the outputs.
 *
 * `pageIndex` is 0-based. `ignt-table` renders this component in its toolbar.
 *
 * Both `pageChange` and `pageIndexChange` fire on an arrow press. `pageChange` says which arrow was pressed;
 * `pageIndexChange` says which page is requested and is the one to listen to unless you need the direction.
 *
 * ### When to use
 * - A list, a card grid or a native table that shows one page of a larger set
 * - A "1 - 10 of 41" range with previous and next arrows above or below a list (`range`)
 * - A set the user jumps through by page number (`numbered`)
 * - A page size choice next to the pager (`pageSizeOptions`)
 *
 * ### When NOT to use
 * - A table that pages its own rows → [Table](?path=/docs/components-table--docs) instead, which renders this pagination for you
 * - A "load more" button for a cursor-based feed, which has no page numbers or total
 *
 * ### Related
 * **Alternatives**
 * - [Table](?path=/docs/components-table--docs): pages its rows with this pagination in its toolbar (`hasPagination`)
 * - [Progress Stepper](?path=/docs/components-progress-stepper--docs): moves through the steps of a flow, not through a data set
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [IgntPaginationTranslationsDirective],
  imports: [IgntIconButtonComponent],
  selector: 'ignt-pagination',
  standalone: true,
  styleUrl: './pagination.component.scss',
  templateUrl: './pagination.component.html',
})
export class IgntPaginationComponent {
  static readonly arrowIcons: Record<I18nDirection, { next: IgntButtonIcon; previous: IgntButtonIcon }> = {
    ltr: { next: { name: 'chevron-right', variant: 'solid' }, previous: { name: 'chevron-left', variant: 'solid' } },
    rtl: { next: { name: 'chevron-left', variant: 'solid' }, previous: { name: 'chevron-right', variant: 'solid' } },
  };

  readonly #direction = inject(I18N_DIRECTION);

  /**
   * 0-based index of the current page.
   */
  readonly pageIndex = input.required<number>();

  /**
   * Number of items per page.
   */
  readonly pageSize = input.required<number>();

  /**
   * Total number of items across all pages.
   */
  readonly totalRowCount = input.required<number>();

  /**
   * Accessible name of the pagination landmark, for a page that shows more than one pagination (for example
   * "Orders pages"). Falls back to the `navigationLabel` translation.
   */
  readonly ariaLabel = input<string | undefined>();

  /**
   * When true, every control is disabled, for example while the next page loads.
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Choices of the page size selector. Empty by default, which hides the selector.
   */
  readonly pageSizeOptions = input<readonly number[]>([]);

  /**
   * Layout of the pagination.
   * - `range` — default, "1 - 10 of 41" with the arrows.
   * - `numbered` — the page numbers between the arrows, with the current page marked.
   */
  readonly variant = input<IgntPaginationVariant>('range');

  /**
   * Emitted when the user presses an arrow. The payload is the direction. Not emitted for a page number.
   */
  readonly pageChange = output<IgntPaginationDirection>();

  /**
   * Emitted when the user asks for another page, by an arrow or a page number. The payload is the 0-based index of
   * the requested page, always inside the existing pages.
   */
  readonly pageIndexChange = output<number>();

  /**
   * Emitted when the user picks a page size. The payload is the chosen size.
   */
  readonly pageSizeChange = output<number>();

  protected readonly translations = inject(IgntPaginationTranslationsDirective).translations;

  protected readonly pageSizeSelect = viewChild<ElementRef<HTMLSelectElement>>('pageSizeSelect');

  readonly #selectSync = signal(0);

  readonly #pageCount: Signal<number> = computed(() =>
    this.pageSize() > 0 ? Math.max(1, Math.ceil(this.totalRowCount() / this.pageSize())) : 1,
  );

  readonly #canNextPage = computed(() => (this.pageIndex() + 1) * this.pageSize() < this.totalRowCount());

  readonly #canPreviousPage = computed(() => this.pageIndex() > 0);

  protected readonly arrows = computed(() => IgntPaginationComponent.arrowIcons[this.#direction()]);

  protected readonly items: Signal<IgntPaginationItem[]> = computed(() => {
    const translations = this.translations();
    const disabled = this.disabled();

    return buildPaginationSlots(this.#pageCount(), this.pageIndex()).map(slot => ({
      ariaCurrent: slot.isCurrent ? 'page' : null,
      ariaHidden: slot.isEllipsis ? 'true' : null,
      ariaLabel: slot.isEllipsis ? null : translations.pageLabel(slot.index + 1),
      disabled: disabled || slot.isEllipsis,
      id: slot.id,
      index: slot.index,
      isCurrent: slot.isCurrent,
      isEllipsis: slot.isEllipsis,
      testId: slot.isEllipsis ? 'ignt-pagination-ellipsis' : 'ignt-pagination-page',
      text: slot.isEllipsis ? '…' : String(slot.index + 1),
    }));
  });

  protected readonly navigationLabel = computed(() => this.ariaLabel() ?? this.translations().navigationLabel);

  protected readonly previousDisabled = computed(() => this.disabled() || !this.#canPreviousPage());

  protected readonly nextDisabled = computed(() => this.disabled() || !this.#canNextPage());

  protected readonly hasPageSizeSelector = computed(() => this.pageSizeOptions().length > 0);

  protected readonly wraps = computed(() => this.variant() === 'numbered' || this.hasPageSizeSelector());

  protected readonly sizeChoices: Signal<number[]> = computed(() => {
    const options = this.pageSizeOptions();
    const size = this.pageSize();
    return options.includes(size) || size <= 0 ? [...options] : [...options, size].sort((first, second) => first - second);
  });

  readonly #paginationEnd = computed(() => Math.min((this.pageIndex() + 1) * this.pageSize(), this.totalRowCount()));

  readonly #paginationStart = computed(() => Math.min(this.pageIndex() * this.pageSize() + 1, this.#paginationEnd()));

  protected readonly rangeLabel = computed(() =>
    this.translations().rangeLabel({ from: this.#paginationStart(), to: this.#paginationEnd(), total: this.totalRowCount() }),
  );

  constructor() {
    afterRenderEffect(() => {
      this.#selectSync();
      const select = this.pageSizeSelect()?.nativeElement;
      const size = String(this.pageSize());
      this.sizeChoices();
      if (select && select.value !== size) {
        select.value = size;
      }
    });
  }

  protected onNext(): void {
    if (this.disabled() || !this.#canNextPage()) return;
    this.pageChange.emit('next');
    this.pageIndexChange.emit(this.pageIndex() + 1);
  }

  protected onPage(index: number): void {
    if (this.disabled() || index === this.pageIndex() || index < 0 || index >= this.#pageCount()) return;
    this.pageIndexChange.emit(index);
  }

  protected onPageSizeChange(value: string): void {
    const size = Number(value);
    this.#selectSync.update(count => count + 1);
    if (this.disabled() || !Number.isInteger(size) || size <= 0 || size === this.pageSize()) return;
    this.pageSizeChange.emit(size);
  }

  protected onPrevious(): void {
    if (this.disabled() || !this.#canPreviousPage()) return;
    this.pageChange.emit('previous');
    this.pageIndexChange.emit(this.pageIndex() - 1);
  }
}
