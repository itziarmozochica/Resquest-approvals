import type { IgntSentiment } from '../../../core/models/sentiment';

/**
 * Sizes supported by `IgntSpinnerComponent`.
 */
export type IgntSpinnerSize = 'large' | 'medium' | 'small';

/**
 * Colour intent of the spinner (Figma `sentiment`): `brand` by default, `ai` while AI works.
 */
export type IgntSpinnerSentiment = Extract<IgntSentiment, 'ai' | 'brand'>;
