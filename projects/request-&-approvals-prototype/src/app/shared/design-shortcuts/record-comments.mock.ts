// DESIGN SHORTCUT, NOT PART OF THE TASK
// Prototype-only: comments left on the items of a request or approval, and which ones each side has not read yet.
// In FeverZone this would come from the backend (comment counts per record and a read marker per user).

export interface RecordCommentsSummary {
  total: number;
  /** Comments from Fever the partner has not opened yet. */
  unreadForPartner: number;
  /** Comments from the partner Fever has not opened yet. */
  unreadForFever: number;
}

export const RECORD_COMMENTS: Readonly<Record<string, RecordCommentsSummary>> = {
  // Approval with 7 assets: the partner commented on 3 items (2 + 1 + 4 comments).
  'dddddddd-dddd-dddd-dddd-dddddddddddd': { total: 7, unreadForPartner: 0, unreadForFever: 3 },
  // Hero banner approval: Fever answered the partner.
  'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee': { total: 2, unreadForPartner: 1, unreadForFever: 0 },
  // Merchandise renders request: the partner asked about two questions.
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb': { total: 3, unreadForPartner: 0, unreadForFever: 2 },
  // Localized description request: everything read.
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa': { total: 2, unreadForPartner: 0, unreadForFever: 0 },
  // Main event request: Fever left a note for the partner.
  'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee': { total: 1, unreadForPartner: 1, unreadForFever: 0 },
};

/** Items (assets and URLs) with comments the other side has not opened yet: 'fever' means new for Fever, 'partner' new for the partner. */
export const NEW_ITEM_COMMENTS: Readonly<Record<string, 'fever' | 'partner'>> = {
  'asset-1': 'fever',
  'asset-5': 'fever',
  'asset-hero': 'partner',
  'url-0': 'fever',
};
