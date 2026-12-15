import { Permissions } from '../app/shared/services/user/permissions';
import { approvalItemComments, approvals, informationRequests, launches, PARTNER_ID, requestTemplates, USER_ID } from './data';
import { allFlagKeys, buildDatafile } from './optimizely';

export interface MockRequest {
  method: string;
  url: URL;
  body: unknown;
}
export interface MockResponse {
  status?: number;
  body: unknown;
}
interface MockRoute {
  method?: string;
  test: RegExp;
  handler: (req: MockRequest, match: RegExpMatchArray) => MockResponse;
}

const ok = (data: unknown): MockResponse => ({ body: { data, error: null } });
const P = PARTNER_ID;
type Row = Record<string, unknown>;
const byLaunch = (list: Row[], launchId: string): Row[] => list.filter(item => item['launch_id'] === launchId);
const find = (list: Row[], id: string): Row | undefined => list.find(item => item['id'] === id);
// Assets nobody has decided on yet: deciding the last of them is what completes an approval.
const pendingAssetIds = (approval: Row): string[] =>
  ((approval['assets'] as Row[] | undefined) ?? []).filter(asset => !asset['review_status']).map(asset => asset['id'] as string);
// Made-up contacts (example.com): never real partner data, the repository is public.
const alertDirectoryPartners = [
  'ana.garcia@partner.example.com',
  'jon.garnica@partner.example.com',
  'laura.martin@partner.example.com',
  'marc.puig@partner.example.com',
  'nuria.soler@partner.example.com',
  'pablo.ruiz@partner.example.com',
  'sara.lopez@partner.example.com',
  'tomas.vidal@partner.example.com',
  'events@partner.example.com',
  'marketing@partner.example.com',
];
const notFound = (what: string): MockResponse => ({ status: 404, body: { data: null, error: { message: `${what} not found` } } });
const echo = (req: MockRequest, extra: Record<string, unknown> = {}): MockResponse =>
  ok({ id: `mock-${Date.now()}`, ...(typeof req.body === 'object' && req.body !== null ? (req.body as object) : {}), ...extra });

// Counters of a launch, computed from the mock records so the Project Management home has numbers to show.
// "pending" = waiting on the partner; "evaluation" = waiting on Fever; "count" = every record the launch has ever had.
const countersOf = (launchId: string): Record<string, number> => {
  const irs = informationRequests.filter(r => r['launch_id'] === launchId || r['project_id'] === launchId);
  const aps = approvals.filter(a => a['launch_id'] === launchId || a['project_id'] === launchId);
  const n = (list: Record<string, unknown>[], statuses: string[]): number => list.filter(x => statuses.includes(String(x['status']))).length;
  return {
    pending_information_requests_count: n(irs, ['PENDING', 'CHANGES_REQUESTED']),
    pending_approvals_count: n(aps, ['PENDING', 'REJECTED']),
    pending_evaluation_information_requests_count: n(irs, ['SUBMITTED', 'IN_REVIEW']),
    pending_evaluation_approvals_count: n(aps, ['SUBMITTED', 'IN_REVIEW']),
    information_requests_count: irs.length,
    approvals_count: aps.length,
  };
};
const withCounters = <T extends object>(launch: T): T & Record<string, number> => ({ ...launch, ...countersOf(String((launch as { id?: unknown }).id)) });

