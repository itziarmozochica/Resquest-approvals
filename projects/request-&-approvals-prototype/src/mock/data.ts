/**
 * Seed data for the Requests & Approval prototype. Everything here is invented.
 * Edit freely to try other states: the shapes mirror the real API (snake_case DTOs).
 */
export const PARTNER_ID = 7532;
export const USER_ID = 1;

const day = 24 * 60 * 60 * 1000;
const iso = (offsetDays: number): string => new Date(Date.now() + offsetDays * day).toISOString();

export const launches = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    partner_id: PARTNER_ID,
    salesforce_launch_id: 'a0X000000000001',
    launch_id_c: 'L498593984',
    name: 'Madrid Spring Festival',
    event_date: iso(40),
    venue: 'Plaza Mayor',
    city: 'Madrid',
    country_code: 'ES',
    pm_email: 'alex.moreno@example.com',
    bd_email: 'bd@example.com',
    sales_launch_date: iso(-20),
    open_gates_date: iso(40),
    closed_gates_date: iso(41),
    lifecycle_status: 'UPCOMING',
    created_at: iso(-90),
    updated_at: iso(-3),
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    partner_id: PARTNER_ID,
    salesforce_launch_id: 'a0X000000000002',
    launch_id_c: 'L512047731',
    name: 'Barcelona Light Show',
    event_date: iso(75),
    venue: 'Parc del Fòrum',
    city: 'Barcelona',
    country_code: 'ES',
    pm_email: 'alex.moreno@example.com',
    bd_email: 'bd@example.com',
    sales_launch_date: iso(-5),
    open_gates_date: iso(75),
    closed_gates_date: iso(76),
    lifecycle_status: 'ACTIVE',
    created_at: iso(-60),
    updated_at: iso(-1),
  },
  {
    id: '33333333-3333-3333-3333-333333333333',
    partner_id: PARTNER_ID,
    salesforce_launch_id: 'a0X000000000003',
    launch_id_c: 'L530918265',
    name: 'Lisbon Rooftop Sessions',
    event_date: iso(120),
    venue: 'Terraço do Carmo',
    city: 'Lisbon',
    country_code: 'PT',
    pm_email: 'alex.moreno@example.com',
    bd_email: 'bd@example.com',
    sales_launch_date: iso(10),
    open_gates_date: iso(120),
    closed_gates_date: iso(121),
    lifecycle_status: 'UPCOMING',
    created_at: iso(-30),
    updated_at: iso(-2),
  },
];

const timeline = (status: string, author: string, comment: string, offsetDays: number): Record<string, unknown> => ({
  id: `tl-${status}-${offsetDays}`,
  status,
  author_email: author,
  comment,
  occurred_at: iso(offsetDays),
});

const informationRequest = (
  id: string,
  launchId: string,
  overrides: Record<string, unknown>,
): Record<string, unknown> => ({
  id,
  launch_id: launchId,
  partner_id: PARTNER_ID,
  type: 'CONTENT',
  title: 'Provide localized event description',
  description: 'We need both ES and EN copy, max 280 characters each.',
  status: 'PENDING',
  attachments: [],
  timeline: [timeline('PENDING', 'alex.moreno@example.com', 'Created by PM', -5)],
  alert_config: {
    alerts_enabled: true,
    frequency: 'every_2_days',
    reminder_timezone: 'Europe/Madrid',
    reminder_local_hour: 9,
    recipient_delivery: {
      'partner@example.com': { email: true, slack: false },
      'ops@example.com': { email: true, slack: true },
    },
    pm_recipient_delivery: { 'alex.moreno@example.com': { email: true, slack: true } },
  },
  created_by: 'alex.moreno@example.com',
  created_at: iso(-5),
  updated_at: iso(-2),
  ...overrides,
});

