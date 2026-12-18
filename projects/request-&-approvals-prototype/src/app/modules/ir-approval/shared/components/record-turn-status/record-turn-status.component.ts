import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import { IgntMenuComponent, IgntMenuItemComponent, IgntMenuTriggerForDirective } from '@ignite/common';
import { IgntButtonComponent } from '@ignite/legacy/components/ignt-button/ignt-button.component';
import { IgntTagComponent } from '@ignite/legacy/components/ignt-tag/ignt-tag.component';
import { TranslateModule } from '@ngx-translate/core';

import { DesignViewerRoleService } from '../../../../../shared/design-shortcuts/design-viewer-role.service';
import { RecordTurn, RecordTurnService } from '../../record-turn/record-turn.service';

/**
 * Whose turn it is, always visible, and the way to hand the record over. The partner sends it for review once every
 * item is decided; Fever can change it at any time.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslateModule, IgntTagComponent, IgntButtonComponent, IgntMenuComponent, IgntMenuItemComponent, IgntMenuTriggerForDirective],
  selector: 'app-record-turn-status',
  standalone: true,
  styles: [
    `
      :host {
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }
    `,
  ],
  template: `
    @if (turn(); as current) {
      <ignt-tag
        [sentiment]="current === 'fever' || isPartnerViewer() ? 'warning' : 'sharp'"
        variant="outline"
        [attr.data-status]="'pending-' + current"
        data-testid="record-turn-tag"
      >
        {{ tagKey(current) | translate }}
      </ignt-tag>
      @if (isPartnerViewer() && current === 'partner') {
        <ignt-button
          variant="primary"
          [label]="'recordTurn.sendForReview' | translate"
          [disabled]="!allDecided()"
          [attr.title]="allDecided() ? null : ('recordTurn.decideAllFirst' | translate)"
          (click)="change('fever')"
          data-testid="record-turn-send-for-review"
        />
      }
      <ignt-button
        variant="secondary"
        [label]="'recordTurn.changeStatus' | translate"
        [trailingIcon]="{ name: 'chevron-down', variant: 'solid' }"
        [igntMenuTriggerFor]="turnMenu"
        data-testid="record-turn-menu"
      />
      <ng-template #turnMenu>
        <ignt-menu>
          <ignt-menu-item
            [label]="(isPartnerViewer() ? 'approvals.status.pending' : 'projectManagement.list.summary.pendingPartner') | translate"
            value="partner"
            [disabled]="current === 'partner'"
            (triggered)="change('partner')"
            data-testid="record-turn-set-partner"
          />
          <ignt-menu-item
            [label]="'projectManagement.list.summary.pendingFever' | translate"
            value="fever"
            [disabled]="current === 'fever' || (isPartnerViewer() && !allDecided())"
            (triggered)="change('fever')"
            data-testid="record-turn-set-fever"
          />
        </ignt-menu>
      </ng-template>
    }
  `,
})
export class RecordTurnStatusComponent {
  readonly recordId = input.required<string>();
  /** The turn the record's own status implies; null when it is settled (completed, cancelled). */
  readonly fallbackTurn = input<RecordTurn | null>(null);
  /** Every item decided (approvals) or every question answered (requests). */
  readonly allDecided = input<boolean>(false);

  readonly #turns = inject(RecordTurnService);
  // DESIGN SHORTCUT, NOT PART OF THE TASK: the «View as» toggle stands in for the user's real permissions.
  readonly #viewerRole = inject(DesignViewerRoleService).role;

  readonly isPartnerViewer = computed(() => this.#viewerRole() === 'partner');
  readonly turn = computed(() => (this.fallbackTurn() === null ? null : this.#turns.turnOf(this.recordId(), this.fallbackTurn())));

  tagKey(turn: RecordTurn): string {
    if (turn === 'fever') return 'projectManagement.list.summary.pendingFever';
    return this.isPartnerViewer() ? 'approvals.status.pending' : 'projectManagement.list.summary.pendingPartner';
  }

  change(turn: RecordTurn): void {
    this.#turns.set(this.recordId(), turn);
  }
}
