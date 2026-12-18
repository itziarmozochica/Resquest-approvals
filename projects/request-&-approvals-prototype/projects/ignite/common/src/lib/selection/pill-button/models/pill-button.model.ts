import type { IgntIconName, IgntIconSize, IgntIconVariant } from '@ignite/icon';

import type { IgntIconButtonSize } from '../../../actions/icon-button/models/icon-button.model';

/**
 * Physical size of the pill button: `large` is 44px tall, `medium` is 32px tall and `small` is 24px tall. `medium` keeps
 * a 44px touch target; `small` meets the 24px minimum on its own.
 */
export type IgntPillButtonSize = 'large' | 'medium' | 'small';

/**
 * Icon size for each pill button size.
 */
export const IGNT_PILL_BUTTON_ICON_SIZE: Readonly<Record<IgntPillButtonSize, IgntIconSize>> = {
  large: 'sm',
  medium: 'caption',
  small: 'caption',
};

/**
 * Close button size for each pill button size.
 */
export const IGNT_PILL_BUTTON_CLOSE_BUTTON_SIZE: Readonly<Record<IgntPillButtonSize, IgntIconButtonSize>> = {
  large: 'small',
  medium: 'small',
  small: 'xsmall',
};

/**
 * Configuration for the icon shown before the pill button label.
 */
export interface IgntPillButtonIcon {
  name: IgntIconName;
  variant: IgntIconVariant;
}
