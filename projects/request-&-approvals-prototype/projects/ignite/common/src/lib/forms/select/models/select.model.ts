import type { IgntIconName, IgntIconVariant } from '@ignite/icon';

import type { IgntTagColor, IgntTagVariant } from '../../../communication/tag/models/tag.model';

/**
 * Icon shown before the label of an option, the same shape as the form field's leading icon.
 */
export interface IgntSelectOptionIcon {
  name: IgntIconName;
  variant: IgntIconVariant;
}

/**
 * Tag shown after the label of an option, drawn with `ignt-tag`.
 */
export interface IgntSelectOptionTag {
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

/**
 * One choice of the list. Texts come already translated.
 */
export interface IgntSelectOption<T> {
  /**
   * Text of the option, and the text the field shows once it is chosen.
   */
  label: string;
  /**
   * What the select's value becomes when the option is chosen. Values are compared with `Object.is`, so use ids,
   * not objects rebuilt on every load.
   */
  value: T;
  /**
   * Second line under the label.
   */
  description?: string;
  /**
   * Whether the option cannot be chosen. It stays listed and the arrow keys skip it.
   */
  disabled?: boolean;
  /**
   * Why a disabled option cannot be chosen. Replaces the description while the option is disabled.
   */
  disabledReason?: string;
  /**
   * Icon before the label.
   */
  icon?: IgntSelectOptionIcon;
  /**
   * Whether the checkbox of the option shows its partial state, in a multiple select: only some of the options listed
   * under it are chosen. A chosen option never shows it, and a single select ignores it. The option is announced with
   * the `partiallySelected` translation after its texts.
   */
  indeterminate?: boolean;
  /**
   * More texts the search matches, which the option does not show, such as a code or another name.
   */
  keywords?: readonly string[];
  /**
   * Whether the option is listed under the nearest option above it that is not nested, in its group: its row is drawn
   * indented and described by that option's label. It is chosen on its own, like any other option: to choose it with
   * that option, change both in the value. While a search text filters the list, the matches are listed flat, with no
   * row indented. A server-side search lists the options as they are given: leave `nested` out of an answer that does
   * not hold the option each nested match is listed under.
   */
  nested?: boolean;
  /**
   * Tag after the label.
   */
  tag?: IgntSelectOptionTag;
}

/**
 * A titled group of options. A group with no option is not drawn.
 */
export interface IgntSelectOptionGroup<T> {
  /**
   * Title of the group, already translated. It is not an option and cannot be chosen.
   */
  label: string;
  /**
   * Options of the group, in the order they are listed.
   */
  options: readonly IgntSelectOption<T>[];
}

/**
 * The list of a select: options and groups of options, in the order they are listed. The select never sorts it.
 */
export type IgntSelectOptions<T> = readonly (IgntSelectOption<T> | IgntSelectOptionGroup<T>)[];

/**
 * Value of a select: the chosen option's `value` or `null` in single mode, and the chosen values in the order they
 * were picked in multiple mode, `[]` when there is none.
 */
export type IgntSelectValue<T> = T | readonly T[] | null;
