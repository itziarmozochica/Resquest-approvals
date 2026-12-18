import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';

import { AlertConfigPayload, RecipientDeliveryPayload } from '@fz-original/app/modules/ir-approval/shared/models/alert-config.model';
import { IgntButtonComponent } from '@ignite/common';
import { IgntIconComponent } from '@ignite/icon';
import { TranslateModule } from '@ngx-translate/core';

interface SummaryContact {
  email: string;
  channels: string[];
}

/** Read-only summary of an alert config: reminders, partner contacts and PM contacts. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslateModule, IgntButtonComponent, IgntIconComponent],
  selector: 'app-alert-config-summary',
  standalone: true,
  styleUrl: './alert-config-summary.component.scss',
  templateUrl: './alert-config-summary.component.html',
})
export class AlertConfigSummaryComponent {
  readonly config = input<AlertConfigPayload | null | undefined>(null);
  readonly canEdit = input<boolean>(false);
  /** Folds the blocks under a chevron in the header (closed until opened). */
  readonly collapsible = input<boolean>(false);
  readonly expanded = signal<boolean>(false);

  toggle(): void {
    this.expanded.update(open => !open);
  }
  readonly edit = output<void>();

  protected readonly remindersOn = computed<boolean>(() => this.config()?.alerts_enabled !== false);
  protected readonly frequency = computed<string>(() => this.config()?.frequency ?? 'every_day');
  protected readonly localHour = computed<string | null>(() => {
    const hour = this.config()?.reminder_local_hour;
    return hour == null ? null : `${String(hour).padStart(2, '0')}:00`;
  });
  protected readonly timezone = computed<string | null>(() => this.config()?.reminder_timezone ?? null);
  protected readonly partnerContacts = computed<SummaryContact[]>(() =>
    this.#contacts(this.config()?.recipient_delivery, this.config()?.bd_emails),
  );
  protected readonly pmContacts = computed<SummaryContact[]>(() => this.#contacts(this.config()?.pm_recipient_delivery, this.config()?.pm_emails));

  protected readonly createdCount = computed<number>(() => this.partnerContacts().length + this.pmContacts().length);

  #contacts(delivery: Record<string, RecipientDeliveryPayload> | undefined, fallbackEmails: string[] | undefined): SummaryContact[] {
    const contacts = new Map<string, SummaryContact>();
    for (const [email, entry] of Object.entries(delivery ?? {})) {
      const channels: string[] = [];
      if (entry.email) channels.push('email');
      if (entry.slack) channels.push('slack');
      contacts.set(email, { email, channels });
    }
    for (const email of fallbackEmails ?? []) {
      if (!contacts.has(email)) contacts.set(email, { email, channels: [] });
    }
    return [...contacts.values()];
  }
}
