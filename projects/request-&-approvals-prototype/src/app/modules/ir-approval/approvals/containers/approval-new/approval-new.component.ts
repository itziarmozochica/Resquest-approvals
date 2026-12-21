import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, ViewChild, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import {
  AlertConfigFormComponent,
  OWNER_REQUIRED_ERROR,
  PARTNER_USER_REQUIRED_ERROR,
} from '@fz-original/app/modules/ir-approval/shared/components/alert-config-form/alert-config-form.component';
import { approvalOwnerRules } from '@fz-original/app/modules/ir-approval/shared/utils/owner-sections.util';
import { IgntAlertComponent } from '@ignite/common';
import { IgntTagComponent } from '@ignite/legacy/components/ignt-tag/ignt-tag.component';
import { ToastService } from '@fz-original/app/shared/services/toast/toast.service';
import { AlertSentiment } from '@ignite/legacy/components/ignt-alert/ignt-alert.component';
import { IgntFieldErrorComponent } from '@ignite/legacy/components/ignt-field-error/ignt-field-error.component';
import { DriveFolderButtonComponent } from '@fz-original/app/modules/ir-approval/shared/components/drive-folder-button/drive-folder-button.component';
import { FzUploadComponent } from '@fz-original/app/modules/ir-approval/shared/components/fz-upload/fz-upload.component';
import { StepActionBarComponent } from '@fz-original/app/modules/ir-approval/shared/components/step-action-bar/step-action-bar.component';
import { ConfirmActionDialogComponent } from '@fz-original/app/modules/ir-approval/shared/components/confirm-action-dialog/confirm-action-dialog.component';
import { ConfirmActionDialogData } from '@fz-original/app/modules/ir-approval/shared/components/confirm-action-dialog/confirm-action-dialog.model';
import { AlertDirectories, FinalizeErrorMessage } from '@fz-original/app/modules/ir-approval/shared/models/alert-config-finalize.model';
import {
  AlertConfigFormValue,
  ApprovalValidationMode,
  createDefaultAlertConfig,
  DEFAULT_ALERT_CONFIG,
  supportsValidationMode,
  validationModeNeedsRecipient,
} from '@fz-original/app/modules/ir-approval/shared/models/alert-config.model';
import {
  FzDriveCommit,
  FzFileCommit,
  FzPreviewResolver,
  FzUploadItem,
  FzUploadResult,
} from '@fz-original/app/modules/ir-approval/shared/models/fz-upload.model';
import { AlertConfigPrefetchService } from '@fz-original/app/modules/ir-approval/shared/services/alert-config-prefetch.service';
import {
  APPROVAL_UPLOAD_ACCEPT,
  APPROVAL_UPLOAD_FORMATS_LABEL,
  APPROVAL_UPLOAD_MIME_TYPES,
} from '@fz-original/app/modules/ir-approval/shared/upload/approval-upload-formats';
import {
  describeFinalizeError,
  resolveAlertRecipientDisplays, resolveAlertRecipientRows, type AlertRecipientSummaryRow,
} from '@fz-original/app/modules/ir-approval/shared/utils/alert-config-finalize.util';
import { RecipientsSummaryTableComponent } from '../../../shared/components/recipients-summary-table/recipients-summary-table.component';
import { toAlertConfigPayload } from '@fz-original/app/modules/ir-approval/shared/utils/alert-config-payload.util';
import { ProjectDriveFolder } from '@fz-original/app/modules/project-management/models/project-drive-folder.model';
import { Project } from '@fz-original/app/modules/project-management/models/project.model';
import { ProjectDriveFolderService } from '@fz-original/app/modules/project-management/services/project-drive-folder.service';
import { ProjectsService } from '@fz-original/app/modules/project-management/services/projects.service';
import { BaseResponse } from '@fz-original/app/shared/models/base-response';
import { Partner } from '@fz-original/app/shared/models/partner/partner.model';
import { FeatureFlags } from '@fz-original/app/shared/optimizely/feature-flags';
import { OptimizelyService } from '@fz-original/app/shared/optimizely/optimizely.service';
import { PartnerService } from '@fz-original/app/shared/services/partner/partner.service';
import { UserService } from '@fz-original/app/shared/services/user/user.service';
import {
  IgntBreadcrumbComponent,
  IgntBreadcrumbItem,
  IgntButtonComponent,
  IgntDialogService,
  IgntOptionTileComponent,
  IgntProgressStepperComponent,
  IgntPillButtonComponent,
  IgntProgressStepperItem,
  IgntSwitchComponent,
} from '@ignite/common';
import { IgntTabsItemComponent } from '@ignite/legacy/components/ignt-tabs/ignt-tabs-item/ignt-tabs-item.component';
import { IgntTabsComponent } from '@ignite/legacy/components/ignt-tabs/ignt-tabs.component';
import { IgntInputFieldComponent } from '@ignite/legacy/components/ignt-input-field/ignt-input-field.component';
import { IgntTextareaFieldComponent } from '@ignite/legacy/components/ignt-textarea-field/ignt-textarea-field.component';
import { IgntTypeaheadModule } from '@fz-original/app/shared/layout/filters/ignt-typeahead/ignt-typeahead.module';
import type { SelectOption } from '@fz-original/app/shared/layout/filters/select/select.interface';
import { DesignViewerRoleService } from '@fz-original/app/shared/design-shortcuts/design-viewer-role.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { concat, Observable, of, Subject } from 'rxjs';
import { distinctUntilChanged, filter, map, skip, switchMap, take, toArray } from 'rxjs/operators';

import { ApprovalDriveFileTreeComponent } from '../../components/approval-drive-file-tree/approval-drive-file-tree.component';
import { ApprovalZiflowFolderPickerComponent } from '../../components/approval-ziflow-folder-picker/approval-ziflow-folder-picker.component';
import { SubtypePayloadEditorComponent } from '../../components/subtype-payload-editor/subtype-payload-editor.component';
import { isSheetBasedSubtype, isUrlBasedSubtype, SubtypePayloadValue } from '../../components/subtype-payload-editor/subtype-payload-editor.types';
import { SectionHeaderComponent } from '@fz-original/app/modules/ir-approval/shared/components/section-header/section-header.component';
import { IgntCardComponent, IgntCardHeaderComponent } from '@ignite/common';
import {
  ApprovalSubtypePayloadFormGroup,
  buildSubtypePayloadForm,
  patchSubtypePayloadForm,
  subtypePayloadValueFromForm,
} from '../../components/subtype-payload-editor/subtype-payload-form.util';
import { ApprovalDriveFileSelection, isApprovalDriveFileSelectionActive } from '../../models/approval-drive-file.model';
import { ApprovalAsset } from '../../models/approval.model';
import { ZiflowFolderSelection } from '../../models/ziflow-folder.model';
import { ApprovalAssetsService, DriveFileValidation } from '../../services/approval-assets.service';
import { ApprovalsService } from '../../services/approvals.service';
import { uploadedAssetRelativePaths } from '../../utils/approval-asset-relative-paths.util';
import { APPROVAL_CATEGORY_OPTIONS, APPROVAL_SUBTYPE_ICONS, ApprovalCategory, subtypesForCategory } from './approval-new.catalog';
import { parseDriveUrl } from './approval-new.drive-url';
import { buildApprovalCreatePayload, isCampaignComplete, isConfigureComplete, parseDraftPayload } from './approval-new.payload';

type SubmitErrorKey = 'submitFailed';

/** Smallest width an option tile keeps its copy readable at, and the grid gap (foundations space-3). */
const TILE_MIN_WIDTH_PX = 168;
const TILE_GAP_PX = 12;

interface RecentCampaign {
  name: string;
  startDate: string;
  endDate: string;
}

interface ApprovalTypeGroup {
  category: ApprovalCategory;
  subtype: string;
}

/** Typeahead id for "not linked to a launch": the typeahead needs a non-empty id. */
const NO_LAUNCH_OPTION_ID = '__no-launch__';

