import type { IgntTagColor, IgntTagVariant } from '../../tag/models/tag.model';

/**
 * Colour of the badge: the same colours as `IgntTagComponent`.
 */
export type IgntBadgeColor = IgntTagColor;

/**
 * Visual treatment of the badge: tinted fill or solid fill.
 */
export type IgntBadgeVariant = Extract<IgntTagVariant, 'strong' | 'weak'>;
