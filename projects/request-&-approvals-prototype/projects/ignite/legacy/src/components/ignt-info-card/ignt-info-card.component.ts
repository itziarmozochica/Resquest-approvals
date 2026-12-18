import { NgIf, NgSwitch, NgSwitchCase } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { IconProp } from '@fortawesome/fontawesome-svg-core';
import { faChevronRight, faClone } from '@fortawesome/pro-light-svg-icons';
import { ClipboardModule } from 'ngx-clipboard';

export type InfoCardVariant = 'link' | 'copy-clip' | 'router-link';

/**
 * Feature-specific: only the Ambassadors pages use it. It stays in Ignite while it moves to the new
 * foundations, and should later move to `src/app/ambassadors/components/` built on the Ignite Card.
 */
@Component({
  selector: 'ignt-info-card',
  standalone: true,
  imports: [NgSwitchCase, NgIf, FontAwesomeModule, ClipboardModule, NgSwitch, RouterLink],
  templateUrl: './ignt-info-card.component.html',
  styleUrls: ['./ignt-info-card.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IgntInfoCardComponent {
  @Input() copyButtonText = 'Copy';
  @Input() copyButtonTextSuccess = 'Copied!';
  @Input() copyText?: string;
  @Input() description = '';
  faChevronRight = faChevronRight;
  faClone = faClone;
  @Input() icon?: IconProp;
  internalCopyButtonText: string;
  @Input() linkText?: string;

  @Input() linkUrl = '#';
  @Input() title = '';
  @Input() variant?: InfoCardVariant;

  constructor() {
    this.internalCopyButtonText = this.copyButtonText;
  }

  onCopySuccess(): void {
    this.internalCopyButtonText = this.copyButtonTextSuccess;
    setTimeout(() => {
      this.internalCopyButtonText = this.copyButtonText;
    }, 2000);
  }
}
