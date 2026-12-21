// DESIGN SHORTCUT, NOT PART OF THE TASK
// Floating toggle to switch the viewer role (partner / partner manager / marketing staff). Do not implement.
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';

import { DesignFeedbackKind, DesignFeedbackService } from './design-feedback.service';
import { DESIGN_VIEWER_ROLES, DesignViewerRoleService, LOCKED_VIEWER_ROLE } from './design-viewer-role.service';

@Component({
  selector: 'app-design-viewer-role-toggle',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="role-toggle"
      role="radiogroup"
      aria-label="View as"
      data-testid="design-viewer-role-toggle"
      [style.left.px]="position()?.x"
      [style.top.px]="position()?.y"
      [style.right]="position() ? 'auto' : null"
      [style.bottom]="position() ? 'auto' : null"
      data-design-feedback-ui
    >
      <!-- Drag the handle to move the toggle out of the way; double-click it to send it back to the corner. -->
      <span
        class="role-toggle__handle"
        title="Drag to move · double-click to reset"
        aria-hidden="true"
        (pointerdown)="startDrag($event)"
        (dblclick)="resetPosition()"
        >⠿</span
      >
      <!-- A shared build locked to one role hides the role switcher. -->
      @if (!lockedRole) {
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
      <span class="role-toggle__divider" aria-hidden="true"></span>
      }
      <!-- Feedback: point at any part of the screen and leave a comment (listed on the handoff's Versions page). -->
      <button
        type="button"
        class="role-toggle__option role-toggle__feedback"
        [class.role-toggle__option--active]="feedbackActive()"
        [attr.aria-pressed]="feedbackActive()"
        (click)="togglePick('feedback')"
        data-testid="design-feedback-toggle"
      >
        Feedback
      </button>
      <!-- Iteration: point at a part of a screen and pick the production iteration it ships in (1st, 2nd, 3rd). -->
      <button
        type="button"
        class="role-toggle__option"
        [class.role-toggle__option--active]="iterationActive()"
        [attr.aria-pressed]="iterationActive()"
        (click)="togglePick('iteration')"
        data-testid="design-iteration-toggle"
      >
        Iteration
      </button>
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
    .role-toggle__handle {
      padding: 4px 2px 4px 8px;
      color: #9a9aa8;
      font-size: 16px;
      line-height: 1;
      cursor: grab;
      user-select: none;
      touch-action: none;
    }
    .role-toggle__handle:active {
      cursor: grabbing;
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
    .role-toggle__divider {
      width: 1px;
      height: 20px;
      margin: 0 4px;
      background: #d9d9e0;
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
  protected readonly lockedRole = LOCKED_VIEWER_ROLE;
  readonly #feedback = inject(DesignFeedbackService);
  readonly #active = signal<DesignFeedbackKind | null>(null);
  protected readonly feedbackActive = computed(() => this.#active() === 'feedback');
  protected readonly iterationActive = computed(() => this.#active() === 'iteration');

  protected togglePick(kind: DesignFeedbackKind): void {
    this.#feedback.toggle(kind);
    this.#active.set(this.#feedback.picking ? this.#feedback.kind : null);
    if (this.#feedback.picking) {
      // Picking ends on its own (a click on the page, Esc): follow it so the button doesn't stay pressed.
      const sync = (): void => {
        if (this.#feedback.picking) {
          this.#active.set(this.#feedback.kind);
          requestAnimationFrame(sync);
        } else {
          this.#active.set(null);
        }
      };
      requestAnimationFrame(sync);
    }
  }
  /** Top-left corner in the viewport once the toggle has been dragged; null keeps it in the bottom-right corner. */
  protected readonly position = signal<{ x: number; y: number } | null>(readStoredPosition());

  protected startDrag(event: PointerEvent): void {
    const toggle = (event.target as HTMLElement).closest<HTMLElement>('.role-toggle');
    if (!toggle) {
      return;
    }
    event.preventDefault();
    const rect = toggle.getBoundingClientRect();
    const offsetX = event.clientX - rect.left;
    const offsetY = event.clientY - rect.top;
    const move = (moveEvent: PointerEvent): void => {
      const x = Math.min(Math.max(0, moveEvent.clientX - offsetX), window.innerWidth - rect.width);
      const y = Math.min(Math.max(0, moveEvent.clientY - offsetY), window.innerHeight - rect.height);
      this.position.set({ x, y });
    };
    const stop = (): void => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stop);
      storePosition(this.position());
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', stop);
  }

  protected resetPosition(): void {
    this.position.set(null);
    storePosition(null);
  }
}

const POSITION_KEY = 'ra-design-viewer-role-position';

function readStoredPosition(): { x: number; y: number } | null {
  try {
    const stored = JSON.parse(localStorage.getItem(POSITION_KEY) ?? 'null') as { x: number; y: number } | null;
    if (!stored) {
      return null;
    }
    // Keep it on screen if the window got smaller since it was placed.
    return { x: Math.min(stored.x, window.innerWidth - 120), y: Math.min(stored.y, window.innerHeight - 48) };
  } catch {
    return null;
  }
}

function storePosition(position: { x: number; y: number } | null): void {
  try {
    if (position) {
      localStorage.setItem(POSITION_KEY, JSON.stringify(position));
    } else {
      localStorage.removeItem(POSITION_KEY);
    }
  } catch {
    // Storage can be unavailable; the position then lasts only for this page load.
  }
}
