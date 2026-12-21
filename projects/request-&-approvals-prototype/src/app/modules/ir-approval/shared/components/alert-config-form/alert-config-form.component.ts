import { IgntTypeaheadModule } from '@fz-original/app/shared/layout/filters/ignt-typeahead/ignt-typeahead.module';
import type { SelectOption } from '@fz-original/app/shared/layout/filters/select/select.interface';
import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  inject,
  input,
  Input,
  OnChanges,
  OnDestroy,
  signal,
  SimpleChanges,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ControlValueAccessor, FormBuilder, FormControl, FormGroup, NG_VALUE_ACCESSOR, ReactiveFormsModule } from '@angular/forms';

import { AlertDirectoryRow } from '@fz-original/app/shared/services/alert-directory/alert-directory.model';
import { AlertDirectoryService } from '@fz-original/app/shared/services/alert-directory/alert-directory.service';
import { PartnerAlertSettingsService } from '@fz-original/app/shared/services/partner-alert-settings/partner-alert-settings.service';
import { PartnerService } from '@fz-original/app/shared/services/partner/partner.service';
import { faSlack } from '@fortawesome/free-brands-svg-icons';
import { type IconProp } from '@fortawesome/fontawesome-svg-core';
import { faEnvelope } from '@fortawesome/pro-regular-svg-icons';
import { SlackChannel } from '@fz-original/app/shared/services/slack-channels/slack-channels.model';
import { SlackChannelsService } from '@fz-original/app/shared/services/slack-channels/slack-channels.service';
import { SlackUserIdOverrideService } from '@fz-original/app/shared/services/slack-user-id-override/slack-user-id-override.service';
import { IgntCardComponent, IgntEmptyStateComponent, IgntPillButtonComponent, type IgntPillButtonIcon, IgntSwitchComponent, IgntButtonComponent, IgntDialogModule, IgntDialogService, IgntTooltipDirective, type IgntDialogRef } from '@ignite/common';
import { IgntCheckboxComponent } from '@ignite/legacy/components/ignt-checkbox/ignt-checkbox.component';
import { IgntIconButtonComponent } from '@ignite/legacy/components/ignt-icon-button/ignt-icon-button.component';
import { IgntInputFieldComponent } from '@ignite/legacy/components/ignt-input-field/ignt-input-field.component';
import { IgntTagComponent } from '@ignite/legacy/components/ignt-tag/ignt-tag.component';
import { IgntFieldErrorComponent } from '@ignite/legacy/components/ignt-field-error/ignt-field-error.component';
import { IgntToggleComponent } from '@ignite/legacy/components/ignt-toggle/ignt-toggle.component';
import { NgSelectModule } from '@ng-select/ng-select';
import { TranslateService, TranslateModule } from '@ngx-translate/core';
import { Subscription } from 'rxjs';

import {
  AlertDirectories,
  alertDirectoryLoadFailedError,
  alertDirectoryLoadingError,
  FinalizeAlertConfigResult,
} from '../../models/alert-config-finalize.model';
import {
  AlertConfigFormValue,
  AlertLocale,
  ApprovalValidationMode,
  createDefaultAlertConfig,
  DEFAULT_ALERT_CONFIG,
  RecipientDelivery,
  ReminderFrequency,
  selectedRecipients,
} from '../../models/alert-config.model';
import { FeverContactPicked } from '../../models/fever-directory.model';
import { OverridePatch, RowPatch } from '../../models/recipient-delivery-table.model';
import { AlertConfigPrefetchService } from '../../services/alert-config-prefetch.service';
import { FeverPmDirectoryService } from '../../services/fever-pm-directory.service';
import { finalizeAlertConfigForPersist } from '../../utils/alert-config-finalize.util';
import { buildTimezoneOptions, customDaysRequiredWhenCustom, timezoneAndHourRequired } from '../../utils/alert-config-form-validators.util';
import { withRecipientPermissions } from '../../utils/alert-config-payload.util';
import { FeverContactPickerComponent } from './fever-contact-picker/fever-contact-picker.component';
import { SectionHeaderComponent } from '../section-header/section-header.component';
import { RecipientDeliveryTableComponent } from './recipient-delivery-table/recipient-delivery-table.component';
import { ReminderTimePickerComponent } from '../reminder-time-picker/reminder-time-picker.component';
import { OWNER_ROLES, OwnerRole, OwnerSectionRules } from '../../utils/owner-sections.util';

interface AlertConfigScalarsForm {
  alertsEnabled: FormControl<boolean>;
  validationMode: FormControl<ApprovalValidationMode>;
  locale: FormControl<AlertLocale>;
  frequency: FormControl<ReminderFrequency>;
  customReminderIntervalDays: FormControl<number | null>;
  reminderTimezone: FormControl<string | null>;
  reminderLocalHour: FormControl<number | null>;
  bypassDigest: FormControl<boolean>;
}

const SLACK_USER_REGEX = /^U[A-Z0-9]{6,}$/i;
const MENTION_WRAPPERS = /^<@|>$/g;
const ADMIN_EMAIL = 'admin@example.com';
const ADMIN_INJECTED_CONTACT = 'jon.garnica@example.com';
const FREQUENCY_OPTIONS: ReminderFrequency[] = ['every_day', 'every_2_days', 'every_3_days', 'every_week', 'custom'];
const VALIDATION_MODE_OPTIONS: ApprovalValidationMode[] = ['only_one', 'everyone'];
const LOCALE_OPTIONS: AlertLocale[] = ['en', 'es', 'fr', 'it', 'de'];
const HOUR_OPTIONS: number[] = Array.from({ length: 24 }, (_, i) => i);
/** List layout: finalize() error when nobody notified is a partner user. */
export const PARTNER_USER_REQUIRED_ERROR = 'partner_user_required';
/** List layout: finalize() error when a required launch owner role (PM, Growth, Marketing) has nobody. */
export const OWNER_REQUIRED_ERROR = 'owner_required';
const OWNER_ROLE_LABEL_KEYS: Record<OwnerRole, string> = {
  pm: 'alertConfigForm.people.rolePm',
  growth: 'alertConfigForm.people.roleGrowth',
  marketing: 'alertConfigForm.people.roleMarketing',
};
const OWNER_GROUP_LABEL_KEYS: Record<OwnerRole, string> = {
  pm: 'alertConfigForm.people.groupPm',
  growth: 'alertConfigForm.people.groupGrowth',
  marketing: 'alertConfigForm.people.groupMarketing',
};
// DESIGN SHORTCUT, NOT PART OF THE TASK: made-up "people you add most often" per group; the real list would come
// from the recipients this user picked in their last requests and approvals. Growth has none on purpose.
const RECENT_PEOPLE_BY_GROUP: Readonly<Partial<Record<OwnerRole | 'partner', ReadonlyArray<string>>>> = {
  partner: ['ana.garcia@partner.example.com', 'laura.martin@partner.example.com'],
  pm: ['carlos.ortega@feverup.com'],
  marketing: ['lucia.vidal@feverup.com', 'diego.ramos@feverup.com', 'marta.soler@feverup.com'],
};
/** Fever people are reached on Slack by default (their Slack user is linked to their feverup.com account). */
function isFeverEmail(emailNorm: string): boolean {
  return emailNorm.endsWith('@feverup.com');
}
function defaultFeverDelivery(emailNorm: string): Partial<RecipientDelivery> {
  return isFeverEmail(emailNorm) ? { slack: true, slackDelivery: 'individual' } : { email: true };
}
const DEFAULT_GROWTH_EMAIL = 'nora.castillo@feverup.com';
const FEVER_ACCOUNT_REGEX = /^[^\s@]+@feverup\.com$/i;

/** One person in the unified "People to notify" list (list layout). */
export interface NotifyPerson {
  kind: 'pm' | 'partner';
  /** Fever people only: their launch owner role (PM by default). */
  role?: OwnerRole;
  row: AlertDirectoryRow;
  name: string;
}