// B2BOPX-11: launch, type, campaign, subtype, title and due date are merged into one «Context» step;
// «Content» keeps only what gets reviewed (links, sheet or uploads).
// Several types can be picked at once (one approval is created per type). The Event URL gets a screen of
// its own («event») when it is sent together with marketing types; the marketing types share «content».
export type WizardStep = 'context' | 'event' | 'content' | 'alerts' | 'review';

interface ApprovalForm {
  title: FormControl<string>;
  category: FormControl<string>;
  subtype: FormControl<string>;
  description: FormControl<string>;
  dueDate: FormControl<string>;
  marketingRequestLink: FormControl<string>;
  specificCampaignName: FormControl<string>;
  specificCampaignStartDate: FormControl<string>;
  specificCampaignEndDate: FormControl<string>;
  subtypePayload: ApprovalSubtypePayloadFormGroup;
  assetIds: FormControl<string[]>;
  assetRelativePaths: FormControl<Record<string, string>>;
  driveFiles: FormControl<ApprovalDriveFileSelection[]>;
  alertConfig: FormControl<AlertConfigFormValue | null>;
  ziflowFolder: FormControl<string | null>;
  ziflowFolderThumbnail: FormControl<string | null>;
}

interface DrivePreflightSummary extends DriveFileValidation {
  driveFileId: string;
  rootUrl?: string | null;
  selectedChildDriveFileIds?: string[];
}

// Re-exported for callers/specs that referenced the previous single-page constant.
export { APPROVAL_CATEGORY_OPTIONS } from './approval-new.catalog';

