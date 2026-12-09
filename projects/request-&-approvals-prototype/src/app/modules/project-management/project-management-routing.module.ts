import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { ProjectsListComponent } from './containers/projects-list/projects-list.component';
import { RecordsListComponent } from './containers/records-list/records-list.component';
import { NotificationDetailComponent } from './notifications/notification-detail/notification-detail.component';
import { NotificationNewComponent } from './notifications/notification-new/notification-new.component';

const routes: Routes = [
  { path: '', redirectTo: 'projects', pathMatch: 'full' },
  { path: 'projects', component: ProjectsListComponent },
  {
    path: 'projects/:projectId',
    component: RecordsListComponent,
    data: { defaultTypes: ['request', 'approval'], defaultStatus: 'pending' },
  },
  // Inform-only notifications: nothing to answer or approve.
  { path: 'notifications/new', component: NotificationNewComponent },
  { path: 'notifications/:notificationId', component: NotificationDetailComponent },
  {
    path: '',
    loadChildren: async () => await import('../ir-approval/ir-approval.module').then(m => m.IrApprovalModule),
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ProjectManagementRoutingModule {}
