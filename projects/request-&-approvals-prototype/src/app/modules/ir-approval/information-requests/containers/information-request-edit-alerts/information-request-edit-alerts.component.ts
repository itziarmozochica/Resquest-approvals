import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { AlertConfigFormComponent } from '@fz-original/app/modules/ir-approval/shared/components/alert-config-form/alert-config-form.component';
import { AlertConfigFormValue } from '@fz-original/app/modules/ir-approval/shared/models/alert-config.model';
import { fromAlertConfigPayload, toAlertConfigPayload } from '@fz-original/app/modules/ir-approval/shared/utils/alert-config-payload.util';
import { Partner } from '@fz-original/app/shared/models/partner/partner.model';
import { PartnerService } from '@fz-original/app/shared/services/partner/partner.service';
import { UserService } from '@fz-original/app/shared/services/user/user.service';
import { IgntBreadcrumbComponent, IgntBreadcrumbItem, IgntButtonComponent } from '@ignite/common';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { combineLatest } from 'rxjs';
import { filter, switchMap } from 'rxjs/operators';

import { InformationRequest } from '../../models/information-request.model';
import { InformationRequestsService } from '../../services/information-requests.service';

@Component({
  selector: 'app-information-request-edit-alerts',
  templateUrl: './information-request-edit-alerts.component.html',
  styleUrls: ['./information-request-edit-alerts.component.scss'],
  imports: [ReactiveFormsModule, TranslateModule, AlertConfigFormComponent, IgntBreadcrumbComponent, IgntButtonComponent],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InformationRequestEditAlertsComponent {
  readonly #requestsService = inject(InformationRequestsService);
  readonly #partnerService = inject(PartnerService);
  readonly #activatedRoute = inject(ActivatedRoute);
  readonly #router = inject(Router);
  readonly #destroyRef = inject(DestroyRef);
  readonly #translate = inject(TranslateService);

  readonly currentUserEmail: string | null = inject(UserService).getUser()?.email ?? null;
  readonly alertConfigControl = new FormControl<AlertConfigFormValue | null>(null);
  readonly request = signal<InformationRequest | null>(null);
  readonly partnerId = signal<number | null>(null);
  readonly launchId = signal<string>('');
  readonly loading = signal<boolean>(true);
  readonly error = signal<boolean>(false);
  readonly saving = signal<boolean>(false);
  readonly saveError = signal<boolean>(false);

  private readonly form = viewChild(AlertConfigFormComponent);

  readonly canSave = computed(
    () => !this.saving() && (this.form()?.isDirectoryLoaded() ?? false),
  );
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
    { label: String(this.#translate.instant('informationRequests.detail.title')), routerLink: this.#detailLink(), type: 'router' },
    { label: String(this.#translate.instant('approvals.detail.editAlerts')), type: 'label' },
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
          return this.#requestsService.get(partner.id, launchId, params.get('requestId') ?? '');
        }),
        takeUntilDestroyed(this.#destroyRef),
      )
      .subscribe(response => {
        this.loading.set(false);
        if (response.error || !response.data) {
          this.error.set(true);
          return;
        }
        this.request.set(response.data);
        if (!this.launchId() && response.data.launchId) {
          this.launchId.set(response.data.launchId);
        }
        this.alertConfigControl.setValue(fromAlertConfigPayload(response.data.alertConfig));
      });
  }

  save(): void {
    const request = this.request();
    const partnerId = this.partnerId();
    if (!request || partnerId === null || !this.canSave()) {
      return;
    }
    this.saving.set(true);
    this.saveError.set(false);
    this.#requestsService
      .updateAlertConfig(partnerId, request.id, toAlertConfigPayload(this.alertConfigControl.value) ?? {})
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
    const requestId = this.request()?.id ?? this.#activatedRoute.snapshot.paramMap.get('requestId') ?? '';
    return this.launchId()
      ? ['/project-management/projects', this.launchId(), 'information-requests', requestId]
      : ['/project-management/information-requests', requestId];
  }
}
