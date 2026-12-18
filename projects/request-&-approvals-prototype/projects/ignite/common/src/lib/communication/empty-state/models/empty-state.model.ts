import type { IgntIconName, IgntIconVariant } from '@ignite/icon';

/**
 * Footprint of the empty state: `small` for a card, `medium` for a section, `large` for a full page.
 */
export type IgntEmptyStateSize = 'large' | 'medium' | 'small';

/**
 * Level of the heading element that holds the title, from `h1` to `h6`.
 */
export type IgntEmptyStateHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * Configuration for the icon shown above the title or inside the action button.
 */
export interface IgntEmptyStateIcon {
  name: IgntIconName;
  variant: IgntIconVariant;
}
