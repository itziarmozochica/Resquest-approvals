import type { IgntSentiment } from '../../../core/models/sentiment';

/**
 * Colour intent supported by `IgntProgressBarComponent`.
 */
export type IgntProgressBarSentiment = Extract<IgntSentiment, 'ai' | 'brand' | 'danger' | 'neutral' | 'positive' | 'warning'>;

/**
 * Sizes supported by `IgntProgressBarComponent`.
 */
export type IgntProgressBarSize = 'medium' | 'small';

/**
 * Positions of the value text supported by `IgntProgressBarComponent`.
 */
export type IgntProgressBarValuePosition = 'end' | 'top';

/**
 * Formats of the value text supported by `IgntProgressBarComponent`.
 */
export type IgntProgressBarValueFormat = 'fraction' | 'percentage';
