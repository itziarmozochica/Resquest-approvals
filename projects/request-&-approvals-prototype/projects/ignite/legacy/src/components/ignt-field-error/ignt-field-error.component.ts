import { NgIf } from '@angular/common';
import { Component, Input } from '@angular/core';
import { AbstractControl } from '@angular/forms';

import { IconsModule } from '@fz-original/app/shared/icons/icons.module';

/**
 * Shows one error message under a form control, with an error icon. The message is the projected content.
 * It is visible when the control in `formControlValue` has the error named in `errorName`, or when `showError` is true.
 *
 * ### When to use
 * - The message of one validation error of a reactive form control (`formControlValue` and `errorName`)
 * - An error that the parent decides to show, with no form control (`showError`)
 * - One message for each validation rule: use one `ignt-field-error` for each `errorName`
 *
 * ### When NOT to use
 * - A control inside [Form Field](?path=/docs/components-form-field--docs): Form Field shows the error text itself
 * - A control inside the legacy `ignt-input-field`: it renders this component for each error
 * - A message about the whole form or the page → use [Alert](?path=/docs/components-alert--docs)
 * - A short notice after an action → use [Toast](?path=/docs/components-toast--docs)
 *
 * ### Related
 * - [Form Field](?path=/docs/components-form-field--docs) — the field shell that shows its own error, warning and help text
 * - [Alert](?path=/docs/components-alert--docs) — a message for a section or a page, not for one control
 */
@Component({
  selector: 'ignt-field-error',
  templateUrl: './ignt-field-error.component.html',
  exportAs: 'formErrors',
  standalone: true,
  styleUrls: ['./ignt-field-error.component.scss'],
  imports: [IconsModule, NgIf],
})
export class IgntFieldErrorComponent {
  get hasError(): boolean {
    const errors = this.formControlValue?.errors;
    return (errors && errors[this.errorName]) || this.showError;
  }
  @Input() errorName = '';
  @Input() formControlValue: AbstractControl | null = null;
  @Input() showError = false;
}