@Component({
  selector: 'app-approval-new',
  templateUrl: './approval-new.component.html',
  styleUrls: ['./approval-new.component.scss'],
  imports: [
    RecipientsSummaryTableComponent,
    NgTemplateOutlet,
    ReactiveFormsModule,
    TranslateModule,
    IgntButtonComponent,
    IgntTabsComponent,
    IgntTabsItemComponent,
    IgntBreadcrumbComponent,
    IgntProgressStepperComponent,
    IgntInputFieldComponent,
    IgntTextareaFieldComponent,
    IgntTagComponent,
    IgntAlertComponent,
    IgntSwitchComponent,
    IgntPillButtonComponent,
    FzUploadComponent,
    DriveFolderButtonComponent,
    AlertConfigFormComponent,
    ApprovalDriveFileTreeComponent,
    ApprovalZiflowFolderPickerComponent,
    SubtypePayloadEditorComponent,
    StepActionBarComponent,
    IgntOptionTileComponent,
    IgntTypeaheadModule,
    IgntFieldErrorComponent,
    IgntCardComponent,
    IgntCardHeaderComponent,
    SectionHeaderComponent,
  ],
  providers: [AlertConfigPrefetchService],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApprovalNewComponent {
  readonly #fb = inject(FormBuilder).nonNullable;
  readonly form: FormGroup<ApprovalForm> = this.#fb.group<ApprovalForm>({
    title: this.#fb.control<string>('', { validators: [Validators.required] }),
    category: this.#fb.control<string>('', { validators: [Validators.required] }),
    subtype: this.#fb.control<string>('', { validators: [Validators.required] }),
    description: this.#fb.control<string>(''),
    dueDate: this.#fb.control<string>('', { validators: [Validators.required] }),
    marketingRequestLink: this.#fb.control<string>(''),
    specificCampaignName: this.#fb.control<string>(''),
    specificCampaignStartDate: this.#fb.control<string>(''),
    specificCampaignEndDate: this.#fb.control<string>(''),
    subtypePayload: buildSubtypePayloadForm(),
    assetIds: this.#fb.control<string[]>([]),
    assetRelativePaths: this.#fb.control<Record<string, string>>({}),
    driveFiles: this.#fb.control<ApprovalDriveFileSelection[]>([]),
    alertConfig: new FormControl<AlertConfigFormValue | null>(createDefaultAlertConfig()),
    ziflowFolder: new FormControl<string | null>(null),
    ziflowFolderThumbnail: new FormControl<string | null>(null),
  });

  readonly currentStep = signal<WizardStep>('context');
  /** Every approval type picked on Context, in catalog order. One approval is created per type. */
  readonly selectedSubtypes = signal<string[]>([]);
  /** What each picked URL-based type will send, keyed by subtype (one form per type, built on first use). */
  readonly #payloadForms = new Map<string, ApprovalSubtypePayloadFormGroup>();
  readonly #payloadValues = signal<Record<string, SubtypePayloadValue | null>>({});
  readonly activeAssetTab = signal<number>(0);
  readonly submitting = signal<boolean>(false);
  readonly error = signal<SubmitErrorKey | null>(null);
  readonly skippedDriveFiles = signal<string[]>([]);
  readonly created = signal<boolean>(false);
  readonly partnerId = signal<number | null>(null);
  readonly launchId = signal<string>('');
  readonly isStandalone = signal<boolean>(false);
  readonly availableProjects = signal<Project[]>([]);
  readonly projectsLoading = signal<boolean>(false);
  readonly selectedProjectId = signal<string | null>(null);
  readonly driveFolder = signal<ProjectDriveFolder | null>(null);
  readonly projectDisplayCode = signal<string>('');
  readonly projectName = signal<string>('');
  /** The launch's assigned PM: listed by default in "People to notify" on the Notifications step. */
  readonly launchPmEmail = signal<string>('');
  readonly supersedeDraftId = signal<string | null>(null);
  readonly alertError = signal<FinalizeErrorMessage | null>(null);
  /** Continue is always enabled; a failed attempt turns this on and lists what is still missing until it is fixed. */
  readonly #showStepErrors = signal(false);
  /** Set when Continue was refused on Notifications because no partner user is in the list. */
  readonly #partnerUserMissing = signal(false);
  readonly stepErrors = computed<string[]>(() => (this.#showStepErrors() ? this.#missingFor(this.currentStep()) : []));
  readonly currentUserEmail: string | null = inject(UserService).getUser()?.email ?? null;
  readonly directoryProjectId = computed<string | null>(() => {
    const id = this.isStandalone() ? this.selectedProjectId() : this.launchId();
    return id || null;
  });

  @ViewChild(AlertConfigFormComponent) private readonly alertConfigForm?: AlertConfigFormComponent;
  #finalizedAlertConfig: AlertConfigFormValue | null = null;
  #finalizedDirectories: AlertDirectories | null = null;

  readonly #assetIds = toSignal(this.form.controls.assetIds.valueChanges, { initialValue: [] as string[] });
  readonly #driveFiles = toSignal(this.form.controls.driveFiles.valueChanges, { initialValue: [] as ApprovalDriveFileSelection[] });
  readonly #ziflowFolder = toSignal(this.form.controls.ziflowFolder.valueChanges, { initialValue: null as string | null });
  readonly #titleValue = toSignal(this.form.controls.title.valueChanges, { initialValue: '' });
  readonly #dueDateValue = toSignal(this.form.controls.dueDate.valueChanges, { initialValue: '' });
  readonly #categoryValue = toSignal(this.form.controls.category.valueChanges, { initialValue: '' });
  /** Launch owners: marketing approvals need a Marketing owner. */
  readonly ownerRules = computed(() => approvalOwnerRules(this.#ownerSubtype()));
  /** A marketing type decides the owners when there is one (they need a Marketing owner); otherwise Event. */
  readonly #ownerSubtype = computed(() => {
    const picked = this.selectedSubtypes();
    return picked.find(subtype => categoryOfSubtype(subtype) === 'marketing') ?? picked[0] ?? '';
  });
  readonly #marketingRequestLink = toSignal(this.form.controls.marketingRequestLink.valueChanges, { initialValue: '' });
  readonly #specificCampaignName = toSignal(this.form.controls.specificCampaignName.valueChanges, { initialValue: '' });
  readonly #specificCampaignStartDate = toSignal(this.form.controls.specificCampaignStartDate.valueChanges, { initialValue: '' });
  readonly #specificCampaignEndDate = toSignal(this.form.controls.specificCampaignEndDate.valueChanges, { initialValue: '' });
  readonly #driveValidationById = signal<Record<string, DriveFileValidation>>({});

  readonly hasComputerItems = computed(() => this.#assetIds().length > 0);
  readonly hasDriveItems = computed(() => this.#driveFiles().some(file => this.#driveSelectionCount(file) > 0));
  readonly hasZiflowFolder = computed(() => !!this.#ziflowFolder());
  readonly hasUploads = computed(() => this.hasComputerItems() || this.hasDriveItems() || this.hasZiflowFolder());
  readonly drivePreflightSummaries = computed<DrivePreflightSummary[]>(() => {
    const summaries = this.#driveValidationById();
    return this.#driveFiles().flatMap(file => {
      const summary = summaries[file.driveFileId];
      return summary
        ? [
            {
              driveFileId: file.driveFileId,
              rootUrl: file.url ?? null,
              selectedChildDriveFileIds: file.selectedChildDriveFileIds,
              ...summary,
            },
          ]
        : [];
    });
  });
  readonly availableSubtypes = computed(() => subtypesForCategory(this.#categoryValue()));
  readonly isMarketing = computed(() => this.#categoryValue() === 'marketing');
  readonly isMarketingAsset = computed(() => this.selectedSubtypes().includes('marketing_asset'));
  readonly showValidationMode = computed(() => this.selectedSubtypes().some(subtype => supportsValidationMode(subtype)));

  /** Event sent together with marketing types: its URL goes on a screen of its own, before the marketing content. */
  readonly hasEventScreen = computed(() => {
    const picked = this.selectedSubtypes();
    return picked.includes('event') && picked.some(subtype => subtype !== 'event');
  });
  /** Types whose content is filled on the given step, one section each. */
  subtypesForStep(step: WizardStep): string[] {
    const picked = this.selectedSubtypes();
    if (!this.hasEventScreen()) {
      return step === 'content' ? picked : [];
    }
    if (step === 'event') {
      return ['event'];
    }
    return step === 'content' ? picked.filter(subtype => subtype !== 'event') : [];
  }

  readonly steps = computed<WizardStep[]>(() => {
    return this.hasEventScreen() ? ['context', 'event', 'content', 'alerts', 'review'] : ['context', 'content', 'alerts', 'review'];
  });
  readonly isFirstStep = computed(() => this.steps().indexOf(this.currentStep()) <= 0);
  readonly isLastStep = computed(() => {
    const steps = this.steps();
    return steps.indexOf(this.currentStep()) === steps.length - 1;
  });
  readonly currentStepIndex = computed<number>(() => this.steps().indexOf(this.currentStep()));
  readonly stepperItems = computed<IgntProgressStepperItem[]>(() =>
    this.steps().map(step => ({
      id: step,
      label: this.#translate.instant(`approvals.new.steps.${step}`),
      description: this.#translate.instant(`approvals.new.stepDescriptions.${step}`),
    })),
  );

  /** Project Management › launch (opens the home filtered by it) › New approval, like the launch items list. */
  readonly breadcrumbItems = computed<IgntBreadcrumbItem[]>(() => {
    const launchId = this.directoryProjectId();
    const launchName = this.projectName();
    return [
      { label: this.#translate.instant('projectManagement.records.breadcrumbRoot'), routerLink: ['/project-management/projects'], type: 'router' },
      ...(launchId && launchName
        ? [{ label: launchName, routerLink: ['/project-management/projects'], queryParams: { launch: launchId }, type: 'router' } as IgntBreadcrumbItem]
        : []),
      { label: this.#translate.instant('approvals.new.breadcrumb'), type: 'label' },
    ];
  });


  readonly #campaignValid = computed(() =>
    isCampaignComplete(
      this.isMarketing(),
      this.#marketingRequestLink(),
      this.#specificCampaignName(),
      this.#specificCampaignStartDate(),
      this.#specificCampaignEndDate(),
    ),
  );
  readonly #contextValid = computed(
    () =>
      (!this.isStandalone() || this.selectedProjectId() !== null) &&
      this.selectedSubtypes().length > 0 &&
      this.#campaignValid() &&
      this.#titleValue().trim().length > 0 &&
      this.#dueDateValue().trim().length > 0,
  );
  /** Whether a picked type has something for the partner to review. */
  isSubtypeContentComplete(subtype: string): boolean {
    const payload = isUrlBasedSubtype(subtype) || isSheetBasedSubtype(subtype) ? (this.#payloadValues()[subtype] ?? null) : null;
    return isConfigureComplete(subtype, this.#titleValue() || ' ', payload, this.hasUploads());
  }
  #stepContentValid(step: WizardStep): boolean {
    return this.subtypesForStep(step).every(subtype => this.isSubtypeContentComplete(subtype));
  }
  /** Continue was refused and this section is still empty: it shows its own message. */
  sectionMissing(subtype: string): boolean {
    return this.#showStepErrors() && !this.isSubtypeContentComplete(subtype);
  }
  readonly canSubmit = computed(
    () =>
      this.#contextValid() &&
      this.selectedSubtypes().every(subtype => this.isSubtypeContentComplete(subtype)),
  );

  readonly uploadCount = computed(
    () => this.#assetIds().length + this.#driveFiles().reduce((count, file) => count + this.#driveSelectionCount(file), 0),
  );
  /** Review: the links one approval sends. */
  linksFor(subtype: string): { url: string; mode: string; description: string }[] {
    const value = this.#payloadValues()[subtype];
    const urls = value?.urls ?? [];
    const modes = value?.urlPartnerReviewModes ?? [];
    const descriptions = value?.urlDescriptions ?? [];
    return urls.map((url, i) => ({ url, mode: modes[i] ?? 'approve', description: descriptions[i] ?? '' }));
  }
  categoryOf(subtype: string): ApprovalCategory {
    return categoryOfSubtype(subtype);
  }
  isUrlBased(subtype: string): boolean {
    return isUrlBasedSubtype(subtype) || isSheetBasedSubtype(subtype);
  }

  /** The content form of one URL-based type; built (and watched for the Review and the checks) on first use. */
  payloadFormFor(subtype: string): ApprovalSubtypePayloadFormGroup {
    let form = this.#payloadForms.get(subtype);
    if (!form) {
      const created = buildSubtypePayloadForm();
      form = created;
      this.#payloadForms.set(subtype, created);
      const publish = () =>
        this.#payloadValues.update(values => ({ ...values, [subtype]: subtypePayloadValueFromForm(subtype, created.getRawValue()) }));
      created.valueChanges.pipe(takeUntilDestroyed(this.#destroyRef)).subscribe(() => {
        publish();
        this.form.markAsDirty();
      });
      publish();
    }
    return form;
  }

  /** Review step: notified people as table rows (name, email, role, channels). */
  reviewRecipientRows(): AlertRecipientSummaryRow[] {
    const config = this.#finalizedAlertConfig;
    const directories = this.#finalizedDirectories;
    return config?.alertsEnabled && directories ? resolveAlertRecipientRows(config, directories) : [];
  }

  reviewRecipients(): { partners: string[]; fever: string[] } {
    const config = this.#finalizedAlertConfig;
    const directories = this.#finalizedDirectories;
    if (!config || !config.alertsEnabled || !directories) {
      return { partners: [], fever: [] };
    }
    return resolveAlertRecipientDisplays(config, directories);
  }

  reviewReminders(): { enabled: boolean; frequency: string; time: string } {
    const cfg = this.form.controls.alertConfig.value;
    if (!cfg || !cfg.alertsEnabled) {
      return { enabled: false, frequency: '', time: '' };
    }
    const hour = cfg.reminderLocalHour;
    const tz = cfg.reminderTimezone;
    const time = hour != null ? `${String(hour).padStart(2, '0')}:00${tz ? ` · ${tz}` : ''}` : (tz ?? '');
    return { enabled: true, frequency: cfg.frequency ?? '', time };
  }

  // DESIGN SHORTCUT, NOT PART OF THE TASK: the «View as» toggle stands in for the user's real permissions.
  readonly #viewerRole = inject(DesignViewerRoleService).role;
  /** Every approval type in one list, grouped by category. Marketing staff only send marketing approvals. */
  readonly typeOptions = computed<ApprovalTypeGroup[]>(() => {
    const allowed = approvalTypesForLaunch(this.directoryProjectId());
    return APPROVAL_CATEGORY_OPTIONS.filter(option => this.#viewerRole() !== 'marketing-staff' || option.value === 'marketing').flatMap(option =>
      option.subtypes.filter(subtype => !allowed || allowed.includes(subtype)).map(subtype => ({ category: option.value, subtype })),
    );
  });
  /** True when the launch (or "Not linked") hides some approval types, to explain why fewer show. */
  readonly typesLimitedByLaunch = computed(() => approvalTypesForLaunch(this.directoryProjectId()) !== null);
  /** The approval belongs to a named marketing campaign (name + dates); off means "not linked". */
  /** Width the type grid has, read from the page; 0 until it renders. */
  readonly #tileGridWidth = signal(0);
  private readonly tileGrid = viewChild<ElementRef<HTMLElement>>('tileGrid');
  /**
   * As many tiles per row as fit (all of them in one row on a wide screen), but never an uneven last row:
   * the rows needed at that width share the tiles out evenly (6 → 6, 3+3 or 2+2+2; 5 → 5 or 3+2).
   */
  readonly tileColumns = computed(() => {
    const count = this.typeOptions().length;
    const width = this.#tileGridWidth();
    if (!count || !width) {
      return Math.min(count, 3) || 1;
    }
    const fitting = Math.max(1, Math.floor((width + TILE_GAP_PX) / (TILE_MIN_WIDTH_PX + TILE_GAP_PX)));
    const rows = Math.ceil(count / Math.min(fitting, count));
    return Math.ceil(count / rows);
  });

  readonly campaignLinked = computed(() => this.#marketingRequestLink() === 'specific');
  // DESIGN SHORTCUT, NOT PART OF THE TASK: made-up recent campaigns; the real list would come from the partner's last approvals.
  readonly recentCampaigns: ReadonlyArray<RecentCampaign> = [
    { name: 'Summer Launch 2026', startDate: '2026-06-01', endDate: '2026-08-31' },
    { name: 'Black Friday 2026', startDate: '2026-11-20', endDate: '2026-11-30' },
    { name: 'Christmas Gift Guide', startDate: '2026-12-01', endDate: '2026-12-24' },
    { name: "Valentine's Day 2027", startDate: '2027-02-01', endDate: '2027-02-14' },
  ];
  readonly typeIcons: Readonly<Record<string, string>> = APPROVAL_SUBTYPE_ICONS;
  /** Read-only launch field when the approval is created from inside a launch. */
  readonly fixedLaunchControl = new FormControl<string>('', { nonNullable: true });
  readonly launchOptions = computed<SelectOption[]>(() => [
    { id: NO_LAUNCH_OPTION_ID, title: this.#translate.instant('approvals.new.context.noLaunch') },
    // "L498593984 | Name": the code identifies the launch and can be searched too.
    ...this.availableProjects().map(project => ({
      id: project.id,
      title: project.displayCode ? `${project.displayCode} | ${project.name}` : project.name,
      description: project.city ?? '',
    })),
  ]);
  readonly selectedLaunchOption = computed<SelectOption | undefined>(() => {
    const id = this.selectedProjectId();
    return id === null ? undefined : this.launchOptions().find(option => option.id === (id || NO_LAUNCH_OPTION_ID));
  });
  readonly marketingLinkOptions: ReadonlyArray<string> = ['general', 'specific', 'none'];

  readonly #destroyRef = inject(DestroyRef);
  readonly #tileGridObserver = effect(onCleanup => {
    const grid = this.tileGrid()?.nativeElement;
    if (!grid) {
      return;
    }
    const observer = new ResizeObserver(([entry]) => this.#tileGridWidth.set(entry.contentRect.width));
    observer.observe(grid);
    onCleanup(() => observer.disconnect());
  });
  readonly #partnerService = inject(PartnerService);
  readonly #service = inject(ApprovalsService);
  readonly #driveFolderService = inject(ProjectDriveFolderService);
  readonly #projectsService = inject(ProjectsService);
  readonly #assetsService = inject(ApprovalAssetsService);
  readonly #optimizelyService = inject(OptimizelyService);
  readonly ziflowEnabled = this.#optimizelyService.isFeatureEnabled(FeatureFlags.ZIFLOW_APPROVAL_FOLDERS) ?? false;
  protected readonly hasAssetTabs = computed(() => this.isMarketingAsset() && this.ziflowEnabled);
  readonly #dialogService = inject(IgntDialogService);
  readonly #translate = inject(TranslateService);
  readonly #activatedRoute = inject(ActivatedRoute);
  readonly #router = inject(Router);
  readonly #alertConfigPrefetch = inject(AlertConfigPrefetchService);
  #suggestedValidationMode: ApprovalValidationMode | null = null;
  #draftIdToLoad: string | null = null;
  #exitDecision: Subject<boolean> | null = null;
  #exitConfirmed = false;

  constructor() {
    // A type the newly picked launch doesn't offer is unselected.
    effect(() => {
      const offered = this.typeOptions().map(option => option.subtype);
      const current = untracked(() => this.selectedSubtypes());
      if (current.some(subtype => !offered.includes(subtype))) {
        untracked(() => this.#setSelectedSubtypes(current.filter(subtype => offered.includes(subtype))));
      }
    });

    const routeProjectId = this.#activatedRoute.parent?.snapshot.paramMap.get('projectId') ?? '';
    this.launchId.set(routeProjectId);
    this.isStandalone.set(routeProjectId === '');
    this.currentStep.set(this.steps()[0]);
    const draftIdParam = this.#activatedRoute.snapshot.queryParamMap.get('draftId');
    if (draftIdParam) {
      this.supersedeDraftId.set(draftIdParam);
    }
    this.#draftIdToLoad = draftIdParam;

    this.form.controls.category.valueChanges.pipe(takeUntilDestroyed(this.#destroyRef)).subscribe(value => {
      if (!subtypesForCategory(value).includes(this.form.controls.subtype.value)) {
        this.form.controls.subtype.setValue('');
      }
      if (value !== 'marketing') {
        this.form.controls.marketingRequestLink.setValue('');
        this.form.controls.specificCampaignName.setValue('');
        this.form.controls.specificCampaignStartDate.setValue('');
        this.form.controls.specificCampaignEndDate.setValue('');
      }
    });
    // Unpicking Marketing assets drops what was uploaded for it; the URL lists of the other types are kept.
    toObservable(this.isMarketingAsset)
      .pipe(distinctUntilChanged(), skip(1), filter(picked => !picked), takeUntilDestroyed(this.#destroyRef))
      .subscribe(() => {
        this.#resetAssetStep();
        this.#clearCollectedAssets();
      });
    toObservable(this.showValidationMode)
      .pipe(distinctUntilChanged(), takeUntilDestroyed(this.#destroyRef))
      .subscribe(supported => this.#dropValidationModeUnsupportedBy(supported ? null : this.#ownerSubtype()));
    toObservable(this.directoryProjectId)
      .pipe(distinctUntilChanged(), skip(1), takeUntilDestroyed(this.#destroyRef))
      .subscribe(() => this.#resetAssetStep());

    this.#partnerService
      .observePartner()
      .pipe(
        filter((partner): partner is Partner => partner !== null),
        take(1),
        takeUntilDestroyed(this.#destroyRef),
      )
      .subscribe(partner => {
        this.partnerId.set(partner.id);
        if (this.#draftIdToLoad) {
          this.#loadDraft(partner.id, this.#draftIdToLoad);
        }
        if (this.isStandalone()) {
          this.#loadProjects(partner.id);
          // Standalone: the project is chosen on the first step, so the prefetch waits for onProjectPicked().
        } else {
          this.#loadDriveFolder(partner.id, this.launchId());
          this.#loadProjectDisplayCode(partner.id, this.launchId());
          // Launch-scoped: the project is fixed by the route, so warm the alert-config reads now (step 1).
          this.#prefetchAlertDirectory();
        }
      });
  }

  // Warms the alert-config directory/Slack reads so the (later) alerts step renders instantly. Called with the
  // committed directory project (which may be null for a standalone "no launch"), matching the id the
  // AlertConfigFormComponent later reads — so the on-mount request is served from cache instead of firing anew.
  #prefetchAlertDirectory(): void {
    const partnerId = this.partnerId();
    if (partnerId === null) {
      return;
    }
    const organizationId = this.#partnerService.getPartner()?.id ?? partnerId;
    this.#alertConfigPrefetch.prefetch(partnerId, this.directoryProjectId(), organizationId);
  }

  onZiflowFolderChange(selection: ZiflowFolderSelection): void {
    this.form.controls.ziflowFolder.setValue(selection.folder);
    this.form.controls.ziflowFolderThumbnail.setValue(selection.thumbnailUrl);
    this.#suggestValidationMode();
  }

  #clearZiflowSelection(): void {
    if (this.form.controls.ziflowFolder.value === null && this.form.controls.ziflowFolderThumbnail.value === null) {
      return;
    }
    this.form.controls.ziflowFolder.setValue(null);
    this.form.controls.ziflowFolderThumbnail.setValue(null);
    this.#suggestValidationMode();
  }

  #resetAssetStep(): void {
    this.activeAssetTab.set(0);
    this.#clearZiflowSelection();
  }
  #dropValidationModeUnsupportedBy(subtype: string | null): void {
    const alertConfig = this.form.controls.alertConfig.value;
    if (alertConfig === null || !subtype || supportsValidationMode(subtype) || alertConfig.validationMode === 'only_one') {
      return;
    }
    this.#suggestedValidationMode = 'only_one';
    this.form.controls.alertConfig.setValue({ ...alertConfig, validationMode: 'only_one' });
  }

  #suggestValidationMode(): void {
    const alertConfig = this.form.controls.alertConfig.value;
    if (alertConfig === null) {
      return;
    }
    const suggested: ApprovalValidationMode = this.form.controls.ziflowFolder.value ? 'everyone' : 'only_one';
    if (alertConfig.validationMode === suggested) {
      return;
    }
    const chosenByUser = alertConfig.validationMode !== (this.#suggestedValidationMode ?? DEFAULT_ALERT_CONFIG.validationMode);
    if (chosenByUser) {
      return;
    }
    this.#suggestedValidationMode = suggested;
    this.form.controls.alertConfig.setValue({ ...alertConfig, validationMode: suggested });
  }

  selectMarketingLink(link: string): void {
    this.form.controls.marketingRequestLink.setValue(link);
  }

  next(): void {
    const steps = this.steps();
    const index = steps.indexOf(this.currentStep());
    if (index < 0 || index >= steps.length - 1) {
      return;
    }
    const step = this.currentStep();
    if (!this.isStepValid(step)) {
      this.form.markAllAsTouched();
      this.#showStepErrors.set(true);
      this.#revealFieldErrors();
      return;
    }
    if (step === 'alerts' && !this.#gateAlerts()) {
      this.#showStepErrors.set(this.#partnerUserMissing());
      return;
    }
    this.#showStepErrors.set(false);
    this.currentStep.set(steps[index + 1]);
  }

  previous(): void {
    this.alertError.set(null);
    this.#partnerUserMissing.set(false);
    this.#showStepErrors.set(false);
    const steps = this.steps();
    const index = steps.indexOf(this.currentStep());
    if (index > 0) {
      this.currentStep.set(steps[index - 1]);
    }
  }

  onStepSelect(index: number): void {
    const steps = this.steps();
    const currentIndex = steps.indexOf(this.currentStep());
    if (index < 0 || index >= steps.length || index === currentIndex) {
      return;
    }
    this.alertError.set(null);
    if (index < currentIndex) {
      this.currentStep.set(steps[index]);
      return;
    }
    for (let i = currentIndex; i < index; i++) {
      if (!this.isStepValid(steps[i]) || (steps[i] === 'alerts' && !this.#gateAlerts())) {
        this.currentStep.set(steps[i]);
        this.#showStepErrors.set(true);
        setTimeout(() => this.#revealFieldErrors());
        return;
      }
    }
    this.currentStep.set(steps[index]);
  }

  /** Whether Continue was refused for this reason; each field shows its own message. */
  hasStepError(key: string): boolean {
    return this.stepErrors().includes(`approvals.new.stepErrors.${key}`);
  }

  /** Messages for `ignt-input-field`'s `customFormErrors`: the field shows them under itself. */
  requiredError(key: string): { type: string; message: string }[] {
    return [{ type: 'required', message: this.#translate.instant(`approvals.new.stepErrors.${key}`) }];
  }

  /**
   * `ignt-input-field` only shows an error after its control reports INVALID, so re-run the checks
   * of the empty fields (and flag the campaign fields, which have no validators of their own).
   */
  #revealFieldErrors(): void {
    const controls = this.form.controls;
    [controls.title, controls.dueDate].forEach(control => {
      control.markAsTouched();
      control.updateValueAndValidity();
    });
    if (this.isMarketing() && this.campaignLinked() && !this.#campaignValid()) {
      [controls.specificCampaignName, controls.specificCampaignStartDate, controls.specificCampaignEndDate].forEach(control => {
        if (!String(control.value ?? '').trim()) {
          control.markAsTouched();
          control.setErrors({ required: true });
        }
      });
    }
  }

  isStepValid(step: WizardStep): boolean {
    switch (step) {
      case 'context':
        return this.#contextValid();
      case 'event':
      case 'content':
        return this.#stepContentValid(step);
      case 'alerts':
        return this.#validationRuleHasSomebodyToWaitFor();
      default:
        return true;
    }
  }

  /** Translation keys of what the step still needs, in the order the fields appear. */
  #missingFor(step: WizardStep): string[] {
    const missing: string[] = [];
    if (step === 'context') {
      if (!this.#titleValue().trim()) missing.push('title');
      if (this.isStandalone() && this.selectedProjectId() === null) missing.push('launch');
      if (!this.#dueDateValue().trim()) missing.push('dueDate');
      if (!this.selectedSubtypes().length) missing.push('type');
      if (!this.#campaignValid()) missing.push('campaign');
    } else if (step === 'content' || step === 'event') {
      if (!this.#stepContentValid(step)) missing.push('content');
    } else if (step === 'alerts') {
      if (this.#partnerUserMissing()) missing.push('partnerUser');
      if (!this.#validationRuleHasSomebodyToWaitFor()) missing.push('validation');
    }
    return missing.map(key => `approvals.new.stepErrors.${key}`);
  }

  #validationRuleHasSomebodyToWaitFor(): boolean {
    return !validationModeNeedsRecipient(this.form.controls.alertConfig.value);
  }

  openDatePicker(event: Event): void {
    (event.target as HTMLInputElement).showPicker?.();
  }

  onProjectPicked(projectId: string): void {
    // Assets are created against the selected launch (or the partner for "no launch"), so a genuine change of
    // selection invalidates everything already collected. `null` means nothing was picked yet, so nothing can
    // have been uploaded; re-picking the same value (including re-confirming "no launch") keeps the user's work.
    const previousProjectId = this.selectedProjectId();
    this.selectedProjectId.set(projectId);
    if (previousProjectId !== null && previousProjectId !== projectId) {
      this.#clearCollectedAssets();
    }
    const partnerId = this.partnerId();
    if (partnerId === null) {
      return;
    }
    if (projectId) {
      this.#loadDriveFolder(partnerId, projectId);
      const picked = this.availableProjects().find(project => project.id === projectId);
      this.projectDisplayCode.set(picked?.displayCode ?? '');
      this.projectName.set(picked?.name ?? '');
      this.launchPmEmail.set(picked?.pmEmail ?? '');
    } else {
      this.driveFolder.set(null);
      this.projectDisplayCode.set('');
      this.projectName.set('');
      this.launchPmEmail.set('');
    }
    // Standalone flow: the project is chosen on the first step, so this is where the directory prefetch starts.
    this.#prefetchAlertDirectory();
  }

  /** Picks or unpicks an approval type; several can be picked and each becomes its own approval. */
  toggleApprovalType(subtype: string): void {
    const current = this.selectedSubtypes();
    this.#setSelectedSubtypes(current.includes(subtype) ? current.filter(picked => picked !== subtype) : [...current, subtype]);
    this.form.markAsDirty();
  }

  /**
   * Keeps the picked types in catalog order and the single-type controls in step: `subtype` holds the first one
   * and `category` is marketing as soon as a marketing type is picked (it shows the campaign block).
   */
  #setSelectedSubtypes(subtypes: string[]): void {
    const order = APPROVAL_CATEGORY_OPTIONS.flatMap(option => option.subtypes);
    const sorted = [...new Set(subtypes)].sort((a, b) => order.indexOf(a) - order.indexOf(b));
    sorted.filter(subtype => this.isUrlBased(subtype)).forEach(subtype => this.payloadFormFor(subtype));
    this.selectedSubtypes.set(sorted);
    const category = sorted.some(subtype => categoryOfSubtype(subtype) === 'marketing') ? 'marketing' : sorted.length ? 'event' : '';
    this.form.controls.category.setValue(category);
    this.form.controls.subtype.setValue(sorted[0] ?? '');
    // Marketing approvals start as "not linked to a campaign"; the toggle links one.
    if (category === 'marketing' && !this.form.controls.marketingRequestLink.value) {
      this.form.controls.marketingRequestLink.setValue('none');
    }
    // Leaving a step that no longer exists (Event screen gone) falls back to Context.
    if (!this.steps().includes(this.currentStep())) {
      this.currentStep.set('context');
    }
  }

  onCampaignToggle(linked: boolean): void {
    this.form.controls.marketingRequestLink.setValue(linked ? 'specific' : 'none');
    if (!linked) {
      this.form.patchValue({ specificCampaignName: '', specificCampaignStartDate: '', specificCampaignEndDate: '' });
    }
  }

  applyRecentCampaign(campaign: RecentCampaign): void {
    this.form.patchValue({
      specificCampaignName: campaign.name,
      specificCampaignStartDate: campaign.startDate,
      specificCampaignEndDate: campaign.endDate,
    });
  }

  isRecentCampaignApplied(campaign: RecentCampaign): boolean {
    return this.#specificCampaignName() === campaign.name;
  }

  /** Clicking anywhere on a date field opens the browser's date picker, not only its calendar icon. */
  openDatePickerIn(event: Event): void {
    const input = (event.currentTarget as HTMLElement).querySelector<HTMLInputElement>('input[type="date"]');
    try {
      input?.showPicker?.();
    } catch {
      // showPicker throws when the page has no user activation; the field stays usable by typing.
    }
  }

  onLaunchOptionSelected(option: SelectOption | null | undefined): void {
    if (!option) {
      return;
    }
    this.onProjectPicked(option.id === NO_LAUNCH_OPTION_ID ? '' : option.id);
  }

  /** Parses pasted Drive URLs for the shared upload component. Bound in the template. */
  readonly parseDriveUrl = parseDriveUrl;

  readonly mediaMimeTypes = APPROVAL_UPLOAD_MIME_TYPES;
  readonly mediaAccept = APPROVAL_UPLOAD_ACCEPT;
  readonly mediaFormatsLabel = APPROVAL_UPLOAD_FORMATS_LABEL;
  readonly driveFolderMimeType = 'application/vnd.google-apps.folder';

  #createdApprovalTarget: unknown[] | null = null;
  readonly #toastService = inject(ToastService);

  /**
   * Uploads a local file via the approval assets service; adapts the response for
   * {@link FzUploadComponent}. A missing launch is expected ("not linked to any launch") and routes the
   * service to its partner-scoped endpoints; only a missing partner is a genuine blocker.
   */
  readonly assetCommit: FzFileCommit = file => {
    const partnerId = this.partnerId();
    if (partnerId === null) {
      return of<FzUploadResult>({ ok: false, errorMessage: 'approvals.upload.errors.partnerUnavailable' });
    }
    return this.#assetsService.upload(partnerId, this.#effectiveProjectId(), file).pipe(map(toAssetResult));
  };

  readonly previewAsset: FzPreviewResolver = item =>
    this.#assetsService.fetchAssetUrl(this.partnerId() ?? 0, this.#effectiveProjectId(), item.id ?? '');

  /**
   * Validates a pasted/picked Drive selection against the backend the moment it is added, so an
   * unreachable or out-of-folder file surfaces an actionable message here instead of failing the whole
   * approval at submit. The file is still imported at submit time; this only probes accessibility.
   */
  readonly validateDrive: FzDriveCommit = selection => {
    const partnerId = this.partnerId();
    if (partnerId === null) {
      return of<FzUploadResult>({ ok: false, errorMessage: 'approvals.upload.errors.partnerUnavailable' });
    }
    return this.#assetsService.validateDriveFile(partnerId, this.#effectiveProjectId(), selection.driveFileId).pipe(
      map((response): FzUploadResult => {
        if (response.error || !response.data) {
          this.#forgetDriveValidation(selection.driveFileId);
          return { ok: false, errorMessage: driveValidationErrorKey(response.error?.code) };
        }
        if (!hasDrivePreflightSummary(response.data)) {
          this.#forgetDriveValidation(selection.driveFileId);
          return { ok: true };
        }
        if ((response.data.acceptedCount ?? 0) < 1) {
          this.#forgetDriveValidation(selection.driveFileId);
          return { ok: false, errorMessage: 'approvals.new.upload.noImportableDriveFiles' };
        }
        this.#rememberDriveValidation(selection.driveFileId, response.data);
        return { ok: true };
      }),
    );
  };

  /**
   * Splits the shared component's items back into the two form controls the create payload reads:
   * computer uploads → `assetIds`, Drive selections → `driveFiles`.
   */
  onUploadItemsChange(items: FzUploadItem[]): void {
    const assetIds = items
      .filter(item => item.source === 'computer' && item.status === 'uploaded' && item.id)
      .map(item => item.id as string);
    const currentSelections = new Map(
      this.form.controls.driveFiles.value.map(file => [file.driveFileId, file.selectedChildDriveFileIds] as const),
    );
    const validations = this.#driveValidationById();
    const driveFiles = items
      .filter(item => item.source === 'drive' && item.status === 'uploaded')
      .map<ApprovalDriveFileSelection>(item => ({
        driveFileId: item.driveFileId as string,
        name: item.name,
        mimeType: item.mimeType ?? '',
        url: item.url,
        selectedChildDriveFileIds:
          currentSelections.get(item.driveFileId as string) ?? defaultSelectedDriveFileIds(validations[item.driveFileId as string]),
      }));
    this.form.controls.assetIds.setValue(assetIds);
    this.form.controls.assetRelativePaths.setValue(uploadedAssetRelativePaths(items));
    this.form.controls.driveFiles.setValue(driveFiles);
    this.#pruneDriveValidationSummaries(driveFiles);
  }

  onDriveFileSelectionChange(driveFileId: string, selectedDriveFileIds: string[]): void {
    const driveFiles = this.form.controls.driveFiles.value.map(file =>
      file.driveFileId === driveFileId ? { ...file, selectedChildDriveFileIds: selectedDriveFileIds } : file,
    );
    this.form.controls.driveFiles.setValue(driveFiles);
    this.form.controls.driveFiles.markAsDirty();
    this.form.controls.driveFiles.markAsTouched();
  }

  cancel(): void {
    // B22: Cancel returns to the partner overview (launches grid), not the approvals list.
    this.#router.navigate(['/project-management/projects']);
  }

  submit(): void {
    // Additional comments are typed on the summary step, so sending creates the approval straight away.
    this.#dispatchCreate(false);
  }

  saveDraft(): void {
    this.#dispatchCreate(true);
  }

  hasUnsavedWork(): boolean {
    if (this.#exitConfirmed || this.created()) {
      return false;
    }
    return this.form.dirty || (this.#assetIds()?.length ?? 0) > 0 || (this.#driveFiles()?.length ?? 0) > 0 || this.hasZiflowFolder();
  }

  /**
   * Leaving the creation (Cancel, the breadcrumb or any other link) always asks first, even before anything is
   * filled in, with the usual cancel confirmation: "Keep editing" on the left, "Cancel creation" (danger) on the right.
   */
  canDeactivate(): boolean | Observable<boolean> {
    if (this.#exitConfirmed || this.created() || this.submitting()) {
      return true;
    }
    return this.#dialogService
      .openModal<boolean, ConfirmActionDialogData>(ConfirmActionDialogComponent, {
        size: 'sm',
        data: {
          kind: 'cancel',
          actionLabel: this.#translate.instant('approvals.new.cancelConfirm.action'),
          dismissLabel: this.#translate.instant('approvals.new.cancelConfirm.keepEditing'),
          description: this.#translate.instant('approvals.new.cancelConfirm.description'),
          question: this.#translate.instant('approvals.new.cancelConfirm.question'),
        },
      })
      .closed$.pipe(
        take(1),
        map(confirmed => confirmed === true),
      );
  }

  #saveDraftAndExit$(): Observable<boolean> {
    const decision = new Subject<boolean>();
    this.#exitDecision = decision;
    this.saveDraft();
    if (!this.submitting()) {
      this.#exitDecision = null;
      return of(false);
    }
    return decision.pipe(take(1));
  }

  #dispatchCreate(saveAsDraft: boolean): void {
    const partnerId = this.partnerId();
    if (this.submitting() || partnerId === null) {
      return;
    }
    if (!saveAsDraft && !this.canSubmit()) {
      return;
    }

    const finalizedAlertConfig = this.#finalizeAlertConfig();
    if (finalizedAlertConfig.ok === false) {
      this.#refuseOnTheAlertsStep(finalizedAlertConfig.error);
      return;
    }
    this.alertError.set(null);

    this.submitting.set(true);
    this.error.set(null);
    this.skippedDriveFiles.set([]);

    const projectId = this.#effectiveProjectId();
    const raw = this.form.getRawValue();
    const alertConfig = toAlertConfigPayload(finalizedAlertConfig.value);
    const subtypes = this.selectedSubtypes();
    // One approval per picked type, all with the same context (title, launch, due date, campaign) and notifications.
    const payloads = subtypes.map((subtype, index) => {
      const category = categoryOfSubtype(subtype);
      const isAsset = subtype === 'marketing_asset';
      return buildApprovalCreatePayload(
        {
          ...raw,
          category,
          subtype,
          subtypePayload: this.isUrlBased(subtype) ? this.payloadFormFor(subtype).getRawValue() : buildSubtypePayloadForm().getRawValue(),
          assetIds: isAsset ? raw.assetIds : [],
          assetRelativePaths: isAsset ? raw.assetRelativePaths : {},
          driveFiles: isAsset ? raw.driveFiles : [],
          ziflowFolder: isAsset ? raw.ziflowFolder : null,
          ziflowFolderThumbnail: isAsset ? raw.ziflowFolderThumbnail : null,
        },
        category === 'marketing',
        { alertConfig, saveAsDraft, supersedeId: index === 0 ? this.supersedeDraftId() : null },
      );
    });

    const createOne$ = (payload: (typeof payloads)[number]) =>
      projectId !== null ? this.#service.create(partnerId, projectId, payload) : this.#service.createStandalone(partnerId, payload);

    concat(...payloads.map(createOne$))
      .pipe(toArray(), takeUntilDestroyed(this.#destroyRef))
      .subscribe({
        next: responses => {
          this.submitting.set(false);
          const createdOnes = responses.filter(response => !response.error && !!response.data);
          if (!createdOnes.length) {
            this.#handleSubmitFailure(saveAsDraft);
            return;
          }
          // A non-draft approval is created PENDING, so it joins the server-derived pending counters
          // straight away and the cached projects list would otherwise report too few.
          if (!saveAsDraft) {
            this.#projectsService.invalidate(partnerId);
          }
          // Submitted: back to the Project management table (not the detail), where the new approvals are listed.
          let target: unknown[] = ['/project-management/projects'];
          if (saveAsDraft) {
            target = projectId !== null ? ['/project-management/projects', projectId, 'approvals'] : ['/project-management/approvals'];
          }
          const skipped = saveAsDraft ? [] : createdOnes.flatMap(response => response.data?.skippedDriveFiles ?? []);
          this.#exitConfirmed = true;
          if (this.#exitDecision) {
            this.#exitDecision.next(true);
            this.#exitDecision = null;
            return;
          }
          if (skipped.length > 0) {
            this.created.set(true);
            this.skippedDriveFiles.set(skipped);
            this.#createdApprovalTarget = target;
            this.#createdCount = createdOnes.length;
            return;
          }
          this.#router.navigate(target);
          if (!saveAsDraft) {
            this.#showCreatedToast(createdOnes.length);
          }
        },
        error: () => {
          this.submitting.set(false);
          this.#handleSubmitFailure(saveAsDraft);
        },
      });
  }

  #createdCount = 0;

  #showCreatedToast(count: number): void {
    this.#toastService.add({
      autoHide: true,
      message: count > 1 ? this.#translate.instant('approvals.new.createdToastMany', { count }) : this.#translate.instant('approvals.new.createdToast'),
      sentiment: AlertSentiment.positive,
    });
  }

  #handleSubmitFailure(saveAsDraft: boolean): void {
    this.error.set('submitFailed');
    if (this.#exitDecision) {
      this.#exitDecision.next(false);
      this.#exitDecision = null;
    }
    if (!saveAsDraft) {
      this.currentStep.set(this.steps().includes('event') ? 'event' : 'content');
    }
  }

  goToCreatedApproval(): void {
    if (this.#createdApprovalTarget) {
      this.#router.navigate(this.#createdApprovalTarget);
      if (this.#createdCount) {
        this.#showCreatedToast(this.#createdCount);
      }
    }
  }

  #rememberDriveValidation(driveFileId: string, validation: DriveFileValidation): void {
    this.#driveValidationById.update(current => ({ ...current, [driveFileId]: validation }));
  }

  #forgetDriveValidation(driveFileId: string): void {
    this.#driveValidationById.update(current => {
      if (!(driveFileId in current)) {
        return current;
      }
      const next = { ...current };
      delete next[driveFileId];
      return next;
    });
  }

  /**
   * Drops every asset gathered so far: the ids of the uploaded computer files, the Drive selections, and their
   * cached preflight summaries (which were validated against the previous launch's Drive folder). The shared
   * upload component keeps its own item list, but the configure step lives in a template `@switch` case, so that
   * component is destroyed on any step change and re-renders with an empty list — no orphaned rows survive.
   */
  #clearCollectedAssets(): void {
    this.form.controls.assetIds.setValue([]);
    this.form.controls.assetRelativePaths.setValue({});
    this.form.controls.driveFiles.setValue([]);
    this.#driveValidationById.set({});
  }

  #pruneDriveValidationSummaries(driveFiles: ApprovalDriveFileSelection[]): void {
    const allowed = new Set(driveFiles.map(file => file.driveFileId));
    this.#driveValidationById.update(current =>
      Object.fromEntries(Object.entries(current).filter(([driveFileId]) => allowed.has(driveFileId))),
    );
  }

  #driveSelectionCount(file: ApprovalDriveFileSelection): number {
    if (!isApprovalDriveFileSelectionActive(file)) {
      return 0;
    }
    if (file.selectedChildDriveFileIds !== undefined) {
      return file.selectedChildDriveFileIds.length;
    }
    const validation = this.#driveValidationById()[file.driveFileId];
    return driveValidationAcceptedFileCount(validation);
  }

  /** `null` for a standalone approval not linked to any launch, which routes the asset calls to the partner scope. */
  #effectiveProjectId(): string | null {
    return (this.isStandalone() ? this.selectedProjectId() : this.launchId()) || null;
  }

  #loadProjectDisplayCode(partnerId: number, projectId: string): void {
    this.#projectsService
      .get(partnerId, projectId)
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe({
        next: response => {
          if (response.data) {
            this.projectDisplayCode.set(response.data.displayCode ?? '');
            this.projectName.set(response.data.name ?? '');
            this.launchPmEmail.set(response.data.pmEmail ?? '');
            this.fixedLaunchControl.setValue(response.data.displayCode ? `${response.data.displayCode} | ${response.data.name}` : (response.data.name ?? ''));
          }
        },
      });
  }

  #refuseOnTheAlertsStep(error: FinalizeErrorMessage | null): void {
    this.alertError.set(error);
    if (this.steps().includes('alerts')) {
      this.currentStep.set('alerts');
    }
  }

  #gateAlerts(): boolean {
    const result = this.#finalizeAlertConfig();
    if (result.ok === false) {
      this.alertError.set(result.error);
      return false;
    }
    this.alertError.set(null);
    this.#finalizedAlertConfig = result.value;
    this.#finalizedDirectories = this.alertConfigForm?.loadedDirectories ?? null;
    return true;
  }

  #finalizeAlertConfig(): { ok: true; value: AlertConfigFormValue | null } | { ok: false; error: FinalizeErrorMessage | null } {
    const form = this.alertConfigForm;
    if (!form) {
      const value = this.form.controls.alertConfig.value;
      if (validationModeNeedsRecipient(value)) {
        return { ok: false, error: describeFinalizeError('validation_mode_needs_recipient') };
      }
      return { ok: true, value };
    }
    const result = form.finalize();
    this.#partnerUserMissing.set(result.ok === false && result.error === PARTNER_USER_REQUIRED_ERROR);
    if (result.ok === false && (result.error === PARTNER_USER_REQUIRED_ERROR || result.error === OWNER_REQUIRED_ERROR)) {
      // The message is shown inline under the people list.
      form.showValidationErrors();
      return { ok: false, error: null };
    }
    if (result.ok === false) {
      return { ok: false, error: describeFinalizeError(result.error) };
    }
    return { ok: true, value: result.value };
  }

  #loadDriveFolder(partnerId: number, projectId: string): void {
    this.#driveFolderService
      .get(partnerId, projectId)
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe({
        next: response => this.driveFolder.set(response.error || !response.data ? null : response.data),
        error: () => this.driveFolder.set(null),
      });
  }

  #loadProjects(partnerId: number): void {
    this.projectsLoading.set(true);
    this.#projectsService
      .list(partnerId)
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe({
        next: response => {
          this.projectsLoading.set(false);
          if (response.data) {
            this.availableProjects.set(response.data);
            // Coming from the home filtered by a launch (?launch=<id>), that launch is preselected.
            const launchParam = this.#activatedRoute.snapshot.queryParamMap.get('launch');
            if (this.selectedProjectId() === null) {
              // Otherwise it starts as "Not linked to a launch", which the user can change.
              this.onProjectPicked(launchParam && response.data.some(project => project.id === launchParam) ? launchParam : '');
            }
          }
        },
        error: () => {
          this.projectsLoading.set(false);
        },
      });
  }

  #loadDraft(partnerId: number, draftId: string): void {
    this.#service
      .get(partnerId, this.launchId(), draftId)
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe(response => {
        if (response.error || !response.data) {
          return;
        }
        const { patch, subtypePayload } = parseDraftPayload(response.data);
        this.form.patchValue(patch);
        if (patch.subtype) {
          this.#setSelectedSubtypes([patch.subtype]);
          if (this.isUrlBased(patch.subtype)) {
            patchSubtypePayloadForm(this.payloadFormFor(patch.subtype), subtypePayload);
          }
        }
        this.form.updateValueAndValidity();
      });
  }
}

