export interface IgntPaginationSlot {
  readonly id: string;
  readonly index: number;
  readonly isCurrent: boolean;
  readonly isEllipsis: boolean;
}

export interface IgntPaginationItem {
  readonly ariaCurrent: 'page' | null;
  readonly ariaHidden: 'true' | null;
  readonly ariaLabel: string | null;
  readonly disabled: boolean;
  readonly id: string;
  readonly index: number;
  readonly isCurrent: boolean;
  readonly isEllipsis: boolean;
  readonly testId: string;
  readonly text: string;
}
