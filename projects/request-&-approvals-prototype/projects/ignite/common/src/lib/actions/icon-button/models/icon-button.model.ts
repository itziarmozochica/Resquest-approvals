import type { IgntIconSize } from '@ignite/icon';

import type { IgntSentiment } from '../../../core/models/sentiment';

/**
 * Colour intent of the icon button (Figma `sentiment`), derived from the shared `IgntSentiment` vocabulary.
 */
export type IgntIconButtonSentiment = Extract<IgntSentiment, 'ai' | 'brand' | 'danger' | 'neutral'>;

/**
 * Physical size of the icon button (Figma `size`): 48, 40, 32 or 24 pixels square.
 */
export type IgntIconButtonSize = 'large' | 'medium' | 'small' | 'xsmall';

/**
 * Milliseconds the pointer rests on the button before its tooltip opens, so moving across a toolbar does not flash one
 * tooltip per button.
 */
export const ICON_BUTTON_TOOLTIP_OPEN_DELAY = 500;

export const ICON_SIZE_BY_ICON_BUTTON_SIZE: Readonly<Record<IgntIconButtonSize, IgntIconSize>> = {
  large: 'base',
  medium: 'base',
  small: 'sm',
  xsmall: 'sm',
};

export const MENU_TRIGGER_HOST_ATTRIBUTES: readonly string[] = ['role', 'aria-haspopup', 'aria-expanded', 'aria-controls'];