export const informationRequests = [
  informationRequest('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', launches[0].id, {}),
  informationRequest('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', launches[0].id, {
    title: 'Upload merchandise renders',
    type: 'ASSETS',
    status: 'IN_REVIEW',
    description: 'High resolution renders of every merchandise item, PNG with transparent background.',
    attachments: [
      { id: 'att-1', file_name: 'tote-bag.png', file_size: 482_113, uploaded_at: iso(-3) },
      { id: 'att-2', file_name: 'poster.png', file_size: 1_204_998, uploaded_at: iso(-3) },
    ],
    timeline: [
      timeline('PENDING', 'alex.moreno@example.com', 'Created by PM', -6),
      timeline('IN_REVIEW', 'partner@example.com', 'Files uploaded', -3),
    ],
  }),
  informationRequest('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', launches[0].id, {
    title: 'Main event',
    type: 'EVENT',
    template_key: 'event_main_plan',
    description: 'Details to set up the main event of the launch: name, dates, venue and ticket types.',
    created_at: iso(-1),
    updated_at: iso(-1),
    timeline: [timeline('PENDING', 'alex.moreno@example.com', 'Created by PM', -1)],
  }),
  informationRequest('cccccccc-1111-4111-8111-cccccccccccc', launches[1].id, {
    title: 'Confirm venue capacity per zone',
    type: 'OPERATIONS',
    status: 'APPROVED',
    description: 'Capacity for the main stage, VIP area and food court.',
    timeline: [
      timeline('PENDING', 'alex.moreno@example.com', 'Created by PM', -12),
      timeline('IN_REVIEW', 'partner@example.com', 'Sent', -9),
      timeline('APPROVED', 'alex.moreno@example.com', 'All good', -7),
    ],
  }),
  informationRequest('dddddddd-1111-4111-8111-dddddddddddd', launches[2].id, {
    title: 'Safety plan and permits',
    type: 'LEGAL',
    status: 'REJECTED',
    description: 'Upload the signed safety plan and municipal permits.',
    timeline: [
      timeline('PENDING', 'alex.moreno@example.com', 'Created by PM', -10),
      timeline('IN_REVIEW', 'partner@example.com', 'Sent', -6),
      timeline('REJECTED', 'alex.moreno@example.com', 'The permit is expired, please send the current one.', -4),
    ],
  }),
];

const approval = (id: string, launchId: string, overrides: Record<string, unknown>): Record<string, unknown> => ({
  id,
  launch_id: launchId,
  partner_id: PARTNER_ID,
  status: 'SUBMITTED',
  available_actions: ['approve', 'reject', 'request_changes'],
  upload_method: 'link',
  title: 'Event copy sheet',
  approval_type: 'MARKETING_COPY',
  description: 'Please validate the event copy before the sales launch.',
  due_date: iso(7),
  drive_url: 'https://docs.google.com/spreadsheets/d/abcdef',
  assets: [],
  rows: [
    { id: 'row-1', row_index: 0, values: { 'Plan name': 'Madrid Spring Festival', Capacity: 1200 }, status: 'SUBMITTED' },
  ],
  timeline: [timeline('SUBMITTED', 'partner@example.com', 'Submitted for review', -4)],
  // Comments on every item, as on the assets (the first URL already has a thread).
  item_comments: {
    can_post: true,
    counts: { 'url-0': 2 },
    enabled: true,
    mentionable: [
      { email: 'jon@partner.com', name: 'Jon Garnica' },
      { email: 'marta@example.com', name: 'Marta Lopez' },
    ],
  },
  alert_config: {
    alerts_enabled: true,
    frequency: 'every_2_days',
    reminder_timezone: 'Europe/Madrid',
    reminder_local_hour: 9,
    recipient_delivery: {
      'partner@example.com': { email: true, slack: false },
      'ops@example.com': { email: true, slack: true },
    },
    pm_recipient_delivery: { 'alex.moreno@example.com': { email: true, slack: true } },
  },
  created_by: 'partner@example.com',
  created_at: iso(-4),
  updated_at: iso(-2),
  ...overrides,
});

