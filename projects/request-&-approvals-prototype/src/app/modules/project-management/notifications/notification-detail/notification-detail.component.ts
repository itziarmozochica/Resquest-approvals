import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { IgntBreadcrumbComponent, IgntBreadcrumbItem, IgntButtonComponent } from '@ignite/common';
import { IgntTagComponent } from '@ignite/legacy/components/ignt-tag/ignt-tag.component';
import { IgntWrapperCardComponent } from '@ignite/legacy/components/ignt-wrapper-card/ignt-wrapper-card.component';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { map } from 'rxjs/operators';

import { DesignViewerRoleService } from '../../../../shared/design-shortcuts/design-viewer-role.service';
import { NotificationsStore } from '../notifications.store';

/** An inform-only notification: the partner reads it and marks it as read; Fever sees whether it was read. */
@Component({
  selector: 'app-notification-detail',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, TranslateModule, IgntBreadcrumbComponent, IgntButtonComponent, IgntTagComponent, IgntWrapperCardComponent],
  templateUrl: './notification-detail.component.html',
  styleUrls: ['./notification-detail.component.scss'],
})
export class NotificationDetailComponent {
  readonly #store = inject(NotificationsStore);
  readonly #translate = inject(TranslateService);
  // DESIGN SHORTCUT, NOT PART OF THE TASK: the viewer role toggle decides who is looking (partner or Fever).
  readonly #role = inject(DesignViewerRoleService).role;

  readonly #id = toSignal(inject(ActivatedRoute).paramMap.pipe(map(params => params.get('notificationId') ?? '')), { initialValue: '' });
  readonly notification = computed(() => this.#store.notifications().find(item => item.id === this.#id()));
  readonly isPartner = computed(() => this.#role() === 'partner');

  readonly breadcrumbItems = computed<IgntBreadcrumbItem[]>(() => {
    const notification = this.notification();
    const items: IgntBreadcrumbItem[] = [
      { label: String(this.#translate.instant('projectManagement.records.breadcrumbRoot')), routerLink: ['/project-management/projects'], type: 'router' },
    ];
    if (notification) {
      items.push({ label: notification.launchName, routerLink: ['/project-management/projects'], queryParams: { launch: notification.launchId }, type: 'router' });
      items.push({ label: notification.title, type: 'label' });
    }
    return items;
  });

  markAsRead(): void {
    const notification = this.notification();
    if (notification) {
      this.#store.markAsRead(notification.id);
    }
  }
}
