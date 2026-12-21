import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, ElementRef, inject, signal, viewChild, ViewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import {
  AlertConfigFormComponent,
  OWNER_REQUIRED_ERROR,
  PARTNER_USER_REQUIRED_ERROR,
} from '@fz-original/app/modules/ir-approval/shared/components/alert-config-form/alert-config-form.component';
import { informationRequestOwnerRules } from '@fz-original/app/modules/ir-approval/shared/utils/owner-sections.util';
import { ConfirmActionDialogComponent } from '@fz-original/app/modules/ir-approval/shared/components/confirm-action-dialog/confirm-action-dialog.component';
import { ConfirmActionDialogData } from '@fz-original/app/modules/ir-approval/shared/components/confirm-action-dialog/confirm-action-dialog.model';
import { StepActionBarComponent } from '@fz-original/app/modules/ir-approval/shared/components/step-action-bar/step-action-bar.component';
import { AlertDirectories, FinalizeErrorMessage } from '@fz-original/app/modules/ir-approval/shared/models/alert-config-finalize.model';
import { AlertConfigFormValue, createDefaultAlertConfig } from '@fz-original/app/modules/ir-approval/shared/models/alert-config.model';
import { AlertConfigPrefetchService } from '@fz-original/app/modules/ir-approval/shared/services/alert-config-prefetch.service';
import {
  describeFinalizeError,
  resolveAlertRecipientDisplays, resolveAlertRecipientRows, type AlertRecipientSummaryRow,
} from '@fz-original/app/modules/ir-approval/shared/utils/alert-config-finalize.util';
import { RecipientsSummaryTableComponent } from '../../../shared/components/recipients-summary-table/recipients-summary-table.component';
import { toAlertConfigPayload } from '@fz-original/app/modules/ir-approval/shared/utils/alert-config-payload.util';
import { Project } from '@fz-original/app/modules/project-management/models/project.model';
import { PROJECT_MANAGEMENT_QUICK_SETUP_FROM_IR_FLAG } from '@fz-original/app/modules/project-management/project-management.optimizely-features';
import { ProjectsService } from '@fz-original/app/modules/project-management/services/projects.service';
import { DesignViewerRoleService } from '@fz-original/app/shared/design-shortcuts/design-viewer-role.service';
import { IgntTypeaheadModule } from '@fz-original/app/shared/layout/filters/ignt-typeahead/ignt-typeahead.module';
import type { SelectOption } from '@fz-original/app/shared/layout/filters/select/select.interface';
import { Partner } from '@fz-original/app/shared/models/partner/partner.model';
import { OptimizelyService } from '@fz-original/app/shared/optimizely/optimizely.service';
import { PartnerService } from '@fz-original/app/shared/services/partner/partner.service';
import { ToastService } from '@fz-original/app/shared/services/toast/toast.service';
import { UserService } from '@fz-original/app/shared/services/user/user.service';
import {
  IgntBreadcrumbComponent,
  IgntBreadcrumbItem,
  IgntDialogService,
  IgntOptionTileComponent,
  IgntPillButtonComponent,
  IgntSwitchComponent,
  IgntProgressStepperComponent,
  IgntProgressStepperItem,
} from '@ignite/common';
import { AlertSentiment } from '@ignite/legacy/components/ignt-alert/ignt-alert.component';
import { IgntFieldErrorComponent } from '@ignite/legacy/components/ignt-field-error/ignt-field-error.component';
import { IgntInputFieldComponent } from '@ignite/legacy/components/ignt-input-field/ignt-input-field.component';
import { IgntTagComponent } from '@ignite/legacy/components/ignt-tag/ignt-tag.component';
import { IgntTextareaFieldComponent } from '@ignite/legacy/components/ignt-textarea-field/ignt-textarea-field.component';
import { IgntWrapperCardComponent } from '@ignite/legacy/components/ignt-wrapper-card/ignt-wrapper-card.component';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Observable } from 'rxjs';
import { filter, map, take } from 'rxjs/operators';

