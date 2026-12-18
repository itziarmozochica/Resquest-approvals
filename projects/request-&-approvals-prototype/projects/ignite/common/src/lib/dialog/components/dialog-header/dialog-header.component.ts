import { _IdGenerator } from '@angular/cdk/a11y';
import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  inject,
  input,
  Signal,
  TemplateRef,
} from '@angular/core';

import type { IgntButtonIcon } from '../../../actions/button/models/button.model';
import { IgntIconButtonComponent } from '../../../actions/icon-button/icon-button.component';
import { IgntDialogCloseDirective } from '../../directives/dialog-close.directive';
import { IgntDialogTranslationsDirective, withIgntDialogTranslations } from '../../directives/dialog-translations.directive';
import { IgntDialogHeaderDisplayType } from '../../models/dialog-header-display-type';
import { IGNT_DIALOG_TITLE_REGISTRY } from '../../models/dialog-title';
import { IgntDialogTranslations } from '../../models/dialog-translations';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.ignt-dialog-header--auxiliary-content]': 'hasAuxiliaryContent()',
    '[class.ignt-dialog-header--compact]': 'isCompact()',
  },
  hostDirectives: [withIgntDialogTranslations()],
  imports: [NgTemplateOutlet, IgntDialogCloseDirective, IgntIconButtonComponent],
  selector: 'ignt-dialog-header',
  standalone: true,
  styleUrl: './dialog-header.component.scss',
  templateUrl: './dialog-header.component.html',
})
export class IgntDialogHeaderComponent {
  protected readonly closeIcon: IgntButtonIcon = { name: 'times', variant: 'solid' };

  /**
   * `default`: the full header row. `compact`: the header takes no room; the title is kept for screen readers only,
   * so it still names the dialog, and the close button floats where it sits in the default header. Auxiliary
   * content is not shown in `compact`.
   */
  readonly displayType = input<IgntDialogHeaderDisplayType>('default');
  readonly focusCloseButton = input(false, { transform: booleanAttribute });
  readonly hideCloseButton = input(false, { transform: booleanAttribute });
  readonly auxiliaryContent = contentChild<TemplateRef<unknown>>(TemplateRef, { descendants: false });

  protected readonly translations: Signal<IgntDialogTranslations> = inject(IgntDialogTranslationsDirective).translations;
  protected readonly isCompact = computed(() => this.displayType() === 'compact');
  protected readonly auxiliaryContentResolved = computed(() => (this.isCompact() ? null : (this.auxiliaryContent() ?? null)));
  protected readonly hasAuxiliaryContent = computed(() => this.auxiliaryContentResolved() !== null);

  readonly #titleRegistry = inject(IGNT_DIALOG_TITLE_REGISTRY, { optional: true });

  protected readonly titleId: string | null = this.#titleRegistry === null ? null : inject(_IdGenerator).getId('ignt-dialog-title-');

  constructor() {
    const titleRegistry = this.#titleRegistry;
    const titleId = this.titleId;
    if (titleRegistry === null || titleId === null) {
      return;
    }

    // Registered while the dialog is created, not after render: the dialog moves focus inside on its
    // first render, and it must already carry its name when a screen reader announces it.
    titleRegistry.registerTitle(titleId);
    inject(DestroyRef).onDestroy(() => {
      titleRegistry.unregisterTitle(titleId);
    });
  }
}