function categoryOfSubtype(subtype: string): ApprovalCategory {
  return APPROVAL_CATEGORY_OPTIONS.find(option => option.subtypes.includes(subtype))?.value ?? 'marketing';
}

function toAssetResult(response: BaseResponse<ApprovalAsset | null>): FzUploadResult {
  if (response.error || !response.data) {
    return { ok: false, errorMessage: response.error?.message };
  }
  return { ok: true, id: response.data.id };
}

/** Maps the backend Drive-validation error code to an actionable i18n key the upload component shows. */
const DRIVE_VALIDATION_ERROR_KEYS: Readonly<Record<string, string>> = {
  DRIVE_FILE_NO_ACCESS: 'fzUpload.errors.driveLinkNoAccess',
  DRIVE_FILE_NOT_FOUND: 'fzUpload.errors.driveLinkNoAccess',
  DRIVE_FILE_TOO_LARGE: 'fzUpload.errors.driveLinkTooLarge',
  DRIVE_FOLDER_NOT_CONFIGURED: 'fzUpload.errors.driveFolderNotConfigured',
};

function driveValidationErrorKey(code: string | number | undefined): string {
  return (code !== undefined && DRIVE_VALIDATION_ERROR_KEYS[String(code)]) || 'fzUpload.errors.driveLinkNoAccess';
}

