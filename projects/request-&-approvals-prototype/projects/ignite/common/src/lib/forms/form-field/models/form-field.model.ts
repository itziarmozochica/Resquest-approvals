import type { IgntIconName, IgntIconVariant } from '@ignite/icon';

import type { IgntSentiment } from '../../../core/models/sentiment';

/**
 * Height of the field box: `large` is 48 px, `medium` is 40 px.
 */
export type IgntFormFieldSize = 'large' | 'medium';

/**
 * Space of the message row under the box: `fixed` keeps it with no message, so a message that appears moves nothing;
 * `dynamic` takes it only while there is a message or a counter, for fields that never show validation messages such
 * as a search or a filter.
 */
export type IgntFormFieldFooterSizing = 'dynamic' | 'fixed';

/**
 * Where the label sits: above the box, or inside it as a floating label (large only).
 */
export type IgntFormFieldLabelPosition = 'inside' | 'outside';

/**
 * Sentiment of the message row under the box.
 */
export type IgntFormFieldSentiment = Extract<IgntSentiment, 'danger' | 'neutral' | 'positive' | 'warning'>;

/**
 * Icon shown at the start of the box.
 */
export interface IgntFormFieldIcon {
  name: IgntIconName;
  variant: IgntIconVariant;
}

/**
 * Look of the label: above the box, resting inside the empty box, or floating above the value.
 */
export type IgntFormFieldLabelVariant = 'floating' | 'resting' | 'stacked';

/**
 * Ids of the field elements that describe the control.
 */
export interface IgntFormFieldIds {
  counterLimit: string;
  error: string;
  hint: string;
  status: string;
}
