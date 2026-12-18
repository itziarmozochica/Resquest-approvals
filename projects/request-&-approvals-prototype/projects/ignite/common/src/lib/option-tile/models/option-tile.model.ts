import type { IgntSentiment } from '../../core/models/sentiment';

/** Horizontal alignment of an option tile's content: `center` for compact tiles, `start` for wide tiles with longer copy. */
export type IgntOptionTileAlign = 'center' | 'start';

/** Colour intent of an option tile's footer, for the tinted footer and the availability line alike. */
export type IgntOptionTileFooterSentiment = Extract<IgntSentiment, 'accent' | 'danger' | 'info' | 'neutral' | 'positive' | 'warning'>;

/** Most lines an option tile's title or supporting text shows before it ends in an ellipsis. Unset, the text wraps in full. */
export type IgntOptionTileMaxLines = 1 | 2;
