import type { IgntIconName, IgntIconVariant } from '@ignite/icon';

import type { IgntTagColor, IgntTagVariant } from '../../communication/tag/models/tag.model';
import type { IgntSentiment } from '../../core/models/sentiment';

/**
 * Colour intent of a menu item, derived from the shared `IgntSentiment` vocabulary: only a destructive entry has its own look.
 */
export type IgntMenuItemSentiment = Extract<IgntSentiment, 'danger'>;

/**
 * Icon shown before the label of a menu item, drawn at the size and fixed width of a Select option's icon.
 * Only the `light` and `regular` sets: a `solid` icon weighs more than the label next to it.
 */
export interface IgntMenuItemIcon {
  name: IgntIconName;
  variant: Extract<IgntIconVariant, 'light' | 'regular'>;
}

/**
 * Tag shown after the label of a menu item, drawn with `ignt-tag`.
 */
export interface IgntMenuItemTag {
  /**
   * Text of the tag, already translated.
   */
  label: string;
  /**
   * Colour of the tag. `gray` when not set.
   */
  color?: IgntTagColor;
  /**
   * Treatment of the tag. `weak` when not set.
   */
  variant?: IgntTagVariant;
}

export const IGNT_MENU_ITEM_TAG_DEFAULT_COLOR: IgntTagColor = 'gray';
export const IGNT_MENU_ITEM_TAG_DEFAULT_VARIANT: IgntTagVariant = 'weak';
