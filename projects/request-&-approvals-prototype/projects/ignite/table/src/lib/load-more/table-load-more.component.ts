import { DOCUMENT } from '@angular/common';
import {
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  viewChild,
} from '@angular/core';

import { IgntButtonComponent } from '@ignite/common/button';

import type { IgntTableLoadMoreTrigger } from '../models';
import { IgntTableTranslationsDirective } from '../table-translations.directive';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IgntButtonComponent],
  selector: 'ignt-table-load-more',
  standalone: true,
  styleUrl: './table-load-more.component.scss',
  templateUrl: './table-load-more.component.html',
})
export class IgntTableLoadMoreComponent {
  readonly #document = inject(DOCUMENT);
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly #translations = inject(IgntTableTranslationsDirective).translations;

  readonly loadedRowCount = input.required<number>();
  readonly dataReplacements = input(0);
  readonly fill = input(false, { transform: booleanAttribute });
  readonly hasMoreRows = input(false, { transform: booleanAttribute });
  readonly isLoading = input(false, { transform: booleanAttribute });
  readonly loadMoreTrigger = input<IgntTableLoadMoreTrigger>('button');
  readonly totalRowCount = input<number | undefined>();

  readonly loadMore = output();
  readonly newRowsFocusRequested = output<number>();

  protected readonly sentinelElement = viewChild<ElementRef<HTMLElement>>('sentinel');
  readonly #rowsState = computed(() => ({ count: this.loadedRowCount(), replacements: this.dataReplacements() }));
  readonly #requestedAtCount = linkedSignal<{ count: number; replacements: number }, number | undefined>({
    source: this.#rowsState,
    computation: (rows, previous) => {
      if (previous === undefined) return undefined;
      const wasReset = rows.count < previous.source.count || rows.replacements !== previous.source.replacements;

      return wasReset ? undefined : previous.value;
    },
  });
  #pendingFocus: { replacements: number; rowCount: number } | undefined;

  protected readonly announcement = computed(() => {
    const requestedAtCount = this.#requestedAtCount();
    const added = requestedAtCount === undefined ? 0 : this.loadedRowCount() - requestedAtCount;

    return added > 0 ? this.#translations().loadMoreAnnouncement(added) : '';
  });
  protected readonly countLabel = computed(() => {
    const shown = this.loadedRowCount();
    const total = this.totalRowCount();
    if (shown === 0) return '';

    return total === undefined ? this.#translations().loadMoreCount(shown) : this.#translations().loadMoreCountOf({ shown, total });
  });
  protected readonly hasFooter = computed(() => this.countLabel() !== '' || this.hasMoreRows());
  protected readonly loadMoreLabel = computed(() => this.#translations().loadMoreLabel);
  protected readonly showsSentinel = computed(() => this.loadMoreTrigger() === 'auto' && this.hasMoreRows() && !this.isLoading());

  constructor() {
    afterRenderEffect(onCleanup => {
      const sentinel = this.sentinelElement()?.nativeElement;
      const intersectionObserver = this.#document.defaultView?.IntersectionObserver;
      this.loadedRowCount();
      if (sentinel === undefined || intersectionObserver === undefined) return;
      const observer = new intersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) this.#loadWhenSentinelVisible();
      });
      observer.observe(sentinel);
      onCleanup(() => {
        observer.disconnect();
      });
    });
    afterRenderEffect(() => {
      const rowCount = this.loadedRowCount();
      const replacements = this.dataReplacements();
      const pending = this.#pendingFocus;
      if (pending === undefined) return;
      if (replacements !== pending.replacements || rowCount < pending.rowCount) {
        this.#pendingFocus = undefined;

        return;
      }
      if (rowCount === pending.rowCount) return;
      this.#pendingFocus = undefined;
      if (this.#holdsFocusOrNone()) this.newRowsFocusRequested.emit(pending.rowCount);
    });
  }

  protected onLoadMoreClick(): void {
    if (this.isLoading() || !this.hasMoreRows()) return;
    this.#pendingFocus = { replacements: this.dataReplacements(), rowCount: this.loadedRowCount() };
    this.#requestLoadMore();
  }

  #holdsFocusOrNone(): boolean {
    const active = this.#document.activeElement;

    return active === null || active === this.#document.body || this.#host.nativeElement.contains(active);
  }

  #loadWhenSentinelVisible(): void {
    if (this.isLoading() || !this.hasMoreRows() || this.#requestedAtCount() === this.loadedRowCount()) return;
    this.#requestLoadMore();
  }

  #requestLoadMore(): void {
    this.#requestedAtCount.set(this.loadedRowCount());
    this.loadMore.emit();
  }
}
