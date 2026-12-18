import type { IgntButtonIcon } from '../../../actions/button/models/button.model';
import type { IgntIconButtonSize } from '../../../actions/icon-button/models/icon-button.model';

/** Characters an editable quantity selector accepts while typing: digits only. */
export const QUANTITY_SELECTOR_DIGITS_PATTERN = /^\d+$/u;

/** Every character that is not a digit, removed from an editable quantity selector's text on each edit. */
export const QUANTITY_SELECTOR_NON_DIGITS_PATTERN = /\D/gu;

/**
 * A decimal separator (`.` or `,`) in text pasted or dropped into an editable quantity selector. Such a paste is
 * blocked: stripping the separator would turn `1.5` into `15`.
 */
export const QUANTITY_SELECTOR_DECIMAL_SEPARATOR_PATTERN = /[.,]/u;

/** Text of an editable quantity selector the user has cleared; it counts as 0. */
export const QUANTITY_SELECTOR_EMPTY_VALUE = '';

/** `InputEvent.inputType` of a character typed into an editable quantity selector, the only kind `beforeinput` blocks. */
export const QUANTITY_SELECTOR_TYPED_INPUT_TYPE = 'insertText';

/** Size of the quantity selector: `large` has 40px buttons, `medium` 32px buttons. */
export type IgntQuantitySelectorSize = 'large' | 'medium';

/** The compact size, with 32px buttons. */
export const QUANTITY_SELECTOR_MEDIUM_SIZE: IgntQuantitySelectorSize = 'medium';

/** Visual treatment of the quantity selector: `default` has a border and a surface fill, `plain` has neither. */
export type IgntQuantitySelectorVariant = 'default' | 'plain';

/** The variant with no border and no background. */
export const QUANTITY_SELECTOR_PLAIN_VARIANT: IgntQuantitySelectorVariant = 'plain';

/** Size of the icon button behind each quantity selector size: 40px (`medium`) and 32px (`small`) circles. */
export const QUANTITY_SELECTOR_ICON_BUTTON_SIZES: Readonly<Record<IgntQuantitySelectorSize, IgntIconButtonSize>> = {
  large: 'medium',
  medium: 'small',
};

export const QUANTITY_SELECTOR_DECREASE_ICON: IgntButtonIcon = { name: 'minus', variant: 'solid' };

export const QUANTITY_SELECTOR_INCREASE_ICON: IgntButtonIcon = { name: 'plus', variant: 'solid' };

export const QUANTITY_SELECTOR_REMOVE_ICON: IgntButtonIcon = { name: 'trash-can', variant: 'solid' };
