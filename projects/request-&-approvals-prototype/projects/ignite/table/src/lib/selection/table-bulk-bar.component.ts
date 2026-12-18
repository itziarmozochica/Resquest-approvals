import {
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';

import { IgntButtonComponent, type IgntButtonIcon } from '@ignite/common/button';
import { IgntIconButtonComponent } from '@ignite/common/icon-button';
import { IgntMenuComponent, IgntMenuItemComponent, IgntMenuTriggerForDirective, type IgntMenuItemSentiment } from '@ignite/common/menu';

import { IgntTableTranslationsDirective } from '../table-translations.directive';
import type { IgntTableBulkActionComponent } from './table-bulk-action.component';
import { igntIsSameTableBulkBarLayout, igntTableBulkBarFittingCount, type IgntTableBulkBarLayout } from './table-bulk-bar-overflow.util';

/**
 * The bar shown above the rows while the selection is not empty: the count, the host's actions, the host's extra
 * content and a clear button at the end. It shows at most `maxActionControls` controls: every action when there are
 * that many or fewer, otherwise one fewer and an ellipsis menu with the rest. When the row is too narrow for them, the
 * actions that do not fit move into the menu as well.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.ignt-table-bulk-bar--compact]': 'compact()' },
  imports: [IgntButtonComponent, IgntIconButtonComponent, IgntMenuComponent, IgntMenuItemComponent, IgntMenuTriggerForDirective],
  selector: 'ignt-table-bulk-bar',
  standalone: true,
  styleUrl: './table-bulk-bar.component.scss',
  templateUrl: './table-bulk-bar.component.html',
})
export class IgntTableBulkBarComponent {
  static readonly maxActionControls = 4;

  readonly #translations = inject(IgntTableTranslationsDirective).translations;
  readonly #destroyRef = inject(DestroyRef);

  readonly count = input.required<number>();
  readonly actions = input<readonly IgntTableBulkActionComponent[]>([]);
  /** Narrow layout (card view): the count and the clear on the first line, the actions on the second. */
  readonly compact = input(false, { transform: booleanAttribute });

  readonly cleared = output();

  protected readonly clearIcon: IgntButtonIcon = { name: 'times', variant: 'solid' };
  protected readonly moreIcon: IgntButtonIcon = { name: 'ellipsis-v', variant: 'solid' };

  protected readonly clearLabel = computed(() => this.#translations().clearSelectionLabel);
  protected readonly countLabel = computed(() => this.#translations().selectedCount(this.count()));
  protected readonly moreLabel = computed(() => this.#translations().moreBulkActionsLabel);

  protected readonly actionList = viewChild.required<string, ElementRef<HTMLElement>>('actionList', { read: ElementRef });
  protected readonly actionButtons = viewChildren<string, ElementRef<HTMLElement>>('actionButton', { read: ElementRef });
  protected readonly moreButton = viewChild<string, ElementRef<HTMLElement>>('moreButton', { read: ElementRef });

  readonly #layout = signal<IgntTableBulkBarLayout | null>(null, { equal: igntIsSameTableBulkBarLayout });

  /** The actions that may show as buttons: all of them up to the cap, otherwise one fewer to leave room for More. */
  protected readonly candidates = computed(() => {
    const actions = this.actions();
    const { maxActionControls } = IgntTableBulkBarComponent;

    return actions.length <= maxActionControls ? actions : actions.slice(0, maxActionControls - 1);
  });
  /** How many candidates show as buttons: the ones that fit in the row, in order. */
  protected readonly visibleCount = computed(() => {
    const candidates = this.candidates();
    const layout = this.#layout();

    if (layout?.widths.length !== candidates.length) {
      return candidates.length;
    }

    return igntTableBulkBarFittingCount(layout, candidates.length < this.actions().length);
  });
  protected readonly overflowItems = computed(() =>
    this.actions()
      .slice(this.visibleCount())
      .map(action => ({ action, sentiment: action.sentiment() === 'danger' ? ('danger' satisfies IgntMenuItemSentiment) : undefined })),
  );

  constructor() {
    const observer =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(() => {
            this.#layout.set(untracked(() => this.#measureLayout()));
          });

    afterRenderEffect({
      earlyRead: () => {
        for (const action of this.candidates()) {
          action.label();
        }

        return untracked(() => this.#measureLayout());
      },
      write: layout => {
        this.#layout.set(layout());
      },
    });

    afterRenderEffect(() => {
      const buttons = this.actionButtons();
      const more = this.moreButton()?.nativeElement;

      if (observer === null) {
        return;
      }
      observer.disconnect();
      observer.observe(this.actionList().nativeElement);
      if (more !== undefined) {
        observer.observe(more);
      }
      buttons.forEach(button => {
        observer.observe(button.nativeElement);
      });
    });

    this.#destroyRef.onDestroy(() => {
      observer?.disconnect();
    });
  }

  #measureLayout(): IgntTableBulkBarLayout | null {
    const more = this.moreButton()?.nativeElement;

    if (more === undefined) {
      return null;
    }
    const list = this.actionList().nativeElement;

    return {
      availableWidth: list.clientWidth,
      gap: Number.parseFloat(getComputedStyle(list).columnGap) || 0,
      moreWidth: more.offsetWidth,
      widths: this.actionButtons().map(button => button.nativeElement.offsetWidth),
    };
  }
}
