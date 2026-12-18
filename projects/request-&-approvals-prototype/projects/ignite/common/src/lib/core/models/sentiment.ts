/**
 * Colour intent (Figma `sentiment`) — full Ignite vocabulary.
 * Components accept a subset via derived `Extract` aliases in their own `models/`.
 * `ai` marks what AI does or opens; today Button, IconButton, Progress Bar and Spinner take it.
 * Never type an input with the whole vocabulary: a component accepts only the values it draws.
 */
export type IgntSentiment = 'accent' | 'ai' | 'brand' | 'danger' | 'info' | 'neutral' | 'positive' | 'warning';