export const mockRoutes: MockRoute[] = [
  // --- optimizely: every known flag ON ---
  { test: /\/datafiles\/[^/]+\.json$/, handler: () => ({ body: buildDatafile(P, allFlagKeys()) }) },

  // --- login / session (api-iam) ---
  { method: 'POST', test: /\/api-iam\/1\.0\/login$/, handler: () => ok({ token: 'mock-token', user_id: USER_ID }) },
  { test: /\/api-iam\/1\.0\/sso\/login/, handler: () => ok({ redirect_to: null }) },
  {
    test: /\/api-iam\/1\.0\/roles/,
    handler: () =>
      ok({
        roles: [
          { id: '3880dd97-6a06-4024-8959-014633f312c2', is_public: true, label: 'admin' },
          { id: 'f0361eae-c48e-4529-8a59-bf6db8ff29cf', is_public: true, label: 'event_manager' },
        ],
      }),
  },
  { test: /\/api-iam\/1\.0\/users\/\d+\/logout/, handler: () => ok({}) },
  {
    test: /\/api-iam\/1\.0\/users\/me\/?(\?.*)?$/,
    handler: () =>
      ok({
        business: null,
        email: 'mock.user@example.com',
        id: USER_ID,
        interface: 'staff',
        kiosk: null,
        language: 'en_US',
        name: 'Mock User',
        source: 'backoffice',
        sso_enabled: false,
        status: 'active',
        type: 'superuser',
        username: 'mock.user@example.com',
      }),
  },
  {
    test: /\/api-iam\/1\.0\/organizations\/\d+\/permissions/,
    handler: () => ok({ permissions: Object.values(Permissions) }),
  },
  {
    test: /\/api-iam\/1\.0\/users\/\d+\/organizations/,
    handler: () =>
      ok({
        count: 1,
        organizations: [
          { city_code: 1023191, country_code: 'ES', deleted_at: null, id: P, name: 'Fever Demo Partner', user_role_in_organization: 'business_manager' },
        ],
      }),
  },
  {
    test: new RegExp(`/api/b2b/partners/(\\d+)/?(\\?.*)?$`),
    handler: (_r, m) => ok({ country_code: 'ES', email: 'noreply@example.com', id: Number(m[1]), name: 'Fever Demo Partner', type: 'partner' }),
  },
  { test: /\/outages/, handler: () => ok({}) },
  // --- shell chrome the layout asks for (empty on purpose) ---
  { test: /\/announcements/, handler: () => ok({ announcements: [], items: [], count: 0 }) },
  { test: /\/distributor-group-publications/, handler: () => ok({ publications: [], items: [], count: 0 }) },
  { test: /\/terminology-settings/, handler: () => ok({}) },
  { test: /\/api-notifications\//, handler: () => ok({ notifications: [], items: [], count: 0, unread_count: 0 }) },
  { test: /\/zendesk-token/, handler: () => ok({ token: 'mock' }) },
  { test: /\/chatbot\//, handler: () => ok({ prompt_versions: [], items: [] }) },

  { test: new RegExp(`/partners/(?:\\d+)/plans`), handler: () => ok({ plans: [], items: [], count: 0, total: 0 }) },

  // --- projects (launches) ---
  { test: new RegExp(`/3\\.0/settings/partners/(?:\\d+)/projects/?(\\?.*)?$`), handler: () => ok({ projects: launches.map(withCounters) }) },
  {
    test: new RegExp(`/3\\.0/settings/partners/(?:\\d+)/projects/([^/?]+)/?(\\?.*)?$`),
    handler: (_r, m) => {
      const launch = find(launches, m[1]);
      return launch ? ok(withCounters(launch)) : notFound('project');
    },
  },
  { test: new RegExp(`/3\\.0/partners/(?:\\d+)/projects/[^/]+/drive-folder/`), handler: () => ok(null) },

  // --- alert directory: fictional partner contacts so the Alerts step has people to add ---
  {
    method: 'GET',
    test: new RegExp(`/3\\.0/partners/(?:\\d+)/alert-directory/?(\\?.*)?$`),
    handler: () =>
      ok({
        hub_permissions_enabled: false,
        partner_entries: alertDirectoryPartners.map(email => ({ email_display: email, email_norm: email, slack_user_id: null as string | null })),
        pm_entries: [{ email_display: 'alex.moreno@example.com', email_norm: 'alex.moreno@example.com', slack_user_id: 'U0MOCKPM01' }],
      }),
  },
  // Made-up Slack channels so the Slack channel picker has something to choose.
  {
    method: 'GET',
    test: new RegExp(`/3\\.0/partners/(?:\\d+)/slack-channels/?(\\?.*)?$`),
    handler: () =>
      ok([
        { id: 'C0MOCK01', name: 'partner-launches' },
        { id: 'C0MOCK02', name: 'marketing-approvals' },
        { id: 'C0MOCK03', name: 'madrid-spring-festival' },
        { id: 'C0MOCK04', name: 'barcelona-light-show' },
        { id: 'C0MOCK05', name: 'pm-team-spain' },
      ]),
  },
  { method: 'POST', test: /\/alert-directory\/resolve-slack-ids\/?/, handler: () => ok({ slack_ids: {} }) },
  { method: 'GET', test: /\/alert-directory\/fever-contacts\/?/, handler: () => ok({ results: [], total: 0 }) },

  // --- approvals ---
  {
    method: 'GET',
    test: new RegExp(`/3\\.0/partners/(?:\\d+)/projects/([^/]+)/approvals/?(\\?.*)?$`),
    handler: (_r, m) => ok({ approvals: byLaunch(approvals, m[1]) }),
  },
  { method: 'GET', test: new RegExp(`/3\\.0/partners/(?:\\d+)/approvals/?(\\?.*)?$`), handler: () => ok({ approvals }) },
  {
    method: 'GET',
    test: new RegExp(`/3\\.0/partners/(?:\\d+)/(?:projects/[^/]+/)?approvals/([^/]+)/?(\\?.*)?$`),
    handler: (_r, m) => {
      const found = find(approvals, m[1]);
      return found ? ok({ ...found, pending_required_item_ids: pendingAssetIds(found) }) : notFound('approval');
    },
  },
  {
    // Reviewing assets keeps the decision on the mock record, so it survives a reload of the approval.
    method: 'POST',
    test: new RegExp(`/3\\.0/partners/(?:\\d+)/(?:projects/[^/]+/)?approvals/([^/]+)/items/review/?(\\?.*)?$`),
    handler: (req, m) => {
      const approval = find(approvals, m[1]);
      if (!approval) {
        return notFound('approval');
      }
      const body = req.body as {
        decision?: string;
        item_ids?: string[];
        items?: { decision: string; feedback?: string; item_id: string }[];
      };
      const decisions = body.items ?? (body.item_ids ?? []).map(itemId => ({ decision: body.decision ?? 'PENDING', item_id: itemId }));
      const statusByDecision: Record<string, string | undefined> = { APPROVE: 'APPROVED', PENDING: undefined, REJECT: 'REJECTED' };
      const assets = (approval['assets'] as Row[] | undefined) ?? [];
      for (const decision of decisions) {
        const asset = assets.find(candidate => candidate['id'] === decision.item_id);
        if (asset) {
          asset['review_status'] = statusByDecision[decision.decision];
          asset['review_feedback'] = (decision as { feedback?: string }).feedback ?? '';
        }
      }
      const itemReviews: Record<string, unknown> = {};
      for (const asset of assets) {
        if (asset['review_status']) {
          itemReviews[asset['id'] as string] = { feedback: asset['review_feedback'] ?? '', status: asset['review_status'] };
        }
      }
      return ok({ approval_id: m[1], item_reviews: itemReviews, pending_required_item_ids: pendingAssetIds(approval), status: approval['status'] });
    },
  },
  {
    test: new RegExp(`/3\\.0/partners/(?:\\d+)/(?:projects/[^/]+/)?approvals/[^/]+/items/([^/]+)/comments/?(\\?.*)?$`),
    handler: (req, m) =>
      req.method === 'POST'
        ? ok({ ...(req.body as object), id: `comment-${Date.now()}`, item_id: m[1], kind: 'comment', author_email: 'mock.user@example.com', author_name: 'Mock User', created_at: new Date().toISOString() })
        : ok({ comments: approvalItemComments.filter(c => c.item_id === m[1]) }),
  },
  {
    // Preview URL of an uploaded file: a generated placeholder image so the preview modal has something to show.
    test: new RegExp(`/3\\.0/partners/(?:\\d+)/(?:projects/[^/]+/)?approvals/[^/]+/files/([^/]+)/url/?(\\?.*)?$`),
    handler: (_r, m) => {
      const svg =
        "<svg xmlns='http://www.w3.org/2000/svg' width='960' height='600'><rect width='960' height='600' fill='%23ee6a55'/><ellipse cx='330' cy='210' rx='260' ry='140' fill='%23f6f1ec'/></svg>";
      const asset = approvals.flatMap(a => (a.assets as { id: string; file_name: string }[]) ?? []).find(a => a.id === m[1]);
      return ok({ content_type: 'image/png', file_name: asset?.file_name ?? 'image.png', url: `data:image/svg+xml;utf8,${svg}` });
    },
  },
  {
    // Creating an approval keeps it in the mock list, so the app can open its detail right after "Submit".
    method: 'POST',
    test: new RegExp(`/3\\.0/partners/(?:\\d+)/(?:projects/([^/]+)/)?approvals/?(\\?.*)?$`),
    handler: (req, m) => {
      const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
      const now = new Date().toISOString();
      const status = String(body['status'] ?? '').toUpperCase() === 'DRAFT' ? 'DRAFT' : 'PENDING';
      const created: Record<string, unknown> = {
        assets: [],
        rows: [],
        available_actions: [],
        ...body,
        id: `mock-${Date.now()}`,
        partner_id: PARTNER_ID,
        launch_id: m[1] ?? body['launch_id'] ?? body['project_id'] ?? null,
        project_id: m[1] ?? body['project_id'] ?? null,
        status,
        created_by: 'alex.moreno@example.com',
        created_at: now,
        updated_at: now,
        timeline: [{ id: `tl-${Date.now()}`, status, author_email: 'alex.moreno@example.com', comment: 'Approval created', occurred_at: now }],
      };
      approvals.unshift(created);
      return ok({ ...created, skipped_drive_files: [] });
    },
  },

  // --- information requests ---
  {
    method: 'GET',
    test: new RegExp(`/3\\.0/partners/(?:\\d+)/projects/([^/]+)/information-requests/?(\\?.*)?$`),
    handler: (_r, m) => ok({ information_requests: byLaunch(informationRequests, m[1]) }),
  },
  { method: 'GET', test: new RegExp(`/3\\.0/partners/(?:\\d+)/information-requests/?(\\?.*)?$`), handler: () => ok({ information_requests: informationRequests }) },
  {
    method: 'GET',
    test: new RegExp(`/3\\.0/partners/(?:\\d+)/(?:projects/[^/]+/)?information-requests/([^/]+)/?(\\?.*)?$`),
    handler: (_r, m) => {
      const found = find(informationRequests, m[1]);
      return found ? ok(found) : notFound('information request');
    },
  },
  {
    // Request templates of the "New request" picker, grouped Listing (event) / Marketing / Other. Made-up names only.
    method: 'GET',
    test: new RegExp(`/3\\.0/partners/(?:\\d+)/information-request-catalog/templates/?(\\?.*)?$`),
    handler: () => ok({ templates: requestTemplates }),
  },
  {
    // Creating a request keeps it in the mock list, so the app can open its detail right after "Submit".
    method: 'POST',
    test: new RegExp(`/3\\.0/partners/(?:\\d+)/(?:projects/([^/]+)/)?information-requests/?(\\?.*)?$`),
    handler: (req, m) => {
      const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
      const now = new Date().toISOString();
      const template = requestTemplates.find(t => t.key === body['template_key']);
      const hidden = (body['template_overrides'] ?? {}) as Record<string, { hidden?: boolean }>;
      const created: Record<string, unknown> = {
        attachments: [],
        type: 'CONTENT',
        ...body,
        questions: (template?.questions ?? []).filter(q => hidden[q.id]?.hidden !== true),
        id: `mock-${Date.now()}`,
        partner_id: PARTNER_ID,
        launch_id: m[1] ?? body['launch_id'] ?? body['project_id'] ?? null,
        project_id: m[1] ?? body['project_id'] ?? null,
        status: 'PENDING',
        created_by: 'alex.moreno@example.com',
        created_at: now,
        updated_at: now,
        timeline: [{ id: `tl-${Date.now()}`, status: 'PENDING', author_email: 'alex.moreno@example.com', comment: 'Request created', occurred_at: now }],
      };
      informationRequests.unshift(created);
      return ok(created);
    },
  },
];
