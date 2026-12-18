import type { IgntSentiment } from '../../../core/models/sentiment';
import type { IgntButtonIcon } from '../../button/models/button.model';

/**
 * Colour intent of the link, derived from the shared `IgntSentiment` vocabulary.
 */
export type IgntLinkSentiment = Extract<IgntSentiment, 'brand' | 'danger' | 'neutral'>;

/**
 * Size of the link: a fixed small or medium text style, or `inline` to inherit the surrounding text.
 */
export type IgntLinkSize = 'inline' | 'medium' | 'small';

/**
 * Configuration for the icon shown after the link text. Same shape as the button icon.
 */
export type IgntLinkIcon = IgntButtonIcon;
