import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { AlertConfigFormComponent } from '@fz-original/app/modules/ir-approval/shared/components/alert-config-form/alert-config-form.component';
import {
  AlertConfigFormValue,
  supportsValidationMode,
  validationModeNeedsRecipient,
} from '@fz-original/app/modules/ir-approval/shared/models/alert-config.model';
import { fromAlertConfigPayload, toAlertConfigPayload } from '@fz-original/app/modules/ir-approval/shared/utils/alert-config-payload.util';
import { Partner } from '@fz-original/app/shared/models/partner/partner.model';
import { PartnerService } from '@fz-original/app/shared/services/partner/partner.service';
import { UserService } from '@fz-original/app/shared/services/user/user.service';
import { IgntBreadcrumbComponent, IgntBreadcrumbItem, IgntButtonComponent } from '@ignite/common';
import { IgntToggleComponent } from '@ignite/legacy/components/ignt-toggle/ignt-toggle.component';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { combineLatest } from 'rxjs';
import { filter, map, switchMap } from 'rxjs/operators';

import { Approval } from '../../models/approval.model';
import { ApprovalsService } from '../../services/approvals.service';

@Component({
  selector: 'app-approval-edit-alerts',
  templateUrl: './approval-edit-alerts.component.html',
  styleUrls: ['./approval-edit-alerts.component.scss'],
  imports: [ReactiveFormsModule, TranslateModule, AlertConfigFormComponent, IgntBreadcrumbComponent, IgntButtonComponent, IgntToggleComponent],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApprovalEditAlertsComponent {
  readonly #approvalsService = inject(ApprovalsService);
  readonly #partnerService = inject(PartnerService);
  readonly #activatedRoute = inject(ActivatedRoute);
  readonly #router = inject(Router);
  readonly #destroyRef = inject(DestroyRef);
  readonly #translate = inject(TranslateService);

  readonly currentUserEmail: string | null = inject(UserService).getUser()?.email ?? null;
  readonly alertConfigControl = new FormControl<AlertConfigFormValue | null>(null);
  readonly approval = signal<Approval | null>(null);
  readonly partnerId = signal<number | null>(null);
  readonly launchId = signal<string>('');
  readonly loading = signal<boolean>(true);
  readonly error = signal<boolean>(false);
  readonly saving = signal<boolean>(false);
  readonly saveError = signal<boolean>(false);

  private readonly form = viewChild(AlertConfigFormComponent);
  readonly #value = toSignal(this.alertConfigControl.valueChanges, { initialValue: null as AlertConfigFormValue | null });

  readonly showValidationMode = computed(() => supportsValidationMode(this.approval()?.category));
  /** True once anything on the page changed: Save changes is available from then on. */
  readonly #dirty = toSignal(this.alertConfigControl.valueChanges.pipe(map(() => this.alertConfigControl.dirty)), { initialValue: false });
  readonly canSave = computed(() => !this.saving() && this.#dirty());
  readonly alertsEnabled = computed(() => this.#value()?.alertsEnabled ?? true);
  /** Contacts that get notifications: partner contacts plus PM contacts. */
  readonly contactCount = computed(() => {
    const value = this.#value();
    if (!value) {
      return 0;
    }
    const partners = Object.keys(value.recipientDelivery ?? {}).length || value.bdEmails.length;
    const pms = Object.keys(value.pmRecipientDelivery ?? {}).length || value.pmEmails.length;
    return partners + pms;
  });
  readonly breadcrumbItems = computed<IgntBreadcrumbItem[]>(() => [
    {
      label: String(this.#translate.instant('projectManagement.records.breadcrumbRoot')),
      routerLink: ['/project-management/projects'],
      type: 'router',
    },
    {
      label: String(this.#translate.instant('projectManagement.records.listTitle')),
      // The launch is a filter of the home table now, not a screen of its own (back keeps the home's filters).
      routerLink: ['/project-management/projects'],
      queryParams: { launch: this.launchId() },
      type: 'router',
    },
    { label: String(this.#translate.instant('approvals.detail.title')), routerLink: this.#detailLink(), type: 'router' },
    { label: String(this.#translate.instant('approvals.detail.tabs.alerts')), type: 'label' },
  ]);

  constructor() {
    combineLatest([
      this.#partnerService.observePartner().pipe(filter((partner): partner is Partner => partner !== null)),
      this.#activatedRoute.paramMap,
    ])
      .pipe(
        switchMap(([partner, params]) => {
          this.partnerId.set(partner.id);
          const launchId = this.#activatedRoute.parent?.snapshot.paramMap.get('projectId') ?? '';
          this.launchId.set(launchId);
          return this.#approvalsService.get(partner.id, launchId, params.get('approvalId') ?? '');
        }),
        takeUntilDestroyed(this.#destroyRef),
      )
      .subscribe(response => {
        this.loading.set(false);
        if (response.error || !response.data) {
          this.error.set(true);
          return;
        }
        this.approval.set(response.data);
        if (!this.launchId() && response.data.launchId) {
          this.launchId.set(response.data.launchId);
        }
        this.alertConfigControl.setValue(fromAlertConfigPayload(response.data.alertConfig));
      });
  }

  setAlertsEnabled(event: Event): void {
    const value = this.alertConfigControl.value;
    if (!value) {
      return;
    }
    this.alertConfigControl.markAsDirty();
    this.alertConfigControl.setValue({ ...value, alertsEnabled: (event.target as HTMLInputElement).checked });
  }

  save(): void {
    const approval = this.approval();
    const partnerId = this.partnerId();
    if (!approval || partnerId === null || !this.canSave()) {
      return;
    }
    this.saving.set(true);
    this.saveError.set(false);
    this.#approvalsService
      .updateAlertConfig(partnerId, approval.id, toAlertConfigPayload(this.alertConfigControl.value) ?? {})
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe({
        next: response => {
          this.saving.set(false);
          if (response.error) {
            this.saveError.set(true);
            return;
          }
          this.goBack();
        },
        error: () => {
          this.saving.set(false);
          this.saveError.set(true);
        },
      });
  }

  goBack(): void {
    void this.#router.navigate(this.#detailLink());
  }

  #detailLink(): string[] {
    const approvalId = this.approval()?.id ?? this.#activatedRoute.snapshot.paramMap.get('approvalId') ?? '';
    return this.launchId()
      ? ['/project-management/projects', this.launchId(), 'approvals', approvalId]
      : ['/project-management/approvals', approvalId];
  }
}