import { QuestionCustomizeCardComponent } from '../../components/question-customize-card/question-customize-card.component';
import { InformationRequestQuestion } from '../../models/information-request-question.model';
import { InformationRequestTemplateSummary } from '../../models/information-request-template.model';
import { MAIN_EVENT_REQUEST_TEMPLATE_KEY } from '../../models/main-event-stepper-template';
import { groupBySection, QuestionSectionGroup } from '../../models/question-section-grouping.util';
import {
  CreateInformationRequestPayload,
  InformationRequestsService,
  QuestionOverridePayload,
} from '../../services/information-requests.service';

export interface TemplateGroup {
  key: string;
  templates: InformationRequestTemplateSummary[];
}

const TEMPLATE_GROUP_ORDER: readonly string[] = ['listing', 'marketing', 'information'];
const OTHER_TEMPLATE_GROUP_KEY = 'other';
const HIDDEN_TEMPLATE_KEYS = new Set<string>(['event_seating_map', 'legal', 'partner_info', 'event_waitlist']);
/** Feedback 18 Dec: three tiles only. "Main event" and "Main plan information request" are one tile; "General" and
 * "Specific campaign" are one "Marketing content" tile, with a campaign toggle below (as in New approval). */
const MERGED_AWAY_TEMPLATE_KEYS = new Set<string>(['event_main_event', 'marketing_specific_campaign']);
const MARKETING_GENERAL_KEY = 'marketing_general';
const MARKETING_CAMPAIGN_KEY = 'marketing_specific_campaign';

export function groupTemplates(templates: InformationRequestTemplateSummary[]): TemplateGroup[] {
  const byGroup = new Map<string, InformationRequestTemplateSummary[]>();
  for (const template of templates) {
    const key = template.group ?? OTHER_TEMPLATE_GROUP_KEY;
    if (!byGroup.has(key)) {
      byGroup.set(key, []);
    }
    byGroup.get(key)!.push(template);
  }
  const orderedKeys = [
    ...TEMPLATE_GROUP_ORDER.filter(key => byGroup.has(key)),
    ...[...byGroup.keys()].filter(key => !TEMPLATE_GROUP_ORDER.includes(key) && key !== OTHER_TEMPLATE_GROUP_KEY),
    ...(byGroup.has(OTHER_TEMPLATE_GROUP_KEY) ? [OTHER_TEMPLATE_GROUP_KEY] : []),
  ];
  return orderedKeys.map(key => ({ key, templates: byGroup.get(key)! }));
}

/** What kind of request a template is: shown inside its tile (B2BOPX-12). */
export type RequestTemplateType = 'event' | 'marketing' | 'other';

export function templateTypeOf(template: InformationRequestTemplateSummary): RequestTemplateType {
  if (template.group === 'listing') {
    return 'event';
  }
  return template.group === 'marketing' ? 'marketing' : 'other';
}

interface RequestTemplateOption {
  key: string;
  type: RequestTemplateType;
  /** The label without its "Event · " / "Marketing · " prefix: the type is already shown in the tile. */
  title: string;
}

const TEMPLATE_TYPE_ICONS: Readonly<Record<RequestTemplateType, string>> = {
  event: 'calendar-day',
  marketing: 'envelope',
  other: 'file-lines',
};

/** Smallest width an option tile keeps its copy readable at, and the grid gap (foundations space-3). Same as New approval. */
const TILE_MIN_WIDTH_PX = 168;
const TILE_GAP_PX = 12;

/** Typeahead id for "not linked to a launch": the typeahead needs a non-empty id. */
const NO_LAUNCH_OPTION_ID = '__no-launch__';

