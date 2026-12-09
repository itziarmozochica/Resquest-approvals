// DESIGN SHORTCUT, NOT PART OF THE TASK
// Prototype-only: lets the reviewer see Requests & Approvals as each kind of person sees it.
// It must NOT be implemented in FeverZone: there the role comes from the user's real permissions.
import { Injectable, signal } from '@angular/core';

export type DesignViewerRole = 'partner' | 'partner-manager' | 'marketing-staff';

export const DESIGN_VIEWER_ROLES: { value: DesignViewerRole; label: string }[] = [
  { value: 'partner', label: 'Partner' },
  { value: 'partner-manager', label: 'Partner manager' },
  { value: 'marketing-staff', label: 'Marketing staff' },
];

const STORAGE_KEY = 'ra-design-viewer-role';

@Injectable({ providedIn: 'root' })
export class DesignViewerRoleService {
  readonly role = signal<DesignViewerRole>(this.#read());

  set(role: DesignViewerRole): void {
    this.role.set(role);
    try {
      localStorage.setItem(STORAGE_KEY, role);
    } catch {
      // Storage can be unavailable; the choice then lasts only for this page load.
    }
  }

  #read(): DesignViewerRole {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return DESIGN_VIEWER_ROLES.some(r => r.value === stored) ? (stored as DesignViewerRole) : 'partner-manager';
    } catch {
      return 'partner-manager';
    }
  }
}
