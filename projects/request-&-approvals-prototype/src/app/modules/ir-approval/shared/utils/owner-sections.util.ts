/**
 * Launch owners (OPX-3532, live for every partner since 16 Dec 2026): which Fever role must be notified
 * on each request or approval. Mirrors the fever2 rules of OPX-3599.
 */
export type OwnerRole = 'pm' | 'growth' | 'marketing';
export type OwnerRequirement = 'required' | 'shown' | 'hidden';
export type OwnerSectionRules = Record<OwnerRole, OwnerRequirement>;

export const OWNER_ROLES: readonly OwnerRole[] = ['pm', 'growth', 'marketing'];

const MARKETING_APPROVAL_TYPES: ReadonlySet<string> = new Set([
  'marketing_asset',
  'marketing_copy',
  'marketing_landings',
  'marketing_secret_media',
  'crm_campaign',
]);

/** What the partner's contract says, read from Salesforce in production. */
export interface OwnerContract {
  /** Surcharge assessed, or the contract is not known yet. */
  surchargeOrUnknown: boolean;
  hasMarketing: boolean;
}

// DESIGN SHORTCUT, NOT PART OF THE TASK: the prototype has no Salesforce contract, so every plan-creation
// request reads as an unknown contract without marketing (what production does without a project).
export const PROTOTYPE_CONTRACT: OwnerContract = { surchargeOrUnknown: true, hasMarketing: false };

export function informationRequestOwnerRules(
  templateKey: string | null | undefined,
  templateGroup: string | null | undefined,
  contract: OwnerContract = PROTOTYPE_CONTRACT,
): OwnerSectionRules {
  if (templateKey === 'event_main_plan') {
    return {
      pm: 'required',
      growth: contract.surchargeOrUnknown || contract.hasMarketing ? 'required' : 'hidden',
      marketing: contract.hasMarketing ? 'required' : 'hidden',
    };
  }
  if (templateGroup === 'marketing') {
    return { pm: 'required', growth: 'hidden', marketing: 'required' };
  }
  // Design (21 Dec 2026): a partner manager (PM) is always required.
  return { pm: 'required', growth: 'hidden', marketing: 'hidden' };
}

export function approvalOwnerRules(approvalType: string | null | undefined): OwnerSectionRules {
  return approvalType && MARKETING_APPROVAL_TYPES.has(approvalType)
    ? { pm: 'required', growth: 'hidden', marketing: 'required' }
    : { pm: 'required', growth: 'hidden', marketing: 'hidden' };
}
