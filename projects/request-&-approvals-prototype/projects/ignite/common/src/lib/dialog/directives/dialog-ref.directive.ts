import { CdkTrapFocus } from '@angular/cdk/a11y';
import { computed, Directive, inject, output, signal, Type } from '@angular/core';

import { Observable, Subject } from 'rxjs';

import { IGNT_DIALOG_CONFIG } from '../models/dialog-options';
import { IgntDialogRef as IgntDialogRefModel } from '../models/dialog-ref';
import { IgntDialogTitleRegistry } from '../models/dialog-title';
import { IgntDialogOverlayDirective, withIgntDialogOverlay } from './dialog-overlay.directive';
import { withIgntDialogPortal } from './dialog-portal.directive';

@Directive({
  host: {
    '[attr.aria-labelledby]': 'labelledBy()',
    '[attr.aria-modal]': '"true"',
    '[attr.role]': '"dialog"',
  },
  hostDirectives: [CdkTrapFocus, withIgntDialogPortal(), withIgntDialogOverlay()],
  standalone: true,
})
export class IgntDialogRef<R> implements IgntDialogRefModel<R>, IgntDialogTitleRegistry {
  readonly #closedSubject = new Subject<R | undefined>();
  readonly #closingSubject = new Subject<R | undefined>();
  readonly #dialogOptions = inject(IGNT_DIALOG_CONFIG);
  readonly #dialogOverlay = inject(IgntDialogOverlayDirective);
  // Every live header, oldest first: the newest names the dialog, and the one before it takes over when it goes.
  readonly #titleIds = signal<readonly string[]>([]);
  readonly requestClose = output<() => void>();
  readonly closed$: Observable<R | undefined> = this.#closedSubject.asObservable();
  readonly closing$: Observable<R | undefined> = this.#closingSubject.asObservable();
  readonly labelledBy = computed(() => this.#titleIds().at(-1) ?? null);
  #closeRequested = false;

  constructor() {
    if (!this.#dialogOptions.disableCloseShortcuts) {
      this.#dialogOverlay.backdropClick.subscribe(() => {
        this.close();
      });
      this.#dialogOverlay.escapeKeyPress.subscribe(() => {
        this.close();
      });
    }
  }

  close(result?: R): void {
    if (this.#closeRequested) {
      return;
    }

    this.#closeRequested = true;
    this.requestClose.emit(() => {
      this.#closeInternal(result);
    });
    this.#closingSubject.next(result);
    this.#closingSubject.complete();
  }

  registerTitle(titleId: string): void {
    this.#titleIds.update(titleIds => [...titleIds, titleId]);
  }

  unregisterTitle(titleId: string): void {
    this.#titleIds.update(titleIds => titleIds.filter(id => id !== titleId));
  }

  #closeInternal(result?: R): void {
    this.#closedSubject.next(result);
    this.#closedSubject.complete();
    this.#dialogOverlay.close();
  }
}

export function withIgntDialogRef(): {
  directive: Type<IgntDialogRef<unknown>>;
  inputs: string[];
  outputs: string[];
} {
  return {
    directive: IgntDialogRef,
    inputs: [],
    outputs: [],
  };
}