export const approvals = [
  approval('cccccccc-cccc-cccc-cccc-cccccccccccc', launches[0].id, {}),
  approval('dddddddd-dddd-dddd-dddd-dddddddddddd', launches[0].id, {
    title: 'Spring festival creatives',
    approval_type: 'MARKETING_ASSET',
    description: 'Please approve or reject each creative before the campaign goes live.',
    upload_method: 'computer',
    drive_folder_url: 'https://drive.google.com/drive/folders/mock-approval-folder',
    drive_url: undefined,
    status: 'IN_REVIEW',
    rows: [],
    assets: [
      {
        id: 'asset-1',
        file_name: 'Captura de pantalla 2026-10-05 a las 14.21.39.png',
        file_size: 155000,
        mime_type: 'image/png',
        has_s3_copy: true,
        drive_url: 'https://drive.google.com/file/d/drive-asset-1/view',
        drive_sync_status: 'IN_DRIVE',
        thumbnail_url: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='88' height='56'><rect width='88' height='56' fill='%23ee6a55'/><ellipse cx='30' cy='20' rx='26' ry='14' fill='%23f6f1ec'/></svg>",
        uploaded_at: iso(-3),
      },
      {
        id: 'asset-2',
        file_name: 'hero-banner-madrid.png',
        file_size: 190000,
        mime_type: 'image/png',
        has_s3_copy: true,
        drive_url: 'https://drive.google.com/file/d/drive-asset-2/view',
        drive_sync_status: 'IN_DRIVE',
        thumbnail_url: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='88' height='56'><rect width='88' height='56' fill='%2339a5ee'/><ellipse cx='30' cy='20' rx='26' ry='14' fill='%23f6f1ec'/></svg>",
        uploaded_at: iso(-3),
      },
      {
        id: 'asset-3',
        file_name: 'poster-spring-festival.jpg',
        file_size: 225000,
        mime_type: 'image/jpeg',
        has_s3_copy: true,
        drive_url: 'https://drive.google.com/file/d/drive-asset-3/view',
        drive_sync_status: 'IN_DRIVE',
        thumbnail_url: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='88' height='56'><rect width='88' height='56' fill='%2352b788'/><ellipse cx='30' cy='20' rx='26' ry='14' fill='%23f6f1ec'/></svg>",
        uploaded_at: iso(-3),
      },
      {
        id: 'asset-4',
        file_name: 'tote-bag-render.png',
        file_size: 260000,
        mime_type: 'image/png',
        has_s3_copy: true,
        drive_url: 'https://drive.google.com/file/d/drive-asset-4/view',
        drive_sync_status: 'IN_DRIVE',
        thumbnail_url: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='88' height='56'><rect width='88' height='56' fill='%23f4a261'/><ellipse cx='30' cy='20' rx='26' ry='14' fill='%23f6f1ec'/></svg>",
        uploaded_at: iso(-3),
      },
      {
        id: 'asset-5',
        file_name: 'stage-layout.png',
        file_size: 295000,
        mime_type: 'image/png',
        has_s3_copy: true,
        drive_url: 'https://drive.google.com/file/d/drive-asset-5/view',
        drive_sync_status: 'IN_DRIVE',
        thumbnail_url: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='88' height='56'><rect width='88' height='56' fill='%239b5de5'/><ellipse cx='30' cy='20' rx='26' ry='14' fill='%23f6f1ec'/></svg>",
        uploaded_at: iso(-3),
      },
      {
        id: 'asset-6',
        file_name: 'sponsor-logos.png',
        file_size: 330000,
        mime_type: 'image/png',
        has_s3_copy: true,
        drive_url: 'https://drive.google.com/file/d/drive-asset-6/view',
        drive_sync_status: 'IN_DRIVE',
        thumbnail_url: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='88' height='56'><rect width='88' height='56' fill='%23e76f9a'/><ellipse cx='30' cy='20' rx='26' ry='14' fill='%23f6f1ec'/></svg>",
        uploaded_at: iso(-3),
      },
      {
        id: 'asset-7',
        file_name: 'vip-lounge-photo.jpg',
        file_size: 365000,
        mime_type: 'image/jpeg',
        has_s3_copy: true,
        drive_url: 'https://drive.google.com/file/d/drive-asset-7/view',
        drive_sync_status: 'IN_DRIVE',
        thumbnail_url: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='88' height='56'><rect width='88' height='56' fill='%23ee6a55'/><ellipse cx='30' cy='20' rx='26' ry='14' fill='%23f6f1ec'/></svg>",
        uploaded_at: iso(-3),
      },
    ],
    item_comments: {
      can_post: true,
      counts: { 'asset-1': 2, 'asset-3': 1, 'asset-5': 4 },
      enabled: true,
      mentionable: [
        { email: 'jon@partner.com', name: 'Jon Garnica' },
        { email: 'marta@example.com', name: 'Marta Lopez' },
      ],
    },
    timeline: [
      timeline('SUBMITTED', 'partner@example.com', 'Submitted for review', -5),
      timeline('IN_REVIEW', 'alex.moreno@example.com', 'Reviewing', -3),
    ],
  }),
  approval('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', launches[1].id, {
    upload_method: 'computer',
    drive_url: undefined,
    status: 'IN_REVIEW',
    rows: [],
    assets: [
      {
        id: 'asset-hero',
        file_name: 'hero-banner.png',
        file_size: 204_800,
        drive_file_id: 'drive-hero',
        drive_url: 'https://drive.google.com/file/d/drive-hero/view',
        drive_sync_status: 'IN_DRIVE',
        uploaded_at: iso(-2),
      },
    ],
    item_comments: {
      can_post: true,
      counts: { 'asset-hero': 2 },
      enabled: true,
      mentionable: [
        { email: 'jon@partner.com', name: 'Jon Garnica' },
        { email: 'marta@example.com', name: 'Marta Lopez' },
      ],
    },
  }),
  approval('ffffffff-ffff-ffff-ffff-ffffffffffff', launches[2].id, {
    status: 'APPROVED',
    available_actions: [],
    timeline: [
      timeline('SUBMITTED', 'partner@example.com', 'Submitted for review', -9),
      timeline('APPROVED', 'alex.moreno@example.com', 'Approved', -6),
    ],
  }),
];

