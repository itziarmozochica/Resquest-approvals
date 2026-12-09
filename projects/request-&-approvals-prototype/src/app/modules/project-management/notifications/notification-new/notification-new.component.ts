import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { IgntBreadcrumbComponent, IgntBreadcrumbItem, IgntButtonComponent } from '@ignite/common';
import { IgntInputFieldComponent } from '@ignite/legacy/components/ignt-input-field/ignt-input-field.component';
import { IgntTextareaFieldComponent } from '@ignite/legacy/components/ignt-textarea-field/ignt-textarea-field.component';
import { IgntWrapperCardComponent } from '@ignite/legacy/components/ignt-wrapper-card/ignt-wrapper-card.component';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { filter, switchMap, take } from 'rxjs/operators';

import { IgntTypeaheadModule } from '@fz-original/app/shared/layout/filters/ignt-typeahead/ignt-typeahead.module';
import type { SelectOption } from '@fz-original/app/shared/layout/filters/select/select.interface';

import { Partner } from '../../../../shared/models/partner/partner.model';
import { PartnerService } from '../../../../shared/services/partner/partner.service';
import { Project } from '../../models/project.model';
import { ProjectsService } from '../../services/projects.service';
import { NotificationsStore } from '../notifications.store';

/** Send an inform-only notification: launch, who gets it, a title and the message. No reply, no approval. */
@Component({
  selector: 'app-notification-new',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    TranslateModule,
    IgntBreadcrumbComponent,
    IgntButtonComponent,
    IgntInputFieldComponent,
    IgntTextareaFieldComponent,
    IgntTypeaheadModule,
    IgntWrapperCardComponent,
  ],
  templateUrl: './notification-new.component.html',
  styleUrls: ['./notification-new.component.scss'],
})
export class NotificationNewComponent implements OnInit {
  readonly #store = inject(NotificationsStore);
  readonly #router = inject(Router);
  readonly #route = inject(ActivatedRoute);
  readonly #translate = inject(TranslateService);
  readonly #partnerService = inject(PartnerService);
  readonly #projectsService = inject(ProjectsService);
  readonly #destroyRef = inject(DestroyRef);

  readonly launches = signal<Project[]>([]);
  readonly launchId = signal<string>('');
  readonly submitted = signal(false);
  readonly launchOptions = computed<SelectOption[]>(() =>
    this.launches().map(launch => ({ id: launch.id, title: launch.name, description: launch.city ?? '' })),
  );
  readonly selectedLaunch = computed<SelectOption | undefined>(() => this.launchOptions().find(option => option.id === this.launchId()));

  readonly form = new FormGroup({
    recipients: new FormControl('Partner team', { nonNullable: true, validators: [Validators.required] }),
    title: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    message: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  readonly breadcrumbItems: IgntBreadcrumbItem[] = [
    { label: String(this.#translate.instant('projectManagement.records.breadcrumbRoot')), routerLink: ['/project-management/projects'], type: 'router' },
    { label: String(this.#translate.instant('projectManagement.notifications.new.title')), type: 'label' },
  ];

  ngOnInit(): void {
    this.launchId.set(this.#route.snapshot.queryParamMap.get('launch') ?? '');
    this.#partnerService
      .observePartner()
      .pipe(
        filter((partner): partner is Partner => partner !== null),
        take(1),
        switchMap(partner => this.#projectsService.list(partner.id)),
        takeUntilDestroyed(this.#destroyRef),
      )
      .subscribe(response => this.launches.set(response.data ?? []));
  }

  onLaunchSelected(option: SelectOption | null | undefined): void {
    this.launchId.set(option?.id ?? '');
  }

  cancel(): void {
    void this.#router.navigate(['/project-management/projects']);
  }

  send(): void {
    this.submitted.set(true);
    const launch = this.launches().find(item => item.id === this.launchId());
    if (!launch || this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    const created = this.#store.send({
      launchId: launch.id,
      launchName: launch.name,
      launchCity: launch.city ?? '',
      recipients: value.recipients,
      title: value.title,
      message: value.message,
    });
    void this.#router.navigate(['/project-management/notifications', created.id]);
  }
}
