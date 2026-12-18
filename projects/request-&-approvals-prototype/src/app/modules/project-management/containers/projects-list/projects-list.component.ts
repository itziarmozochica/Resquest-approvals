import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';

import {
  IgntAlertComponent,
  IgntButtonComponent,
  IgntMenuComponent,
  IgntMenuItemComponent,
  IgntMenuTriggerForDirective,
  type TagSentiment,
} from '@ignite/common';
import { IgntTagComponent } from '@ignite/legacy/components/ignt-tag/ignt-tag.component';
import { IgntWrapperCardComponent } from '@ignite/legacy/components/ignt-wrapper-card/ignt-wrapper-card.component';
import { TranslateModule } from '@ngx-translate/core';
import { Observable } from 'rxjs';
import { filter, switchMap } from 'rxjs/operators';

import { DesignViewerRoleService } from '../../../../shared/design-shortcuts/design-viewer-role.service';
import { BaseResponse } from '../../../../shared/models/base-response';
import { Partner } from '../../../../shared/models/partner/partner.model';
import { FeatureFlags } from '../../../../shared/optimizely/feature-flags';
import { OptimizelyService } from '../../../../shared/optimizely/optimizely.service';
import { PartnerService } from '../../../../shared/services/partner/partner.service';
import { Permissions } from '../../../../shared/services/user/permissions';
import { UserService } from '../../../../shared/services/user/user.service';
import { Project, ProjectsPendingTotals } from '../../models/project.model';
import { ProjectsService } from '../../services/projects.service';
import { closedGatesTime, hasPendingEvaluationRecords, hasPendingRecords, isUpcomingCloseDate } from '../../utils/launch-records.utils';
import { NotificationsStore } from '../../notifications/notifications.store';
import { RecordsListComponent, type RecordStatusMode } from '../records-list/records-list.component';

type LaunchesListErrorKey = 'loadFailed' | 'forbidden';

// DESIGN SHORTCUT, NOT PART OF THE TASK: extra launches on sale, only in the Marketing view, to show how the
// Active launches card paginates when there are more than 4.
const demoLaunch = (id: string, name: string, city: string, opens: string, closes: string): Project =>
  ({ id, name, city, salesLaunchDate: opens, closedGatesDate: closes }) as unknown as Project;
const DEMO_ACTIVE_LAUNCHES: Project[] = [
  demoLaunch('demo-1', 'Valencia Candlelight', 'Valencia', '2026-11-02', '2027-01-30'),
  demoLaunch('demo-2', 'Seville Jazz Nights', 'Seville', '2026-11-15', '2027-02-12'),
  demoLaunch('demo-3', 'Bilbao Immersive Van Gogh', 'Bilbao', '2026-10-20', '2027-03-01'),
  demoLaunch('demo-4', 'Porto Wine Experience', 'Porto', '2026-12-01', '2027-03-20'),
  demoLaunch('demo-5', 'Malaga Sunset Cinema', 'Malaga', '2026-11-28', '2027-04-05'),
  demoLaunch('demo-6', 'Zaragoza Light Garden', 'Zaragoza', '2026-12-03', '2027-04-18'),
  demoLaunch('demo-7', 'Granada Flamenco Live', 'Granada', '2026-11-10', '2027-05-02'),
];

