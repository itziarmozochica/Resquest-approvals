import { IgntSwitchComponent } from '@ignite/common';
import { NgTemplateOutlet, UpperCasePipe } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, type TemplateRef, viewChild, computed, EventEmitter, inject, input, Input, Output, type Signal, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';

import { AlertDirectoryRow } from '@fz-original/app/shared/services/alert-directory/alert-directory.model';
import { SlackChannel } from '@fz-original/app/shared/services/slack-channels/slack-channels.model';
import { IgntButtonComponent, IgntDialogModule, IgntDialogService, IgntPillButtonComponent, type IgntDialogRef, type IgntPillButtonIcon } from '@ignite/common';
import {
  IGNT_TABLE_TRANSLATIONS,
  IgntTableColumnComponent,
  IgntTableColumnTemplateDirective,
  IgntTableComponent,
  type IgntTableTranslations,
} from '@ignite/table';
import { IgntCheckboxComponent } from '@ignite/legacy/components/ignt-checkbox/ignt-checkbox.component';
import { IgntInputFieldComponent } from '@ignite/legacy/components/ignt-input-field/ignt-input-field.component';
import { IgntRadioComponent } from '@ignite/legacy/components/ignt-radio/ignt-radio.component';
import { IgntTypeaheadModule } from '@fz-original/app/shared/layout/filters/ignt-typeahead/ignt-typeahead.module';
import type { SelectOption } from '@fz-original/app/shared/layout/filters/select/select.interface';
import { NgSelectModule } from '@ng-select/ng-select';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { map } from 'rxjs/operators';

import { AlertLocale, hasRecipientPermission, RecipientDelivery, SlackDelivery } from '../../../models/alert-config.model';
import { OverridePatch, RowPatch } from '../../../models/recipient-delivery-table.model';
import { slackMemberIdForAlertDirectoryRow } from '../../../utils/alert-config-finalize.util';
import { isFeverEmail } from '../../../utils/fever-email.util';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    IgntButtonComponent,
    IgntCheckboxComponent,
    IgntInputFieldComponent,
    IgntRadioComponent,
    IgntTableComponent,
    IgntTableColumnComponent,
    IgntTableColumnTemplateDirective,
    NgSelectModule,
    TranslateModule,
    UpperCasePipe,
    NgTemplateOutlet,
    IgntSwitchComponent,
    IgntDialogModule,
    IgntTypeaheadModule,
    IgntPillButtonComponent,
  ],
  providers: [
    {
      multi: true,
      provide: IGNT_TABLE_TRANSLATIONS,
      useFactory: (): Signal<Partial<IgntTableTranslations>> => {
        const translateService = inject(TranslateService);
        const resolve = (): Partial<IgntTableTranslations> => ({
          emptyMessage: translateService.instant('alertConfigForm.directory.noMatches'),
          searchLabel: translateService.instant('alertConfigForm.partners.searchLabel'),
        });
        return toSignal(translateService.onLangChange.pipe(map(resolve)), { initialValue: resolve() });
      },
    },
  ],
  selector: 'app-recipient-delivery-table',
  standalone: true,
  styleUrl: './recipient-delivery-table.component.scss',
  templateUrl: './recipient-delivery-table.component.html',
})
export class RecipientDeliveryTableComponent {
  readonly delivery = input.required<Record<string, RecipientDelivery>>();
  readonly slackChannels = input<SlackChannel[]>([]);
  readonly rows = input.required<AlertDirectoryRow[]>();
  @Input() overrides: Record<string, string> = {};
  @Input() defaultLocale: AlertLocale = 'en';
  @Input() localeOptions: AlertLocale[] = ['en', 'es', 'fr', 'it', 'de'];
  @Input() disabled = false;
  /** Fallback checked state when a recipient has no explicit `email` flag; both tables default it OFF. */
  @Input() emailDefaultsOn = false;
  @Input() idPrefix = 'row';
  /** Opt-in: render an email search box and cap the table height with vertical scroll. */
  @Input() showFilter = false;
  /** 'cards': one card per contact instead of the design-system table. */
  @Input() layout: 'table' | 'cards' = 'table';
  /** Cards: hide each contact's language (one message language is set for everyone). */
  @Input() hideLanguage = false;
  /** Cards: rendered inside a person tile that already shows who it is (no email line, no card border). */
  @Input() embedded = false;
  /** Filter term driven from outside (e.g. the shared PM search bar). Applies even when showFilter is off. */
  @Input() externalFilter = '';
  readonly isPermissionVisible = input(false);