function hasDrivePreflightSummary(validation: DriveFileValidation): boolean {
  return validation.discoveredCount !== null && validation.acceptedCount !== null && validation.skippedCount !== null;
}

function defaultSelectedDriveFileIds(validation?: DriveFileValidation): string[] | undefined {
  if (!validation || validation.acceptedFiles.length === 0) {
    return undefined;
  }
  return validation.acceptedFiles.map(file => file.driveFileId);
}

function driveValidationAcceptedFileCount(validation?: DriveFileValidation): number {
  if (!validation) {
    return 1;
  }
  if (validation.acceptedFiles.length > 0) {
    return validation.acceptedFiles.length;
  }
  return validation.acceptedCount ?? 1;
}

/**
 * DESIGN SHORTCUT, NOT PART OF THE TASK: made-up approval types each mock launch still needs, so the type list
 * shrinks with the launch picked. `null` = every type. Without a launch there is no event to create or campaign to send.
 */
const LAUNCH_APPROVAL_TYPES: Readonly<Record<string, ReadonlyArray<string> | null>> = {
  // Madrid Spring Festival: everything still to approve.
  '11111111-1111-1111-1111-111111111111': null,
  // Barcelona Light Show: no marketing assets to add.
  '22222222-2222-2222-2222-222222222222': ['event', 'marketing_landings', 'crm_campaign', 'marketing_copy', 'marketing_secret_media'],
  // Lisbon Rooftop Sessions: the event plan and its landing only.
  '33333333-3333-3333-3333-333333333333': ['event', 'marketing_landings'],
};
const NOT_LINKED_APPROVAL_TYPES: ReadonlyArray<string> = ['event', 'marketing_landings', 'marketing_copy', 'marketing_asset', 'marketing_secret_media'];

function approvalTypesForLaunch(launchId: string | null): ReadonlyArray<string> | null {
  return launchId ? (LAUNCH_APPROVAL_TYPES[launchId] ?? null) : NOT_LINKED_APPROVAL_TYPES;
}
