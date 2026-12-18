import type { TemplateRef } from '@angular/core';

import type { IgntIconName, IgntIconVariant } from '@ignite/icon';

/**
 * Configuration for the icon shown before the label of a tab. Only the `light` and `regular` variants, so the icon never
 * outweighs the label: a `solid` icon is not allowed in a tab.
 */
export interface IgntTabIcon {
  name: IgntIconName;
  variant: Extract<IgntIconVariant, 'light' | 'regular'>;
}

/**
 * What `ignt-tabs` renders for one panel. Internal.
 */
export interface IgntTabPanelView {
  readonly id: string | null;
  readonly isHidden: boolean;
  readonly isRendered: boolean;
  readonly labelledBy: string | null;
  readonly templateRef: TemplateRef<unknown>;
  readonly value: string;
}

export interface IgntTabsMeasurement {
  readonly available: number;
  readonly more: number;
  readonly tabs: readonly number[];
}

export interface IgntTabsMoreItem {
  readonly count: number | undefined;
  readonly disabled: boolean;
  readonly icon: IgntTabIcon | undefined;
  readonly id: string;
  readonly label: string;
}