/** One group of the People to notify list: a launch owner role, or partner users. */
export interface NotifyPeopleGroup {
  kind: OwnerRole | 'partner';
  labelKey: string;
  /** Description under the title of a required group ("Add at least one…"); it turns into an error when missing. */
  hintKey: string;
  required: boolean;
  /** Required role with nobody notified by email or Slack. */
  missing: boolean;
  people: NotifyPerson[];
}

interface RecipientsSnapshot {
  partner: Record<string, RecipientDelivery>;
  pm: Record<string, RecipientDelivery>;
  overrides: Record<string, string>;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgTemplateOutlet,
    ReactiveFormsModule,
    TranslateModule,
    NgSelectModule,
    IgntToggleComponent,
    IgntButtonComponent,
    IgntCheckboxComponent,
    ReminderTimePickerComponent,
    IgntDialogModule,
    IgntTypeaheadModule,
    IgntSwitchComponent,
    IgntInputFieldComponent,
    IgntTooltipDirective,
    IgntIconButtonComponent,
    IgntTagComponent,
    IgntFieldErrorComponent,
    RecipientDeliveryTableComponent,
    FeverContactPickerComponent,
    SectionHeaderComponent,
    IgntPillButtonComponent,
    IgntCardComponent,
    IgntEmptyStateComponent,
  ],
  providers: [{ provide: NG_VALUE_ACCESSOR, multi: true, useExisting: forwardRef(() => AlertConfigFormComponent) }],
  selector: 'app-alert-config-form',
  standalone: true,
  styleUrl: './alert-config-form.component.scss',
  templateUrl: './alert-config-form.component.html',
})
export class AlertConfigFormComponent implements ControlValueAccessor, OnChanges, OnDestroy {
  @Input() partnerId: number | null = null;
  @Input() projectId: string | null = null;
  @Input() currentUserEmail: string | null = null;
  @Input() showValidationMode = false;
  /** Notifications page: the page owns the enable switch, and the three boxes sit side by side with the reminder fields stacked. */
  @Input() pageLayout = false;
  /**
   * 'legacy': separate Partner contacts and PM contacts sections (edit alerts, information requests).
   * 'list': one "People to notify" list of tiles, edited one at a time (New approval wizard).
   */
  @Input() recipientsLayout: 'legacy' | 'list' = 'legacy';
  /** List layout: the launch's assigned PM, listed by default. */
  @Input() defaultPmEmail: string | null = null;
  /**
   * List layout: launch owner rules of the request or approval type (required / shown / hidden per role).
   * null keeps the single PMs group, never required.
   */
  readonly ownerRules = input<OwnerSectionRules | null>(null);