// Filler records so the Barcelona launch spans two pages of the list (page size 10).
const FILLER_REQUEST_TITLES = [
  'Confirm stage dimensions',
  'Upload sponsor logos',
  'Provide emergency contact list',
  'Share accessibility information',
  'Confirm opening hours',
  'Send catering requirements',
  'Provide artist rider',
  'Upload venue floor plan',
];
const FILLER_REQUEST_STATUSES = ['PENDING', 'IN_REVIEW', 'IN_REVIEW', 'APPROVED', 'APPROVED', 'APPROVED', 'CANCELLED', 'IN_REVIEW'];
const FILLER_APPROVAL_TITLES = [
  'Ticket artwork v1',
  'Poster draft',
  'Social media banner',
  'Event description copy',
  'Seating map',
  'Merchandise catalogue',
  'Press release',
  'Email campaign header',
];
const fillerId = (prefix: string, index: number): string => `${prefix}-0000-4000-8000-${String(index + 1).padStart(12, '0')}`;

informationRequests.push(
  ...FILLER_REQUEST_TITLES.map((title, index) =>
    informationRequest(fillerId('a1a1a1a1', index), launches[1].id, {
      title,
      type: index % 2 === 0 ? 'OPERATIONS' : 'CONTENT',
      // 18 Dec: only 3 requests wait on the partner (with the first two). The rest: answered (Fever reviews),
      // approved or cancelled, so every status pill has rows.
      status: FILLER_REQUEST_STATUSES[index],
      description: `${title} for the Barcelona Light Show.`,
      created_at: iso(-(index + 1)),
      updated_at: iso(-(index + 1)),
      timeline: [timeline('PENDING', 'alex.moreno@example.com', 'Created by PM', -(index + 1))],
    }),
  ),
);

approvals.push(
  ...FILLER_APPROVAL_TITLES.map((title, index) =>
    approval(fillerId('b2b2b2b2', index), launches[1].id, {
      title,
      status: 'IN_REVIEW',
      approval_type: index % 2 === 0 ? 'MARKETING_ASSET' : 'MARKETING_COPY',
      description: `Please review: ${title.toLowerCase()}.`,
      due_date: iso(index + 3),
      created_at: iso(-(index + 1)),
      updated_at: iso(-(index + 1)),
      timeline: [timeline('SUBMITTED', 'partner@example.com', 'Submitted for review', -(index + 1))],
    }),
  ),
);

