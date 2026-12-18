import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';

import { IgntIconComponent } from '@ignite/icon';

import {
  IGNT_TABLE_COLUMN_DRAG_THRESHOLD,
  IGNT_TABLE_COLUMN_KEYBOARD_STEP,
  IGNT_TABLE_DEFAULT_COLUMN_WIDTH_BOUNDS,
  IGNT_TABLE_UNSIZED_COLUMN_MIN_WIDTH,
  igntTableClampColumnWidth,
  igntTableColumnWidthBoundsFrom,
  type IgntTableColumnDrag,
  type IgntTableColumnWidthBounds,
} from '../utils/table-column-width.util';

/**
 * Drag handle on a column edge. While the user drags, it reports the width on every pointer move (`dragged`), which the
 * table renders without rebuilding; on release (or on an arrow key) it emits the new width once (`resized`). A release within the drag
 * threshold of where the drag started emits nothing, so a click, a tap or a drag brought back never fixes the width of a
 * flexible column. Escape, a cancelled pointer, `disabled` or the handle's removal end a drag without emitting and put
 * the column back. Works with a mouse, a finger or a pen, and from the keyboard.
 *
 * Each edge gets two halves so it reacts as far from either side: `edge="end"` sits in the column's own header cell
 * and is the focusable separator; `edge="start"` sits in the next header cell, where the previous cell could not reach
 * because the next one paints over it, and resizes the column before it, for the pointer only.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(click)': '$event.stopPropagation()',
    '(focus)': 'onFocus()',
    '(keydown)': 'onKeydown($event)',
    '(pointerdown)': 'onPointerDown($event)',
    '[attr.aria-disabled]': 'isSeparator() && disabled() ? "true" : null',
    '[attr.aria-hidden]': 'isSeparator() ? null : "true"',
    '[attr.aria-label]': 'isSeparator() ? ariaLabel() : null',
    '[attr.aria-orientation]': 'isSeparator() ? "vertical" : null',
    '[attr.aria-valuemax]': 'isSeparator() ? currentBounds().max : null',
    '[attr.aria-valuemin]': 'isSeparator() ? widthBounds().min : null',
    '[attr.aria-valuenow]': 'currentWidth()',
    '[attr.role]': 'isSeparator() ? "separator" : null',
    '[attr.tabindex]': 'isSeparator() && !disabled() ? 0 : null',
    '[class.ignt-table-column-resizer--disabled]': 'disabled()',
    '[class.ignt-table-column-resizer--enabled]': 'enabled()',
    '[class.ignt-table-column-resizer--start]': 'edge() === "start"',
  },
  imports: [IgntIconComponent],
  selector: 'ignt-table-column-resizer',
  standalone: true,
  styleUrl: './ignt-table-column-resizer.component.scss',
  templateUrl: './ignt-table-column-resizer.component.html',
})
export class IgntTableColumnResizerComponent {
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
  #endDrag: ((reportEnd: boolean) => void) | null = null;

  readonly ariaLabel = input<string | null>(null);
  /** Keeps the line but ignores the pointer and the keyboard, as the sort buttons do while the table loads. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Which side of its header cell the handle sits on; `start` resizes the column before the cell. */
  readonly edge = input<'end' | 'start'>('end');
  /** Renders nothing and ignores input while false. The table only renders the handle on resizable columns, with it on. */
  readonly enabled = input(false, { transform: booleanAttribute });
  /** Every other visible column has a width: the table is sized to its columns, so a drag resizes the table with it. */
  readonly othersSized = input(false, { transform: booleanAttribute });
  readonly width = input<number | undefined>(undefined);
  readonly widthBounds = input<IgntTableColumnWidthBounds>(IGNT_TABLE_DEFAULT_COLUMN_WIDTH_BOUNDS);
  /** The widths of a drag on every pointer move, and `null` once it ends, released or cancelled, unless the handle is removed. */
  readonly dragged = output<IgntTableColumnDrag | null>();
  /** New width in pixels, once per drag or key press. */
  readonly resized = output<number>();

  /** Rendered width read when the handle takes focus, so a browser-sized column still announces a value. */
  readonly #measuredWidth = signal<number | null>(null);
  protected readonly isSeparator = computed(() => this.enabled() && this.edge() === 'end');
  protected readonly currentWidth = computed(() => (this.isSeparator() ? (this.width() ?? this.#measuredWidth()) : null));
  protected readonly currentBounds = computed(() => igntTableColumnWidthBoundsFrom(this.widthBounds(), this.currentWidth() ?? Number.NaN));

  constructor() {
    effect(() => {
      if (this.disabled()) untracked(() => this.#endDrag?.(true));
    });
    // A removed handle reports nothing: its outputs no longer reach the table, which drops the drag on its own.
    inject(DestroyRef).onDestroy(() => this.#endDrag?.(false));
  }

  protected onFocus(): void {
    const cell = this.#cell();
    if (!this.enabled() || this.disabled() || cell === null) return;
    const width = cell.getBoundingClientRect().width;
    this.#measuredWidth.set(igntTableClampColumnWidth(width, igntTableColumnWidthBoundsFrom(this.widthBounds(), width)));
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (!this.isSeparator() || this.disabled() || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    event.preventDefault();
    event.stopPropagation();
    const step = (event.shiftKey ? 3 : 1) * IGNT_TABLE_COLUMN_KEYBOARD_STEP;
    const grows = (event.key === 'ArrowRight') !== this.#isRtl();
    const current = this.#cellWidth();
    const next = igntTableClampColumnWidth(current + (grows ? step : -step), igntTableColumnWidthBoundsFrom(this.widthBounds(), current));
    if (grows ? next > current : next < current) this.resized.emit(next);
  }

  protected onPointerDown(event: PointerEvent): void {
    const cell = this.#cell();
    if (!this.enabled() || this.disabled() || cell === null || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    this.#endDrag?.(true);
    const host = this.#host.nativeElement;
    const startX = event.clientX;
    const startWidth = cell.getBoundingClientRect().width;
    const bounds = igntTableColumnWidthBoundsFrom(this.widthBounds(), startWidth);
    const direction = this.#isRtl() ? -1 : 1;
    let width = igntTableClampColumnWidth(startWidth, bounds);
    let moved = false;
    // The table's minimum width only follows committed widths, so the drag keeps it in step: the other columns keep
    // their share and the table scrolls instead of squeezing them until release.
    const table = cell.closest('table');
    const startMinWidth = table === null ? 0 : parseFloat(getComputedStyle(table).minWidth) || 0;
    const fitsColumns = this.othersSized();
    const ownShare = this.width() ?? IGNT_TABLE_UNSIZED_COLUMN_MIN_WIDTH;

    const listeners = new AbortController();
    const onMove = (move: PointerEvent): void => {
      moved ||= Math.abs(move.clientX - startX) >= IGNT_TABLE_COLUMN_DRAG_THRESHOLD;
      if (!moved) return;
      width = igntTableClampColumnWidth(startWidth + (move.clientX - startX) * direction, bounds);
      this.dragged.emit({ sizesTable: fitsColumns, tableMinWidth: table === null ? null : startMinWidth - ownShare + width, width });
    };
    const stop = (): void => {
      listeners.abort();
      this.#endDrag = null;
    };
    const end = (reportEnd: boolean): void => {
      stop();
      if (moved && reportEnd) this.dragged.emit(null);
    };
    const cancel = (): void => {
      end(true);
    };
    const onRelease = (): void => {
      if (!moved || Math.abs(width - startWidth) < IGNT_TABLE_COLUMN_DRAG_THRESHOLD) {
        cancel();
        return;
      }
      stop();
      // The committed width goes first, so the table renders it in the same pass that drops the drag's widths.
      this.resized.emit(width);
      this.dragged.emit(null);
    };
    const onKeydown = (keydown: KeyboardEvent): void => {
      if (keydown.key !== 'Escape') return;
      keydown.preventDefault();
      keydown.stopPropagation();
      cancel();
    };

    host.setPointerCapture(event.pointerId);
    const options = { signal: listeners.signal };
    host.addEventListener('pointermove', onMove, options);
    host.addEventListener('pointerup', onRelease, options);
    host.addEventListener('pointercancel', cancel, options);
    host.addEventListener('lostpointercapture', cancel, options);
    host.ownerDocument.addEventListener('keydown', onKeydown, { ...options, capture: true });
    this.#endDrag = end;
  }

  /** Header cell of the column the handle resizes: its own, or the one before it for a start-edge handle. */
  #cell(): HTMLElement | null {
    const ownCell = this.#host.nativeElement.closest('th');
    if (this.edge() === 'end') return ownCell;
    const previous = ownCell?.previousElementSibling;
    return previous instanceof HTMLElement ? previous : null;
  }

  #cellWidth(): number {
    return this.width() ?? this.#cell()?.getBoundingClientRect().width ?? this.widthBounds().min;
  }

  #isRtl(): boolean {
    return getComputedStyle(this.#host.nativeElement).direction === 'rtl';
  }
}
