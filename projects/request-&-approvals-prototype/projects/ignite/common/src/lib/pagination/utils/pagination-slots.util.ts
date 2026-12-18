import type { IgntPaginationSlot } from '../models/pagination-item.model';

const maxVisiblePages = 7;
const edgeWindow = 4;

export function buildPaginationSlots(pageCount: number, pageIndex: number): IgntPaginationSlot[] {
  const page = (index: number): IgntPaginationSlot => ({ id: `page-${index}`, index, isCurrent: index === pageIndex, isEllipsis: false });
  const ellipsis = (id: string): IgntPaginationSlot => ({ id, index: -1, isCurrent: false, isEllipsis: true });
  const range = (from: number, to: number): IgntPaginationSlot[] =>
    Array.from({ length: to - from + 1 }, (value, offset) => page(from + offset));
  const last = pageCount - 1;

  if (pageCount <= maxVisiblePages) {
    return range(0, last);
  }
  if (pageIndex < edgeWindow) {
    return [...range(0, edgeWindow), ellipsis('end'), page(last)];
  }
  if (pageIndex > last - edgeWindow) {
    return [page(0), ellipsis('start'), ...range(last - edgeWindow, last)];
  }
  return [page(0), ellipsis('start'), ...range(pageIndex - 1, pageIndex + 1), ellipsis('end'), page(last)];
}