@Component({
  selector: 'app-projects-list',
  templateUrl: './projects-list.component.html',
  styleUrls: ['./projects-list.component.scss'],
  imports: [
    CommonModule,
    TranslateModule,
    IgntAlertComponent,
    IgntButtonComponent,
    IgntMenuComponent,
    IgntMenuItemComponent,
    IgntMenuTriggerForDirective,
    IgntTagComponent,
    RecordsListComponent,
    IgntWrapperCardComponent,
  ],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectsListComponent {
  readonly usersRoute = '/settings/users';
  readonly launches = signal<Project[]>([]);
  readonly loading = signal<boolean>(true);
  readonly error = signal<LaunchesListErrorKey | null>(null);
  // B27: upcoming launches (close-gates date today or later) first, soonest-ending first. Past or
  // undated launches stay listed only while they hold pending records, so the grid backs the summary
  // counts: past ones most recently closed first, then undated ones in backend order.
  readonly sortedLaunches = computed<Project[]>(() => {
    const now = new Date();
    const upcoming: { launch: Project; closesAt: number }[] = [];
    const pastWithPending: { launch: Project; closesAt: number }[] = [];
    const undatedWithPending: Project[] = [];
    for (const launch of this.launches()) {
      const closesAt = closedGatesTime(launch);
      if (closesAt === null) {
        if (this.#hasPendingWork(launch)) {
          undatedWithPending.push(launch);
        }
      } else if (isUpcomingCloseDate(closesAt, now)) {
        upcoming.push({ launch, closesAt });
      } else if (this.#hasPendingWork(launch)) {
        pastWithPending.push({ launch, closesAt });
      }
    }
    upcoming.sort((a, b) => a.closesAt - b.closesAt);
    pastWithPending.sort((a, b) => b.closesAt - a.closesAt);
    return [...upcoming.map(({ launch }) => launch), ...pastWithPending.map(({ launch }) => launch), ...undatedWithPending];
  });
  // Info notifications sent (mock store until there is an API).
  readonly notifications = computed(() => ({ sent: this.#notificationsStore.notifications().length }));
  // Launches on sale today, closest to closing first.
  readonly activeLaunches = computed<Project[]>(() => {
    const active = this.sortedLaunches().filter(launch => this.launchStatus(launch)?.labelKey === 'projectManagement.list.status.onSale');
    return this.isMarketing() ? [...active, ...DEMO_ACTIVE_LAUNCHES] : active;
  });
  // More than 4 active launches: paginate the card instead of letting it grow.
  readonly activePageSize = 4;
  readonly activePageIndex = signal(0);
  readonly activePage = computed<Project[]>(() => {
    const start = this.activePageIndex() * this.activePageSize;
    return this.activeLaunches().slice(start, start + this.activePageSize);
  });

  private readonly records = viewChild<RecordsListComponent>('records');
  private readonly recordsEl = viewChild('records', { read: ElementRef });

  onActivePageChange(direction: 'previous' | 'next'): void {
    this.activePageIndex.update(index => index + (direction === 'next' ? 1 : -1));
  }

  showPending(type: 'request' | 'approval', side: 'pendingPartner' | 'pendingFever' = 'pendingPartner'): void {
    this.records()?.showPending(type, side === 'pendingFever' ? 'fever' : 'partner');
  }

  readonly #destroyRef = inject(DestroyRef);
  readonly #launchesService = inject(ProjectsService);
  readonly #partnerService = inject(PartnerService);
  readonly #partner$: Observable<Partner> = this.#partnerService
    .observePartner()
    .pipe(filter((partner): partner is Partner => partner !== null));
  // The backend totals also count the records with no launch, which no launch counter holds.
  readonly #pendingTotals = toSignal<ProjectsPendingTotals | null>(
    this.#partner$.pipe(switchMap(partner => this.#launchesService.pendingTotals(partner.id))),
    { initialValue: null },
  );
  // Until every backend sends the totals, the sum of the launch counters stands in for a missing one.
  readonly totalPendingInformationRequests = computed<number>(
    () =>
      this.#pendingTotals()?.informationRequests ??
      this.launches().reduce((sum, launch) => sum + (launch.pendingInformationRequestsCount ?? 0), 0),
  );
  readonly totalPendingApprovals = computed<number>(
    () => this.#pendingTotals()?.approvals ?? this.launches().reduce((sum, launch) => sum + (launch.pendingApprovalsCount ?? 0), 0),
  );
  protected readonly totalPendingEvaluationInformationRequests = computed<number>(
    () =>
      this.#pendingTotals()?.evaluationInformationRequests ??
      this.launches().reduce((sum, launch) => sum + launch.pendingEvaluationInformationRequestsCount, 0),
  );
  protected readonly totalPendingEvaluationApprovals = computed<number>(
    () =>
      this.#pendingTotals()?.evaluationApprovals ??
      this.launches().reduce((sum, launch) => sum + launch.pendingEvaluationApprovalsCount, 0),
  );
  readonly #router = inject(Router);
  readonly #userService = inject(UserService);
  readonly #optimizely = inject(OptimizelyService);
  // DESIGN SHORTCUT, NOT PART OF THE TASK: the viewer role only changes what the prototype shows. In FeverZone it comes from permissions.
  readonly #viewerRole = inject(DesignViewerRoleService).role;
  readonly #notificationsStore = inject(NotificationsStore);
  protected readonly viewerRole = this.#viewerRole;
  // Marketing does not create or answer information requests today: approvals and info notifications only.
  isMarketing = (): boolean => this.#viewerRole() === 'marketing-staff';
  showCreate = (): boolean => (this.canCreateApproval || this.canCreateInformationRequest) && this.#viewerRole() !== 'partner';
  showAddMember = (): boolean => this.#viewerRole() === 'partner-manager';
  // One summary of the work in the viewer's court (not what they created or were sent): the partner's own pending
  // items, or what waits on Fever for Fever's side. Below it, everything they have ever had, pending or not.
  readonly summarySides = ['pendingPartner', 'pendingFever'] as const;
  /** The partner only sees their own pending items ("Pending"); Fever roles see both sides. */
  readonly visibleSides = computed(() =>
    this.#viewerRole() === 'partner' ? this.summarySides.filter(side => side === 'pendingPartner') : this.summarySides,
  );
  // Whose turn it is: what waits on the partner (to answer or review) and what waits on Fever (completed by the
  // partner, to be checked). The viewer's own side is marked.
  readonly summary = computed(() => {
    const isPartner = this.#viewerRole() === 'partner';
    // Counted from the table's own rows, so a figure here is always what the table lists when you click it.
    const counts = this.records()?.pendingCounts();
    // Marketing: approvals only. The partner manager sees both; its table starts filtered on requests (18 Dec).
    const requests = this.#viewerRole() !== 'marketing-staff';
    const approvals = true;
    return {
      isPartner,
      yourSide: isPartner ? ('pendingPartner' as const) : ('pendingFever' as const),
      showRequests: requests,
      showApprovals: approvals,
      pendingPartner: { approvals: counts?.partner.approvals ?? 0, requests: counts?.partner.requests ?? 0 },
      pendingFever: { approvals: counts?.fever.approvals ?? 0, requests: counts?.fever.requests ?? 0 },
    };
  });
  // Getters, not fields: permissions can arrive after the component is built, and the template must follow them.
  get canViewAdminFields(): boolean {
    return this.#userService.hasPermission('can_view_create_event');
  }
  protected get canEvaluate(): boolean {
    return this.#userService.hasPermission(Permissions.CAN_ADMIN_INFORMATION_REQUEST);
  }
  protected readonly pendingEvaluationQueryParams: { status: RecordStatusMode } = { status: 'completed' };
  get canCreateApproval(): boolean {
    return this.#userService.hasPermission(Permissions.CAN_CREATE_APPROVAL) &&
    this.#optimizely.isFeatureEnabled(FeatureFlags.PROJECT_MANAGEMENT_FZ) === true;
  }
  get canCreateInformationRequest(): boolean {
    return this.#userService.hasPermission(Permissions.CAN_CREATE_INFORMATION_REQUEST) &&
    this.#optimizely.isFeatureEnabled(FeatureFlags.PROJECT_MANAGEMENT_FZ) === true;
  }

  constructor() {
    this.#partner$
      .pipe(
        switchMap(partner => {
          this.loading.set(true);
          this.error.set(null);
          return this.#launchesService.list(partner.id);
        }),
        takeUntilDestroyed(this.#destroyRef),
      )
      .subscribe({
        next: (response: BaseResponse<Project[] | null>) => {
          this.loading.set(false);
          if (response.error) {
            this.error.set(this.#mapErrorKey(response.error));
            this.launches.set([]);
            return;
          }
          this.launches.set(response.data ?? []);
        },
        error: () => {
          this.loading.set(false);
          this.error.set('loadFailed');
          this.launches.set([]);
        },
      });
  }

  launchStatus(launch: Project): { labelKey: string; sentiment: TagSentiment } | null {
    const now = Date.now();
    const closes = launch.closedGatesDate ? new Date(launch.closedGatesDate).getTime() : null;
    const opens = launch.salesLaunchDate ? new Date(launch.salesLaunchDate).getTime() : null;
    if (closes !== null && closes < now) {
      return { labelKey: 'projectManagement.list.status.closed', sentiment: 'disable' };
    }
    if (opens !== null && opens > now) {
      return { labelKey: 'projectManagement.list.status.upcoming', sentiment: 'info' };
    }
    return opens !== null || closes !== null ? { labelKey: 'projectManagement.list.status.onSale', sentiment: 'positive' } : null;
  }

  goToUsers(): void {
    this.#router.navigate([this.usersRoute]);
  }

  create(kind: 'information-requests' | 'approvals'): void {
    // When the home is filtered by a launch (?launch=<id>), the new item starts with that launch preselected.
    const launch = this.#router.parseUrl(this.#router.url).queryParamMap.get('launch');
    this.#router.navigate(['/project-management', kind, 'new'], { queryParams: { launch: launch || null } });
  }

  createNotification(): void {
    this.#router.navigate(['/project-management/notifications/new']);
  }

  /** A launch is a filter of the table below, not a screen of its own: no change of screen. */
  onLaunchClick(launch: Project): void {
    this.records()?.filterByLaunch(launch.name);
    (this.recordsEl()?.nativeElement as HTMLElement | undefined)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  #mapErrorKey(error: { code: string | number }): LaunchesListErrorKey {
    return error.code === 403 || error.code === '403' ? 'forbidden' : 'loadFailed';
  }

  #hasPendingWork(launch: Project): boolean {
    return hasPendingRecords(launch) || (this.canEvaluate && hasPendingEvaluationRecords(launch));
  }
}
