import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';

import { Partner } from '@fz-original/app/shared/models/partner/partner.model';
import { PartnerService } from '@fz-original/app/shared/services/partner/partner.service';
import { IgntBreadcrumbComponent, IgntBreadcrumbItem } from '@ignite/common';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { combineLatest } from 'rxjs';
import { filter, switchMap } from 'rxjs/operators';

import { ApprovalAddItemsComponent, ApprovalAddItemsKind } from '../../components/approval-add-items/approval-add-items.component';
import { Approval } from '../../models/approval.model';
import { ApprovalsService } from '../../services/approvals.service';

@Component({
  selector: 'app-approval-add-items-page',
  templateUrl: './approval-add-items-page.component.html',
  styleUrls: ['./approval-add-items-page.component.scss'],
  imports: [TranslateModule, ApprovalAddItemsComponent, IgntBreadcrumbComponent],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApprovalAddItemsPageComponent {
  readonly #approvalsService = inject(ApprovalsService);
  readonly #partnerService = inject(PartnerService);
  readonly #activatedRoute = inject(ActivatedRoute);
  readonly #router = inject(Router);
  readonly #destroyRef = inject(DestroyRef);
  readonly #translate = inject(TranslateService);

  readonly approval = signal<Approval | null>(null);
  readonly partnerId = signal<number | null>(null);
  readonly launchId = signal<string>('');
  readonly loading = signal<boolean>(true);
  readonly error = signal<boolean>(false);

  /** Same rule as the detail page: URL approvals take more URLs, everything else takes uploaded files. */
  readonly kind = computed<ApprovalAddItemsKind>(() => {
    const urls = this.approval()?.payload?.['urls'];
    return Array.isArray(urls) && urls.length > 0 ? 'url' : 'asset';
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
    { label: String(this.#translate.instant('approvals.detail.addItems.button')), type: 'label' },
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