export const approvalItemComments = [
  {
    id: 'comment-1',
    item_id: 'asset-hero',
    kind: 'comment',
    body: 'Can we use a darker background for the title?',
    author_email: 'marta@example.com',
    author_name: 'Marta Lopez',
    created_at: iso(-1),
    mentioned_emails: [],
  },
  {
    id: 'comment-2',
    item_id: 'asset-hero',
    kind: 'comment',
    body: 'Sure, uploading a new version today.',
    author_email: 'jon@partner.com',
    author_name: 'Jon Garnica',
    created_at: iso(-1),
    mentioned_emails: ['marta@example.com'],
  },
  {
    id: 'comment-3',
    item_id: 'asset-1',
    kind: 'comment',
    body: 'The colours look off compared with the brand guide, can you check?',
    author_email: 'marta@example.com',
    author_name: 'Marta Lopez',
    created_at: iso(-2),
    mentioned_emails: [],
  },
  {
    id: 'comment-4',
    item_id: 'asset-1',
    kind: 'comment',
    body: 'Good catch, I will send a corrected version tomorrow.',
    author_email: 'jon@partner.com',
    author_name: 'Jon Garnica',
    created_at: iso(-2),
    mentioned_emails: ['marta@example.com'],
  },
  {
    id: 'comment-5',
    item_id: 'asset-3',
    kind: 'comment',
    body: 'Is this the final poster or still a draft?',
    author_email: 'marta@example.com',
    author_name: 'Marta Lopez',
    created_at: iso(-1),
    mentioned_emails: [],
  },
  {
    id: 'comment-6',
    item_id: 'asset-5',
    kind: 'comment',
    body: 'Please add the VIP entrance to the stage layout.',
    author_email: 'marta@example.com',
    author_name: 'Marta Lopez',
    created_at: iso(-3),
    mentioned_emails: [],
  },
  {
    id: 'comment-7',
    item_id: 'asset-5',
    kind: 'comment',
    body: 'Added, see the new version.',
    author_email: 'jon@partner.com',
    author_name: 'Jon Garnica',
    created_at: iso(-3),
    mentioned_emails: ['marta@example.com'],
  },
  {
    id: 'comment-8',
    item_id: 'asset-5',
    kind: 'comment',
    body: 'Thanks. Can you also mark the emergency exits?',
    author_email: 'marta@example.com',
    author_name: 'Marta Lopez',
    created_at: iso(-2),
    mentioned_emails: [],
  },
  {
    id: 'comment-9',
    item_id: 'asset-5',
    kind: 'comment',
    body: 'Done, they are marked in green.',
    author_email: 'jon@partner.com',
    author_name: 'Jon Garnica',
    created_at: iso(-1),
    mentioned_emails: [],
  },
];

// Templates of the "New request" picker (B2BOPX-12). group: listing = Event, marketing = Marketing, anything else = Other.
// Made-up names only: the repository is public.
const question = (id: string, type: string, label: string, required = true, section: string | null = null) => ({ id, type, label, required, section });
export const requestTemplates = [
  {
    key: 'event_main_event',
    label: 'Event · Main event',
    group: 'listing',
    questions: [
      question('q-event-name', 'TEXT', 'Event name', true, 'Event'),
      question('q-event-dates', 'DATE', 'First session date', true, 'Event'),
      question('q-event-venue', 'TEXT', 'Venue name and address', true, 'Venue'),
      question('q-event-description', 'TEXTAREA', 'Event description', false, 'Event'),
    ],
  },
  {
    key: 'event_main_plan',
    label: 'Event · Main event',
    group: 'listing',
    questions: [
      question('q-plan-name', 'TEXT', 'Plan name', true, 'Plan'),
      question('q-plan-schedule', 'TEXTAREA', 'Sessions and schedule', true, 'Plan'),
      question('q-plan-tickets', 'TEXTAREA', 'Ticket types and prices', true, 'Tickets'),
      question('q-plan-capacity', 'NUMBER', 'Capacity per session', false, 'Tickets'),
    ],
  },
  {
    key: 'marketing_general',
    label: 'Marketing · Marketing content',
    group: 'marketing',
    questions: [
      question('q-mkt-copy', 'TEXTAREA', 'Short description for marketing', true, 'Copy'),
      question('q-mkt-highlights', 'TEXTAREA', 'Highlights of the experience', false, 'Copy'),
      question('q-mkt-website', 'WEBSITE', 'Official website', false, 'Links'),
    ],
  },
  {
    key: 'marketing_specific_campaign',
    label: 'Marketing · Specific campaign',
    group: 'marketing',
    questions: [
      question('q-cmp-goal', 'TEXTAREA', 'Campaign goal', true, 'Campaign'),
      question('q-cmp-dates', 'DATE', 'Campaign start date', true, 'Campaign'),
      question('q-cmp-offer', 'TEXT', 'Offer or promo code', false, 'Campaign'),
    ],
  },
  {
    key: 'venue_information',
    label: 'Venue information',
    group: 'other',
    questions: [
      question('q-venue-access', 'TEXTAREA', 'Access and accessibility', true, 'Venue'),
      question('q-venue-contact', 'EMAIL', 'On-site contact email', true, 'Venue'),
    ],
  },
];
