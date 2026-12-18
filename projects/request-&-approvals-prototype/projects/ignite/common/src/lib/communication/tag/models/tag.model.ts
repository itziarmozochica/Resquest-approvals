import type { IgntIconName, IgntIconSize, IgntIconVariant } from '@ignite/icon';

/**
 * Colour of the tag. Every value but `black` is a hue of the data palette (`color-data/*`), which tells one thing
 * apart from another and carries no meaning of its own. `brand` follows the active brand, so its hue changes from one
 * brand to another; the other data hues are the same in every brand. `black` is the neutral high-emphasis colour.
 */
export type IgntTagColor =
  | 'black'
  | 'blue'
  | 'brand'
  | 'cyan'
  | 'gray'
  | 'green'
  | 'indigo'
  | 'orange'
  | 'pink'
  | 'purple'
  | 'red'
  | 'teal'
  | 'yellow';

/**
 * Visual treatment of the tag: tinted fill, solid fill, or border only.
 */
export type IgntTagVariant = 'outline' | 'strong' | 'weak';

/**
 * Physical size of the tag, driving typography and spacing.
 */
export type IgntTagSize = 'medium' | 'small';

/**
 * Configuration for an icon shown inside the tag.
 */
export interface IgntTagIcon {
  name: IgntIconName;
  variant: IgntIconVariant;
}

/**
 * Icon size rendered for each tag size.
 */
export const IGNT_TAG_ICON_SIZE: Readonly<Record<IgntTagSize, IgntIconSize>> = {
  medium: 'sm',
  small: 'caption',
};

/**
 * Variants a colour does not have, mapped to the variant the tag renders instead.
 * `black` has no `weak`: it would read as `gray`, so it renders `strong`.
 */
export const IGNT_TAG_VARIANT_FALLBACK: Readonly<Partial<Record<IgntTagColor, Partial<Record<IgntTagVariant, IgntTagVariant>>>>> = {
  black: { weak: 'strong' },
};