  readonly form: FormGroup<AlertConfigScalarsForm>;
  readonly frequencyOptions = FREQUENCY_OPTIONS;
  readonly validationModeOptions = VALIDATION_MODE_OPTIONS;
  readonly localeOptions = LOCALE_OPTIONS;
  readonly hourOptions = HOUR_OPTIONS;
  readonly timezoneOptions: string[];
  readonly #translate = inject(TranslateService);
  readonly frequencySelectOptions: SelectOption[] = FREQUENCY_OPTIONS.map(id => ({ id, title: this.#translate.instant('alertConfigForm.frequency.options.' + id) }));
  readonly validationModeSelectOptions: SelectOption[] = VALIDATION_MODE_OPTIONS.map(id => ({ id, title: this.#translate.instant('alertConfigForm.validationMode.options.' + id) }));
  readonly hourSelectOptions: SelectOption[] = HOUR_OPTIONS.map(id => ({ id, title: String(id) }));
  readonly timezoneSelectOptions: SelectOption[];
  // Language names spelled out (English, Spanish…) so the filled selects read like the tile description.
  readonly localeSelectOptions: SelectOption[] = LOCALE_OPTIONS.map(id => ({
    id,
    title: new Intl.DisplayNames(['en'], { type: 'language' }).of(id) ?? id.toUpperCase(),
  }));
  /** Bulk "Notify by": which channels the selected people get. */
  readonly notifyBySelectOptions: SelectOption[] = (['email', 'slack', 'both'] as const).map(id => ({
    id,
    title: this.#translate.instant('alertConfigForm.people.notifyByOptions.' + id),
  }));
  /** Filled value of a bulk select when the selected people don't share it. */
  readonly #mixedOption: SelectOption = { id: '__mixed__', title: '-' };
  /** Language subsection: checkbox that reveals one default language for every contact. */
  readonly useDefaultLanguage = signal(false);

  /** Switch ON: every contact gets the chosen message language (changing the selector re-applies it). */
  onUseDefaultLanguage(on: boolean): void {
    this.useDefaultLanguage.set(on);
    if (on) {
      this.applyLocaleToAll(this.form.controls.locale.value);
    }
  }

  /** Orders-style selector (ignt-typeahead) works with {id,title} options: find the one for a form value. */
  optionFor(options: SelectOption[], value: unknown): SelectOption | undefined {
    return options.find(option => option.id === value);
  }

  pickOption(control: 'frequency' | 'reminderTimezone' | 'reminderLocalHour' | 'validationMode' | 'locale', option: { id: unknown }): void {
    const ctrl = this.form.controls[control] as unknown as { setValue(v: unknown): void; markAsDirty(): void };
    ctrl.setValue(option.id);
    ctrl.markAsDirty();
  }

  readonly partnerDirectory = signal<AlertDirectoryRow[]>([]);
  readonly pmDirectory = signal<AlertDirectoryRow[]>([]);
  readonly slackChannels = signal<SlackChannel[]>([]);
  readonly loadingDir = signal(false);
  readonly #isHubPermissionsEnabled = signal(false);
  readonly isHubPermissionsEnabled = this.#isHubPermissionsEnabled.asReadonly();
  readonly #isDirectoryLoaded = signal(false);
  readonly isDirectoryLoaded = this.#isDirectoryLoaded.asReadonly();
  readonly #hasDirectoryLoadFailed = signal(false);
  readonly hasDirectoryLoadFailed = this.#hasDirectoryLoadFailed.asReadonly();
  readonly #isWaitForContactsVisible = signal(false);
  readonly isWaitForContactsVisible = this.#isWaitForContactsVisible.asReadonly();
  readonly recipientDelivery = signal<Record<string, RecipientDelivery>>({});

  readonly nobodySelected = computed(() => selectedRecipients(this.recipientDelivery()).length === 0);

  // --- Partner contacts: only the people added from the "Add new" modal are listed and configured. ---
  readonly #dialogService = inject(IgntDialogService);
  private readonly addPartnersTemplate = viewChild<TemplateRef<unknown>>('addPartnersModal');
  #addPartnersRef: IgntDialogRef<unknown> | null = null;
  protected readonly searchIcon: [string, string] = ['far', 'search'];
  readonly addedPartnerEmails = signal<ReadonlySet<string>>(new Set<string>());
  readonly modalSearchControl = new FormControl<string>('', { nonNullable: true });
  readonly #modalSearch = toSignal(this.modalSearchControl.valueChanges, { initialValue: '' });
  readonly modalSelection = signal<ReadonlySet<string>>(new Set<string>());
  /** Added contacts, narrowed by the search box above the table. */
  readonly addedPartnerRows = computed(() => {
    const added = this.addedPartnerEmails();
    return this.partnerDirectory().filter(row => added.has(row.emailNorm));
  });
  /** Every added contact already gets email: the button above the table then reads "Deselect all". */
  readonly allAddedPartnersOn = computed(() => {
    const delivery = this.recipientDelivery();
    const rows = this.addedPartnerRows();
    return rows.length > 0 && rows.every(row => delivery[row.emailNorm]?.email === true);
  });

  /** Select all / Deselect all above the table: turns email on (or off) for every added contact. */
  toggleAllAddedPartners(): void {
    const on = !this.allAddedPartnersOn();
    let delivery = this.recipientDelivery();
    for (const row of this.addedPartnerRows()) {
      delivery = this.#applyPatch(delivery, { emailNorm: row.emailNorm, patch: { email: on } });
    }
    this.recipientDelivery.set(delivery);
    this.#emit();
  }
  readonly hasAddedPartners = computed(() => this.addedPartnerEmails().size > 0);
  /** Contacts that can still be added, narrowed by the search box in the modal. */
  readonly availablePartnerRows = computed(() => {
    const added = this.addedPartnerEmails();
    const term = this.#modalSearch().trim().toLowerCase();
    return this.partnerDirectory()
      .filter(
        row =>
          !added.has(row.emailNorm) &&
          (!term || row.emailDisplay.toLowerCase().includes(term) || this.personName(row).toLowerCase().includes(term)),
      )
      // Alphabetical by name, so a partner is found at a glance.
      .sort((a, b) => this.personName(a).localeCompare(this.personName(b)));
  });

  openAddPartners(): void {
    const template = this.addPartnersTemplate();
    if (!template) {
      return;
    }
    this.modalSelection.set(new Set<string>());
    this.modalSearchControl.setValue('');
    this.#addPartnersRef = this.#dialogService.openModal(template, { size: 'sm' });
  }

  toggleModalSelection(emailNorm: string, checked: boolean): void {
    const next = new Set(this.modalSelection());
    if (checked) {
      next.add(emailNorm);
    } else {
      next.delete(emailNorm);
    }
    this.modalSelection.set(next);
  }

  private readonly addPmTemplate = viewChild<TemplateRef<unknown>>('addPmModal');
  #addPmRef: IgntDialogRef<unknown> | null = null;
  readonly pmEmailControl = new FormControl<string>('', { nonNullable: true });
  readonly #pmEmail = toSignal(this.pmEmailControl.valueChanges, { initialValue: '' });
  readonly pmEmailValid = computed(() => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.#pmEmail().trim()));

  openAddPm(): void {
    const template = this.addPmTemplate();
    if (!template) {
      return;
    }
    this.pmEmailControl.setValue('');
    this.#addPmRef = this.#dialogService.openModal(template, { size: 'sm' });
  }

  closeAddPm(): void {
    this.#addPmRef?.close();
    this.#addPmRef = null;
  }

  /** Adds the typed email to PM contacts (email on) and closes the modal. */
  confirmAddPm(): void {
    if (!this.pmEmailValid()) {
      return;
    }
    this.addFeverContact({ email: this.pmEmailControl.value.trim() } as FeverContactPicked);
    this.closeAddPm();
  }

  closeAddPartners(): void {
    this.#addPartnersRef?.close();
    this.#addPartnersRef = null;
  }

  /** Adds the ticked contacts to Partner contacts, notified by email until changed in the table. */
  confirmAddPartners(): void {
    const picked = [...this.modalSelection()];
    if (picked.length > 0) {
      this.addedPartnerEmails.set(new Set([...this.addedPartnerEmails(), ...picked]));
      let delivery = this.recipientDelivery();
      for (const emailNorm of picked) {
        delivery = this.#applyPatch(delivery, { emailNorm, patch: { email: true } });
      }
      this.recipientDelivery.set(delivery);
      this.#emit();
    }
    this.closeAddPartners();
  }
  readonly pmRecipientDelivery = signal<Record<string, RecipientDelivery>>({});
  /** Launch owner role of each Fever person (keyed by normalized email); absent means PM. */
  readonly feverOwnerRoles = signal<Readonly<Record<string, OwnerRole>>>({});
  readonly slackUserIdOverrides = signal<Record<string, string>>({});
  // Drives both the directory search (add new) and the filter over already-added PMs (one shared bar).
  readonly pmFilter = signal('');

  // --- List layout: one "People to notify" list (PMs + partner users), one tile in edit mode at a time. ---
  readonly addedPmEmails = signal<ReadonlySet<string>>(new Set<string>());
  readonly editingPerson = signal<string | null>(null);
  #editSnapshot: RecipientsSnapshot | null = null;
  #listPmSeeded = false;

  // DESIGN SHORTCUT, NOT PART OF THE TASK: selection only drives the bulk language picker; it is not saved.
  readonly selectedPeople = signal<ReadonlySet<string>>(new Set<string>());
  readonly bulkLocale = signal<AlertLocale | null>(null);
  readonly selectedPeopleCount = computed(() => {
    const selected = this.selectedPeople();
    return this.people().filter(person => selected.has(this.#personKey(person))).length;
  });
  readonly allPeopleSelected = computed(() => this.people().length > 0 && this.selectedPeopleCount() === this.people().length);

  isPersonSelected(person: NotifyPerson): boolean {
    return this.selectedPeople().has(this.#personKey(person));
  }

  togglePersonSelected(person: NotifyPerson, checked: boolean): void {
    const next = new Set(this.selectedPeople());
    if (checked) {
      next.add(this.#personKey(person));
    } else {
      next.delete(this.#personKey(person));
    }
    this.selectedPeople.set(next);
  }

  toggleSelectAllPeople(checked: boolean): void {
    this.selectedPeople.set(checked ? new Set(this.people().map(person => this.#personKey(person))) : new Set<string>());
  }

  readonly #selectedEntries = computed(() => {
    const selected = this.selectedPeople();
    return this.people()
      .filter(person => selected.has(this.#personKey(person)))
      .map(person => this.#personEntry(person));
  });

  /** Filled with the language every selected person shares, or "-" when they differ. */
  readonly bulkLocaleOption = computed<SelectOption | undefined>(() => {
    const locales = new Set(this.#selectedEntries().map(entry => entry?.locale ?? this.form.controls.locale.value));
    if (locales.size !== 1) {
      return this.#mixedOption;
    }
    const [locale] = locales;
    return this.localeSelectOptions.find(option => option.id === locale) ?? this.#mixedOption;
  });

  /** Filled with the channels every selected person shares, or "-" when they differ (or have none). */
  readonly bulkNotifyByOption = computed<SelectOption | undefined>(() => {
    const ids = new Set(this.#selectedEntries().map(entry => this.#notifyById(entry)));
    if (ids.size !== 1) {
      return this.#mixedOption;
    }
    const [id] = ids;
    return this.notifyBySelectOptions.find(option => option.id === id) ?? this.#mixedOption;
  });

  #notifyById(entry: RecipientDelivery | undefined): string | null {
    if (entry?.email && entry?.slack) {
      return 'both';
    }
    if (entry?.email) {
      return 'email';
    }
    return entry?.slack ? 'slack' : null;
  }

  /** Bulk language: patches only the selected people, through the same row patches the edit form uses. */
  applyLocaleToSelected(locale: AlertLocale): void {
    this.#patchSelected(() => ({ locale }));
  }

  /** Bulk "Notify by": email, Slack or both for every selected person (Slack goes to each one individually). */
  applyNotifyByToSelected(id: string): void {
    const email = id === 'email' || id === 'both';
    const slack = id === 'slack' || id === 'both';
    this.#patchSelected(entry => ({
      email,
      slack,
      slackDelivery: slack ? (entry?.slack ? entry.slackDelivery : 'individual') : undefined,
      slackChannelId: slack && entry?.slack ? entry.slackChannelId : undefined,
    }));
  }

  // A bulk change completes the action: it is applied to everybody selected and the selection is cleared.
  #patchSelected(patchFor: (entry: RecipientDelivery | undefined) => Partial<RecipientDelivery>): void {
    const selected = this.selectedPeople();
    let partner = this.recipientDelivery();
    let pm = this.pmRecipientDelivery();
    for (const person of this.people()) {
      if (!selected.has(this.#personKey(person))) {
        continue;
      }
      const event: RowPatch = { emailNorm: person.row.emailNorm, patch: patchFor(this.#personEntry(person)) };
      if (person.kind === 'pm') {
        pm = this.#applyPatch(pm, event);
      } else {
        partner = this.#applyPatch(partner, event);
      }
    }
    this.recipientDelivery.set(partner);
    this.pmRecipientDelivery.set(pm);
    this.selectedPeople.set(new Set<string>());
    this.#emit();
  }

  /** Display name of a directory contact (derived from the email while the directory has no names). */
  personName(row: AlertDirectoryRow): string {
    return this.#nameFromEmail(row.emailDisplay);
  }

  #personEntry(person: NotifyPerson): RecipientDelivery | undefined {
    return (person.kind === 'pm' ? this.pmRecipientDelivery() : this.recipientDelivery())[person.row.emailNorm];
  }

  personLocaleOption(person: NotifyPerson): SelectOption | undefined {
    const locale = this.#personEntry(person)?.locale ?? this.form.controls.locale.value;
    return this.localeSelectOptions.find(option => option.id === locale);
  }

  /** Same rule as the card: no language to pick while the person gets neither email nor Slack. */
  isPersonLanguageDisabled(person: NotifyPerson): boolean {
    const entry = this.#personEntry(person);
    return this.disabled || (!entry?.email && !entry?.slack);
  }

  setPersonLocale(person: NotifyPerson, locale: string): void {
    const event: RowPatch = { emailNorm: person.row.emailNorm, patch: { locale: locale as AlertLocale } };
    if (person.kind === 'pm') {
      this.patchPm(event);
    } else {
      this.patchPartner(event);
    }
  }

  /** Tile description: email (when the name is not the email), channels and message language. */
  /** How this person is notified, as tags with the email / Slack icon. */
  readonly channelIcons = { email: faEnvelope, slack: faSlack } as unknown as Record<'email' | 'slack', IconProp>;
  personChannels(person: NotifyPerson): { key: 'email' | 'slack'; labelKey: string }[] {
    const entry = (person.kind === 'pm' ? this.pmRecipientDelivery() : this.recipientDelivery())[person.row.emailNorm];
    const channels: { key: 'email' | 'slack'; labelKey: string }[] = [];
    if (entry?.email) channels.push({ key: 'email', labelKey: 'alertConfigForm.people.channelNameEmail' });
    if (entry?.slack) channels.push({ key: 'slack', labelKey: 'alertConfigForm.people.channelNameSlack' });
    return channels;
  }

  personDescription(person: NotifyPerson): string {
    const entry = (person.kind === 'pm' ? this.pmRecipientDelivery() : this.recipientDelivery())[person.row.emailNorm];
    const channels = [
      entry?.email ? this.#translate.instant('alertConfigForm.people.channelNameEmail') : null,
      entry?.slack ? this.#translate.instant('alertConfigForm.people.channelNameSlack') : null,
    ].filter((name): name is string => !!name);
    // The channel now shows as tags with icons (personChannels); only "no channel" stays in the text.
    const channelText = channels.length ? null : this.#translate.instant('alertConfigForm.people.noChannels');
    const locale = entry?.locale ?? this.form.controls.locale.value;
    const language = locale ? (new Intl.DisplayNames(['en'], { type: 'language' }).of(locale) ?? locale.toUpperCase()) : null;
    return [person.name !== person.row.emailDisplay ? person.row.emailDisplay : null, channelText, language]
      .filter((part): part is string => !!part)
      .join(' · ');
  }

  /** List layout rule: at least one partner user must be notified (PMs / Fever accounts don't count). */
  readonly hasPartnerUser = computed(() => this.people().some(person => person.kind === 'partner'));
  readonly #showValidationErrors = signal(false);
  /** The "add a partner user" error shows after showValidationErrors() and hides once one is added. */
  readonly isPartnerUserErrorVisible = computed(() => this.#showValidationErrors() && !this.hasPartnerUser());

  /** Reveals the inline validation errors of the list layout (call it when Continue is refused). */
  showValidationErrors(): void {
    this.#showValidationErrors.set(true);
  }

  readonly people = computed<NotifyPerson[]>(() => {
    const addedPm = this.addedPmEmails();
    const roles = this.feverOwnerRoles();
    const pms = this.pmDirectory()
      .filter(row => addedPm.has(row.emailNorm))
      .map(row => ({ kind: 'pm' as const, role: roles[row.emailNorm] ?? ('pm' as const), row, name: this.#nameFromEmail(row.emailDisplay) }));
    const partners = this.addedPartnerRows().map(row => ({
      kind: 'partner' as const,
      row,
      name: this.#nameFromEmail(row.emailDisplay),
    }));
    return [...pms, ...partners];
  });

  /** Reminders use each person's own timezone; ticking "Change timezone" shows the field to set one for everybody. */
  readonly changeTimezone = signal(false);

  /**
   * People to notify, one group per role: the launch owners (PM, Growth, Marketing) the request type shows,
   * then partner users. Empty groups are left out, except a required role, which stays to ask for someone.
   */
  readonly peopleGroups = computed<NotifyPeopleGroup[]>(() => {
    const rules = this.ownerRules();
    const delivery = this.pmRecipientDelivery();
    const owners = OWNER_ROLES.map(role => {
      const people = this.people().filter(person => person.kind === 'pm' && person.role === role);
      const required = rules?.[role] === 'required';
      const notified = people.some(person => delivery[person.row.emailNorm]?.email === true || delivery[person.row.emailNorm]?.slack === true);
      return { kind: role, labelKey: OWNER_GROUP_LABEL_KEYS[role], hintKey: `alertConfigForm.people.requiredHint.${role}`, required, missing: required && !notified, people };
    }).filter(group => group.people.length > 0 || group.required);
    const partners: NotifyPeopleGroup = {
      kind: 'partner',
      labelKey: 'alertConfigForm.people.groupPartner',
      hintKey: 'alertConfigForm.people.requiredHint.partner',
      // At least one partner user is always needed.
      required: true,
      missing: !this.hasPartnerUser(),
      people: this.people().filter(person => person.kind === 'partner'),
    };
    // Partner users first, then the launch owners.
    return [partners, ...owners];
  });

  readonly suggestionIcon: IgntPillButtonIcon = { name: 'plus', variant: 'light' };

  /**
   * Up to 3 people this user added most often lately for a group, to add with one click. Groups with no habitual
   * people (e.g. Growth) get none, and people already in the list are left out.
   */
  suggestionsFor(kind: OwnerRole | 'partner'): { email: string; name: string }[] {
    const added = new Set(this.people().map(person => person.row.emailNorm));
    const directory = kind === 'partner' ? new Set(this.partnerDirectory().map(row => row.emailNorm)) : null;
    return (RECENT_PEOPLE_BY_GROUP[kind] ?? [])
      .filter(email => !added.has(email) && (!directory || directory.has(email)))
      .slice(0, 3)
      .map(email => ({ email, name: this.#nameFromEmail(email) }));
  }

  addSuggestedPerson(kind: OwnerRole | 'partner', email: string): void {
    if (kind === 'partner') {
      this.addedPartnerEmails.set(new Set([...this.addedPartnerEmails(), email]));
      this.recipientDelivery.set(this.#applyPatch(this.recipientDelivery(), { emailNorm: email, patch: { email: true } }));
    } else {
      this.#addPmToList(email);
      this.#setOwnerRole(email, kind);
    }
    this.#emit();
  }

  /** First required launch owner role with nobody notified: blocks the step. */
  readonly missingOwnerRole = computed<OwnerRole | null>(() => {
    const group = this.peopleGroups().find(candidate => candidate.missing && candidate.kind !== 'partner');
    return group && group.kind !== 'partner' ? group.kind : null;
  });
  /** Groups show an empty-state box (title + what to add) when nobody is in them yet. */
  hasEmptyState(_group: NotifyPeopleGroup): boolean {
    // Every group (Partners, Partner managers, Growth, Marketing) uses the empty-state box; no hint under the title.
    return true;
  }
  /** A required group with nobody, once Continue was refused: its description shows as an error. */
  isGroupErrorVisible(group: NotifyPeopleGroup): boolean {
    return this.#showValidationErrors() && group.missing;
  }
  /** The required hint turns red once Continue was refused. */
  readonly isOwnerErrorVisible = computed(() => this.#showValidationErrors() && this.missingOwnerRole() !== null);

  ownerRoleLabelKey(role: OwnerRole | 'partner'): string {
    return role === 'partner' ? 'alertConfigForm.people.groupPartner' : OWNER_ROLE_LABEL_KEYS[role];
  }

  /** Add modal: the roles a feverup.com account can take (the ones this request type does not hide). */
  readonly ownerRoleOptions = computed<SelectOption[]>(() => {
    const rules = this.ownerRules();
    return OWNER_ROLES.filter(role => (rules ? rules[role] !== 'hidden' : role === 'pm')).map(role => ({
      id: role,
      title: this.#translate.instant(OWNER_ROLE_LABEL_KEYS[role]),
    }));
  });
  readonly feverAccountRole = signal<OwnerRole>('pm');
  readonly feverAccountRoleOption = computed<SelectOption | undefined>(() => this.ownerRoleOptions().find(option => option.id === this.feverAccountRole()));

  setFeverAccountRole(role: string | number): void {
    if (role === 'pm' || role === 'growth' || role === 'marketing') {
      this.feverAccountRole.set(role);
    }
  }

  /** Add modal: optional feverup.com account typed under the partner list. */
  readonly feverAccountControl = new FormControl<string>('', { nonNullable: true });
  readonly #feverAccount = toSignal(this.feverAccountControl.valueChanges, { initialValue: '' });
  readonly feverAccountValid = computed(() => FEVER_ACCOUNT_REGEX.test(this.#feverAccount().trim()));
  readonly feverAccountInvalid = computed(() => this.#feverAccount().trim().length > 0 && !this.feverAccountValid());
  readonly canConfirmAddPeople = computed(
    () => !this.feverAccountInvalid() && (this.modalSelection().size > 0 || this.feverAccountValid()),
  );
  private readonly addPeopleTemplate = viewChild<TemplateRef<unknown>>('addPeopleModal');
  #addPeopleRef: IgntDialogRef<unknown> | null = null;

  openAddPeople(): void {
    const template = this.addPeopleTemplate();
    if (!template) {
      return;
    }
    this.modalSelection.set(new Set<string>());
    this.modalSearchControl.setValue('');
    this.feverAccountControl.setValue('');
    // Starts on the role still missing, so adding the required owner is one step.
    this.feverAccountRole.set(this.missingOwnerRole() ?? 'pm');
    this.#addPeopleRef = this.#dialogService.openModal(template, { size: 'sm' });
  }

  closeAddPeople(): void {
    this.#addPeopleRef?.close();
    this.#addPeopleRef = null;
  }

  /** Adds the ticked partner users and, when valid, the typed feverup.com account as a PM. */
  confirmAddPeople(): void {
    if (!this.canConfirmAddPeople()) {
      return;
    }
    const picked = [...this.modalSelection()];
    if (picked.length > 0) {
      this.addedPartnerEmails.set(new Set([...this.addedPartnerEmails(), ...picked]));
      let delivery = this.recipientDelivery();
      for (const emailNorm of picked) {
        delivery = this.#applyPatch(delivery, { emailNorm, patch: { email: true } });
      }
      this.recipientDelivery.set(delivery);
    }
    if (this.feverAccountValid()) {
      const email = this.feverAccountControl.value.trim();
      this.#addPmToList(email);
      this.#setOwnerRole(email.toLowerCase(), this.feverAccountRole());
    }
    this.#emit();
    this.closeAddPeople();
  }

  startEditPerson(person: NotifyPerson): void {
    if (this.editingPerson() !== null) {
      return;
    }
    this.#editSnapshot = {
      partner: this.recipientDelivery(),
      pm: this.pmRecipientDelivery(),
      overrides: this.slackUserIdOverrides(),
    };
    this.editingPerson.set(this.#personKey(person));
  }

  isEditingPerson(person: NotifyPerson): boolean {
    return this.editingPerson() === this.#personKey(person);
  }

  /** Settings are patched live while editing; Save keeps them. */
  saveEditPerson(): void {
    this.#editSnapshot = null;
    this.editingPerson.set(null);
  }

  /** Cancel puts back what the person had before Edit. */
  cancelEditPerson(): void {
    const snapshot = this.#editSnapshot;
    if (snapshot) {
      this.recipientDelivery.set(snapshot.partner);
      this.pmRecipientDelivery.set(snapshot.pm);
      this.slackUserIdOverrides.set(snapshot.overrides);
      this.#emit();
    }
    this.#editSnapshot = null;
    this.editingPerson.set(null);
  }

  removePerson(person: NotifyPerson): void {
    const emailNorm = person.row.emailNorm;
    if (person.kind === 'pm') {
      this.#setOwnerRole(emailNorm, 'pm');
      const next = new Set(this.addedPmEmails());
      next.delete(emailNorm);
      this.addedPmEmails.set(next);
      this.pmRecipientDelivery.set(
        this.#applyPatch(this.pmRecipientDelivery(), { emailNorm, patch: { email: false, slack: false, slackDelivery: undefined, slackChannelId: undefined } }),
      );
    } else {
      const next = new Set(this.addedPartnerEmails());
      next.delete(emailNorm);
      this.addedPartnerEmails.set(next);
      this.recipientDelivery.set(
        this.#applyPatch(this.recipientDelivery(), {
          emailNorm,
          patch: { email: false, slack: false, permission: false, slackDelivery: undefined, slackChannelId: undefined },
        }),
      );
    }
    if (this.selectedPeople().has(this.#personKey(person))) {
      const selected = new Set(this.selectedPeople());
      selected.delete(this.#personKey(person));
      this.selectedPeople.set(selected);
    }
    if (this.editingPerson() === this.#personKey(person)) {
      this.#editSnapshot = null;
      this.editingPerson.set(null);
    }
    this.#emit();
  }

  trackPerson(_index: number, person: NotifyPerson): string {
    return person.kind + ':' + person.row.emailNorm;
  }

  #personKey(person: NotifyPerson): string {
    return person.kind + ':' + person.row.emailNorm;
  }

  // DESIGN SHORTCUT, NOT PART OF THE TASK: directory rows carry no name, so "maria.lopez@…" reads "Maria Lopez".
  // Emails without a first.last shape fall back to the email itself.
  #nameFromEmail(email: string): string {
    const local = email.split('@')[0] ?? '';
    const parts = local.split(/[._-]+/).filter(Boolean);
    if (parts.length < 2) {
      return email;
    }
    return parts.map(part => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()).join(' ');
  }

  /** Adds (or re-enables) a PM tile, notified by email until edited. */
  #setOwnerRole(emailNorm: string, role: OwnerRole): void {
    const { [emailNorm]: _previous, ...rest } = this.feverOwnerRoles();
    this.feverOwnerRoles.set(role === 'pm' ? rest : { ...rest, [emailNorm]: role });
  }

  #addPmToList(email: string): void {
    const norm = email.trim().toLowerCase();
    if (!norm.includes('@')) {
      return;
    }
    if (!this.pmDirectory().some(row => row.emailNorm === norm)) {
      this.pmDirectory.set([...this.pmDirectory(), { emailNorm: norm, emailDisplay: email.trim(), slackUserId: null, hubUserId: null }]);
    }
    const existing = this.pmRecipientDelivery()[norm];
    if (existing?.email !== true && existing?.slack !== true) {
      this.pmRecipientDelivery.set(this.#applyPatch(this.pmRecipientDelivery(), { emailNorm: norm, patch: defaultFeverDelivery(norm) }));
    }
    this.addedPmEmails.set(new Set([...this.addedPmEmails(), norm]));
  }

  /**
   * List layout default: the launch's assigned PM. A config that already has PM entries (saved, or the
   * default was removed earlier) is left as it is.
   */
  #seedListDefaultPm(): void {
    if (this.recipientsLayout !== 'list' || this.#listPmSeeded) {
      return;
    }
    if (Object.keys(this.pmRecipientDelivery()).length > 0) {
      this.#listPmSeeded = true;
      return;
    }
    // DESIGN SHORTCUT, NOT PART OF THE TASK: with no launch (or a launch without a PM) the first PM-directory
    // contact stands in for the assigned PM.
    const email = (this.defaultPmEmail ?? '').trim() || this.pmDirectory()[0]?.emailDisplay || '';
    if (!email) {
      return;
    }
    this.#listPmSeeded = true;
    this.#addPmToList(email);
    // DESIGN SHORTCUT, NOT PART OF THE TASK: a made-up Growth owner is already listed when the request shows Growth.
    const growthRule = this.ownerRules()?.growth;
    if (growthRule && growthRule !== 'hidden') {
      this.#addPmToList(DEFAULT_GROWTH_EMAIL);
      this.#setOwnerRole(DEFAULT_GROWTH_EMAIL, 'growth');
    }
    this.#emit();
  }

  readonly frequencyValue = signal<ReminderFrequency>(DEFAULT_ALERT_CONFIG.frequency);
  readonly validationModeValue = signal<ApprovalValidationMode>(DEFAULT_ALERT_CONFIG.validationMode);
  readonly alertsEnabledValue = signal<boolean>(DEFAULT_ALERT_CONFIG.alertsEnabled);
  readonly showCustomDays = computed(() => this.frequencyValue() === 'custom');
  readonly showSchedule = computed(() => this.alertsEnabledValue());

  readonly sortedPmDirectory = computed(() => {
    const currentNorm = (this.currentUserEmail ?? '').trim().toLowerCase();
    return [...this.pmDirectory()].sort((a, b) => {
      if (currentNorm) {
        if (a.emailNorm === currentNorm && b.emailNorm !== currentNorm) return -1;
        if (b.emailNorm === currentNorm && a.emailNorm !== currentNorm) return 1;
      }
      return a.emailDisplay.localeCompare(b.emailDisplay);
    });
  });

  readonly pmDirectoryEmails = computed(() => this.pmDirectory().map(row => row.emailNorm));

  #passthrough: AlertConfigFormValue = createDefaultAlertConfig();
  #freshConfig = false;
  #onChange: (value: AlertConfigFormValue) => void = () => undefined;
  #onTouched: () => void = () => undefined;
  #subscriptions: Subscription[] = [];
  #directorySub: Subscription | null = null;
  #feverPmSub: Subscription | null = null;
  #slackChannelsSub: Subscription | null = null;
  #partnerAlertSettingsSub: Subscription | null = null;
  #persistSub: Subscription | null = null;
  readonly #lastPersisted = new Map<string, string>();
  readonly #directoryService = inject(AlertDirectoryService);
  readonly #feverPmDirectoryService = inject(FeverPmDirectoryService);
  readonly #slackChannelsService = inject(SlackChannelsService);
  readonly #slackOverrideService = inject(SlackUserIdOverrideService);
  readonly #partnerAlertSettingsService = inject(PartnerAlertSettingsService);
  readonly #partnerService = inject(PartnerService);
  // Provided by the create-wizard containers, which warm this cache on the first step. When absent
  // (e.g. the detail views) each read falls back to fetching directly, as before.
  readonly #prefetch = inject(AlertConfigPrefetchService, { optional: true });
  readonly #fb = inject(FormBuilder);

  get organizationId(): number | null {
    return this.#partnerService.getPartner()?.id ?? this.partnerId;
  }

  constructor() {
    const fb = this.#fb;
    this.timezoneOptions = buildTimezoneOptions();
    this.timezoneSelectOptions = this.timezoneOptions.map(id => ({ id, title: id }));
    this.form = fb.group<AlertConfigScalarsForm>({
      alertsEnabled: fb.nonNullable.control(DEFAULT_ALERT_CONFIG.alertsEnabled),
      validationMode: fb.nonNullable.control<ApprovalValidationMode>(DEFAULT_ALERT_CONFIG.validationMode),
      locale: fb.nonNullable.control<AlertLocale>(DEFAULT_ALERT_CONFIG.locale),
      frequency: fb.nonNullable.control<ReminderFrequency>(DEFAULT_ALERT_CONFIG.frequency),
      customReminderIntervalDays: fb.control<number | null>(DEFAULT_ALERT_CONFIG.customReminderIntervalDays),
      reminderTimezone: fb.control<string | null>(DEFAULT_ALERT_CONFIG.reminderTimezone),
      reminderLocalHour: fb.control<number | null>(DEFAULT_ALERT_CONFIG.reminderLocalHour),
      bypassDigest: fb.nonNullable.control(DEFAULT_ALERT_CONFIG.bypassDigest),
    });
    this.form.setValidators([customDaysRequiredWhenCustom, timezoneAndHourRequired]);
    this.#subscriptions.push(this.form.controls.frequency.valueChanges.subscribe(value => this.frequencyValue.set(value)));
    this.#subscriptions.push(this.form.controls.validationMode.valueChanges.subscribe(value => this.validationModeValue.set(value)));
    this.#subscriptions.push(this.form.controls.alertsEnabled.valueChanges.subscribe(value => this.alertsEnabledValue.set(value)));
    // The global Language selector bulk-applies to every recipient: a user change overwrites each row's locale.
    // (writeValue uses emitEvent: false, so this never fires on load and preserves saved per-row locales.)
    this.#subscriptions.push(this.form.controls.locale.valueChanges.subscribe(locale => this.#bulkApplyLocale(locale)));
    this.#subscriptions.push(this.form.valueChanges.subscribe(() => this.#emit()));
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['partnerId'] || changes['projectId']) {
      this.#loadDirectory();
    }
    if (changes['partnerId']) {
      this.#loadSlackChannels();
      this.#loadPartnerAlertSettings();
    }
    if (changes['defaultPmEmail'] && this.isDirectoryLoaded()) {
      this.#seedListDefaultPm();
    }
  }

  writeValue(value: AlertConfigFormValue | null): void {
    const raw = value ?? createDefaultAlertConfig();
    // List layout has no enable switch: alerts are always on.
    const next = this.recipientsLayout === 'list' ? { ...raw, alertsEnabled: true } : raw;
    this.#passthrough = { ...next };
    this.form.setValue(
      {
        alertsEnabled: next.alertsEnabled,
        validationMode: next.validationMode,
        locale: next.locale,
        frequency: next.frequency,
        customReminderIntervalDays: next.customReminderIntervalDays,
        reminderTimezone: next.reminderTimezone,
        reminderLocalHour: next.reminderLocalHour,
        bypassDigest: next.bypassDigest,
      },
      { emitEvent: false },
    );
    this.recipientDelivery.set({ ...next.recipientDelivery });
    this.addedPartnerEmails.set(new Set(selectedRecipients(next.recipientDelivery)));
    this.pmRecipientDelivery.set({ ...next.pmRecipientDelivery });
    this.addedPmEmails.set(new Set(selectedRecipients(next.pmRecipientDelivery)));
    this.feverOwnerRoles.set({ ...next.feverOwnerRoles });
    this.slackUserIdOverrides.set({ ...next.slackUserIdOverrides });
    this.frequencyValue.set(next.frequency);
    this.validationModeValue.set(next.validationMode);
    this.alertsEnabledValue.set(next.alertsEnabled);
    this.#freshConfig = Object.keys(next.recipientDelivery ?? {}).length === 0;
    this.#injectSavedRecipients();
    // List layout: a value written after the directory loaded must still get the default PM.
    this.#listPmSeeded = false;
    if (this.isDirectoryLoaded()) {
      this.#seedListDefaultPm();
    }
  }

  registerOnChange(fn: (value: AlertConfigFormValue) => void): void {
    this.#onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.#onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    if (isDisabled) {
      this.form.disable({ emitEvent: false });
    } else {
      this.form.enable({ emitEvent: false });
    }
  }

  get disabled(): boolean {
    return this.form.disabled;
  }

  get loadedDirectories(): AlertDirectories {
    return { partnerDirectory: this.partnerDirectory(), pmDirectory: this.pmDirectory() };
  }

  /** Validates the current value against the loaded directory and returns the persistable form value. */
  finalize(): FinalizeAlertConfigResult {
    if (this.hasDirectoryLoadFailed()) {
      return { ok: false, error: alertDirectoryLoadFailedError };
    }
    if (!this.isDirectoryLoaded()) {
      this.#isWaitForContactsVisible.set(true);
      return { ok: false, error: alertDirectoryLoadingError };
    }
    const value = this.#buildValue();
    if (this.recipientsLayout === 'list' && this.missingOwnerRole() !== null) {
      return { ok: false, error: OWNER_REQUIRED_ERROR };
    }
    if (this.recipientsLayout === 'list' && !this.hasPartnerUser()) {
      return { ok: false, error: PARTNER_USER_REQUIRED_ERROR };
    }
    const result = finalizeAlertConfigForPersist(value, this.loadedDirectories);
    // List layout: alerts are always on and an empty "People to notify" just means nobody is told,
    // so the "no recipients" refusals don't block the step.
    const refusal = result.ok === false ? result.error : null;
    if (this.recipientsLayout === 'list' && (refusal === 'no_alert_targets' || refusal === 'recipient_delivery_required')) {
      return { ok: true, value };
    }
    return result;
  }

  retryDirectory(): void {
    this.#loadDirectory();
  }

  onAlertsEnabledChange(event: Event): void {
    this.form.controls.alertsEnabled.setValue((event.target as HTMLInputElement).checked);
  }

  patchPartner(event: RowPatch): void {
    this.recipientDelivery.set(this.#applyPatch(this.recipientDelivery(), event));
    this.#emit();
  }

  patchPm(event: RowPatch): void {
    this.pmRecipientDelivery.set(this.#applyPatch(this.pmRecipientDelivery(), event));
    this.#emit();
  }

  /** Apply one row's language to every contact in both the partner and PM tables. */
  applyLocaleToAll(locale: AlertLocale): void {
    this.form.controls.locale.setValue(locale);
    this.#bulkApplyLocale(locale);
  }

  addFeverContacts(users: FeverContactPicked[]): void {
    users.forEach(user => this.addFeverContact(user));
  }

  addFeverContact(picked: FeverContactPicked): void {
    const norm = picked.email.trim().toLowerCase();
    if (!norm.includes('@')) {
      return;
    }
    if (!this.pmDirectory().some(row => row.emailNorm === norm)) {
      this.pmDirectory.set([
        ...this.pmDirectory(),
        { emailNorm: norm, emailDisplay: picked.email.trim(), slackUserId: picked.slackUserId ?? null, hubUserId: null },
      ]);
    }
    if (!this.pmRecipientDelivery()[norm]) {
      this.pmRecipientDelivery.set({ ...this.pmRecipientDelivery(), [norm]: { ...defaultFeverDelivery(norm), locale: this.form.controls.locale.value } });
    }
    this.#emit();
  }

  patchOverride(event: OverridePatch): void {
    const next = { ...this.slackUserIdOverrides() };
    if (event.value.trim()) {
      next[event.emailNorm] = event.value;
    } else {
      delete next[event.emailNorm];
    }
    this.slackUserIdOverrides.set(next);
    this.#emit();
  }

  /**
   * Commits a manual Slack ID: a valid member id (cleaned of mention wrappers) is applied to the current
   * alert config and — when the partner is known — persisted as a per-user override so the alert directory
   * preloads it on future requests. Invalid/partial values stay local for validation feedback.
   */
  commitOverride(event: OverridePatch): void {
    const cleaned = event.value.trim().replace(MENTION_WRAPPERS, '');
    const valid = SLACK_USER_REGEX.test(cleaned);
    this.patchOverride({ ...event, value: valid ? cleaned : event.value });
    if (valid && this.partnerId != null && this.#lastPersisted.get(event.emailNorm) !== cleaned) {
      this.#lastPersisted.set(event.emailNorm, cleaned);
      this.#persistSub?.unsubscribe();
      this.#persistSub = this.#slackOverrideService.save(event.emailNorm, cleaned, this.partnerId).subscribe();
    }
  }

  ngOnDestroy(): void {
    this.#subscriptions.forEach(s => s.unsubscribe());
    this.#directorySub?.unsubscribe();
    this.#feverPmSub?.unsubscribe();
    this.#slackChannelsSub?.unsubscribe();
    this.#persistSub?.unsubscribe();
    this.#partnerAlertSettingsSub?.unsubscribe();
  }

  #applyPatch(map: Record<string, RecipientDelivery>, event: RowPatch): Record<string, RecipientDelivery> {
    const prev = map[event.emailNorm] ?? {};
    return {
      ...map,
      [event.emailNorm]: { ...prev, ...event.patch, locale: event.patch.locale ?? prev.locale ?? this.form.controls.locale.value },
    };
  }

  #loadDirectory(): void {
    this.#directorySub?.unsubscribe();
    this.#isDirectoryLoaded.set(false);
    this.#hasDirectoryLoadFailed.set(false);
    if (this.partnerId == null) {
      this.partnerDirectory.set([]);
      this.pmDirectory.set([]);
      this.#isHubPermissionsEnabled.set(false);
      this.#seedListDefaultPm();
      return;
    }
    const partnerId = this.partnerId;
    const projectId = this.projectId;
    this.loadingDir.set(true);
    const directory$ = this.#prefetch ? this.#prefetch.directory(partnerId, projectId) : this.#directoryService.get(partnerId, projectId);
    this.#directorySub = directory$.subscribe(response => {
      this.loadingDir.set(false);
      if (response.error != null || !response.data) {
        this.#hasDirectoryLoadFailed.set(true);
        this.#isWaitForContactsVisible.set(false);
        return;
      }
      this.#isDirectoryLoaded.set(true);
      this.#isWaitForContactsVisible.set(false);
      this.#isHubPermissionsEnabled.set(response.data.isHubPermissionsEnabled);
      this.partnerDirectory.set(response.data.partnerEntries);
      // The backend seeds pm_entries with the logged-in Fever user (resolved with their Slack ID);
      // everyone else is added on demand via the search picker. Saved/picked contacts add to this.
      this.pmDirectory.set(response.data.pmEntries);
      this.#freshConfig = Object.keys(this.recipientDelivery()).length === 0;
      this.#injectSavedRecipients();
      this.#seedDefaults();
      this.#injectAdminContacts(partnerId);
      this.#loadFeverZoneUsers(partnerId);
    });
  }

  #injectAdminContacts(partnerId: number): void {
    const currentNorm = (this.currentUserEmail ?? '').trim().toLowerCase();
    if (currentNorm !== ADMIN_EMAIL) {
      return;
    }
    this.partnerDirectory.set(this.#withInjectedRow(this.partnerDirectory(), ADMIN_INJECTED_CONTACT));
    this.pmDirectory.set(this.#withInjectedRow(this.pmDirectory(), ADMIN_INJECTED_CONTACT));
    this.#emit();
    this.#directoryService.resolveSlackIds(partnerId, [ADMIN_INJECTED_CONTACT]).subscribe(response => {
      const slackId = response.data?.[ADMIN_INJECTED_CONTACT.toLowerCase()] ?? null;
      if (slackId) {
        this.partnerDirectory.set(this.#withRowSlackId(this.partnerDirectory(), ADMIN_INJECTED_CONTACT, slackId));
        this.pmDirectory.set(this.#withRowSlackId(this.pmDirectory(), ADMIN_INJECTED_CONTACT, slackId));
        this.#emit();
      }
    });
  }

  /** Saved configs can reference recipients missing from the directory; inject rows so their saved delivery renders. */
  #injectSavedRecipients(): void {
    let partnerRows = this.partnerDirectory();
    for (const emailNorm of Object.keys(this.recipientDelivery())) {
      partnerRows = this.#withInjectedRow(partnerRows, emailNorm);
    }
    this.partnerDirectory.set(partnerRows);

    let pmRows = this.pmDirectory();
    for (const emailNorm of Object.keys(this.pmRecipientDelivery())) {
      pmRows = this.#withInjectedRow(pmRows, emailNorm);
    }
    for (const [emailNorm, slackId] of Object.entries(this.slackUserIdOverrides())) {
      partnerRows = this.partnerDirectory();
      if (partnerRows.some(row => row.emailNorm === emailNorm)) {
        this.partnerDirectory.set(this.#withRowSlackId(partnerRows, emailNorm, slackId));
      }
      if (pmRows.some(row => row.emailNorm === emailNorm)) {
        pmRows = this.#withRowSlackId(pmRows, emailNorm, slackId);
      }
    }
    this.pmDirectory.set(pmRows);
  }

  #withInjectedRow(rows: AlertDirectoryRow[], email: string): AlertDirectoryRow[] {
    const norm = email.trim().toLowerCase();
    if (rows.some(row => row.emailNorm === norm)) {
      return rows;
    }
    return [...rows, { emailNorm: norm, emailDisplay: email, slackUserId: null, hubUserId: null }];
  }

  #withRowSlackId(rows: AlertDirectoryRow[], email: string, slackId: string): AlertDirectoryRow[] {
    const norm = email.trim().toLowerCase();
    return rows.map(row => (row.emailNorm === norm ? { ...row, slackUserId: row.slackUserId ?? slackId } : row));
  }

  #loadFeverZoneUsers(partnerId: number): void {
    this.#feverPmSub?.unsubscribe();
    const organizationId = this.organizationId ?? partnerId;
    const feverPm$ = this.#prefetch
      ? this.#prefetch.feverPmDirectoryRows(organizationId, partnerId)
      : this.#feverPmDirectoryService.loadDirectoryRows(organizationId, partnerId);
    this.#feverPmSub = feverPm$.subscribe(rows => {
      if (rows.partnerRows.length > 0) {
        this.#mergeFeverPartnerRows(rows.partnerRows);
      }
    });
  }

  #mergeFeverPartnerRows(rows: AlertDirectoryRow[]): void {
    const byNorm = new Map<string, AlertDirectoryRow>();
    for (const row of this.partnerDirectory()) {
      byNorm.set(row.emailNorm, row);
    }
    const added: string[] = [];
    for (const row of rows) {
      const existing = byNorm.get(row.emailNorm);
      if (existing) {
        byNorm.set(row.emailNorm, { ...existing, slackUserId: existing.slackUserId ?? row.slackUserId });
      } else {
        byNorm.set(row.emailNorm, row);
        added.push(row.emailNorm);
      }
    }
    this.partnerDirectory.set([...byNorm.values()]);
    if (this.#freshConfig && added.length > 0) {
      const defaultLocale = this.form.controls.locale.value;
      const seeded = { ...this.recipientDelivery() };
      for (const norm of added) {
        if (!seeded[norm]) {
          seeded[norm] = { locale: defaultLocale };
        }
      }
      this.recipientDelivery.set(seeded);
    }
    this.#emit();
  }

  #loadSlackChannels(): void {
    this.#slackChannelsSub?.unsubscribe();
    if (this.partnerId == null) {
      this.slackChannels.set([]);
      return;
    }
    const partnerId = this.partnerId;
    const slackChannels$ = this.#prefetch ? this.#prefetch.slackChannels(partnerId) : this.#slackChannelsService.get(partnerId);
    this.#slackChannelsSub = slackChannels$.subscribe(response => {
      this.slackChannels.set(response.data ?? []);
    });
  }

  /** Pre-fills the reminder timezone with the partner's saved default, unless the user already picked one. */
  #loadPartnerAlertSettings(): void {
    this.#partnerAlertSettingsSub?.unsubscribe();
    if (this.partnerId == null) {
      return;
    }
    const partnerId = this.partnerId;
    const settings$ = this.#prefetch ? this.#prefetch.partnerAlertSettings(partnerId) : this.#partnerAlertSettingsService.get(partnerId);
    this.#partnerAlertSettingsSub = settings$.subscribe(response => {
      const savedTimezone = response.data?.reminderTimezone;
      const control = this.form.controls.reminderTimezone;
      if (savedTimezone && control.pristine) {
        control.setValue(savedTimezone);
        control.markAsPristine();
      }
    });
  }

  #seedDefaults(): void {
    const defaultLocale = this.form.controls.locale.value;
    if (Object.keys(this.recipientDelivery()).length === 0 && this.partnerDirectory().length) {
      const seeded: Record<string, RecipientDelivery> = {};
      for (const row of this.partnerDirectory()) {
        seeded[row.emailNorm] = { locale: defaultLocale };
      }
      this.recipientDelivery.set(seeded);
    }
    if (this.recipientsLayout === 'list') {
      this.#seedListDefaultPm();
    } else {
      this.#seedCurrentUserPmDefault(defaultLocale);
    }
    this.#emit();
  }

  #seedCurrentUserPmDefault(defaultLocale: AlertLocale): void {
    const currentNorm = (this.currentUserEmail ?? '').trim().toLowerCase();
    if (!currentNorm) {
      return;
    }
    const row = this.pmDirectory().find(r => r.emailNorm === currentNorm);
    const existing = this.pmRecipientDelivery()[currentNorm];
    if (!row || existing?.email === true || existing?.slack === true) {
      return;
    }
    const slackOk = SLACK_USER_REGEX.test((row.slackUserId ?? '').trim().replace(MENTION_WRAPPERS, '')) || isFeverEmail(currentNorm);
    const entry: RecipientDelivery = slackOk
      ? { slack: true, slackDelivery: 'individual', locale: defaultLocale }
      : { email: true, locale: defaultLocale };
    this.pmRecipientDelivery.set({ ...this.pmRecipientDelivery(), [currentNorm]: entry });
  }

  /** Overwrites every partner + PM recipient's locale with the chosen global language. */
  #bulkApplyLocale(locale: AlertLocale): void {
    this.recipientDelivery.set(this.#withLocaleForAll(this.recipientDelivery(), locale));
    this.pmRecipientDelivery.set(this.#withLocaleForAll(this.pmRecipientDelivery(), locale));
    this.#emit();
  }

  #withLocaleForAll(delivery: Record<string, RecipientDelivery>, locale: AlertLocale): Record<string, RecipientDelivery> {
    const next: Record<string, RecipientDelivery> = {};
    for (const [emailNorm, row] of Object.entries(delivery)) {
      next[emailNorm] = { ...row, locale };
    }
    return next;
  }

  #buildValue(): AlertConfigFormValue {
    return {
      ...this.#passthrough,
      ...this.form.getRawValue(),
      recipientDelivery: withRecipientPermissions(this.recipientDelivery(), this.isHubPermissionsEnabled()),
      pmRecipientDelivery: this.pmRecipientDelivery(),
      feverOwnerRoles: this.feverOwnerRoles(),
      slackUserIdOverrides: this.slackUserIdOverrides(),
    };
  }

  #emit(): void {
    this.#onChange(this.#buildValue());
    this.#onTouched();
  }
}