// B2BOPX-12: same process as New approval (B2BOPX-11). Template → Context (title, launch, due date and template),
// Details stays as it is (pending the quick setup), Alerts → Notifications, Review → Summary.
type WizardStep = 'context' | 'details' | 'alerts' | 'review';
type WizardErrorKey = 'submitFailed' | 'templatesLoadFailed';

interface WizardForm {
  templateKey: FormControl<string>;
  title: FormControl<string>;
  description: FormControl<string>;
  dueDate: FormControl<string>;
  alertConfig: FormControl<AlertConfigFormValue | null>;
}

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function toLocalIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function dueDateRangeValidator(control: AbstractControl): ValidationErrors | null {
  const value: string = control.value ?? '';
  if (!value) {
    return null;
  }
  if (!ISO_DATE_PATTERN.test(value)) {
    return { dueDateFormat: true };
  }
  const parsed = new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime()) || toLocalIsoDate(parsed) !== value) {
    return { dueDateFormat: true };
  }

  const today = new Date();
  const todayIso = toLocalIsoDate(today);
  const maxDate = new Date(today);
  maxDate.setFullYear(maxDate.getFullYear() + 1);
  const maxIso = toLocalIsoDate(maxDate);

  if (value < todayIso) {
    return { dueDatePast: true };
  }
  if (value > maxIso) {
    return { dueDateTooFar: true };
  }
  return null;
}

