import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { faSlack } from '@fortawesome/free-brands-svg-icons';
import { type IconProp } from '@fortawesome/fontawesome-svg-core';
import { faEnvelope } from '@fortawesome/pro-regular-svg-icons';
import { IgntTagComponent } from '@ignite/legacy/components/ignt-tag/ignt-tag.component';
import { TranslateModule } from '@ngx-translate/core';

import { AlertRecipientSummaryRow } from '../../utils/alert-config-finalize.util';

/** Review step "People notified": a table with each person's name, email, role and channels (email / Slack tags). */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslateModule, IgntTagComponent],
  selector: 'app-recipients-summary-table',
  standalone: true,
  styleUrl: './recipients-summary-table.component.scss',
  templateUrl: './recipients-summary-table.component.html',
})
export class RecipientsSummaryTableComponent {
  readonly rows = input.required<AlertRecipientSummaryRow[]>();
  readonly emailIcon = faEnvelope as unknown as IconProp;
  readonly slackIcon = faSlack as unknown as IconProp;
}
