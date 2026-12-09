// DESIGN SHORTCUT, NOT PART OF THE TASK
// Floating toggle to switch the viewer role (partner / partner manager / marketing staff). Do not implement.
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { DESIGN_VIEWER_ROLES, DesignViewerRoleService } from './design-viewer-role.service';

@Component({
  selector: 'app-design-viewer-role-toggle',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="role-toggle" role="radiogroup" aria-label="View as" data-testid="design-viewer-role-toggle">
      <span class="role-toggle__label">View as</span>
      @for (option of options; track option.value) {
        <button
          type="button"
          role="radio"
          class="role-toggle__option"
          [class.role-toggle__option--active]="service.role() === option.value"
          [attr.aria-checked]="service.role() === option.value"
          (click)="service.set(option.value)"
        >
          {{ option.label }}
        </button>
      }
    </div>
  `,
  styles: `
    .role-toggle {
      position: fixed;
      right: 16px;
      bottom: 16px;
      z-index: 1000;
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 4px;
      background: #fff;
      border: 1px solid #d9d9e0;
      border-radius: 999px;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
      font-size: 13px;
    }
    .role-toggle__label {
      padding: 0 8px 0 12px;
      color: #6b6b7b;
    }
    .role-toggle__option {
      padding: 6px 12px;
      border: 0;
      border-radius: 999px;
      background: transparent;
      color: #1f1f2b;
      font: inherit;
      cursor: pointer;
    }
    .role-toggle__option--active {
      background: #1f1f2b;
      color: #fff;
    }
  `,
})
export class DesignViewerRoleToggleComponent {
  protected readonly service = inject(DesignViewerRoleService);
  protected readonly options = DESIGN_VIEWER_ROLES;
}