@Component({
  selector: 'app-information-request-new',
  templateUrl: './information-request-new.component.html',
  // The process layout is New approval's (header, stepper, content, sticky action bar), so both share its styles.
  styleUrls: ['../../../approvals/containers/approval-new/approval-new.component.scss', './information-request-new.component.scss'],
  imports: [
    RecipientsSummaryTableComponent,
    CommonModule,
    ReactiveFormsModule,
    TranslateModule,
    IgntBreadcrumbComponent,
    IgntProgressStepperComponent,
    IgntInputFieldComponent,
    IgntTextareaFieldComponent,
    IgntOptionTileComponent,
    IgntSwitchComponent,
    IgntPillButtonComponent,
    IgntTagComponent,
    IgntFieldErrorComponent,
    IgntTypeaheadModule,
    IgntWrapperCardComponent,
    AlertConfigFormComponent,
    QuestionCustomizeCardComponent,
    StepActionBarComponent,
  ],
  providers: [AlertConfigPrefetchService],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InformationRequestNewComponent {
  // Details (customising the template questions) is gone: the new Quick Setup collects that information.
  readonly steps: WizardStep[] = ['context', 'alerts', 'review'];
  readonly currentStep = signal<WizardStep>('context');
  readonly submitting = signal<boolean>(false);
  readonly created = signal<boolean>(false);
  readonly templatesLoading = signal<boolean>(true);
  readonly templates = signal<InformationRequestTemplateSummary[]>([]);
  readonly error = signal<WizardErrorKey | null>(null);
  readonly partnerId = signal<number | null>(null);
  readonly launchId = signal<string>('');
  readonly isStandalone = signal<boolean>(false);
  readonly availableProjects = signal<Project[]>([]);
  readonly projectsLoading = signal<boolean>(false);
  readonly selectedProjectId = signal<string | null>(null);
  readonly projectDisplayCode = signal<string>('');
  readonly projectName = signal<string>('');
  /** The launch's assigned PM: listed by default in "People to notify" on the Notifications step. */
  readonly launchPmEmail = signal<string>('');
  readonly templateOverrides = signal<Record<string, QuestionOverridePayload>>({});
  readonly alertError = signal<FinalizeErrorMessage | null>(null);
  /** Continue is always enabled; a failed attempt turns this on and each field shows what it still needs. */
  readonly #showStepErrors = signal(false);
  /** Set when Continue was refused on Notifications because no partner user is in the list. */
  readonly #partnerUserMissing = signal(false);
  readonly currentUserEmail: string | null = inject(UserService).getUser()?.email ?? null;
  /**
   * OPX-2912: with the flag on, the "Event · Main event" template drops the question-customization card,
   * so no template_overrides reach the payload.
   */
  readonly #quickSetupFromIr: boolean = inject(OptimizelyService).isFeatureEnabled(PROJECT_MANAGEMENT_QUICK_SETUP_FROM_IR_FLAG) === true;
  readonly directoryProjectId = computed<string | null>(() => {
    const id = this.isStandalone() ? this.selectedProjectId() : this.launchId();
    return id || null;
  });
  readonly currentStepIndex = computed<number>(() => this.steps.indexOf(this.currentStep()));
  readonly isFirstStep = computed(() => this.currentStepIndex() <= 0);
  readonly isLastStep = computed(() => this.currentStepIndex() === this.steps.length - 1);

  readonly #fb = inject(FormBuilder).nonNullable;
  readonly form: FormGroup<WizardForm> = this.#fb.group<WizardForm>({
    templateKey: this.#fb.control('', { validators: [Validators.required] }),
    title: this.#fb.control('', { validators: [Validators.required] }),
    description: this.#fb.control(''),
    dueDate: this.#fb.control('', { validators: [Validators.required, dueDateRangeValidator] }),
    alertConfig: new FormControl<AlertConfigFormValue | null>(createDefaultAlertConfig()),
  });
  readonly #templateKeyValue = toSignal(this.form.controls.templateKey.valueChanges, { initialValue: '' });
  /** Launch owners: plan creation needs PM and Growth, marketing requests PM and Marketing. */
  readonly ownerRules = computed(() => {
    const key = this.#templateKeyValue();
    const template = this.templates().find(candidate => candidate.key === key);
    return informationRequestOwnerRules(key, template?.group);
  });

  readonly #destroyRef = inject(DestroyRef);
  readonly #partnerService = inject(PartnerService);
  readonly #service = inject(InformationRequestsService);
  readonly #projectsService = inject(ProjectsService);
  readonly #activatedRoute = inject(ActivatedRoute);
  readonly #router = inject(Router);
  readonly #dialogService = inject(IgntDialogService);
  readonly #translate = inject(TranslateService);
  readonly #toastService = inject(ToastService);
  readonly #alertConfigPrefetch = inject(AlertConfigPrefetchService);
  // DESIGN SHORTCUT, NOT PART OF THE TASK: the «View as» toggle stands in for the user's real permissions.
  readonly #viewerRole = inject(DesignViewerRoleService).role;

  readonly stepperItems = computed<IgntProgressStepperItem[]>(() =>
    this.steps.map(step => ({
      id: step,
      label: this.#translate.instant(`informationRequests.new.steps.${step}`),
      description: this.#translate.instant(`informationRequests.new.stepDescriptions.${step}`),
    })),
  );

  /** Project management › launch (opens the home filtered by it) › Create request, like New approval. */
  readonly breadcrumbItems = computed<IgntBreadcrumbItem[]>(() => {
    const launchId = this.directoryProjectId();
    const launchName = this.projectName();
    return [
      { label: this.#translate.instant('projectManagement.records.breadcrumbRoot'), routerLink: ['/project-management/projects'], type: 'router' },
      ...(launchId && launchName
        ? [{ label: launchName, routerLink: ['/project-management/projects'], queryParams: { launch: launchId }, type: 'router' } as IgntBreadcrumbItem]
        : []),
      { label: this.#translate.instant('informationRequests.new.breadcrumb'), type: 'label' },
    ];
  });

  /** Every template in one grid, ordered Event › Marketing › Other. Marketing staff only send marketing requests. */
  readonly templateOptions = computed<RequestTemplateOption[]>(() =>
    groupTemplates(this.templates().filter(template => !HIDDEN_TEMPLATE_KEYS.has(template.key) && !MERGED_AWAY_TEMPLATE_KEYS.has(template.key)))
      .flatMap(group => group.templates)
      .filter(template => this.#viewerRole() !== 'marketing-staff' || templateTypeOf(template) === 'marketing')
      .map(template => ({ key: template.key, type: templateTypeOf(template), title: stripTypePrefix(template.label) })),
  );
  readonly templateTypeIcons = TEMPLATE_TYPE_ICONS;

  /** Width the template grid has, read from the page; 0 until it renders. */
  readonly #tileGridWidth = signal(0);
  private readonly tileGrid = viewChild<ElementRef<HTMLElement>>('tileGrid');
  /** Same balanced rows as New approval: as many tiles per row as fit, never an uneven last row. */
  readonly tileColumns = computed(() => {
    const count = this.templateOptions().length;
    const width = this.#tileGridWidth();
    if (!count || !width) {
      return Math.min(count, 3) || 1;
    }
    const fitting = Math.max(1, Math.floor((width + TILE_GAP_PX) / (TILE_MIN_WIDTH_PX + TILE_GAP_PX)));
    const rows = Math.ceil(count / Math.min(fitting, count));
    return Math.ceil(count / rows);
  });
  readonly #tileGridObserver = effect(onCleanup => {
    const grid = this.tileGrid()?.nativeElement;
    if (!grid) {
      return;
    }
    const observer = new ResizeObserver(([entry]) => this.#tileGridWidth.set(entry.contentRect.width));
    observer.observe(grid);
    onCleanup(() => observer.disconnect());
  });

  /** Read-only launch field when the request is created from inside a launch. */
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

  @ViewChild(AlertConfigFormComponent) private readonly alertConfigForm?: AlertConfigFormComponent;
  #finalizedAlertConfig: AlertConfigFormValue | null = null;
  #finalizedDirectories: AlertDirectories | null = null;
  #exitConfirmed = false;

  constructor() {
    const routeProjectId = this.#activatedRoute.parent?.snapshot.paramMap.get('projectId') ?? '';
    this.launchId.set(routeProjectId);
    this.isStandalone.set(routeProjectId === '');

    this.#partnerService
      .observePartner()
      .pipe(
        filter((partner): partner is Partner => partner !== null),
        take(1),
        takeUntilDestroyed(this.#destroyRef),
      )
      .subscribe(partner => {
        this.partnerId.set(partner.id);
        this.#loadTemplates(partner.id);
        if (this.isStandalone()) {
          this.#loadProjects(partner.id);
        } else {
          this.#loadProjectDisplayCode(partner.id, this.launchId());
          this.#prefetchAlertDirectory();
        }
      });
  }

  #prefetchAlertDirectory(): void {
    const partnerId = this.partnerId();
    if (partnerId === null) {
      return;
    }
    const organizationId = this.#partnerService.getPartner()?.id ?? partnerId;
    this.#alertConfigPrefetch.prefetch(partnerId, this.directoryProjectId(), organizationId);
  }

  onLaunchOptionSelected(option: SelectOption | null | undefined): void {
    if (!option) {
      return;
    }
    this.onProjectPicked(option.id === NO_LAUNCH_OPTION_ID ? '' : option.id);
  }

  onProjectPicked(projectId: string): void {
    this.selectedProjectId.set(projectId);
    const picked = projectId ? this.availableProjects().find(project => project.id === projectId) : undefined;
    this.projectDisplayCode.set(picked?.displayCode ?? '');
    this.projectName.set(picked?.name ?? '');
    this.launchPmEmail.set(picked?.pmEmail ?? '');
    this.#prefetchAlertDirectory();
  }

  /** The Marketing content tile stands for both marketing templates: the toggle picks between them. */
  isTileSelected(key: string): boolean {
    const value = this.#templateKeyValue();
    return value === key || (key === MARKETING_GENERAL_KEY && value === MARKETING_CAMPAIGN_KEY);
  }
  readonly isMarketingContent = computed(() => [MARKETING_GENERAL_KEY, MARKETING_CAMPAIGN_KEY].includes(this.#templateKeyValue()));
  readonly campaignLinked = computed(() => this.#templateKeyValue() === MARKETING_CAMPAIGN_KEY);
  // DESIGN SHORTCUT, NOT PART OF THE TASK: made-up recent campaigns and local fields, as in New approval.
  readonly recentCampaigns: ReadonlyArray<{ name: string; startDate: string; endDate: string }> = [
    { name: 'Summer Launch 2026', startDate: '2026-06-01', endDate: '2026-08-31' },
    { name: 'Black Friday 2026', startDate: '2026-11-20', endDate: '2026-11-30' },
    { name: 'Christmas Gift Guide', startDate: '2026-12-01', endDate: '2026-12-24' },
  ];
  readonly campaignName = new FormControl<string>('', { nonNullable: true });
  readonly campaignStart = new FormControl<string>('', { nonNullable: true });
  readonly campaignEnd = new FormControl<string>('', { nonNullable: true });
  onCampaignToggle(linked: boolean): void {
    this.selectTemplate(linked ? MARKETING_CAMPAIGN_KEY : MARKETING_GENERAL_KEY);
    if (!linked) {
      this.campaignName.setValue('');
      this.campaignStart.setValue('');
      this.campaignEnd.setValue('');
    }
  }
  applyRecentCampaign(campaign: { name: string; startDate: string; endDate: string }): void {
    this.campaignName.setValue(campaign.name);
    this.campaignStart.setValue(campaign.startDate);
    this.campaignEnd.setValue(campaign.endDate);
  }

  /** Picks the template; no automatic jump to the next step, like New approval. */
  selectTemplate(key: string): void {
    if (this.form.controls.templateKey.value !== key) {
      this.form.controls.templateKey.setValue(key);
      this.templateOverrides.set({});
    }
  }

  /** Event · Main event: the partner fills it in the Quick Setup. */
  isMainEventRequest(): boolean {
    return this.#templateKeyValue() === MAIN_EVENT_REQUEST_TEMPLATE_KEY;
  }

  // A quick-setup "Event · Main event" request must reach the hub without template_overrides.
  showQuestionCustomization(): boolean {
    return !(this.#quickSetupFromIr && this.form.controls.templateKey.value === MAIN_EVENT_REQUEST_TEMPLATE_KEY);
  }

  selectedTemplate(): InformationRequestTemplateSummary | null {
    const key = this.form.controls.templateKey.value;
    return this.templates().find(t => t.key === key) ?? null;
  }

  selectedTemplateType(): RequestTemplateType | null {
    const template = this.selectedTemplate();
    return template ? templateTypeOf(template) : null;
  }

  selectedTemplateTitle(): string {
    const template = this.selectedTemplate();
    return template ? stripTypePrefix(template.label) : '';
  }

  templateQuestions(): InformationRequestQuestion[] {
    return this.selectedTemplate()?.questions ?? [];
  }

  visibleTemplateQuestions(): InformationRequestQuestion[] {
    const overrides = this.templateOverrides();
    return this.templateQuestions().filter(question => overrides[question.id]?.hidden !== true);
  }

  groupedQuestions(): QuestionSectionGroup[] {
    return groupBySection(this.templateQuestions());
  }

  questionOverride(questionId: string): QuestionOverridePayload {
    return this.templateOverrides()[questionId] ?? {};
  }

  updateOverride(questionId: string, patch: QuestionOverridePayload): void {
    const current = this.templateOverrides();
    this.templateOverrides.set({ ...current, [questionId]: { ...current[questionId], ...patch } });
  }

  setQuestionHelpText(questionId: string, helpText: string | null): void {
    this.updateOverride(questionId, { help_text: helpText && helpText.length > 0 ? helpText : null });
  }

  toggleQuestionRequired(questionId: string, required: boolean): void {
    this.updateOverride(questionId, { required });
  }

  toggleQuestionHidden(questionId: string, hidden: boolean): void {
    this.updateOverride(questionId, { hidden });
  }

  /** Whether Continue was refused for this reason; each field shows its own message. */
  hasStepError(key: 'launch' | 'type'): boolean {
    if (!this.#showStepErrors() || this.currentStep() !== 'context') {
      return false;
    }
    return key === 'launch' ? this.isStandalone() && this.selectedProjectId() === null : !this.#templateKeyValue();
  }

  /** Messages for `ignt-input-field`'s `customFormErrors`: the field shows them under itself. */
  titleErrors(): { type: string; message: string }[] {
    return [{ type: 'required', message: this.#translate.instant('approvals.new.stepErrors.required') }];
  }

  dueDateErrors(): { type: string; message: string }[] {
    return [
      { type: 'required', message: this.#translate.instant('approvals.new.stepErrors.required') },
      { type: 'dueDatePast', message: this.#translate.instant('informationRequests.new.errors.dueDatePast') },
      { type: 'dueDateTooFar', message: this.#translate.instant('informationRequests.new.errors.dueDateTooFar') },
      { type: 'dueDateFormat', message: this.#translate.instant('informationRequests.new.errors.dueDateFormat') },
    ];
  }

  isStepValid(step: WizardStep): boolean {
    if (step === 'context') {
      const launchChosen = !this.isStandalone() || this.selectedProjectId() !== null;
      return launchChosen && !!this.#templateKeyValue() && this.form.controls.title.valid && this.form.controls.dueDate.valid;
    }
    return true;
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

  next(): void {
    const index = this.currentStepIndex();
    if (index >= this.steps.length - 1) {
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
      return;
    }
    this.#showStepErrors.set(false);
    this.currentStep.set(this.steps[index + 1]);
  }

  previous(): void {
    this.alertError.set(null);
    this.#partnerUserMissing.set(false);
    this.#showStepErrors.set(false);
    const index = this.currentStepIndex();
    if (index > 0) {
      this.currentStep.set(this.steps[index - 1]);
    }
  }

  onStepSelect(index: number): void {
    const currentIndex = this.currentStepIndex();
    if (index < 0 || index >= this.steps.length || index === currentIndex) {
      return;
    }
    this.alertError.set(null);
    if (index < currentIndex) {
      this.currentStep.set(this.steps[index]);
      return;
    }
    for (let i = currentIndex; i < index; i++) {
      const step = this.steps[i];
      if (!this.isStepValid(step) || (step === 'alerts' && !this.#gateAlerts())) {
        this.currentStep.set(step);
        this.#showStepErrors.set(true);
        setTimeout(() => this.#revealFieldErrors());
        return;
      }
    }
    this.currentStep.set(this.steps[index]);
  }

  /** `ignt-input-field` only shows an error after its control reports INVALID, so re-run the checks of the empty fields. */
  #revealFieldErrors(): void {
    [this.form.controls.title, this.form.controls.dueDate].forEach(control => {
      control.markAsTouched();
      control.updateValueAndValidity();
    });
  }

  cancel(): void {
    // Same as New approval: back to Project management (the exit guard asks first).
    this.#router.navigate(['/project-management/projects']);
  }

  /**
   * Leaving the creation (Cancel, the breadcrumb or any other link) always asks first, with the usual cancel
   * confirmation: "Keep editing" on the left, "Cancel creation" (danger) on the right.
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

  /** Additional comments are typed on the Summary step, so sending creates the request straight away. */
  submit(): void {
    const partnerId = this.partnerId();
    const template = this.selectedTemplate();
    if (!this.form.valid || this.submitting() || partnerId === null || template === null) {
      return;
    }
    this.submitting.set(true);
    this.error.set(null);

    const projectId = this.#effectiveProjectId();
    const { title, description, dueDate, alertConfig } = this.form.getRawValue();
    const alertConfigPayload = toAlertConfigPayload(this.#finalizedAlertConfig ?? alertConfig);
    const overrides = this.templateOverrides();
    const hasOverrides = Object.keys(overrides).length > 0;
    const payload: CreateInformationRequestPayload = {
      service_id: template.key,
      service_name: template.label,
      title,
      template_key: template.key,
      ...(description.trim() ? { description: description.trim() } : {}),
      ...(dueDate ? { due_date: dueDate } : {}),
      ...(alertConfigPayload ? { alert_config: alertConfigPayload } : {}),
      ...(hasOverrides ? { template_overrides: overrides } : {}),
    };

    const create$ = projectId ? this.#service.create(partnerId, projectId, payload) : this.#service.createStandalone(partnerId, payload);

    create$.pipe(takeUntilDestroyed(this.#destroyRef)).subscribe({
      next: response => {
        this.submitting.set(false);
        if (response.error || !response.data) {
          this.error.set('submitFailed');
          return;
        }
        this.#projectsService.invalidate(partnerId);
        this.#exitConfirmed = true;
        this.created.set(true);
        // Submitted: open the new request, with a confirmation toast (same as New approval).
        this.#router.navigate(
          projectId
            ? ['/project-management/projects', projectId, 'information-requests', response.data.id]
            : ['/project-management/information-requests', response.data.id],
        );
        this.#toastService.add({
          autoHide: true,
          message: this.#translate.instant('informationRequests.new.createdToast'),
          sentiment: AlertSentiment.positive,
        });
      },
      error: () => {
        this.submitting.set(false);
        this.error.set('submitFailed');
      },
    });
  }

  #effectiveProjectId(): string {
    return (this.isStandalone() ? this.selectedProjectId() : this.launchId()) ?? '';
  }

  #gateAlerts(): boolean {
    this.alertError.set(null);
    const form = this.alertConfigForm;
    if (!form) {
      this.#finalizedAlertConfig = this.form.controls.alertConfig.value;
      return true;
    }
    const result = form.finalize();
    this.#partnerUserMissing.set(result.ok === false && result.error === PARTNER_USER_REQUIRED_ERROR);
    if (result.ok === false && (result.error === PARTNER_USER_REQUIRED_ERROR || result.error === OWNER_REQUIRED_ERROR)) {
      // The message is shown inline under the people list.
      form.showValidationErrors();
      return false;
    }
    if (result.ok === false) {
      this.alertError.set(describeFinalizeError(result.error));
      return false;
    }
    this.#finalizedAlertConfig = result.value;
    this.#finalizedDirectories = form.loadedDirectories;
    return true;
  }

  #loadTemplates(partnerId: number): void {
    this.templatesLoading.set(true);
    this.#service
      .listTemplates(partnerId)
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe({
        next: response => {
          this.templatesLoading.set(false);
          if (response.error || !response.data) {
            this.error.set('templatesLoadFailed');
            return;
          }
          this.templates.set(response.data);
        },
        error: () => {
          this.templatesLoading.set(false);
          this.error.set('templatesLoadFailed');
        },
      });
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
            // Coming from the home filtered by a launch (?launch=<id>), that launch is preselected;
            // otherwise it starts as "Not linked to a launch", which the user can change.
            const launchParam = this.#activatedRoute.snapshot.queryParamMap.get('launch');
            if (this.selectedProjectId() === null) {
              this.onProjectPicked(launchParam && response.data.some(project => project.id === launchParam) ? launchParam : '');
            }
          }
        },
        error: () => {
          this.projectsLoading.set(false);
        },
      });
  }
}

/** "Event · Main event" → "Main event": the tile already says which type it is. */
function stripTypePrefix(label: string): string {
  const parts = label.split(' · ');
  return parts.length > 1 && /^(event|marketing)$/i.test(parts[0].trim()) ? parts.slice(1).join(' · ') : label;
}