  @Output() rowPatch = new EventEmitter<RowPatch>();
  @Output() overridePatch = new EventEmitter<OverridePatch>();
  @Output() overrideCommit = new EventEmitter<OverridePatch>();
  /** Apply this row's language to every contact (both partner and PM tables). */
  @Output() applyLocaleToAll = new EventEmitter<AlertLocale>();

  readonly filterQuery = signal('');
  /** Only types the rows the column templates receive. */
  protected readonly rowType = {} as AlertDirectoryRow;
  protected readonly searchIcon: [string, string] = ['far', 'search'];
  /** Embedded cards: a channel pill that is on shows a check in front. */
  protected readonly checkIcon: IgntPillButtonIcon = { name: 'check', variant: 'solid' };
  readonly addTypedChannel = (term: string): SlackChannel => {
    const id = this.#resolveChannelId(term);
    return this.slackChannels().find(channel => channel.id === id) ?? { id, name: id };
  };
  readonly matchesChannel = (term: string, channel: SlackChannel): boolean => {
    const query = term.trim().replace(/^#/, '').toLowerCase();
    return channel.name.toLowerCase().includes(query) || channel.id.toLowerCase().includes(query);
  };

  readonly isPermissionEligibleByEmail = computed<Record<string, boolean>>(() =>
    Object.fromEntries(this.rows().map(row => [row.emailNorm, !isFeverEmail(row.emailNorm)])),
  );
  readonly isPermissionOnByEmail = computed<Record<string, boolean>>(() => {
    const delivery = this.delivery();
    return Object.fromEntries(this.rows().map(row => [row.emailNorm, hasRecipientPermission(delivery[row.emailNorm])]));
  });

  readonly #unknownChannelOptions = computed(() => {
    const channels = this.slackChannels();
    const options = new Map<string, SlackChannel[]>();
    for (const { slackChannelId } of Object.values(this.delivery())) {
      if (slackChannelId && !options.has(slackChannelId) && !channels.some(channel => channel.id === slackChannelId)) {
        options.set(slackChannelId, [...channels, { id: slackChannelId, name: slackChannelId }]);
      }
    }
    return options;
  });

  onFilterInput(value: string): void {
    this.filterQuery.set(value);
  }

  /** Rows after applying the email filter; identity when no filter term is active. */
  visibleRows(): AlertDirectoryRow[] {
    const internal = this.showFilter ? this.filterQuery() : '';
    const query = (this.externalFilter || internal).trim().toLowerCase();
    if (!query) {
      return this.rows();
    }
    return this.rows().filter(row => row.emailDisplay.toLowerCase().includes(query) || row.emailNorm.includes(query));
  }

  emailOn(row: AlertDirectoryRow): boolean {
    const entry = this.delivery()[row.emailNorm];
    if (!entry || entry.email === undefined) {
      return this.emailDefaultsOn;
    }
    return entry.email === true;
  }

  slackOn(row: AlertDirectoryRow): boolean {
    return this.delivery()[row.emailNorm]?.slack === true;
  }

  slackMode(row: AlertDirectoryRow): SlackDelivery {
    return this.delivery()[row.emailNorm]?.slackDelivery === 'channel' ? 'channel' : 'individual';
  }

  localeFor(row: AlertDirectoryRow): AlertLocale {
    return this.delivery()[row.emailNorm]?.locale ?? this.defaultLocale;
  }

  channelIdFor(row: AlertDirectoryRow): string {
    return this.delivery()[row.emailNorm]?.slackChannelId ?? '';
  }

  channelOptionsFor(row: AlertDirectoryRow): SlackChannel[] {
    return this.#unknownChannelOptions().get(this.channelIdFor(row)) ?? this.slackChannels();
  }

  channelOptionLabel(channel: SlackChannel): string {
    return this.slackChannels().some(known => known.id === channel.id) ? `#${channel.name}` : channel.name;
  }

  overrideFor(row: AlertDirectoryRow): string {
    return this.overrides[row.emailNorm] ?? row.slackUserId ?? '';
  }

  /**
   * Shown only when Slack delivery still needs a member ID. When the directory already defines a Slack ID
   * for the contact, the field is hidden so the resolved ID can't be changed directly. Otherwise it is shown
   * for individual delivery (so the user can provide one) or whenever no member ID resolves.
   */
  needsMemberIdOverride(row: AlertDirectoryRow): boolean {
    if (!this.slackOn(row)) {
      return false;
    }
    if (slackMemberIdForAlertDirectoryRow(row, undefined) !== null) {
      return false;
    }
    return this.slackMode(row) === 'individual' || slackMemberIdForAlertDirectoryRow(row, this.overrides) === null;
  }

  languageDisabled(row: AlertDirectoryRow): boolean {
    return this.disabled || (!this.emailOn(row) && !this.slackOn(row));
  }

  onEmailToggle(row: AlertDirectoryRow, checked: boolean): void {
    const patch: Partial<RecipientDelivery> = { email: checked, ...this.#permissionAfterAlertToggle(row, checked) };
    if (checked) {
      patch.locale = this.localeFor(row);
    }
    this.rowPatch.emit({ emailNorm: row.emailNorm, patch });
  }

  onSlackToggle(row: AlertDirectoryRow, checked: boolean): void {
    const patch: Partial<RecipientDelivery> = {
      slack: checked,
      slackDelivery: checked ? 'individual' : undefined,
      slackChannelId: undefined,
      ...this.#permissionAfterAlertToggle(row, checked),
    };
    if (checked) {
      patch.locale = this.localeFor(row);
    }
    this.rowPatch.emit({ emailNorm: row.emailNorm, patch });
  }

  onPermissionToggle(row: AlertDirectoryRow, checked: boolean): void {
    const patch: Partial<RecipientDelivery> = checked
      ? { permission: true }
      : { permission: false, email: false, slack: false, slackDelivery: undefined, slackChannelId: undefined };
    this.rowPatch.emit({ emailNorm: row.emailNorm, patch });
  }

  onModeIndividual(row: AlertDirectoryRow): void {
    this.rowPatch.emit({ emailNorm: row.emailNorm, patch: { slackDelivery: 'individual', slackChannelId: undefined } });
  }

  onModeChannel(row: AlertDirectoryRow): void {
    this.rowPatch.emit({ emailNorm: row.emailNorm, patch: { slackDelivery: 'channel' } });
  }

  onChannelIdInput(row: AlertDirectoryRow, value: string): void {
    this.rowPatch.emit({ emailNorm: row.emailNorm, patch: { slackChannelId: value.trim() } });
  }

  onChannelNameInput(row: AlertDirectoryRow, value: string): void {
    this.rowPatch.emit({ emailNorm: row.emailNorm, patch: { slackChannelId: this.#resolveChannelId(value) } });
  }

  onChannelSelected(row: AlertDirectoryRow, channelId: string | null): void {
    this.onChannelNameInput(row, channelId ?? '');
  }

  onLocaleChange(row: AlertDirectoryRow, locale: string): void {
    this.rowPatch.emit({ emailNorm: row.emailNorm, patch: { locale: locale as AlertLocale } });
  }

  applyToAll(row: AlertDirectoryRow): void {
    this.applyLocaleToAll.emit(this.localeFor(row));
  }

  onOverrideInput(row: AlertDirectoryRow, value: string): void {
    this.overridePatch.emit({ emailNorm: row.emailNorm, value });
  }

  onOverrideBlur(row: AlertDirectoryRow): void {
    this.onOverrideCommit(row, this.overrideFor(row));
  }

  onOverrideCommit(row: AlertDirectoryRow, value: string): void {
    this.overrideCommit.emit({ emailNorm: row.emailNorm, value });
  }

  trackByEmailNorm(_index: number, row: AlertDirectoryRow): string {
    return row.emailNorm;
  }

  readonly #dialogService = inject(IgntDialogService);
  readonly #cdr = inject(ChangeDetectorRef);
  readonly channelModal = viewChild.required<TemplateRef<unknown>>('channelModal');
  #channelRef: IgntDialogRef<unknown> | null = null;
  #channelRow: AlertDirectoryRow | null = null;
  draftChannel: string | null = null;
  draftMember = '';

  /** Channel switch ON: ask for the channel (and optional member ID) in a modal; the card shows a preview after saving. */
  openChannelModal(row: AlertDirectoryRow): void {
    this.#channelRow = row;
    this.draftChannel = this.slackMode(row) === 'channel' ? this.channelIdFor(row) || null : null;
    this.draftMember = this.overrideFor(row);
    this.#channelRef = this.#dialogService.openModal(this.channelModal(), { size: 'md' });
    this.#cdr.markForCheck();
  }

  closeChannelModal(save: boolean): void {
    const row = this.#channelRow;
    this.#channelRef?.close();
    this.#channelRef = null;
    this.#channelRow = null;
    if (!row) {
      return;
    }
    if (save && this.draftChannel) {
      this.rowPatch.emit({ emailNorm: row.emailNorm, patch: { slackDelivery: 'channel', slackChannelId: this.#resolveChannelId(this.draftChannel) } });
      this.overridePatch.emit({ emailNorm: row.emailNorm, value: this.draftMember.trim() });
      this.overrideCommit.emit({ emailNorm: row.emailNorm, value: this.draftMember.trim() });
    }
    this.#cdr.markForCheck();
  }

  #localeOptsSource: AlertLocale[] | null = null;
  #localeOpts: SelectOption[] = [];

  /** Stable option list (same array/objects between change detections, so the typeahead doesn't re-render forever). */
  get localeSelectOptions(): SelectOption[] {
    if (this.#localeOptsSource !== this.localeOptions) {
      this.#localeOptsSource = this.localeOptions;
      this.#localeOpts = this.localeOptions.map(id => ({ id, title: id.toUpperCase() }));
    }
    return this.#localeOpts;
  }

  localeOption(row: AlertDirectoryRow): SelectOption | undefined {
    const id = this.localeFor(row);
    return this.localeSelectOptions.find(option => option.id === id);
  }

  readonly channelSelectOptions = computed<SelectOption[]>(() =>
    this.slackChannels().map(channel => ({ id: channel.id, title: this.channelOptionLabel(channel) })),
  );

  /** Person tile: "-" sends Slack to the person directly; a channel posts there instead. */
  readonly #directSlackOption: SelectOption = { id: '', title: '-' };
  readonly slackChannelSelectOptions = computed<SelectOption[]>(() => [this.#directSlackOption, ...this.channelSelectOptions()]);

  slackChannelOption(row: AlertDirectoryRow): SelectOption {
    const id = this.slackMode(row) === 'channel' ? this.channelIdFor(row) : '';
    return this.slackChannelSelectOptions().find(option => option.id === id) ?? this.#directSlackOption;
  }

  onSlackChannelPick(row: AlertDirectoryRow, id: string): void {
    if (!id) {
      this.onModeIndividual(row);
      return;
    }
    this.rowPatch.emit({ emailNorm: row.emailNorm, patch: { slackDelivery: 'channel', slackChannelId: this.#resolveChannelId(id) } });
  }

  channelOptionById(id: string | null): SelectOption | undefined {
    return id ? this.channelSelectOptions().find(option => option.id === id) : undefined;
  }

  channelPreview(row: AlertDirectoryRow): string {
    const id = this.channelIdFor(row);
    const channel = this.slackChannels().find(c => c.id === id);
    return channel ? this.channelOptionLabel(channel) : `#${id}`;
  }

  #permissionAfterAlertToggle(row: AlertDirectoryRow, checked: boolean): Partial<RecipientDelivery> {
    if (!this.isPermissionVisible() || !this.isPermissionEligibleByEmail()[row.emailNorm]) {
      return {};
    }
    return { permission: checked || this.isPermissionOnByEmail()[row.emailNorm] };
  }

  #resolveChannelId(value: string): string {
    const trimmed = value.trim().replace(/^#/, '');
    const byName = this.slackChannels().find(channel => channel.name.toLowerCase() === trimmed.toLowerCase());
    const byId = this.slackChannels().find(channel => channel.id === trimmed);
    return byName?.id ?? byId?.id ?? trimmed;
  }
}
